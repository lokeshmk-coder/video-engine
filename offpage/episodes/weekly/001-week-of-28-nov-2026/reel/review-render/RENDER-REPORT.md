# OFFPAGE WEEKLY 001: review render report

**Status:** REVIEW RENDER ONLY. **Not final, not locked.** Nothing published, uploaded, scheduled, committed or pushed. Awaiting your approval before any publishing or distribution step.

## 1. Deliverables

All files are in this folder.

| File | What | SHA-256 |
|---|---|---|
| **`weekly-001-review.mp4`** | **Full-resolution review render**: 1080×1920, 30 fps, 128.000 s, 31 MB | `4eec2f289431d3a2f629d094efa76a201ecdd9314262573c3364d7c34a46d6bf` |
| `weekly-001-review-540x960.mp4` | Half-resolution review copy (H.264 CRF 23, AAC 128 kb/s), 5.3 MB | `6887995c6e519b0b7865690a6cfe7ea5b440f927f333d7558726271c3739071a` |
| `weekly-001-review.srt` | The 80 subtitle cues exactly as burned in (spoken-word format, as approved) | `4ebd6bf1ad13165d6d111865787db247b0ba2127acd833547789d049a3e27603` |
| `contact/sheet-scenes.png` | Contact sheet: every scene fully built, plus the outro | (none) |
| `contact/sheet-sync-moments.png` | Contact sheet: opening signature beats, transitions, RBI gauge, close → outro, last frame | (none) |
| `contact/01…16-*.png` | The individual full-resolution frames (time in each file name) | (none) |
| `weekly-001-cover-candidate-1080x1920.png` | Candidate profile-grid cover (frame at 3.2 s: title + strap). **Unapproved; for your choice.** | (none) |
| `render-report.json` | Machine-readable validation results | (none) |

## 2. Pre-render verification (all passed before rendering)

| Check | Result |
|---|---|
| Final-mix WAV and MP3 against FINAL-MIX-REPORT.md | ✅ both SHA-256 match (`e8d6b17f…`, `d6d36159…`) |
| Frozen narration and approved script (12 files vs FROZEN.json) | ✅ 12/12 |
| Carousel | ✅ 58/58 checksums |
| Timeline fits the 128 s audio master | ✅ 3,840 frames = 128.000 s; master 128.000 s. Narration not altered, sped up or shortened. |
| Every on-screen cue word is spoken in the frozen narration | ✅ all cues found |
| Data tests (figures against verification Rev 3, COP31 UNFCCC-only, both €45 bn items labelled PROPOSAL) | ✅ 12/12 |

## 3. Render and encoding

| | Value |
|---|---|
| Composition | Remotion `Explainer`, scene set `w1.` (`reels/weekly-001-reel.json`), voice `final` = the frozen George narration |
| Frames | **PNG** (as `remotion.config.ts`: keeps the paper grain and halftone), then H.264 |
| Video | **H.264 High, yuv420p**, CRF 16, 1080×1920, **30 fps CFR, 3,840 frames**, 128.000 s |
| Audio | The approved final-mix WAV muxed as **AAC-LC 48 kHz stereo** (320 kb/s requested; reported 272 kb/s average); video stream copied, not re-encoded |
| Container | MP4 with `+faststart` |
| Staging | Byte copies of the frozen `timing.json` and of the kit's WEEKLY badge into the git-ignored `public/` folder. Sources were never written. |

## 4. Validation results

| Check | Result |
|---|---|
| Frame count | ✅ 3,840 / 3,840 |
| Resolution and frame rate | ✅ 1080×1920, 30/1 |
| **A/V sync** | ✅ audio-vs-video duration difference **0 ms**; decoded audio vs master offset **0.00 ms** (cross-correlation) |
| Audio loudness (delivered AAC) | **−16.0 LUFS** integrated |
| Audio true peak (delivered AAC, decoded, 8× oversampled) | **−2.3104 dBTP** ✅ (ceiling −2.3) |
| **Speech-to-text of the delivered audio vs all 291 approved words** | ✅ **word for word** |
| Subtitles | ✅ 80 cues; text equals the script; no overlaps; shortest 0.80 s; longest 30 characters; inside the safe column (checked in-render) |
| **Layout gate** (runs inside the render: every text box in the 9:16 safe zone, clear of the action rail, ≥ 28 px, no text overlaps) | ✅ passed for all scenes (the render would have stopped otherwise) |
| Black frames | ✅ none |
| Mobile legibility | ✅ all text ≥ 28 px at 1080 wide (≈ 10 pt on a 390 pt phone); headlines 52–120 px; subtitles 44 px Inter 600 on an ink plate |

## 5. Editorial accuracy on screen (checked on the contact sheets)

