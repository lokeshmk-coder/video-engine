"""
OFFPAGE WEEKLY 001 - final master ceiling trim (gain only).

The final mix (byte-identical to the approved r2 preview) measured -2.2871 dBTP at 8x oversampling, 0.013 dB
over the editor's -2.3 dBTP ceiling. This applies one static gain of TRIM dB (no dynamics processing), writes
the final WAV (24-bit, 48 kHz), regenerates the MP3 and the phone-speaker audition from it, and keeps the
untrimmed render as weekly-001-final-mix.pre-trim.wav for the record.
    FFMPEG=<path> <musical venv python> scripts/weekly/final_mix_trim.py
"""
import os, subprocess, shutil
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

TRIM = -0.02
REEL = Path(__file__).resolve().parents[2]
F = REEL.parent / "episodes" / "weekly" / "001-week-of-28-nov-2026" / "reel" / "final-mix"
FF = os.environ["FFMPEG"]
src, pre = F / "weekly-001-final-mix.wav", F / "weekly-001-final-mix.pre-trim.wav"
if not pre.exists():
    shutil.copyfile(src, pre)
x, sr = sf.read(str(pre), always_2d=True, dtype="float64")
y = x * 10 ** (TRIM / 20)
sf.write(str(src), y, sr, subtype="PCM_24")
mp3 = lambda i, o: subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", str(i), "-codec:a", "libmp3lame", "-b:a", "192k", str(o)], check=True)
mp3(src, F / "weekly-001-final-mix.mp3")
ph = signal.sosfilt(signal.butter(4, 7000, "lowpass", fs=sr, output="sos"), signal.sosfilt(signal.butter(4, 300, "highpass", fs=sr, output="sos"), y, axis=0), axis=0)
tmp = F / "_phone.wav"; sf.write(str(tmp), ph, sr, subtype="PCM_24")
mp3(tmp, F / "weekly-001-final-phone-speaker-audition.mp3")
print(f"trimmed {TRIM} dB -> {src.name}; mp3 + phone audition regenerated; _phone.wav kept for the STT check")
