"""
OFFPAGE WEEKLY 001 — review render 3 audio: the APPROVED final mix + one restrained paper-slam per chapter transition.

  <musical venv python> scripts/weekly/chapter_sfx_mix.py

- The approved final mix (episodes/.../reel/final-mix/weekly-001-final-mix.wav) is verified by SHA-256 and only read.
- Each chapter (review-render-3/chapters.json, built from the frozen timing) gets a paper-slam synthesised exactly like
  the existing WEEKLY paper SFX (same functions as music_mix_preview_r2.py: a soft low thump with a 58 Hz glide and a
  filtered-noise paper tick; no samples), placed when the chapter sheet lands, inside the silence between stories.
- Level: the slam's peak is set to the peak of the approved mix in that same gap (the existing paper slide + music),
  minus 3 dB, so it sits with the existing sound rather than above it.
- Nothing else changes: outside the four... five SFX windows the output samples are bit-identical to the final mix
  (checked here), and each window ends >= 0.10 s before the next story's first word (checked on the frozen
  narration audio as well as the timing).
Writes review-render-3/audio/weekly-001-review-3-mix.wav (PCM 24, 48 kHz) and chapter-sfx.json.
"""
import hashlib, json, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

REEL = Path(__file__).resolve().parents[2]
EP = REEL.parent / "episodes" / "weekly" / "001-week-of-28-nov-2026" / "reel"
MIX = EP / "final-mix" / "weekly-001-final-mix.wav"
MIX_SHA = "e8d6b17f9f47780c82145aca5f8be18c0b9b75aa46372efb3bc4e60abf61fa3b"
NARR = REEL / "narration" / "final" / "weekly-001-reel" / "narration.wav"
REV = int(sys.argv[sys.argv.index("--rev") + 1]) if "--rev" in sys.argv else 3
RDIR = EP / f"review-render-{REV}"
OUT = RDIR / "audio"
OUT.mkdir(parents=True, exist_ok=True)
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
if sha(MIX) != MIX_SHA:
    sys.exit("STOP: final mix does not match FINAL-MIX-REPORT.md")
frozen = json.loads((NARR.parent / "FROZEN.json").read_text(encoding="utf-8"))
if sha(NARR) != frozen["files"]["narration.wav"]:
    sys.exit("STOP: frozen narration changed")
chapters = json.loads((RDIR / "chapters.json").read_text(encoding="utf-8"))

mix, SR = sf.read(MIX, dtype="float64", always_2d=True)
assert SR == 48000
N = len(mix)

# ---- the same synthesis as the approved WEEKLY paper SFX (music_mix_preview_r2.py)
def env(n, attack, decay):
    t = np.arange(n) / SR; return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)
def paper(dur, lo, hi, decay, seed):
    r = np.random.default_rng(seed); n = int(dur * SR); x = r.standard_normal(n)
    x = signal.sosfilt(signal.butter(4, [lo, hi], btype="bandpass", fs=SR, output="sos"), x)
    cr = (r.random(n) < 0.004) * r.standard_normal(n) * 3
    x = (x + signal.sosfilt(signal.butter(2, [2000, 7000], btype="bandpass", fs=SR, output="sos"), cr)) * env(n, 0.004, decay)
    x /= np.max(np.abs(x)) + 1e-9; return np.stack([x * 0.95, x], axis=1)
def thump(dur):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * (58 * t - 8 * t * t)) * env(n, 0.006, 0.09); return np.stack([x, x], axis=1)

