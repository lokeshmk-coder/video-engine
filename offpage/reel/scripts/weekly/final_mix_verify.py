"""
OFFPAGE WEEKLY 001 - final mix verification (no processing; reads only).

    <musical venv python> scripts/weekly/final_mix_verify.py

High-precision true peak (8x oversampled, 4 decimals) of the final mix, checked against the editor's
-2.3 dBTP ceiling; byte-identity of the final WAV with the approved r2 preview; checksums of every
deliverable; writes final-mix/verification.json.
"""
import hashlib, json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

REEL = Path(__file__).resolve().parents[2]
EP = REEL.parent / "episodes" / "weekly" / "001-week-of-28-nov-2026" / "reel"
F = EP / "final-mix"
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()

def true_peak(path, os_=8):
    x, sr = sf.read(str(path), always_2d=True, dtype="float64")
    up = signal.resample_poly(x, os_, 1, axis=0)
    return 20 * np.log10(np.max(np.abs(up))), 20 * np.log10(np.max(np.abs(x))), len(x) / sr

out = {"files": {}, "truePeak": {}}
for f in sorted(F.iterdir()):
    if f.is_file() and not f.name.startswith("_") and f.name != "verification.json":
        out["files"][f.name] = sha(f)
for name in ("weekly-001-final-mix.wav", "weekly-001-final-music.wav"):
    tp, sp, dur = true_peak(F / name)
    out["truePeak"][name] = {"truePeakDbtp_8x": round(tp, 4), "samplePeakDbfs": round(sp, 4), "durationS": round(dur, 4)}
out["ceilingDbtp"] = -2.3
out["mixAtOrUnderCeiling"] = bool(out["truePeak"]["weekly-001-final-mix.wav"]["truePeakDbtp_8x"] <= -2.3 + 1e-9)
prev = EP / "music-preview-a-r2"
out["identicalToApprovedPreview"] = {
    "mixWavBeforeCeilingTrim": sha(F / "weekly-001-final-mix.pre-trim.wav") == sha(prev / "a-r2-mix-preview.wav"),
    "musicWav": sha(F / "weekly-001-final-music.wav") == sha(prev / "a-r2-music-preview.wav"),
}
(F / "verification.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
print(json.dumps(out, indent=1))
