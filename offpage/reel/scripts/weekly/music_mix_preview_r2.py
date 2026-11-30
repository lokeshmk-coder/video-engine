"""
OFFPAGE WEEKLY 001 - concept A REFINED PREVIEW mix (r2). Full length, preview master; NOT the final mix.

    <musical venv python> scripts/weekly/music_mix_preview_r2.py

Inputs (read-only): the FROZEN narration (verified against FROZEN.json), the r2 engine renders "bed" (no lead)
and "lead" (signature + transitions only) and "full" (used only to calibrate the lead level), plan.json.
Outputs: episodes/.../reel/music-preview-a-r2/
  a-r2-mix-preview.wav/.mp3     narration + music + paper SFX, -16 LUFS, look-ahead true-peak limited at -2 dBTP
  a-r2-music-preview.wav/.mp3   the music as composed (bed + lead, no ducking), -16 LUFS gain only
  a-r2-mix-phone-sim.mp3        the mix through a phone-speaker simulation (300 Hz - 7 kHz), for listening
  measurements.json             every setting, the limiter report and all checks
"""
import hashlib, json, subprocess, os
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

REEL = Path(__file__).resolve().parents[2]
EP = REEL.parent / "episodes" / "weekly" / "001-week-of-28-nov-2026" / "reel"
import sys
# --out <folder under episodes/.../reel> --prefix <file prefix>: same processing, different destination (final mix: --out final-mix --prefix weekly-001-final)
_arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
OUT = EP / _arg("--out", "music-preview-a-r2"); OUT.mkdir(parents=True, exist_ok=True)
PFX = _arg("--prefix", "a-r2")
FINAL = REEL / "narration" / "final" / "weekly-001-reel"
FFMPEG = os.environ["FFMPEG"]
SR = 48000
UNDER, DUCK, SEP, MERGE, RAMP, PAD = 20.0, 4.0, 4.0, 0.6, 0.12, 0.08      # as the audition (unchanged)
SIG_DUCK, SIG_SEP = 1.5, 2.0                                              # r2: the opening signature's modest exemption
SIG_OVER_BED = 0.0                                                        # r2: both signatures sit level with the bed (K-weighted); +2 dB put the opening at 17.0 dB voice-over-music, under the 18 dB house minimum
TR_FADE_FROM, TR_FADE_TO, TR_GUARD = 0.30, 0.55, 0.05                     # r2: transition notes fade before the next word
TARGET, CEIL, LOOKAHEAD, RELEASE = -16.0, -2.0, 0.005, 0.12               # r2: approved -16 LUFS; true-peak ceiling -2 dBTP

sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
frozen = json.loads((FINAL / "FROZEN.json").read_text(encoding="utf-8"))
for f, h in frozen["files"].items():
    assert sha(FINAL / f) == h, f"frozen file changed: {f}"
timing = json.loads((FINAL / "timing.json").read_text(encoding="utf-8"))
plan = json.loads((EP / "music-audition" / "a-r2" / "plan.json").read_text(encoding="utf-8"))
assert plan["narration"]["sha256"] == timing["sha256"]

def load(p):
    x, sr = sf.read(str(p), always_2d=True, dtype="float64"); assert sr == SR
    return x if x.shape[1] == 2 else np.repeat(x, 2, axis=1)
src = lambda k: REEL / plan["renders"][k]["wav"].replace("reel/", "", 1)
END = plan["end"]; N = int(round(END * SR))
pad = lambda x: np.vstack([x, np.zeros((max(0, N - len(x)), 2))])[:N]
voice, bed, lead, full = (pad(load(p)) for p in (FINAL / "narration.wav", src("bed"), src("lead"), src("full")))

# lead level calibrated to the composition by ENERGY over the event windows: how loud the lead sits inside the
# engine's full render (full - bed) against the lead-only render. (A least-squares fit was tried first and
# underestimated it by ~21 dB: the lead-only render is not sample-identical to its part of the full render.)
_ev = np.zeros(N, bool)
for _e in plan["events"]: _ev[int(_e["at"] * SR):int((_e["at"] + 0.8) * SR)] = True
lead_rel = float(np.sqrt(np.mean((full - bed)[_ev] ** 2) / np.mean(lead[_ev] ** 2)))
resid_db = float("nan")

def kweight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)
def lufs_of(x, mask=None):
    y = kweight(x); y = y[mask] if mask is not None else y
    return -0.691 + 10 * np.log10(max(np.mean(np.sum(y ** 2, axis=1)), 1e-12))

