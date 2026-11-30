# OFFPAGE WEEKLY 001 · Reel · Review render 2 (documentary treatment)

**Status:** review render. Not final and not locked. Not published, uploaded, scheduled, committed or pushed. It is waiting for editorial approval.
Rendered 28 Nov 2026. Render 1 (`../review-render/`) is untouched.

## Files in this folder
| File | Purpose |
|---|---|
| `weekly-001-review-2.mp4` | Review render: 1080×1920, 30 fps, 128.000 s. SHA-256 `3a40fd5a1f1915042d31ffef1b3c4e686e202b0db309d23b7f873fbdcbcee3da` |
| `weekly-001-review-2-540x960.mp4` | Half-resolution copy for phone review |
| `weekly-001-review-2.srt` | The burned-in subtitles (spoken words, 80 cues) |
| `contact-sheet-imagery.png` | One frame from the middle of each of the 27 shots, in order |
| `before-after.png` | Top row: render 1. Bottom row: render 2. Same moment from each story (20.0, 44.0, 57.5, 87.0, 111.0 s) |
| `before-after.mp4` | Side-by-side video (render 1 on the left, render 2 on the right), 3 s from each story, 15 s in all |
| `ASSET-REGISTER.md` | Every asset: source, creator/owner, licence, whether attribution is required, story, and on-screen times |
| `asset-manifest.json` | Full provenance: source page and file URLs, licence text as read at download, SHA-256 of the raw and graded files, and a record of what cleanup removed |
| `render-report.json` | Machine-readable validation results |

## What changed from render 1
- **Ratio of imagery to graphics:** documentary imagery is on screen in every story. Each story opens on a full-frame photo or clip with its headline. It then cuts to a torn-paper media tile above a data panel. The tile changes on spoken words, 3 to 6 times per story (27 shots in all). Imagery is on screen for about 95% of the five stories' running time. By screen area, the full-frame openers are almost entirely imagery. During tile sections the media tile takes about 45% of the space between the masthead and the bottom sheet, and the data panel takes the rest. Overall this is close to, but somewhat below, the 60/40 target. If more imagery is wanted, a larger tile or longer full-frame sections are possible.
- **Opening:** three fast documentary cuts (printing press, excavator, EU flag) land on "Announced. Approved. Deferred." An ink sheet then rises for the OFFPAGE Weekly strap.
- **Motion:** subtle push-ins and pans on every shot, a slight drift and drop-shadow parallax on tiles, a torn ivory band that wipes between stories, and the existing word-cued chart animation.
- **Ending:** the five-row checklist now has a thumbnail from each story. It is followed by "Few are finished." and "Announced is / not delivered.", then the outro bumper, as approved.
- **Unchanged from render 1:** every figure, label, cue and source line. These are copied from the verified render-1 data and checked automatically (open, nepal, equipment, rbi, cop31, eu and close are all identical). The charts use the same code. The only editorial addition is the editor-approved second €45 bn card.

## Editorial checks
| Story | Check | Result |
|---|---|---|
| Nepal | ₹3,500 cr grants and ₹11,500 cr line of credit shown as separate bar segments. "Most of it is credit." Credit labelled REPAID · IN RUPEES. "PROJECTS STILL TO BE AGREED". Nothing implies the whole amount is a grant or already disbursed. | ✅ |
| Nepal | The official 23 Nov photos (Hyderabad House meeting; Rashtrapati Bhavan reception) and both national flags. No map, because Nepal's borders are disputed (Kalapani). | ✅ |
| Equipment | ₹11,000 CR labelled "SCHEME OUTLAY" with the stamp "BUDGET CEILING · NOT MONEY SPENT". The 8-year timeline shows incentives from 2028. "IMPORTS: TO BE MEASURED". Footage of machinery, welding, assembly and precision machining, all labelled illustrative. | ✅ |
| RBI | Gauge from 99% to 90%; "TWO-WEEK AVERAGE: STILL REQUIRED"; "FROM THE FORTNIGHT BEGINNING 1 DEC 2026"; "NOT THE PRESCRIBED CRR RATE"; "NOT AUTOMATICALLY LOWER LOAN RATES". The imagery is the RBI building, Mumbai and a cash-counting machine. Nothing suggests a rate cut. | ✅ |
| COP31 | PROGRESS on selected negotiating issues. The overarching cover decision is NOT AGREED and struck through. Just transition mechanism: "PHASED · ADOPTION EXPECTED AT COP32", not shown as adopted. Source: UNFCCC only. Uses the official 12 Nov COP31 high-level session photo, captioned with its date. | ✅ |
| EU | Both €45 bn proposals appear as separate cards, each with its date: **30 Oct**, the remaining 2027 tranche of the existing €90 bn loan; **18 Nov**, up to €45 bn, a separate additional loan for 2027. **Both are labelled "PROPOSAL · NOT APPROVED"** (editor decision, 28 Nov). The amounts are never combined. The 24 of 27 grid is labelled "ILLUSTRATION". "BACK IN DECEMBER". "EU BUDGET 2028–2034 · SEPARATE DECISION · NOT SETTLED". The source line now cites the Commission on 30 Oct and 18 Nov, matching carousel slide 12. | ✅ |
| All | Every sourced photo carries its caption (place and date from the source page) and its credit and licence. Every generic clip is labelled "FILE FOOTAGE · ILLUSTRATIVE" and is never captioned with a place. No AI imagery. No maps. No fabricated flags, logos or documents. | ✅ |

