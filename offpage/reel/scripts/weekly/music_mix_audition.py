"""
OFFPAGE WEEKLY 001 - music AUDITION mix (excerpts only; not the final mix).

    <musical venv python> scripts/weekly/music_mix_audition.py <concept a|b>

Inputs (read-only): the FROZEN narration (checksum verified against FROZEN.json), the concept's engine
render and plan (scripts/weekly/music-audition.mjs). Outputs to episodes/.../reel/music-audition/<c>/:
  <c>-music-open.wav / -close.wav   standalone music excerpts (no ducking), -16 LUFS gain-only
  <c>-mix-open.wav  / -close.wav    narration + bed + paper SFX excerpts, -16 LUFS gain-only
  <c>-preview.mp3                    opening + 1 s + closing, for quick listening
  measurements.json                  every setting and measurement
Processing:
  voice  : untouched except one overall gain (no EQ, no compression, no limiting)
  bed    : static gain so that, during speech, the bed sits UNDER dB below the voice (K-weighted);
           automation: -DUCK dB under each word span (spans merged across gaps < MERGE s, RAMP s ramps);
           frequency separation: a -SEP dB peaking cut at 2.8 kHz (Q 0.9) cross-faded in only during speech
  sfx    : synthesised paper (filtered noise) + one soft low thump on the opening; no samples
  output : gain only to -21 LUFS for listening, never above -2 dBTP (the final mastering target is proposed in the report)
"""
import hashlib, json, subprocess, sys, os
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

C = sys.argv[1].lower()
REEL = Path(__file__).resolve().parents[2]
EP = REEL.parent / "episodes" / "weekly" / "001-week-of-28-nov-2026" / "reel"
OUT = EP / "music-audition" / C
FINAL = REEL / "narration" / "final" / "weekly-001-reel"
FFMPEG = os.environ["FFMPEG"]
SR = 48000
UNDER, DUCK, SEP, MERGE, RAMP, PAD = 20.0, 4.0, 4.0, 0.6, 0.12, 0.08
LISTEN_LUFS = -21.0   # gain-only listening level: the highest common level at which no excerpt exceeds -2 dBTP (see headroom)

sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
frozen = json.loads((FINAL / "FROZEN.json").read_text(encoding="utf-8"))
for f, h in frozen["files"].items():
    assert sha(FINAL / f) == h, f"frozen file changed: {f}"
timing = json.loads((FINAL / "timing.json").read_text(encoding="utf-8"))
plan = json.loads((OUT / "plan.json").read_text(encoding="utf-8"))
assert plan["narration"]["sha256"] == timing["sha256"]

def load(p):
    x, sr = sf.read(str(p), always_2d=True, dtype="float64")
    assert sr == SR, f"{p}: {sr} Hz"
    return x if x.shape[1] == 2 else np.repeat(x, 2, axis=1)

voice = load(FINAL / "narration.wav")
music = load(REEL / plan["renders"]["full"]["wav"].replace("reel/", "", 1))
N = int(round(plan["end"] * SR)) + SR  # reel end + 1 s of air for the fade
pad = lambda x: np.vstack([x, np.zeros((max(0, N - len(x)), 2))])[:N]
voice, music = pad(voice), pad(music)

# ---------------------------------------------------------------- K-weighted loudness (ITU-R BS.1770)
def kweight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)
def lufs_of(x, mask=None):
    y = kweight(x)
    if mask is not None:
        y = y[mask]
    p = np.mean(np.sum(y ** 2, axis=1) / 1.0)
    return -0.691 + 10 * np.log10(max(p, 1e-12))

# ---------------------------------------------------------------- speech spans from the frozen word timestamps
words = [(w["start"], w["end"]) for l in timing["lines"] for w in l["words"]]
spans = []
for s, e in words:
    s, e = s - PAD, e + PAD
    if spans and s - spans[-1][1] < MERGE:
        spans[-1][1] = max(spans[-1][1], e)
    else:
        spans.append([s, e])
speech = np.zeros(N, dtype=bool)
for s, e in spans:
    speech[int(max(0, s) * SR):int(min(N / SR, e) * SR)] = True
# smooth 0..1 "speech" control with RAMP-second ramps
k = int(RAMP * SR)
ctl = np.convolve(speech.astype(float), np.ones(k) / k, mode="same")

