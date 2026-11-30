# OFFPAGE WEEKLY 001 · Reel · Review render 3 (editorial chapter transitions)

**Status:** review render. Not final and not locked. Not published, uploaded, scheduled, committed or pushed. It is waiting for editorial review.
Rendered 29 Nov 2026. Render 1 (`../review-render/`) and render 2 (`../review-render-2/`) are untouched; their checksums are re-verified below.

## Files in this folder
| File | Purpose |
|---|---|
| `weekly-001-review-3.mp4` | Review render: 1080×1920, 30 fps, 128.000 s, with the chapter sounds. SHA-256 `2637f5e4579ff9570538d456d608d18bef3839b06108b51a60c5635be293112b` |
| `weekly-001-review-3-original-mix.mp4` | The same picture with the untouched approved final mix (no chapter sounds), for comparison |
| `weekly-001-review-3-540x960.mp4` | Half-resolution copy for phone review |
| `weekly-001-review-3.srt` | Burned-in subtitles (spoken words, 80 cues; identical to render 2) |
| `contact-sheet-chapters.png` | One row per chapter (01 to 05). Left to right: sheet sliding in after the last word, landed, holding over the next story's first words, lifting off, then the story's first documentary shot |
| `before-after.png` | Top: render 2. Bottom: render 3. The same moment in each story (0.2 s after its first word) |
| `before-after.mp4` | Render 2 on the left and render 3 on the right, around each of the five story changes (about 3 s each, 15.5 s in all). Audio is render 3's |
| `ASSET-REGISTER.md` | The chapter backgrounds plus render 2's full register |
| `asset-manifest.json` | Render 2's manifest (unchanged) plus the three derived frames and the chapter usage |
| `chapters.json` | Each chapter's timing, its sound window and the gap to the next word |
| `audio/weekly-001-review-3-mix.wav`, `audio/chapter-sfx.json` | Render 3's audio (approved final mix + chapter sounds) and the audio checks |
| `audio-compare.json` | Loudness of the final mix vs the render 3 mix, and the levels inside each sound window |
| `render-report.json` | Machine-readable validation results |

## How the transitions separate the stories
- **A hard full-frame break between stories.** In render 2 one story's data panel gave way to the next story's photo within a 0.5 s ivory wipe, while the narration ran straight on. That read as one continuous report. In render 3 a charcoal sheet covers the whole frame for about a second at each story change. The picture, the masthead and the colour all switch, so each change registers as a new section, as in a printed weekly.
- **Numbered, so the viewer knows where they are.** Each story's number (01–05) is about 380 px tall in signal yellow, with "CHAPTER 0X / 05" above the title. It can be read on a phone at a glance and shows how much of the briefing remains.
- **A label for each topic.** A short chapter title (INDIA & NEPAL, THE INDUSTRIAL SHIFT, and so on) names the topic before the story's own, more detailed headline appears.
- **Each break has its own look.** Each card has a relevant documentary picture: the official 23 Nov reception, precision machining, a cash-counting machine, wind turbines, and the European Commission. The number alternates left and right, and each card uses different torn edges. The structure stays the same, so the system is consistent without five identical title slides.
- **Sound marks the break, never the words.** A soft paper-slam lands as the sheet settles, inside the existing pause between stories. It is layered with the paper slide already in the approved mix.
- **Then straight back to the documentary.** The sheet lifts upward to reveal the next story's full-frame opening shot, already carrying its headline. Every first shot is a photo or clip, so imagery leads each story.

## Timing (narration untouched, runtime unchanged)
The narration has a 0.8 s pause between stories (0.7 s from the opening into Nepal). Each chapter sheet starts when the previous story's last word ends. It covers the pause, holds over the next story's first words (about 0.55 s), then lifts off. No narration is moved, sped up or cut. The time comes from the first second of each story's full-frame opener: the photo stays and only its first second is under the card.

| Chapter | Title | On screen | Length | Previous story's last word ends | Sound | Next story's first word | Clear before that word |
|---|---|---|---|---|---|---|---|
| 01 | INDIA & NEPAL | 5.064–6.664 s | 1.60 s | 5.064 s | 5.344–5.644 s | 5.764 s | 0.12 s |
| 02 | THE INDUSTRIAL SHIFT | 31.778–33.478 s | 1.70 s | 31.778 s | 32.058–32.358 s | 32.578 s | 0.22 s |
| 03 | THE BANKING SHIFT | 49.203–50.903 s | 1.70 s | 49.203 s | 49.483–49.783 s | 50.003 s | 0.22 s |
| 04 | THE CLIMATE DEADLOCK | 77.053–78.754 s | 1.70 s | 77.053 s | 77.333–77.633 s | 77.854 s | 0.22 s |
| 05 | EUROPE & UKRAINE | 95.223–96.922 s | 1.70 s | 95.223 s | 95.503–95.803 s | 96.022 s | 0.22 s |

"Clear before that word" uses the frozen timing. Measured on the narration audio itself, the first sound of each word comes later still (0.20–0.32 s clear).

