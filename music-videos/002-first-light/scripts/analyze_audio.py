# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=1.26", "scipy>=1.11"]
# ///
"""
Audio features for the "First Light" audio-reactive layer. Light DSP only
(numpy/scipy, no ML). Run through scripts/analyze-audio.mjs, which passes
the config and writes music/features.json:

    uv run scripts/analyze_audio.py <wav> <params.json> <out.json>

Per video frame (fps from params):
  env      RMS envelope, 0..1 over the track (5th..99.5th percentile of dB),
           attack/release smoothed
  pitch    dominant pitch in the [minHz, maxHz] band (harmonic summation on
           an 8192-point STFT) + a 0..1 confidence (tonal salience x voicing)
Event list:
  onsets   low-band (< maxHz) onsets: [time s, strength 0..~1.5]
Report:
  grid     where the onsets sit relative to the 72 BPM beat grid
"""
import json
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import median_filter


def main(wav_path, params_path, out_path):
    P = json.load(open(params_path))
    fps, frames = P["fps"], P["frames"]
    sr, x = wavfile.read(wav_path)
    x = x.astype(np.float64)  # scale is irrelevant: normalised to peak below
    mono = x.mean(axis=1) if x.ndim == 2 else x
    mono = mono / (np.abs(mono).max() + 1e-12)
    n = len(mono)
    t_frames = np.arange(frames) / fps
    music_end = P["musicEnds"]

    # ---- RMS envelope ---------------------------------------------------
    win = int(sr * P["rms"]["windowMs"] / 1000)
    c2 = np.concatenate([[0.0], np.cumsum(mono ** 2)])
    centres = (t_frames * sr).astype(int)
    a = np.clip(centres - win // 2, 0, n)
    b = np.clip(centres + win // 2, 0, n)
    ms = (c2[b] - c2[a]) / np.maximum(b - a, 1)
    db = 10 * np.log10(ms + 1e-12)
    ref = db[t_frames < music_end]
    lo, hi = np.percentile(ref, 5), np.percentile(ref, 99.5)
    raw = np.clip((db - lo) / (hi - lo), 0, 1)
    att = 1 - np.exp(-1 / (fps * P["rms"]["attackMs"] / 1000))
    rel = 1 - np.exp(-1 / (fps * P["rms"]["releaseMs"] / 1000))
    env = np.zeros(frames)
    y = raw[0]
    for i, v in enumerate(raw):
        y += (v - y) * (att if v > y else rel)
        env[i] = y

    # ---- low-band onsets (timpani) ----------------------------------------
    sos = signal.butter(4, P["onsets"]["maxHz"], "lowpass", fs=sr, output="sos")
    low = signal.sosfiltfilt(sos, mono)
    hop = sr // 100  # 10 ms
    lw = int(0.03 * sr)
    cl = np.concatenate([[0.0], np.cumsum(low ** 2)])
    idx = np.arange(0, n - lw, hop)
    le = 10 * np.log10((cl[idx + lw] - cl[idx]) / lw + 1e-12)
    le = np.convolve(le, np.ones(3) / 3, mode="same")
    flux = np.maximum(0, np.diff(le, prepend=le[0]))
    flux = np.convolve(flux, [0.5, 1, 0.5], mode="same")
    med = median_filter(flux, size=101, mode="nearest")
    mad = median_filter(np.abs(flux - med), size=101, mode="nearest")
    thr = med + P["onsets"]["thresholdK"] * (mad + 1e-6) + 0.15
    peaks, _ = signal.find_peaks(flux, height=thr, distance=max(1, int(P["onsets"]["minGapMs"] / 10)))
    # strength: flux peak relative to the track's strongest hits, gated by low-band level
    lev = np.clip((le[peaks] - np.percentile(le, 50)) / (np.percentile(le, 99.5) - np.percentile(le, 50) + 1e-9), 0, 1.2)
    st = flux[peaks] / (np.percentile(flux[peaks], 90) + 1e-9) if len(peaks) else np.array([])
    strength = np.clip(st * lev, 0, 1.5)
    on_t = (idx[peaks] + lw / 2) / sr
    keep = (on_t < music_end + 0.2) & (strength > 0.08)
    onsets = [[round(float(t), 4), round(float(s), 3)] for t, s in zip(on_t[keep], strength[keep])]

    # ---- dominant pitch in the flute band ---------------------------------
    pmin, pmax = P["pitch"]["minHz"], P["pitch"]["maxHz"]
    sosb = signal.butter(4, [pmin * 0.9, pmax * 1.1], "bandpass", fs=sr, output="sos")
    band = signal.sosfiltfilt(sosb, mono)
    nfft = 8192
    w = signal.get_window("hann", nfft)
    padded = np.concatenate([np.zeros(nfft // 2), band, np.zeros(nfft // 2)])
    freqs = np.fft.rfftfreq(nfft, 1 / sr)
    cand = pmin * 2 ** (np.arange(0, np.log2(pmax / pmin) * 120) / 120)  # 10-cent grid
    H = 4
    hz = np.zeros(frames)
    sal_conf = np.zeros(frames)
    band_rms = np.zeros(frames)
    for i, c in enumerate(centres):
        seg = padded[c : c + nfft]
        if len(seg) < nfft:
            seg = np.pad(seg, (0, nfft - len(seg)))
        mag = np.sqrt(np.abs(np.fft.rfft(seg * w)))
        band_rms[i] = np.sqrt(np.mean(seg ** 2))
        S = np.zeros_like(cand)
        for h in range(1, H + 1):
            fh = cand * h
            ok = fh < pmax * 1.1
            S[ok] += 0.8 ** (h - 1) * np.interp(fh[ok], freqs, mag)
        k = int(np.argmax(S))
        hz[i] = cand[k]
        sal_conf[i] = 1 - np.median(S) / (S[k] + 1e-12)
    bdb = 20 * np.log10(band_rms + 1e-12)
    bref = bdb[t_frames < music_end]
    voicing = np.clip((bdb - np.percentile(bref, 20)) / (np.percentile(bref, 95) - np.percentile(bref, 20) + 1e-9), 0, 1)
    sal = np.clip((sal_conf - 0.5) / 0.4, 0, 1)
    conf = sal * voicing
    k = P["pitch"]["smoothFrames"]
    midi = 69 + 12 * np.log2(hz / 440)
    midi = median_filter(midi, size=k, mode="nearest")
    conf = median_filter(conf, size=k, mode="nearest")
    conf[t_frames > music_end] = 0
    hz = 440 * 2 ** ((midi - 69) / 12)

    # ---- beat-grid check -----------------------------------------------------
    beat = 60 / P["bpm"]
    grid = {}
    if len(on_t):
        ph = ((on_t + beat / 2) % beat) - beat / 2
        strong = strength > 0.4
        grid = {
            "lowOnsets": int(len(on_t)),
            "medianOffsetMs": round(float(np.median(ph) * 1000), 1),
            "strongOnsets": int(strong.sum()),
            "strongMedianOffsetMs": round(float(np.median(ph[strong]) * 1000), 1) if strong.any() else None,
            "strongWithin50ms": round(float(np.mean(np.abs(ph[strong]) < 0.05)), 3) if strong.any() else None,
        }

    out = {
        "fps": fps, "frames": frames, "sampleRate": int(sr), "samples": int(n),
        "rmsDb": {"p5": round(float(lo), 2), "p99_5": round(float(hi), 2)},
        "env": [round(float(v), 4) for v in env],
        "onsets": onsets,
        "pitch": {"hz": [round(float(v), 2) for v in hz], "conf": [round(float(v), 3) for v in conf]},
        "grid": grid,
    }
    json.dump(out, open(out_path, "w"), separators=(",", ":"))
    print(f"[analyze] env p5={lo:.1f} dB p99.5={hi:.1f} dB · {len(onsets)} low onsets · "
          f"pitch voiced {np.mean(conf > 0.35) * 100:.0f}% of frames · grid {grid}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
