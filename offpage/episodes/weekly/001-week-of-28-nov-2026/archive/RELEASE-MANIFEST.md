# OFFPAGE WEEKLY 001 · Release manifest (index)

**RELEASE STATUS: PUBLISHED — YOUTUBE + INSTAGRAM**
- Both platforms are PUBLIC, per the editor (29 Nov 2026). URLs and timestamps are PENDING; see `../PUBLICATION-RECORD.md`.
- Uploaded assets: `weekly-001-review-4.mp4`, the Instagram cover PNG, the YouTube thumbnail **PNG** and the caption, all as delivered. The Instagram first comment with source links was posted.

This folder is an **index, not a copy**. Every release asset stays where it was produced. Paths are relative to the episode folder `offpage/episodes/weekly/001-week-of-28-nov-2026/`; `../../../reel/` is `offpage/reel/`.
To verify all 87 files, run from the episode folder: `sha256sum -c archive/release-checksums.sha256`.

## Released
| Asset | Path |
|---|---|
| **Uploaded video** (YouTube, Instagram) | `reel/review-render-4/weekly-001-review-4.mp4` (SHA-256 `fd7fc045…30e1`) |
| Phone-size review copy | `reel/review-render-4/weekly-001-review-4-540x960.mp4` |
| Subtitles (burned in; SRT) | `reel/review-render-4/weekly-001-review-4.srt` |
| Instagram Reel cover | `cover/offpage-weekly-001-instagram-cover.png` (editable source: `.svg`) |
| YouTube Shorts thumbnail (**PNG uploaded**) | `cover/offpage-weekly-001-youtube-thumbnail.png` (unused alternative: `.jpg`; editable source: `.svg`) |
| Caption | `reel/review-render-4/publishing/caption.txt` |
| First comment (source and image links; **posted on Instagram**) | `reel/review-render-4/publishing/first-comment.txt` |

## Masters
| Asset | Path |
|---|---|
| Released audio master (final mix + chapter slams) | `reel/review-render-4/audio/weekly-001-review-4-mix.wav` and `chapter-sfx.json` |
| Approved final mix and music master | `reel/final-mix/weekly-001-final-mix.wav`, `weekly-001-final-music.wav` (+ MP3s, pre-trim record, FINAL-MIX-REPORT.md) |
| Frozen narration master (George) | `../../../reel/narration/final/weekly-001-reel/` (`narration.wav`, `FROZEN.json`, `timing.json`, `script.rev4.json`, per-line WAVs) |
| Narration provenance (kept per FROZEN.json) | `../../../reel/narration/auditions/weekly-001-reel/george-full-r2/` |
| Music engine renders used by the final mix | `../../../reel/music/renders/weekly-001-audition/a-r2/` |

## Reports, QC and licensing
| Asset | Path |
|---|---|
| Final render report | `reel/review-render-4/RENDER-REPORT.md`, `render-report.json`, `chapters.json` |
| Asset register and licences | `reel/review-render-4/ASSET-REGISTER.md`, `asset-manifest.json` |
| Cover QC | `cover/COVER-QC.md`, `cover/qc.json`, `cover/qc/` |
| Transition-sound audition (approval basis) | `reel/review-render-4/transition-sound-audition/` |
| Editorial verification and fact-check | `verification.md`, `manuscript.md` |
| Production package and code review | `reel/PRODUCTION-PACKAGE.md`, `reel/CODE-REVIEW.md` |
| Carousel package (same edition) | `carousel/` (QC-REPORT.md, publishing/, upload-jpg/); checksums in `reel/carousel.sha256` |

## Source media (licensed originals)
| Asset | Path |
|---|---|
| Original downloads (18 clips, photos, flags) | `../../../reel/public/weekly-001-reel/footage/raw/` |
| Graded stills and derived chapter frames | `../../../reel/public/weekly-001-reel/stills/` |
| Graded footage (kept for now, 3.6 GB; see PUBLICATION-RECORD follow-up 4) | `../../../reel/public/weekly-001-reel/footage/*.mp4` |

## Production history (kept)
- **Reviews 1–4:** each one's reports, contact sheets, before/after comparisons and 540×960 copies. The full-resolution files of reviews 1–3 were removed in cleanup; their checksums remain in each review's `render-report.json`.
- **Auditions:** voice, music and sound reports, MP3s and JSON.

## Code (to rebuild)
- `../../../reel/scripts/weekly/`, `../../../reel/src/weekly/`, `../../../reel/reels/weekly-001-*.json`.
- `build/build-carousel.mjs`, `build/build-cover.mjs`.