words = [(w["start"], w["end"], w["w"]) for l in timing["lines"] for w in l["words"]]
spans = []
for s, e, _ in words:
    s, e = s - PAD, e + PAD
    if spans and s - spans[-1][1] < MERGE: spans[-1][1] = max(spans[-1][1], e)
    else: spans.append([s, e])
speech = np.zeros(N, bool)
for s, e in spans: speech[int(max(0, s) * SR):int(min(END, e) * SR)] = True
k = int(RAMP * SR); ctl = np.convolve(speech.astype(float), np.ones(k) / k, mode="same")

# signature window (the opening three notes): the lead's exemption applies here
sig = [e for e in plan["events"] if e["label"].startswith("signature")]
sig_mask = np.zeros(N, bool); sig_mask[int(max(0, sig[0]["at"] - 0.1) * SR):int((sig[-1]["at"] + 1.2) * SR)] = True
sig_ctl = np.convolve(sig_mask.astype(float), np.ones(k) / k, mode="same")

def peq(x, f, g, q):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(b, a, x, axis=0)
def separate(x, ctl_, depth):  # cross-fade between x and x with a -depth dB cut at 2.8 kHz
    return x + (peq(x, 2800, -depth, 0.9) - x) * ctl_[:, None]

# bed: as the audition (duck + speech-band cut during speech), static gain UNDER dB below the voice
bed_m = separate(bed, ctl, SEP) * (10 ** (-DUCK * ctl / 20))[:, None]
# lead: same treatment, except the signature window (modest exemption) and the transition fades
lead_duck = DUCK * ctl * (1 - sig_ctl) + SIG_DUCK * ctl * sig_ctl
lead_m = separate(lead, ctl * (1 - sig_ctl), SEP) * (1 - sig_ctl[:, None]) + separate(lead, ctl * sig_ctl, SIG_SEP) * sig_ctl[:, None]
lead_m = lead_m * (10 ** (-lead_duck / 20))[:, None]
tr_log = []
gate = np.ones(N)
starts = sorted(s for s, _, _ in words)
for e in plan["events"]:
    if not e["label"].startswith("transition"): continue
    nxt = next(s for s in starts if s > e["at"])
    a, b = e["at"] + TR_FADE_FROM, min(e["at"] + TR_FADE_TO, nxt - TR_GUARD)
    ia, ib = int(a * SR), int(b * SR); n2 = int((nxt + 3.0) * SR)
    gate[ia:ib] = np.minimum(gate[ia:ib], np.linspace(1, 0, ib - ia)); gate[ib:min(N, n2)] = 0
    tr_log.append({"event": e["label"], "note": e["at"], "fadeFrom": round(a, 3), "silentFrom": round(b, 3), "nextWord": round(nxt, 3), "silentBeforeNextWordS": round(nxt - b, 3)})
# the gate must not cut the closing signature (after the last word) or the opening signature
lead_m = lead_m * gate[:, None]
v_sp, b_sp = lufs_of(voice, speech), lufs_of(bed_m, speech)
static = (v_sp - UNDER) - b_sp
bed_m *= 10 ** (static / 20); lead_m *= 10 ** (static / 20) * lead_rel
# signature exemption: in the opening (three notes) and closing (three notes) windows, lift the lead so it sits
# SIG_OVER_BED dB above the bed there; transitions keep the engine's balance
sig_boost = {}
for name, evs in (("opening", [e for e in plan["events"] if e["label"].startswith("signature")]), ("closing", [e for e in plan["events"] if e["label"].startswith("closing signature")])):
    w = np.zeros(N, bool); w[int(evs[0]["at"] * SR):int(min(END, evs[-1]["at"] + 0.8) * SR)] = True
    lift = (lufs_of(bed_m, w) + SIG_OVER_BED) - lufs_of(lead_m, w)
    sm = np.convolve(w.astype(float), np.ones(k) / k, mode="same")
    lead_m *= (10 ** (lift * sm / 20))[:, None]; sig_boost[name] = round(float(lift), 1)