## Technical validation
| Check | Result |
|---|---|
| Inputs, verified before rendering | Final mix 2/2, frozen narration 12/12 and carousel 58/58 checksums match. 18 clips, 7 stills and 3 flags match `asset-manifest.json`. |
| Layout gate | The timeline is replayed every 0.25 s. At every moment, all visible text is inside the 9:16 safe zone, at least 28 px, clear of the action rail and the subtitle plate, and not overlapping other text. Passed. Earlier test runs caught and fixed one EU overlap. |
| Video | 1080×1920, 30/1 fps, **3,840/3,840 frames**, 128.000 s. H.264 High, yuv420p, CRF 16, PNG frames. |
| Audio | AAC 48 kHz stereo, muxed from the approved final-mix WAV (SHA-256 `e8d6b17f…`). **−16.0 LUFS, −2.3 dBTP.** The encoded audio stream and the decoded samples are **bit-identical to render 1**. |
| Sync | A/V duration difference: 0 ms. Offset against the master: 0 ms (cross-correlation). |
| Subtitles | 80 cues. The text matches the frozen script. No overlaps; the shortest cue is 0.80 s and the longest line is 30 characters. |
| Black frames | None. |
| Speech-to-text | All 291 script words were heard as spoken. The comparator also flagged one extra token, "music", which the transcription service adds as a non-speech tag for the outro music. The audio is bit-identical to render 1, which passed 291/291, so this is not a change to the narration. |

## Scenes where suitable footage could not be sourced
| Scene | What was missing | What is used instead |
|---|---|---|
| EU summit, 26–27 Nov 2026 | No freely licensed photo or video of the summit itself (the European Council's own media are not openly licensed for this use) | EU flags footage (Pixabay, file footage); a European Commission (Berlaymont) file photo; and Costa in Kyiv, 24 Feb 2026 (EC Audiovisual Service, CC BY 4.0), clearly captioned "FILE PHOTO, 24 FEB 2026" |
| COP31 outcome, 23 Nov | No openly licensed photo of the closing plenary. The candidate photos were CC BY-SA, which was refused because share-alike would attach to the adapted images. | The official 12 Nov high-level session photo (public domain), captioned with its own date; generic solar and wind footage, labelled illustrative |
| Nepal energy projects | No footage of the actual projects, which are still to be agreed | A generic dam and transmission lines, labelled "FILE FOOTAGE · ILLUSTRATIVE" |
| Nepal reconstruction | No footage of specific grant-funded work | A generic stone-wall construction clip, labelled illustrative |
| Indian equipment scheme | No footage from scheme beneficiaries (the incentives start in 2028) | Generic construction, excavator, tunnel, welding, assembly and machining clips, all labelled illustrative |
| RBI decision | No official RBI media | A Commons photo of the RBI building, 2019 (CC BY 3.0, credited and marked "FILE PHOTO 2019"); a Mumbai skyline; a cash-counting machine |
| Maps (India–Nepal, EU) | Not used on purpose: border depiction is disputed (Kalapani), and the brief rules out fabricated maps | Flags and typography |

## Cleanup (after the verified render)
- **Removed** (1.1 GB): downloads and graded copies of the five assets the cut does not use (port-cranes, flood, eu-flag-historic, pb-nepal-himalaya, pb-hydro-turbine), the muted intermediate picture, and this render's staging copy (`reel/out/_public/weekly-001-reel`).
- **Kept:** the provenance of every removed asset (source page, owner, licence and checksums) in `asset-manifest.json`, with a `cleanup` record and `usedInRender2: false`. The used footage, stills and their raw originals also stay, in `reel/public/` (git-ignored, not committed).
- **Not touched:** frozen narration, final mix, carousel, brand kit, render 1, and other jobs' staging folders.

## Notes for the editor
- **Post caption:** the CC BY 3.0 and CC BY 4.0 photos are credited on screen. A credits line in the post caption with the licence links and Commons pages is recommended (see ASSET-REGISTER.md).
- **Low-contrast clips:** the darkest clips (printing press, power lines) read as low-contrast in the duotone grade. They are short and the meaning does not depend on them.
- **Generic clips:** the hydro-dam, solar, wind and tunnel clips are not from India, Nepal or Antalya. They are labelled illustrative and never captioned with a place.