| Story | On screen | Matches |
|---|---|---|
| Open | "Announced. / Approved. / Deferred." strips, one per spoken word; strap "THE WEEK, IN PERSPECTIVE · 21–28 NOV 2026"; WEEKLY badge (kit artwork) | ✅ |
| 01 Nepal (INDIA × WORLD) | "₹15,000 crore for Nepal. / Most of it is credit."; bar 23% / 77% (₹3,500 cr grants · not repaid / ₹11,500 cr line of credit · repaid · in rupees); "PROJECTS STILL TO BE AGREED"; sources PIB joint statement 23 Nov, The Wire 24 Nov | ✅ rows 1.1–1.4, 1.6 |
| 02 Equipment (INDIA) | ₹11,000 CR stamped (never counted up); "SCHEME OUTLAY · FY2026–27 TO FY2033–34"; "BUDGET CEILING · NOT MONEY SPENT"; timeline 2026–28 / 2028–33 / 2033–34; "IMPORTS: TO BE MEASURED"; sources PIB/MHI 25 Nov 3:35 PM IST, Akashvani | ✅ rows 2.1–2.3, 2.8 |
| 03 RBI (INDIA) | Gauge 99% → 90% of the full requirement; "TWO-WEEK AVERAGE: STILL REQUIRED"; "FROM THE FORTNIGHT BEGINNING 1 DEC 2026"; "NOT THE PRESCRIBED CRR RATE"; "NOT AUTOMATICALLY LOWER LOAN RATES"; source RBI/2026-27/310, 27 Nov | ✅ rows 3.2, 3.3, 3.7, 3.8 and the approved L4 wording |
| 04 COP31 (GLOBAL) | PROGRESS · selected negotiating issues / NOT AGREED · ~~the overarching cover decision~~ led by the presidency / PHASED · adoption expected at COP32 · just transition mechanism; source UNFCCC 23 Nov **only** | ✅ UNFCCC-backed only; no Carbon Brief-only claims |
| 05 EU (GLOBAL) | 24/27 grid ("Illustration"); "COMMISSION PROPOSAL · 18 NOV 2026 · UP TO €45 BN · PROPOSED EXTRA LOAN · 2027 · PROPOSAL · NOT APPROVED"; "BACK IN DECEMBER"; "EU BUDGET 2028–2034 · SEPARATE DECISION · NOT SETTLED"; sources European Council 27 Nov, European Commission 18 Nov | ✅ rows 5.2–5.5, 5.8; never "approved" |
| Close | Five status rows (open boxes, none ticked); "Few are finished."; "Announced is / not delivered." | ✅ |

## 6. Alignment with the approved audio

| Moment | Picture | Audio | |
|---|---|---|---|
| Opening signature | Strips land on "Announced." 0.40 s / "Approved." 1.32 s / "Deferred." 2.26 s | Signature notes at 0.42 / 1.25 / 2.29 s | ✅ |
| Story transitions | Page-turn wipe at each story's first frame (5.76 / 32.58 / 50.00 / 77.85 / 96.02 / 121.67 s) | Transition note + paper 0.5–0.7 s earlier, silent before the first word | ✅ |
| RBI gauge | Fill moves 99 → 90 on "ninety" | (none) | ✅ |
| Closing | "Announced is not delivered." ends 126.02 s; OFFPAGE outro bumper from **126.67 s** | Closing signature + final chord from 126.67 s | ✅ |
| End | 128.000 s | Master ends 128.000 s (0.4 s fade) | ✅ |

## 7. Warnings and deviations from the approved storyboard

1. **The outro is the kit's shared OFFPAGE bumper** ("OFFPAGE. MEDIA · BEYOND THE OBVIOUS", then the handle), not a WEEKLY-specific end card. It runs **1.33 s** (brand range 1–1.5 s), and because it scales to that length, **"@offpagemedia" finishes typing only on the last frame** (see `contact/15-last-frame.png`). Not changed, since the bumper is a shared brand asset. If you want the handle to hold longer, the Reel would need ~0.3–0.5 s more outro, which means ~128.5 s and a music-tail extension.
2. **No slow camera drift.** The storyboard (§3) proposed a ≤ 3% drift per scene; the WEEKLY scenes are static apart from element animation. It can be added if wanted.
3. **Source credits are set at 28 px** (the house minimum), not the storyboard's ≥ 30 px.
4. **RBI chip wording was updated to the approved L4 narration** (data change in `reels/weekly-001-reel.json`, checked against the frozen script): "NOT THE PRESCRIBED CRR RATE" and "NOT AUTOMATICALLY LOWER LOAN RATES", replacing the rev-2 wording. Their cues moved to "prescribed" and "automatically", and the date chip's cue to "takes".
5. **Subtitles are in spoken-word format** (your decision), for example "amount, down from ninety-nine". Figures appear as numerals in the graphics.
6. **First render discarded.** It used JPEG frames (the Remotion API ignores `remotion.config.ts`) and came out as full-range `yuvj420p`. It was re-rendered with PNG frames, giving `yuv420p`, the same as the earlier OFFPAGE NOW finals. A staging error on the second attempt (a read-only copy) was fixed before rendering. Only the PNG render is delivered.
7. **The cover frame** is a candidate only (§1); the storyboard's cover still needs your choice.
8. **I can't watch or listen.** Visual checks are from the contact sheets and the automated gates; motion feel and pacing are for your review.

## 8. Integrity after rendering

| Asset | Result |
|---|---|
| Frozen narration and script | ✅ unchanged (12/12) |
| Final mix WAV and MP3 | ✅ unchanged (checksums as in FINAL-MIX-REPORT.md) |
| Carousel | ✅ 58/58 |
| Brand identity kit, music engine | ✅ not written |
| Git | ✅ nothing staged or committed |

**Changed in the repo (uncommitted):**
- `reels/weekly-001-reel.json`: RBI chips and cues, status, keep-together phrases.
- New `scripts/weekly/render-review.mjs`.

## 9. Your decision

Approve the review render, or name changes, for example: outro length, camera drift, source-credit size, cover frame. Nothing is locked, published or distributed until you approve explicitly.