# section automation: George's short opening and closing lines are quieter than his narration average, so the
# bed (set against that average) sits closer to him there. Trim the music only in sections that fall under
# MIN_SECTION dB voice-over-music during speech, by the shortfall, with 0.3 s ramps.
MIN_SECTION = 18.5
section_trim = {}
trim = np.zeros(N)
for s_ in plan["sections"]:
    a, b = int(s_["from"] * SR), int(min(END, s_["to"]) * SR); sp = speech[a:b]
    if sp.sum() < SR: continue
    vom = lufs_of(voice[a:b], sp) - lufs_of((bed_m + lead_m)[a:b], sp)
    if vom < MIN_SECTION:
        trim[a:b] = MIN_SECTION - vom; section_trim[s_["type"]] = round(float(MIN_SECTION - vom), 2)
r_ = int(0.3 * SR); trim = np.convolve(trim, np.ones(r_) / r_, mode="same")
# the closing signature (after the last word) is not trimmed: the trim stops before it
trim[int(plan["hit"] * SR):] = 0
tg = (10 ** (-trim / 20))[:, None]; bed_m *= tg; lead_m *= tg

# paper SFX: synthesised exactly as in the audition (filtered noise + crackle; one low thump)
def env(n, attack, decay):
    t = np.arange(n) / SR; return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)
def paper(dur, lo, hi, decay, seed):
    r = np.random.default_rng(seed); n = int(dur * SR); x = r.standard_normal(n)
    x = signal.sosfilt(signal.butter(4, [lo, hi], btype="bandpass", fs=SR, output="sos"), x)
    cr = (r.random(n) < 0.004) * r.standard_normal(n) * 3
    x = (x + signal.sosfilt(signal.butter(2, [2000, 7000], btype="bandpass", fs=SR, output="sos"), cr)) * env(n, 0.004, decay)
    x /= np.max(np.abs(x)) + 1e-9; return np.stack([x * 0.95, x], axis=1)
def thump():
    n = int(0.45 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * (58 * t - 8 * t * t)) * env(n, 0.006, 0.12); return np.stack([x, x], axis=1)
sfx = np.zeros((N, 2)); SFX = []
def put(clip, t, db_, what):
    i = int(t * SR); j = min(N, i + len(clip)); sfx[i:j] += clip[: j - i] * 10 ** (db_ / 20); SFX.append({"t": round(t, 3), "what": what})
put(thump(), 0.02, -4, "opening: soft low thump (58 Hz glide)"); put(paper(0.16, 1500, 6500, 0.05, 11), 0.03, -8, "opening: paper tick")
for i, e in enumerate(x for x in plan["events"] if x["label"].startswith("transition")):
    put(paper(0.28, 1200, 5500, 0.09, 20 + i), e["at"] - 0.04, -10, f"paper slide ({e['label']})")
put(paper(0.16, 1500, 6500, 0.05, 99), plan["hit"] - 0.02, -10, "paper tick with the closing signature")
sfx *= 10 ** ((v_sp - 18 - (-0.691 + 20 * np.log10(np.max(np.abs(sfx)) + 1e-12))) / 20)

FADE = 0.4
fade = np.ones(N); fs_ = N - int(FADE * SR); fade[fs_:] = np.linspace(1, 0, N - fs_)
music = (bed_m + lead_m + sfx) * fade[:, None]; mix = voice * fade[:, None] + music

# ---------------------------------------------------------------- mastering: gain to -16 LUFS + look-ahead true-peak limiter
def ffm(x):
    p = OUT / "_m.wav"; sf.write(str(p), x, SR, subtype="FLOAT")
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; p.unlink()
    t = r[r.rfind("Summary:"):]; g = lambda key: float(t.split(key)[1].split()[0])
    return {"integratedLufs": g("I:"), "lra": g("LRA:"), "truePeakDbtp": g("Peak:")}
def true_peak_env(x):  # 4x oversampled absolute peak per sample (max over channels)
    up = signal.resample_poly(x, 4, 1, axis=0); return np.abs(up).max(axis=1).reshape(-1, 4).max(axis=1)[: len(x)]
def limiter(x, ceiling_db):
    c = 10 ** (ceiling_db / 20); tp = true_peak_env(x)
    need = np.minimum(1.0, c / np.maximum(tp, 1e-12))               # gain needed per sample
    la = int(LOOKAHEAD * SR)
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, size=2 * la + 1, mode="nearest")    # look-ahead: reach the gain before the peak
    # smooth: instant attack via the look-ahead window, exponential release
    rel = np.exp(-1 / (RELEASE * SR)); out = np.empty_like(g); cur = 1.0
    for i, v in enumerate(g):
        cur = v if v < cur else v + (cur - v) * rel; out[i] = cur
    out = minimum_filter1d(out, size=la, mode="nearest")
    gr = -20 * np.log10(out)
    return x * out[:, None], gr