# ---------------------------------------------------------------- the bed: static gain, ducking, frequency separation
b, a = signal.iirpeak(2800, 0.9, fs=SR)  # band for the cut: build a peaking EQ (-SEP dB) from a bandpass
band = signal.lfilter(b, a, music, axis=0)
g_sep = 10 ** (-SEP / 20) - 1.0          # y = x + (g-1)*band -> -SEP dB at 2.8 kHz
bed = music + (g_sep * band) * ctl[:, None]
duck = 10 ** (-DUCK * ctl / 20)
bed = bed * duck[:, None]
# static gain: during speech, the bed sits UNDER dB below the voice (K-weighted, measured on speech samples)
v_sp, b_sp = lufs_of(voice, speech), lufs_of(bed, speech)
static = (v_sp - UNDER) - b_sp
bed *= 10 ** (static / 20)

# ---------------------------------------------------------------- synthesised paper SFX (no samples)
rng = np.random.default_rng(7)
def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)
def paper(dur, lo, hi, decay, level_db, seed):
    r = np.random.default_rng(seed); n = int(dur * SR)
    x = r.standard_normal(n)
    x = signal.sosfilt(signal.butter(4, [lo, hi], btype="bandpass", fs=SR, output="sos"), x)
    crackle = (r.random(n) < 0.004) * r.standard_normal(n) * 3  # fibre crackle
    x = (x + signal.sosfilt(signal.butter(2, [2000, 7000], btype="bandpass", fs=SR, output="sos"), crackle)) * env(n, 0.004, decay)
    x /= np.max(np.abs(x)) + 1e-9
    return np.stack([x * 10 ** (level_db / 20) * 0.95, x * 10 ** (level_db / 20)], axis=1)
def thump(level_db):
    n = int(0.45 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (58 * t - 8 * t * t)) * env(n, 0.006, 0.12)
    return np.stack([x, x], axis=1) * 10 ** (level_db / 20)
sfx = np.zeros((N, 2))
def put(clip, t):
    i = int(t * SR); j = min(N, i + len(clip)); sfx[i:j] += clip[: j - i]
SFX_LOG = []
put(thump(-30), 0.02); put(paper(0.16, 1500, 6500, 0.05, -34, 11), 0.03); SFX_LOG.append({"t": 0.02, "what": "opening: soft low thump (58 Hz glide, 0.45 s) + paper tick"})
for e in plan["events"]:
    if e["label"].startswith("transition"):
        put(paper(0.28, 1200, 5500, 0.09, -36, 20 + len(SFX_LOG)), e["at"] - 0.04)
        SFX_LOG.append({"t": e["at"] - 0.04, "what": f"paper slide ({e['label']})"})
put(paper(0.16, 1500, 6500, 0.05, -36, 99), plan["hit"] - 0.02); SFX_LOG.append({"t": plan["hit"] - 0.02, "what": "paper tick with the closing signature"})
# SFX sit relative to the voice: scale so the loudest SFX peak is >= 18 dB below the voice's speech loudness
sfx *= 10 ** ((v_sp - 18 - (-0.691 + 20 * np.log10(np.max(np.abs(sfx)) + 1e-12))) / 20) if np.max(np.abs(sfx)) > 0 else 1

mix = voice + bed + sfx
# end: fade over the last 0.6 s of the reel
fe = int(plan["end"] * SR); fs_ = fe - int(0.6 * SR)
fade = np.ones(N); fade[fs_:fe] = np.linspace(1, 0, fe - fs_); fade[fe:] = 0
mix *= fade[:, None]; bed_only = bed * fade[:, None]; music_only = music * fade[:, None]