**Chapter 01** was added in addition to the four transitions the brief requires (before stories 2–5), because the proposed titles start at 01 and numbering that started at 02 would read oddly. It bridges the opening ("This is OFFPAGE Weekly.") into Nepal and replaces only the end of the opening's ink-sheet hold. It can be removed by deleting one entry in `scripts/weekly/build-ch-data.mjs`.

## Narration, audio, sync, subtitles and frames
| Check | Result |
|---|---|
| Inputs, verified before rendering | Final mix 2/2, frozen narration 12/12 and carousel 58/58 checksums match. 18 clips, 10 stills (7 from render 2 plus 3 derived chapter frames) and 3 flags match the manifest. |
| Narration | Unchanged. The audio outside the five 0.30 s sound windows is **bit-identical to the approved final mix**, checked sample by sample. Every window lies in silence between stories. |
| Speech-to-text | **All 291 script words were heard, none missing or changed.** The service added two non-speech tokens, "upbeat music", at word position 260, the same place where it added "music" in render 2. These are its descriptions of the music, not words. |
| Chapter sound | A soft low thump (58 Hz glide) with a paper tick, synthesised with the same functions as the approved WEEKLY paper sounds (no samples). Each peak is set 3 dB below the approved mix's own peak in that pause. In each window the level rises by only about 0.6 dB RMS and the peaks by 2–4 dB, which keeps it 14–20 dB below the speech. |
| Loudness | Approved final mix −16.0 LUFS / −2.3 dBTP. Render 3 mix **−16.0 LUFS / −2.3 dBTP** (unchanged). Delivered MP4: −16.0 LUFS, −2.3 dBTP. |
| Sync | A/V duration difference 0 ms. Audio offset against the master 0 ms (cross-correlation). |
| Subtitles | 80 cues. The text matches the frozen script, with no overlaps; the shortest cue is 0.80 s and the longest line 30 characters. They are drawn on top of the chapter sheets, so they stay visible throughout. |
| Video | 1080×1920, 30/1 fps, **3,840/3,840 frames, 128.000 s**. H.264 High, yuv420p, CRF 16, PNG frames. |
| Black frames | None. |
| Layout gate | Passed. Story overlays are checked every 0.25 s and each chapter sheet every 0.05 s while it is up: safe zone, text at least 28 px, clear of the action rail and the subtitle plate, no overlapping text. While a sheet covers the frame, the story beneath is treated as hidden. |
| Render 2 unchanged | 7 render-2 frames rendered with the new code are pixel-identical to frames rendered before the change. The render-2 MP4 SHA-256 is still `3a40fd5a…`; render 1 is still `4eec2f28…`. |

## Facts and source credits
- **No new facts, figures, quotes or sources.** Every figure, label, source line and the two separate €45 bn PROPOSAL · NOT APPROVED cards come unchanged from render 2's verified data.
- **Chapter cards** carry only a number, "CHAPTER 0X / 05" and the working title.
- **Every card background is labelled like the documentary shots:**
  - 01: "RASHTRAPATI BHAVAN, NEW DELHI · 23 NOV 2026", credited "PHOTO: PRIME MINISTER'S OFFICE, INDIA · GODL-INDIA".
  - 05: "EUROPEAN COMMISSION, BRUSSELS · FILE PHOTO".
  - 02–04: "FILE FOOTAGE · ILLUSTRATIVE".
- **No new downloads.** Each background is either a manifest still or one frame of a manifest clip, with the same owner and licence. See ASSET-REGISTER.md.
- **Source credits on screen** for every story are unchanged.

## For the editor
1. **"THE CLIMATE DEADLOCK" may not be neutral.** The approved story says COP31 made progress on selected negotiating issues but reached no overarching cover decision. "Deadlock" suggests no progress at all. I rendered your working title as given. A neutral alternative is **"THE CLIMATE TALKS"**; changing it is a one-line change and a re-render.
2. **Two titles end in "SHIFT"** (02 and 03). "THE INDUSTRIAL SHIFT" also suggests the change is already under way, while the incentives start in 2028. Possible alternatives are "BUILT IN INDIA?" or "THE EQUIPMENT PUSH". Your call.
3. **Chapter 02 background changed from the excavator.** The excavator frame shows a large manufacturer's logo (XCMG, a Chinese maker), which on a held card about India's domestic equipment scheme could imply a connection. The Pexels licence also forbids implying brand endorsement. I used the precision-machining frame (no people, no brands). The same excavator clip still appears briefly in the opening, the Equipment tile and the closing thumbnail, unchanged from render 2. The logo was not legible in the frames I checked, but please confirm when you review.
4. **The chapter sound is restrained by design.** If it is too quiet on phone speakers it can be raised a few dB without reaching the words. `weekly-001-review-3-original-mix.mp4` lets you compare with no added sound.

## Cleanup
- **Removed (3.8 GB):** the muted intermediate picture (173 MB) and this render's staging copy `reel/out/_public/weekly-001-reel` (3.6 GB).
- **Kept:** the three derived chapter frames, which are all used, and all provenance in `asset-manifest.json`.
- **No downloads**, so nothing else to remove.
