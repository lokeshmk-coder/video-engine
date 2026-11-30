# OFFPAGE NOW 004 — final QA report

Final: `offpage/reel/out/now-004-final/offpage-now-004-ai-borrowed-money.mp4` (sha256 `81ab0e6f6fd344dd7669466c04f2bb06b139c22a0200586d78101bc582dd7693`). 2026-11-27. Not published, uploaded or committed.

| # | Check | Result |
|---|---|---|
| 1 | Resolution, fps, frames, duration | PASS: 1080x1920, 30 fps, 2025 frames, 67.5 s; H.264 yuv420p; AAC 48 kHz; the audio ends within 0.1 s of the picture |
| 2 | Black, corrupted, frozen frames | PASS: no black segments; no still holds of 2 s or more (also scanned at 2.5 s by final-qa); 23 contact sheets (every 3rd frame) in `qa/` |
| 3 | Narration transcription | PASS: speech-to-text of the final audio matches the script word for word after the narration's spelling fold. final-qa.mjs alone reports one difference, "centres" (script) vs "centers" (transcriber): a spelling, not a word |
| 4 | Numbers and facts | PASS: heard "305 billion dollars", "2026", "8%"; on screen $305 BILLION, MORE THAN, BANK OF ENGLAND | NOVEMBER 2026, 8 of 100 squares, "not all debt", the wider share drawn without a value; all match the source register (`research.md`) |
| 5 | No spoken tagline | PASS: the transcript ends "...it's a financial story." |
| 6 | Subtitles | PASS: 43 chunks, the text matches the narration, 0 overlaps, shortest 0.8 s, longest 29 characters; `offpage-now-004-ai-borrowed-money.srt` |
| 7 | Safe zones | PASS: the composition checks every text box (28 px minimum, brand 9:16 zone, action rail) and refuses to render otherwise; `iphone-final-safezones.png` |
| 8 | Loudness and true peak | -17.8 LUFS, -2.4 dBTP. verify.mjs: true peak <= -1 dBTP PASS; integrated -14 ± 0.5 LU **FAIL (expected)**: the approved rev-3 master is -17.8 LUFS |
| 9 | AAC clipping | PASS: decoded sample peak -2.4 dBFS, 0 samples at full scale |
| 10 | Separation (per spoken line) | music at least 21 dB under the voice; sound effects at least 22.4 dB; both at least 18.7 dB (brand minimum 18). Unchanged by the static +2 dB. Phone band (simulated): both at least 20.4 dB |
| 11 | Music-only ending and signature | resolution 64.6–66.0 s at -30 LUFS; OFFPAGE signature 66.0–67.5 s at -22.6 LUFS (true peak -15.7 dBTP); the music starts after the last word (64.50 s) |
| 12 | Clean end | PASS: the last 300 ms fade -22.9 / -25.8 / -29.7 / -34 / -38.3 / -50.7 dBFS (50 ms steps); the last sample is about 0; the last frame is the complete outro (`qa/f-lastframe.png`) |

Warnings: (a) loudness is 3.8 LU under the -14 brand target, by the editor's choice of linear gain only; (b) the generic BUILD section and mix.report.json describe `mix.wav` (-14, dynamic), which is not used; (c) the iPhone mock's caption text is the mock's built-in placeholder, not this episode's caption.