pre = ffm(mix); gain = TARGET - pre["integratedLufs"]; y = mix * 10 ** (gain / 20)
for _ in range(3):                                                  # limiting lowers loudness slightly: re-trim and re-limit
    lim, gr = limiter(y, CEIL - 0.3)                                 # 0.3 dB safety under the ceiling for inter-sample overs
    m = ffm(lim)
    if abs(m["integratedLufs"] - TARGET) < 0.05: break
    y *= 10 ** ((TARGET - m["integratedLufs"]) / 20); gain += TARGET - m["integratedLufs"]
assert m["truePeakDbtp"] <= CEIL + 0.05, m
limrep = {"target": TARGET, "ceilingDbtp": CEIL, "detectorCeilingDbtp": CEIL - 0.3, "lookaheadMs": LOOKAHEAD * 1000, "releaseMs": RELEASE * 1000, "detection": "4x oversampled true peak",
          "gainBeforeLimiterDb": round(gain, 2), "maxGainReductionDb": round(float(gr.max()), 2), "meanGainReductionWhileLimitingDb": round(float(gr[gr > 0.05].mean()) if (gr > 0.05).any() else 0, 2),
          "timeLimitingPct": round(100 * float((gr > 0.05).mean()), 2), "timeOver1dBPct": round(100 * float((gr > 1).mean()), 2), "timeOver2dBPct": round(100 * float((gr > 2).mean()), 3),
          "limitingEvents": int(np.sum(np.diff((gr > 0.05).astype(int)) == 1)), "result": m}
sf.write(str(OUT / f"{PFX}-mix.wav" if PFX != "a-r2" else OUT / "a-r2-mix-preview.wav"), lim, SR, subtype="PCM_24")
# standalone music preview: the music AS COMPOSED (no ducking or speech-band cuts), with the r2 refinements that
# belong to the composition (signature balance, shortened transitions, SFX); gain only, capped at the ceiling
lead_c = lead * 10 ** (static / 20) * lead_rel * gate[:, None]
for name, lift in sig_boost.items():
    evs = [e for e in plan["events"] if e["label"].startswith("signature" if name == "opening" else "closing signature")]
    w = np.zeros(N, bool); w[int(evs[0]["at"] * SR):int(min(END, evs[-1]["at"] + 0.8) * SR)] = True
    sm = np.convolve(w.astype(float), np.ones(k) / k, mode="same"); lead_c *= (10 ** (lift * sm / 20))[:, None]
music_c = (bed * 10 ** (static / 20) + lead_c + sfx) * fade[:, None]
m0 = ffm(music_c); g_m = min(TARGET - m0["integratedLufs"], (CEIL - 0.1) - m0["truePeakDbtp"])
mus = music_c * 10 ** (g_m / 20)
musm = ffm(mus); musm["gainCappedByTruePeak"] = bool(g_m < TARGET - m0["integratedLufs"]); assert musm["truePeakDbtp"] <= CEIL, musm
sf.write(str(OUT / f"{PFX}-music.wav" if PFX != "a-r2" else OUT / "a-r2-music-preview.wav"), mus, SR, subtype="PCM_24")

# ---------------------------------------------------------------- checks
def bp(x, lo, hi): return signal.sosfilt(signal.butter(4, [lo, hi], btype="bandpass", fs=SR, output="sos"), x, axis=0)
def phone(x): return signal.sosfilt(signal.butter(4, 7000, "lowpass", fs=SR, output="sos"), signal.sosfilt(signal.butter(4, 300, "highpass", fs=SR, output="sos"), x, axis=0), axis=0)
db = lambda x: 10 * np.log10(np.mean(x ** 2) + 1e-20)
g_master = 10 ** (gain / 20)
V, M = voice * g_master, music * g_master
gaps = ~speech; gaps[: int(0.5 * SR)] = False; gaps[int((timing["lines"][-1]["end"]) * SR):] = False
sections = {}
for s in plan["sections"]:
    a, b = int(s["from"] * SR), int(min(END, s["to"]) * SR); sp = speech[a:b]
    if sp.sum() < SR: continue
    sections[s["type"]] = {"voiceOverMusicDuringSpeechDb_K": round(lufs_of(V[a:b], sp) - lufs_of(M[a:b], sp), 1), "musicDuringSpeechLufs": round(lufs_of(M[a:b], sp), 1)}
