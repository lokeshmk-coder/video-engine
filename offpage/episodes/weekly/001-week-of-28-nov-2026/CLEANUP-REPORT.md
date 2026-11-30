# OFFPAGE WEEKLY 001 · Post-publication cleanup report

**Executed:** 29 Nov 2026, as approved by the editor (Tier 1; Tier 2 B, C, D and E; Tier 2 A retained), against the paths in `CLEANUP-PLAN.md`.
Nothing was moved, overwritten, committed, pushed, uploaded, scheduled or published. Git HEAD `fbd521d` is unchanged.

## Summary
| | |
|---|---|
| Files inspected | 3,117 files under `offpage/` listed (size and modification time); all 424 files in WEEKLY scope SHA-256 hashed before cleanup; 205 large files compared for duplicates |
| Deleted | **32 approved paths, 114 files, 1,220.8 MB (1.19 GB) recovered** |
| Not deleted although approved (could not be done safely) | 2 voice-audition WAVs (below) |
| Moved or archived | Nothing moved. `archive/` holds an index (`RELEASE-MANIFEST.md`) and `release-checksums.sha256`, not copies |
| New files | `PUBLICATION-RECORD.md`, `CLEANUP-REPORT.md`, `archive/RELEASE-MANIFEST.md`, `archive/release-checksums.sha256` (`CLEANUP-PLAN.md` was written at the proposal stage) |

## Deleted (exact paths, as logged at deletion)
Paths are relative to `offpage/`; `E` = `episodes/weekly/001-week-of-28-nov-2026/reel`.

**Tier 1 (944.7 MB)**
| Path | MB | Reason |
|---|---|---|
| `E/review-render-4/weekly-001-review-4-original-mix.mp4` | 176.4 | Comparison copy. The editor confirmed `weekly-001-review-4.mp4` was uploaded; this file's checksum stays in `review-render-4/render-report.json` |
| `E/review-render-3/weekly-001-review-3.mp4` | 176.6 | Superseded review. 540×960 copy, SRT, reports and checksum (`2637f5e4…`) kept |
| `E/review-render-3/weekly-001-review-3-original-mix.mp4` | 176.6 | Comparison copy of a superseded review |
| `E/review-render-3/audio/weekly-001-review-3-mix.wav` | 35.2 | Superseded review audio; its checks stay in `chapter-sfx.json`; can be regenerated with `chapter_sfx_mix.py --rev 3` |
| `E/review-render-2/weekly-001-review-2.mp4` | 163.3 | Superseded review. 540×960 copy, reports and checksum (`3a40fd5a…`) kept |
| `E/review-render/weekly-001-review.mp4` | 30.4 | Superseded review 1. 540×960 copy, reports and checksum (`4eec2f28…`) kept |
| `E/music-preview-a-r2/a-r2-mix-preview.wav` | 35.2 | Byte-identical to the kept `final-mix/weekly-001-final-mix.pre-trim.wav` (re-verified immediately before deletion) |
| `E/music-preview-a-r2/a-r2-music-preview.wav` | 35.2 | Byte-identical to the kept `final-mix/weekly-001-final-music.wav` (re-verified immediately before deletion) |
| `reel/out/weekly-001/` (41 files) | 115.8 | QA still frames from earlier review rounds, in the git-ignored render-output folder |

**Tier 2 B, music renders (72.9 MB):** `reel/music/renders/weekly-001-audition/a/` (6 files, 36.8) and `/b/` (6 files, 36.1). These are rejected and superseded concept renders. `a-r2/` (the final mix inputs) is kept.

**Tier 2 C, voice takes (88.4 MB):** `reel/narration/auditions/weekly-001-reel/alistair/` (17 files, 42.6) and `/george-full/` (17 files, 45.8). `george-full-r2/` is kept, because FROZEN.json names it as the provenance of the frozen narration.

**Tier 2 D, voice-audition WAVs (47.6 MB, 11 files).** Each has a `.raw.mp3` of the same take, with matching duration, which is kept:
- `E/voice-audition/`: `A-alistair-adjusted.wav`, `B-george.wav`, `C-chris.wav`, `R1-rbi-punctuation.wav`, `R2-rbi-sentence-by-sentence.wav`, `R3-rbi-line-speed.wav`
- `E/voice-audition/rbi-v2/`: `V1-B-george.wav`, `V1-C-chris.wav`, `V2-B-george.wav`, `V2-C-chris.wav`
- `E/voice-audition/rbi-v3/`: `V3-B-george.wav`