SLAM_S = 0.30 if REV < 4 else 0.26
def slam_v2(seed):
    """rev 4: tactile paper impact (mid band, carries on phone speakers) over a subtle low body; soft 3 ms attack,
    no click, no boom, no whoosh; hard end inside the window."""
    n = int(SLAM_S * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = r.standard_normal(n)
    imp = signal.sosfilt(signal.butter(4, [350, 4500], btype="bandpass", fs=SR, output="sos"), x)
    cr = (r.random(n) < 0.006) * r.standard_normal(n) * 2.5           # paper fibre crackle
    imp = (imp + signal.sosfilt(signal.butter(2, [1800, 6000], btype="bandpass", fs=SR, output="sos"), cr)) * env(n, 0.003, 0.045)
    imp = signal.sosfilt(signal.butter(2, 7000, btype="lowpass", fs=SR, output="sos"), imp)   # no harsh top
    imp /= np.max(np.abs(imp)) + 1e-9
    body = np.sin(2 * np.pi * (95 * t - 25 * t * t)) * env(n, 0.004, 0.06)   # 95 -> ~82 Hz, short
    y = imp + body * 10 ** (-5 / 20)
    f = int(0.06 * SR); y[-f:] *= np.linspace(1, 0, f)
    y /= np.max(np.abs(y)); return np.stack([y * 0.97, y], axis=1)
LEVEL_OFFSET = -3.0                           # rev 3: peak = gap peak - 3 dB
SPEECH_GAP_LU = 18.0                          # rev 4: slam 18 LU below the next story's speech
def slam(seed):
    n = int(SLAM_S * SR); y = np.zeros((n, 2))
    y += thump(SLAM_S)                                   # body of the slam
    p = paper(0.12, 1500, 6500, 0.04, seed); y[: len(p)] += p * 10 ** (-6 / 20)   # paper contact, 6 dB under the thump
    f = int(0.08 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None]                 # hard end: nothing past the window
    return y / np.max(np.abs(y))

# narration energy: the next story's first word must not start before the window ends (+0.10 s)
narr, nsr = sf.read(NARR, dtype="float64", always_2d=True)
nm = narr.mean(axis=1)
def onset(t0, t1, thr_db=-45):
    a, b = int(t0 * nsr), int(t1 * nsr); hop = int(0.005 * nsr)
    for i in range(a, b, hop):
        if 20 * np.log10(np.sqrt(np.mean(nm[i:i + hop] ** 2)) + 1e-12) > thr_db: return i / nsr
    return None

# ---- audibility: K-weighted momentary loudness (BS.1770, 400 ms) on headphones (full band) and on a phone-speaker
# simulation (mono, 4th-order high-pass 300 Hz, low-pass 10 kHz), slam vs the next story's speech
KW = [signal.tf2sos([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]),
      signal.tf2sos([1, -2, 1], [1, -1.99004745483398, 0.99007225036621])]
def kweight(x):
    for sos in KW: x = signal.sosfilt(sos, x, axis=0)
    return x
def phone(x):
    m = x.mean(axis=1, keepdims=True)
    m = signal.sosfilt(signal.butter(4, 300, btype="highpass", fs=SR, output="sos"), m, axis=0)
    return np.repeat(signal.sosfilt(signal.butter(2, 10000, btype="lowpass", fs=SR, output="sos"), m, axis=0), 2, axis=1)
def mom(x, t0):   # momentary loudness of a 400 ms window from t0
    a = int(t0 * SR); w = x[a:a + int(0.4 * SR)]; return -0.691 + 10 * np.log10(np.sum(np.mean(w ** 2, axis=0)) + 1e-12)
def mom_max(x, t0, t1): return max(mom(x, t) for t in np.arange(t0, t1 - 0.4 + 1e-9, 0.05))

sfx = np.zeros_like(mix); log = []
for i, c in enumerate(chapters):
    a, b = int(c["sfx"]["from"] * SR), int(c["sfx"]["to"] * SR)
    gap_a, gap_b = int(c["prevWordEnd"] * SR), int(c["nextWord"] * SR)
    gap_peak = 20 * np.log10(np.max(np.abs(mix[gap_a:gap_b])) + 1e-12)
    if REV < 4:
        level = gap_peak + LEVEL_OFFSET
        s = slam(300 + i)[: b - a] * 10 ** (level / 20)
    else:
        # rev 4: level by measurement. +3.5 dB on rev 3 still left the slam 25-35 LU under the voice and masked by the
        # music, so each slam is set to the existing WEEKLY SFX rule: 18 LU below the next story's speech (K-weighted
        # momentary max), averaged over headphone and phone-speaker listening
        u = np.zeros_like(mix); u0 = slam_v2(400 + i)[: b - a]; u[a:a + len(u0)] = u0
        rel = np.mean([mom_max(kweight(f(mix)), c["nextWord"], c["nextWord"] + 2.0) - mom(kweight(f(u)), c["sfx"]["from"] - 0.07) for f in (lambda x: x, phone)])
        g_db = rel - SPEECH_GAP_LU
        s = u0 * 10 ** (g_db / 20); level = 20 * np.log10(np.max(np.abs(s)))
    sfx[a:a + len(s)] += s
    heard = onset(c["prevWordEnd"] + 0.05, c["nextWord"] + 0.3)
    log.append({"chapter": c["n"], "scene": c["scene"], "sfxFrom": c["sfx"]["from"], "sfxTo": round((a + len(s)) / SR, 3), "nextWordTiming": c["nextWord"],
                "nextWordOnsetMeasured": round(heard, 3) if heard else None, "clearBeforeNextWordS": round((heard or c["nextWord"]) - (a + len(s)) / SR, 3),
                "gapPeakDbfs": round(gap_peak, 2), "slamPeakDbfs": round(float(level), 2), "vsRender3SettingDb": round(float(level - (gap_peak - 3.0)), 1)})

out = mix + sfx
# 24-bit quantisation identical to the source outside the windows
q = lambda x: np.clip(np.round(x * 2 ** 23), -2 ** 23, 2 ** 23 - 1)
qa, qo = q(mix), q(out)
win = np.zeros(N, bool)
for c in chapters: win[int(c["sfx"]["from"] * SR):int(c["sfx"]["to"] * SR) + 1] = True
outside_identical = bool(np.array_equal(qa[~win], qo[~win]))
dst = OUT / f"weekly-001-review-{REV}-mix.wav"
sf.write(dst, qo / 2 ** 23, SR, subtype="PCM_24")
back, _ = sf.read(dst, dtype="float64", always_2d=True)
rt_ok = bool(np.array_equal(q(back), qo))
src_back, _ = sf.read(MIX, dtype="float64", always_2d=True)
rep = {"source": {"file": str(MIX.relative_to(EP.parent.parent.parent.parent)), "sha256": MIX_SHA, "unchanged": sha(MIX) == MIX_SHA},
       "output": {"file": f"audio/weekly-001-review-{REV}-mix.wav", "sha256": sha(dst), "seconds": N / SR, "samples": N},
       "sfx": {"design": "rev 4: paper impact 350-4500 Hz (3 ms attack, 45 ms decay, crackle, 7 kHz low-pass) + low body 95->82 Hz at -5 dB, 0.26 s, hard end; level set by measurement to 18 LU below the next story's speech (K-weighted momentary, mean of headphone and phone simulation)" if REV >= 4 else "rev 3", "what": "paper-slam: soft low thump (58 Hz glide, 0.30 s, hard end) + paper tick 6 dB under, synthesised like the existing WEEKLY paper SFX; no samples",
               "level": "peak = the approved mix's own peak in the same inter-story gap minus 3 dB", "windows": log},
       "checks": {"outsideWindowsBitIdenticalToFinalMix": outside_identical, "writeReadRoundTrip": rt_ok,
                  "allClearOfNextWordsS>=0.12": all(l["clearBeforeNextWordS"] >= 0.12 and l["nextWordTiming"] - l["sfxTo"] >= 0.12 - 1e-9 for l in log)}}
(OUT / "chapter-sfx.json").write_text(json.dumps(rep, indent=1), encoding="utf-8")
print(json.dumps(rep["sfx"]["windows"], indent=1)); print(rep["checks"])
if not all(rep["checks"].values()): sys.exit("STOP: a check failed")

prev = None
if REV >= 4:
    p3 = EP / "review-render-3" / "audio" / "weekly-001-review-3-mix.wav"
    prev = sf.read(p3, dtype="float64", always_2d=True)[0] if p3.exists() else None
aud = []
for path_name, f in (("headphones", lambda x: x), ("phone", phone)):
    A, O, S = kweight(f(mix)), kweight(f(out)), kweight(f(sfx))
    P = kweight(f(prev)) if prev is not None else None
    for c, l in zip(chapters, log):
        w0 = c["sfx"]["from"] - 0.07
        row = {"chapter": c["n"], "listening": path_name, "speechMomentaryMaxLufs": round(mom_max(A, c["nextWord"], c["nextWord"] + 2.0), 1),
               "slamAloneLufs": round(mom(S, w0), 1), "windowFinalMixLufs": round(mom(A, w0), 1), "windowNewMixLufs": round(mom(O, w0), 1)}
        if P is not None: row["windowRender3MixLufs"] = round(mom(P, w0), 1)
        row["slamBelowSpeechLu"] = round(row["speechMomentaryMaxLufs"] - row["slamAloneLufs"], 1)
        aud.append(row)
rep["audibility"] = {"method": "BS.1770 K-weighted momentary loudness (400 ms). Phone = mono, 4th-order high-pass 300 Hz + low-pass 10 kHz (small-speaker simulation; not a substitute for listening).", "rows": aud}
(OUT / "chapter-sfx.json").write_text(json.dumps(rep, indent=1), encoding="utf-8")
for r_ in aud: print(r_)

# ---- audition files (rev 4): slam solo at true mix level, in context, and render 3 -> render 4 A/B in context
if REV >= 4:
    import subprocess
    FF = str(REEL.parent.parent / "space-shorts" / "node_modules" / "ffmpeg-static" / "ffmpeg.exe")
    AU = RDIR / "transition-sound-audition"; AU.mkdir(exist_ok=True)
    gap = np.zeros((int(0.8 * SR), 2))
    solo = np.concatenate(sum([[sfx[int(c["sfx"]["from"] * SR):int(c["sfx"]["to"] * SR)], gap] for c in chapters], []))
    ctx = lambda x, c: x[int((c["prevWordEnd"] - 1.4) * SR):int((c["nextWord"] + 1.2) * SR)]
    inctx = np.concatenate(sum([[ctx(out, c), gap] for c in chapters], []))
    files = {"01-slam-only-true-level": solo, "02-slam-only-normalised-minus6dBFS-for-character": solo * (10 ** (-6 / 20) / np.max(np.abs(solo))), "03-transitions-in-context": inctx}
    if prev is not None:
        files["04-ab-render3-then-render4-in-context"] = np.concatenate(sum([[ctx(prev, c), gap * 0.5, ctx(out, c), gap, gap] for c in chapters], []))
    for name, x in files.items():
        wv = AU / f"{name}.wav"; sf.write(wv, np.clip(x, -1, 1), SR, subtype="PCM_24")
        subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", str(wv), "-c:a", "libmp3lame", "-b:a", "256k", str(AU / f"{name}.mp3")], check=True)
    print("[audition]", ", ".join(files))