# ---------------------------------------------------------------- excerpts, gain-only to the listening level
def ffmeasure(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = r[r.rfind("Summary:"):]
    g = lambda key: float(tail.split(key)[1].split()[0])
    return {"integratedLufs": g("I:"), "lra": g("LRA:"), "truePeakDbtp": g("Peak:")}
def write(name, x):
    p = OUT / name; sf.write(str(p), np.clip(x, -1, 1), SR, subtype="PCM_24"); return p
results = {}
cut = lambda x, w: x[int(w[0] * SR):int(min(N / SR, w[1] + (0.4 if w is plan["excerpts"]["close"] else 0)) * SR)]
for wname, w in plan["excerpts"].items():
    for kind, sig in (("mix", mix), ("music", music_only)):
        seg = cut(sig, w)
        tmp = write(f"_{kind}-{wname}.wav", seg)
        m = ffmeasure(tmp); gain = LISTEN_LUFS - m["integratedLufs"]
        p = write(f"{C}-{kind}-{wname}.wav", seg * 10 ** (gain / 20)); tmp.unlink()
        r = {"window": w, "gainAppliedDb": round(gain, 2), **ffmeasure(p)}
        assert r["truePeakDbtp"] <= -2.0, f"{kind}-{wname}: true peak {r['truePeakDbtp']} dBTP at the listening level"
        # mastering headroom: true-peak reduction needed to reach a target with a -2 dBTP ceiling
        plr = r["truePeakDbtp"] - r["integratedLufs"]
        r["peakToLoudnessDb"] = round(plr, 1)
        r["limitingNeededFor_-14LUFS_dB"] = round(max(0, (-14 + plr) - (-2)), 1)
        r["limitingNeededFor_-16LUFS_dB"] = round(max(0, (-16 + plr) - (-2)), 1)
        results[f"{kind}-{wname}"] = r

# ---------------------------------------------------------------- intelligibility and compatibility (on the mix, during speech)
def db(x): return 10 * np.log10(np.mean(x ** 2) + 1e-20)
def bandpass(x, lo, hi): return signal.sosfilt(signal.butter(4, [lo, hi], btype="bandpass", fs=SR, output="sos"), x, axis=0)
def phone(x): return signal.sosfilt(signal.butter(4, 7000, btype="lowpass", fs=SR, output="sos"), signal.sosfilt(signal.butter(4, 300, btype="highpass", fs=SR, output="sos"), x, axis=0), axis=0)
meas = {}
for wname, w in plan["excerpts"].items():
    i, j = int(w[0] * SR), int(min(N / SR, w[1]) * SR); sp = speech[i:j]
    V, B = voice[i:j], (bed_only + sfx)[i:j]
    if sp.sum() == 0: continue
    vb = lufs_of(V, sp) - lufs_of(B, sp)
    band_v, band_b = bandpass(V, 1000, 4000)[sp], bandpass(B, 1000, 4000)[sp]
    ph_v, ph_b = phone(V)[sp], phone(B)[sp]
    Bm = B.mean(axis=1, keepdims=True)
    corr = float(np.corrcoef(B[:, 0], B[:, 1])[0, 1]) if B.std() > 0 else 1.0
    stereo_l, mono_l = lufs_of(B), lufs_of(np.repeat(Bm, 2, axis=1))
    mix_seg = (V + B); mixm = mix_seg.mean(axis=1, keepdims=True)
    meas[wname] = {
        "voiceOverBedDuringSpeechDb_K": round(vb, 1),
        "speechBand1to4kHzVoiceOverBedDb": round(db(band_v) - db(band_b), 1),
        "phoneSpeakerSim300to7kHzVoiceOverBedDb": round(db(ph_v) - db(ph_b), 1),
        "bedStereoCorrelation": round(corr, 3),
        "bedMonoSumChangeDb": round(mono_l - stereo_l, 2),
        "mixMonoSumChangeDb": round(lufs_of(np.repeat(mixm, 2, axis=1)) - lufs_of(mix_seg), 2),
        "speechSeconds": round(sp.sum() / SR, 1),
    }
    # phone-speaker version of the mix excerpt for the STT check
    write(f"_{C}-phone-{wname}.wav", phone(mix[i:j]))

# ---------------------------------------------------------------- quick-listen preview
pre = [OUT / f"{C}-mix-open.wav", OUT / f"{C}-mix-close.wav"]
sil = OUT / "_sil.wav"; sf.write(str(sil), np.zeros((SR, 2)), SR, subtype="PCM_24")
lst = OUT / "_list.txt"; lst.write_text("\n".join(f"file '{p.as_posix()}'" for p in [pre[0], sil, pre[1]]))
subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-codec:a", "libmp3lame", "-b:a", "192k", str(OUT / f"{C}-preview.mp3")], check=True)
sil.unlink(); lst.unlink()

out = {"concept": plan["concept"], "title": plan["title"], "frozenNarrationSha256": timing["sha256"], "musicRenderSha256": plan["renders"]["full"]["sha256"],
       "settings": {"bedUnderVoiceDuringSpeechDb": UNDER, "duckDb": DUCK, "speechBandCutDb": SEP, "speechBandCutHz": 2800, "speechBandCutQ": 0.9, "mergeGapS": MERGE, "rampS": RAMP, "wordPadS": PAD,
                    "bedStaticGainDb": round(static, 2), "listeningLevelLufs": LISTEN_LUFS, "voiceProcessing": "none (one overall gain per excerpt; no EQ, compression or limiting)", "sfxLevel": "loudest SFX peak 18 dB below the voice's speech loudness"},
       "sfx": SFX_LOG, "levels": results, "intelligibility": meas}
(OUT / "measurements.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
print(json.dumps({"levels": results, "intelligibility": meas}, indent=1))