checks = {
    "voiceOverMusicDuringSpeechDb_K": round(lufs_of(V, speech) - lufs_of(M, speech), 1),
    "speechBand1to4kHzVoiceOverMusicDb": round(db(bp(V, 1000, 4000)[speech]) - db(bp(M, 1000, 4000)[speech]), 1),
    "phoneSimVoiceOverMusicDuringSpeechDb": round(db(phone(V)[speech]) - db(phone(M)[speech]), 1),
    "musicInPausesFullBandDbFS": round(db(M[gaps]), 1), "musicInPausesPhoneSimDbFS": round(db(phone(M)[gaps]), 1),
    "musicPhoneLossInPausesDb": round(db(M[gaps]) - db(phone(M)[gaps]), 1),
    "mixMonoSumChangeDb": round(lufs_of(np.repeat(lim.mean(axis=1, keepdims=True), 2, axis=1)) - lufs_of(lim), 2),
    "musicStereoCorrelation": round(float(np.corrcoef(M[:, 0], M[:, 1])[0, 1]), 3),
    "bySection": sections,
}
# signature prominence: lead vs bed loudness during the three opening notes (r2 vs a plain duck)
sw = np.zeros(N, bool); sw[int(sig[0]["at"] * SR):int((sig[-1]["at"] + 0.8) * SR)] = True
checks["openingSignatureOverBedDb_K"] = round(lufs_of(lead_m, sw) - lufs_of(bed_m, sw), 1)
checks["openingSignatureUnderVoiceDb_K"] = round(lufs_of(voice, sw & speech) - lufs_of(lead_m, sw & speech), 1)
cw = np.zeros(N, bool); ce = [e for e in plan["events"] if e["label"].startswith("closing signature")]; cw[int(ce[0]["at"] * SR):int(min(END, ce[-1]["at"] + 0.8) * SR)] = True
checks["closingSignatureOverBedDb_K"] = round(lufs_of(lead_m, cw) - lufs_of(bed_m, cw), 1)
checks["closingSignatureVsVoiceSpeechLoudnessDb_K"] = round(lufs_of(lead_m, cw) - v_sp, 1)
sf.write(str(OUT / "_phone.wav"), phone(lim), SR, subtype="PCM_24")
for name in ((f"{PFX}-mix", f"{PFX}-music") if PFX != "a-r2" else ("a-r2-mix-preview", "a-r2-music-preview")):
    subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", str(OUT / f"{name}.wav"), "-codec:a", "libmp3lame", "-b:a", "192k", str(OUT / f"{name}.mp3")], check=True)
subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", str(OUT / "_phone.wav"), "-codec:a", "libmp3lame", "-b:a", "192k", str(OUT / (f"{PFX}-phone-speaker-audition.mp3" if PFX != "a-r2" else "a-r2-mix-phone-sim.mp3"))], check=True)

out = {"preview": "concept A r2 (refined preview, not final)", "durationS": END, "frozenNarrationSha256": timing["sha256"],
       "renders": {k: plan["renders"][k]["sha256"] for k in ("full", "bed", "lead")},
       "settings": {"bedUnderVoiceDuringSpeechDb": UNDER, "duckDb": DUCK, "speechBandCutDb": SEP, "signatureDuckDb": SIG_DUCK, "signatureSpeechBandCutDb": SIG_SEP,
                    "transitionFade": {"fromS": TR_FADE_FROM, "toS": TR_FADE_TO, "guardBeforeNextWordS": TR_GUARD}, "endFadeS": FADE,
                    "leadRelativeToBed": round(float(lead_rel), 4), "leadCalibration": "energy over event windows", "signatureOverBedDb": SIG_OVER_BED, "signatureLiftAppliedDb": sig_boost, "sectionMinimumVoiceOverMusicDb": MIN_SECTION, "sectionTrimDb": section_trim, "bedStaticGainDb": round(float(static), 2),
                    "voiceProcessing": "none except the master gain and the look-ahead true-peak limiter on the full mix"},
       "transitions": tr_log, "sfx": SFX, "limiter": limrep, "musicPreview": musm, "checks": checks}
(OUT / "measurements.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
print(json.dumps({k: out[k] for k in ("limiter", "musicPreview", "checks", "transitions")}, indent=1))
