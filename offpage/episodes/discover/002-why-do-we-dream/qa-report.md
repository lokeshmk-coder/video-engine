# OFFPAGE DISCOVER 002: QA report

Final render for editorial review, 20 Nov 2026. **Not published, uploaded, committed or pushed.**
File: `offpage/reel/out/discover-002/final/offpage-discover-002-why-do-we-dream.mp4` (sha256 `5a142b0517759ca1594eb0f3bbc19eacab0b3125e3c52415c57dc8ba0e8aac0a`).

| Check | Result |
|---|---|
| Format | PASS: 1080x1920, 9:16, 30 fps, 1800 frames, 60.0 s, H.264 yuv420p, AAC 48 kHz |
| Runtime | Set by the narration: speech 0.30–57.72 s, logo hit 58.5 s, outro 1.5 s |
| Script | Draft 02, 135 words. Narration lines joined with blank lines are byte-identical to `script.draft02.txt`. Draft 01 unchanged (sha256 `5778db2c…`) |
| Narration vs script | PASS: every line matched word for word by speech-to-text on the first take (11/11). STT of the final MP4's audio also matches word for word. Its only extra tag is "[gentle music]", which is the outro |
| No spoken sign-off | PASS: the wordmark and tagline appear only in the music-only outro |
| Subtitles vs narration | PASS: 36 chunks, joined text = script, shortest 0.84 s (rule ≥ 0.8 s), longest 30 characters (rule ≤ 30), 0 overlaps, all inside the safe column. Built from the narration's word timestamps; the same chunks are burned in and in the `.srt` |
| Mobile readability | PASS: the layout check (safe zone x 40–1040, y 130–1498; nothing under the action rail; no text under 28 px) ran on every scene and passes. Checked on the iPhone mock with safe-zone guides (`iphone-final-safezones.png`) |
| Hook | PASS: "WHY DO WE DREAM?" and the sleeper are on screen at frame 0, with no logo intro |
| Loudness | **-19.4 LUFS integrated, true peak -4.5 dBTP** (sample peak -4.5 dBFS). This is the narration's own level, unprocessed. See open issue 1 |
| Music under narration | PASS: none. Master minus narration before the hit = 0 exactly. Narration samples are identical in the master. Encoded-vs-narration residual -44.7 dB (AAC noise only) |
| Outro | Pulse render's own outro segment, 58.5–60 s, level-matched (-7.3 dB), fade in 0.25 s, fade out 0.8 s; -20.2 LUFS over the segment |
| Clipped speech | PASS: every line's first and last 40 ms are near silence (-47 to -93 dBFS), so no word is cut. No sample above -4.5 dBFS |
| Silence | All 12 silences of 0.4 s or more are planned: the 10 pauses between lines (0.5–0.8 s), the 0.78 s from the last word to the logo hit (the paper tear), and one 1.17 s pause inside L6 between "processing." and "One possibility". That last one is Alistair's own sentence pause in the take that passed STT. The verify rule "no silence ≥ 0.4 s" fails **by design**, as on DISCOVER 001 and NOW 002 |
| Black frames | PASS: none |
| Frozen frames (≥ 2.5 s) | PASS: none |
| Visual accuracy | PASS. The brain is a flat cut-paper diagram labelled "ILLUSTRATION · NOT A BRAIN SCAN"; regions are torn paper, not heat maps. "Vision" sits on the visual association areas (lower back of the brain), not the occipital pole. "Emotion" is the amygdala, drawn deep (dashed outline). "Decision-making" is dorsolateral prefrontal, hatched "less active" (Braun 1998; Maquet 1996). The sleep chart is labelled "ILLUSTRATIVE NIGHT · NOT REAL DATA" and shows dreams in REM and in non-REM (Siclari 2017; Nielsen 2000). Memory/emotion are dashed links tagged "LINKS, NOT PROOF" and "ONE POSSIBILITY". No percentages or data are shown |
| Sources on screen | Each scene with a claim names its sources (Braun, Maquet; Siclari, Nielsen; Wamsley, Tsunematsu; Tsunematsu, Picard-Deland) |
| Credits | `credits.md`: research sources, no photographs or third-party images, fonts OFL, narration ElevenLabs, original music |
| Regression | The shared change (consecutive lines with the same scene share one sheet) re-renders DISCOVER 001's and NOW 002's cover frames byte-identical |

## Fixed during QA

1. **Card labels wider than their cards** (caught by the layout check): set in Barlow Condensed 28 px, no tracking.
2. **The flying figure read as a falling stick**: redrawn with a solid torso and reaching arms, climbing at an angle.
3. **The thought bubbles were invisible** (ivory on ivory): now grey paper with an ink outline.
4. **REM leader lines crossed the label text and each other**: each label now sits beside its region with a short straight leader.

## Open issues for the editor

1. **Loudness: -19.4 LUFS against the -14 brand target.** This is the same open decision as DISCOVER 001 and NOW 002. Reaching -14 would need a limiter on the voice. A clean alternate with one static +3 dB gain is in `alt-plus3db/` (-16.4 LUFS, true peak -1.5 dBTP). It is not the final.
2. **Masthead issue line** ("002 · EXPLAINER") is in IBM Plex Mono. It is part of the shared OFFPAGE explainer chrome used by DISCOVER 001 and NOW 002. Every other piece of new type is Space Grotesk, Barlow Condensed or Inter. I left the chrome unchanged for series consistency.
3. **The 1.17 s pause inside L6** (after "emotional processing.") is the take's own pause, longer than the other sentence breaks. It reads as a deliberate beat before "One possibility". Shortening it would mean editing the frozen narration, which I did not do.
4. **Runtime is exactly 60.0 s.** Fine for YouTube Shorts and Instagram Reels; worth knowing if a platform treats 60 s as a limit.