**Tier 2 E, music-audition WAVs (67.0 MB, 8 files).** The kept MP3 previews (`a-preview.mp3`, `a-music-preview.mp3`, `b-…`) contain the open and close excerpts joined:
- `E/music-audition/a/`: `a-mix-close.wav`, `a-mix-open.wav`, `a-music-close.wav`, `a-music-open.wav`
- `E/music-audition/b/`: `b-mix-close.wav`, `b-mix-open.wav`, `b-music-close.wav`, `b-music-open.wav`

## Approved but NOT deleted (could not be done safely)
- `E/voice-audition/0-reference-alistair-current.wav` (4.4 MB) and `E/voice-audition/0-reference-alistair-current-rbi.wav` (4.2 MB).
- **Why:** these reference takes have **no MP3 version**. The approval for D assumed MP3 versions survive, so deleting them would lose the takes entirely.
- **Your decision:** delete them anyway, or keep them (8.6 MB).

## Retained, and why
- **Release assets (87 files, all checksummed in `archive/release-checksums.sha256`):** the uploaded video and its phone-size copy, SRT, released audio master, render report, asset register and manifest, caption, first comment, cover and thumbnails with editable SVGs and QC, final mix and music master, frozen narration, raw source downloads and stills, manuscript, verification, production package, code review, and the carousel QC and publishing text.
- **History:** every review's reports, contact sheets, before/after comparisons and 540×960 copies; the audition reports, MP3s and JSON; the transition-sound audition.
- **Tier 2 A (editor decision):** the 18 graded footage clips (3.6 GB) in `reel/public/weekly-001-reel/footage/`, until both posts are confirmed live and the correction window has passed.
- **Kept on purpose despite being duplicates:**
  - `george-full-r2/` (FROZEN.json provenance; byte-identical to the frozen narration files);
  - `voice-preview-george-r2/…r2.mp3` = `narration.approved.mp3`;
  - `music-preview-a-r2/a-r2-music-preview.mp3` = `final-mix/weekly-001-final-music.mp3`.
- **Out of scope and not touched:** `reel/out/_public/`, `reel/out/_regression/` and `reel/sfx/` (NOW episodes), all other episodes, the brand and identity kit, engines, presets, arrangements and templates.

## Integrity results
| Check | Result |
|---|---|
| Uploaded video `weekly-001-review-4.mp4` | SHA-256 `fd7fc045ce2d0cd26abcd0c1f8ea03911da1a6fea9b1aa6f37a3248c959530e1`: **unchanged** |
| Retained WEEKLY files vs pre-cleanup checksums | **310 / 310 identical** (424 hashed − 114 deleted); 0 changed, 0 missing |
| Release checksum manifest | `sha256sum -c archive/release-checksums.sha256`: **87 / 87 OK** |
| Whole `offpage/` tree, before vs after | 3,117 → 3,003 files. **Exactly 114 removed, all inside the approved paths. 0 files added or modified anywhere else**, including other episodes, brand, identity kit, engines, presets and templates. The diff was taken before the record files were written. |
| Caption, links, attribution, licensing | `caption.txt`, `first-comment.txt`, `ASSET-REGISTER.md` and `asset-manifest.json` (render 4, plus the render 2 and 3 manifests they build on) are present and checksum-identical |
| Git | HEAD `fbd521d`; nothing staged or committed |

## Update, 29 Nov 2026 (after cleanup; no further deletions)
- **Release status:** PUBLISHED — YOUTUBE + INSTAGRAM (both PUBLIC per the editor). The YouTube thumbnail was the PNG, and the Instagram first comment was posted. See `PUBLICATION-RECORD.md`.
- **Item 1 resolved:** the two Alistair reference WAVs are **kept** (editor decision).
- **Items 3 and 4:** visibility and thumbnail format are now confirmed. URLs and times remain PENDING.
- **Item 2:** graded footage stays until after the correction window (see `POST-PUBLICATION-CHECKLIST.md`).

## Unresolved items for the editor (as at cleanup; see the update above)
1. The two Alistair reference WAVs without MP3s (above): delete or keep.
2. Graded footage (3.6 GB): revisit once both posts are confirmed live and the correction window has passed.
3. Platform visibility, URLs and publication times: pending verification (see `PUBLICATION-RECORD.md`).
4. Which YouTube thumbnail format was uploaded (PNG or JPG), and whether the first comment was posted.
