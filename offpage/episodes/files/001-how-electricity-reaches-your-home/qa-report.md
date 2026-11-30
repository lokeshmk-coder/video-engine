# OFFPAGE FILES 001 — QA report for editorial review

**How Electricity Reaches Your Home** · 16:9 · 5:04.5 · rendered 2026-11-19
Status: **awaiting editorial review. Not published, not uploaded, not committed.**

## Deliverables

All under `offpage/reel/out/files-001/final/` (git-ignored render folder), except where noted.

| Item | File |
|---|---|
| Final MP4 (primary audio) | `offpage-files-001-how-electricity-reaches-your-home.mp4` — 1920×1080, 30 fps, 9,135 frames, H.264 yuv420p + AAC 320 kb/s, 492.2 MB, sha256 `b9ae9541…261abbc` |
| Alternate MP4 | `alt-narration-untouched/…mp4` — same picture, narration at 0 dB (sha256 `db23f10e…07b307a7`) |
| Subtitles | `offpage-files-001-how-electricity-reaches-your-home.srt` (152 cues; also burned into the picture) |
| Cover | `cover.png` (1920×1080) and `cover-1280x720.jpg` (170 KB) — the title card, no subtitles |
| Chapters | `chapters.txt` (also in the caption draft) |
| Caption draft | `offpage/episodes/files/001-how-electricity-reaches-your-home/caption.md` |
| Credits and licences | `offpage/episodes/files/001-how-electricity-reaches-your-home/credits.md` |
| Claim check and sources | `offpage/reel/research/files-001-electricity.md` |
| Build record (hashes, versions, reproduce commands) | `BUILD.md`; machine-readable results in `qa.json` |
| Visual QA | `qa/sheet-01…21.jpg` (2 frames per second), `qa/safe-*.png` (safe-zone overlays) |

## Results

| Check | Result |
|---|---|
| Narration vs approved script | **Pass.** Script on disk unchanged (sha256 `84440c20…e0414546`). Speech-to-text of the final MP4's audio matches the script word for word, numbers included (50, 60, five, 28, 2025). Each of the 50 paragraphs also passed on the first take at narration time. |
| Subtitles | **Pass.** Text is the script exactly; 152 cues, ≤ 42 characters, no overlaps, none starts before its first word; shortest cue 0.94 s. |
| Audio loudness / true peak (primary) | -17.1 LUFS integrated, **-1.4 dBTP** (limit -1.0), LRA 4. Static +2.4 dB gain on the narration; no compression or limiting. |
| Audio (alternate) | -19.5 LUFS, -3.9 dBTP. |
| No music under narration | **Pass.** The decoded MP4 equals the narration × gain to -44.8 dB (codec noise only); nothing at all between the last word and the logo hit. |
| Outro transition | **Pass.** Music enters on the logo hit at 303.0 s (first beat ≥ 0.5 s after the last word, which ends 302.3 s) and runs 1.5 s under the outro (-18.4 LUFS segment). |
| Silences | **Pass.** 54 silences, all inside the intro, the planned paragraph/chapter pauses or the gap before the hit. |
| Frame integrity | **Pass.** 9,135 frames = 304.5 s; audio ends within 0.1 s of the picture; video stream in both MP4s is bit-identical to the render; no black segments; no still holds of 3 s or more. |
| Safe zones | **Pass.** All text inside the 16:9 safe zone (96–1824 × 54–1026) by layout check at render start; overlay frames in `qa/safe-*.png`. Subtitles sit above the bottom 14 % where mobile players draw controls when paused. |
| Visual consistency | Reviewed 64 scene stills plus the contact sheets of the final MP4: palette ivory / ink / signal only, OFFPAGE FILES intro and outro bumpers unchanged. |
| Factual claims | All checked in `research/files-001-electricity.md`; no changes from the approved script. |

## Fixed during this pass (no editorial changes)

- Layout: overlapping legend chips (network, protection), heat squiggles over a label (losses), meter/panel label overlap (home), the "5 Regional Load Despatch Centres" chip past the right safe edge (India), control-room drawing running into the subtitles, report page covering its source line, demand-curve label positions, falling bars spilling off a card, "COORDINATION" overflowing its paper.
- Outro: the vertical outro's `@offpagemedia` handle was hidden behind the landscape footer strip; it is now drawn higher, inside the safe zone (bumper file unchanged).
- Cover: first cover caught the Chapter 02 card sliding in; regenerated on the finished title card (old one kept in `_superseded/`).
- Footage: the hydro clip (12.3 s) is on screen 14.1 s, so it plays at about 0.86× rather than freezing. Footage copies used by the renderer are re-encoded without B-frames (the graded masters and their hashes are unchanged) — this fixed intermittent "no frame found" render failures.
- Render: the first full render used JPEG frames (full-range colour); re-rendered with PNG frames to the project standard. The earlier render is kept in `_superseded/jpeg-frames-render/`.

## For the editor to decide

1. **Loudness.** The brand target is -14 LUFS ± 0.5. The primary is -17.1 LUFS because static gain stops at the -1 dBTP ceiling; reaching -14 needs a limiter. Same open decision as DISCOVER 001. The alternate (-19.5, untouched) is provided.
2. **Silent intro.** The 2.5 s FILES intro has no sound, following the outro-only music rule.
3. **Double captions.** Subtitles are burned in. Uploading the SRT as well would show two sets of captions; use the SRT only for search/accessibility if the platform lets you keep it off by default, or skip it.
4. **Reading speed.** Subtitles follow the narration's pace: mean 16.8 characters/second, 25 of 152 cues above 20 cps (max 23.8). Text cannot be shortened without departing from the locked script.
5. **Grid-India wording.** Before posting, confirm the NLDC and five RLDCs wording on grid-india.in by hand (their site could not be read automatically).
6. **Illustrations.** The control room and the light switch are drawn, as no credible licensed footage was found; the India diagram is a schematic, not a map. All are labelled on screen.
