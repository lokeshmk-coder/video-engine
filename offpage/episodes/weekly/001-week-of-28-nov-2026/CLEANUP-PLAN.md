# OFFPAGE WEEKLY 001 · Post-publication cleanup · PROPOSED PLAN (not executed)

**Status:** proposal only. Nothing has been deleted, moved or overwritten. Waiting for approval.
Inspected 29 Nov 2026. Git HEAD `fbd521d`. The episode folder and WEEKLY working files are untracked (never committed).

## Scope inspected
- `offpage/episodes/weekly/001-week-of-28-nov-2026/` (1.5 GB): manuscript, verification, carousel, cover, build scripts, `reel/` (reviews 1–4, final mix, music and voice auditions, previews).
- Related WEEKLY files in `offpage/reel/`:
  - `public/weekly-001-reel/` (4.0 GB staged media);
  - `narration/final/weekly-001-reel/` (frozen narration) and `narration/auditions/weekly-001-reel/`;
  - `music/renders/weekly-001-audition/`, `music/presets/weekly-*`, `music/arrangements/weekly-001-*`;
  - `reels/weekly-001-*.json`, `scripts/weekly/`, `src/weekly/`;
  - `out/weekly-001/` and the `out/weekly-001-*.log` files.
- Hashed: 205 files over 500 KB, for duplicate detection.
- **Out of scope, not touched:** `reel/out/_public/`, `reel/out/_regression/` and `reel/sfx/` (they belong to the NOW episodes); every other episode; brand, identity kit, engines and templates.

## Must be retained (release archive, kept in place)
| What | Path |
|---|---|
| Final video (to confirm, see Q1) | `reel/review-render-4/weekly-001-review-4.mp4` (SHA-256 `fd7fc045…30e1`) + `-540x960.mp4` + `weekly-001-review-4.srt` |
| Final render report and checks | `reel/review-render-4/RENDER-REPORT.md`, `render-report.json`, `chapters.json`, `audio/chapter-sfx.json` |
| Released audio master | `reel/review-render-4/audio/weekly-001-review-4-mix.wav` |
| Approved final mix and music master | `reel/final-mix/` (all files, including `pre-trim.wav`, which FINAL-MIX-REPORT §2 keeps "for the record") |
| Approved narration master | `offpage/reel/narration/final/weekly-001-reel/` (frozen, read-only) and `narration/auditions/weekly-001-reel/george-full-r2/` (FROZEN.json names it as the kept "generatedIn" source) |
| Caption and first comment | `reel/review-render-4/publishing/caption.txt`, `first-comment.txt` |
| Cover and thumbnail | `cover/` (PNG, JPG, editable SVG, COVER-QC.md, qc/) |
| Asset register and licences | `reel/review-render-4/ASSET-REGISTER.md`, `asset-manifest.json` (and the render 2 and 3 manifests they build on) |
| Source media (original downloads) | `offpage/reel/public/weekly-001-reel/footage/raw/` (379 MB), `stills/` (48 MB), flags |
| Editorial records | `manuscript.md`, `verification.md`, `reel/PRODUCTION-PACKAGE.md`, `reel/CODE-REVIEW.md`, `reel/narration.draft.json` |
| Carousel package | `carousel/` (23 MB) |
| History | Every report, contact sheet, before/after and half-resolution copy of reviews 1–4; the audition reports and MP3s; the transition-sound audition |
| Code and data | `reel/scripts/weekly/`, `reel/src/weekly/`, `reel/reels/weekly-001-*.json`, music presets and arrangements, `build/` |

## Tier 1: safe to remove (superseded, duplicate or temporary; the record stays)
| # | Path | Size | Why it is disposable |
|---|---|---|---|
| 1 | `reel/review-render-4/weekly-001-review-4-original-mix.mp4` | 176.4 MB | Comparison copy without chapter sounds. **Only if Q1 confirms `weekly-001-review-4.mp4` was uploaded.** |
| 2 | `reel/review-render-3/weekly-001-review-3.mp4` | 176.6 MB | Superseded review render. Its 540×960 copy, reports, checksum and contact sheets stay. |
| 3 | `reel/review-render-3/weekly-001-review-3-original-mix.mp4` | 176.6 MB | Comparison copy of a superseded review |
| 4 | `reel/review-render-3/audio/weekly-001-review-3-mix.wav` | 35.2 MB | Superseded review audio. Can be regenerated with `chapter_sfx_mix.py --rev 3`; its checks stay in `chapter-sfx.json`. |
| 5 | `reel/review-render-2/weekly-001-review-2.mp4` | 163.3 MB | Superseded review render; 540×960 copy and reports stay |
| 6 | `reel/review-render/weekly-001-review.mp4` | 30.4 MB | Superseded review render 1; 540×960 copy and reports stay |
| 7 | `reel/music-preview-a-r2/a-r2-mix-preview.wav` | 35.2 MB | **Byte-identical** to the retained `final-mix/weekly-001-final-mix.pre-trim.wav` (SHA-256 `b66f4e00…`, recorded in FINAL-MIX-REPORT) |
| 8 | `reel/music-preview-a-r2/a-r2-music-preview.wav` | 35.2 MB | **Byte-identical** to the retained `final-mix/weekly-001-final-music.wav` (`f501a580…`) |
| 9 | `offpage/reel/out/weekly-001/` (review-r1, review-r2, review-r3) | 118 MB | QA still frames from earlier review rounds, in the git-ignored render-output folder; the delivered contact sheets in the episode folder supersede them |
| | **Tier 1 total** | **≈ 947 MB** | |

## Tier 2: your decision (larger savings; each has a trade-off)
| # | Path | Size | Trade-off | Recommendation |
|---|---|---|---|---|
| A | `offpage/reel/public/weekly-001-reel/footage/*.mp4` (18 graded clips; **not** `raw/`) | 3.6 GB | Graded intermediates. The raw originals, the exact grade command and the hashes stay in the manifest. A correction re-render would need re-grading, and the render scripts check graded hashes, so they would need re-verifying. | **Defer** until the posts are confirmed live and no correction is needed, then remove |
| B | `offpage/reel/music/renders/weekly-001-audition/a/` and `/b/` | 74 MB | Engine renders of the rejected and superseded music concepts. The audition report and excerpts stay. **Keep `a-r2/`** (inputs to the final mix). | Remove |
| C | `offpage/reel/narration/auditions/weekly-001-reel/alistair/` and `/george-full/` | 89 MB | Unapproved voice takes. The review MP3s in `reel/voice-preview*/` stay. **Keep `george-full-r2/`** (FROZEN.json provenance). | Remove |
| D | `reel/voice-audition/**/*.wav` (13 files) | 56 MB | Voice-audition WAVs; the 11 MP3s and reports stay | Optional |
| E | `reel/music-audition/{a,b}/*.wav` (8 files) | 67 MB | Music-audition WAV excerpts; the MP3 previews and report stay | Optional |
| | **Tier 2 total** | **≈ 3.9 GB** | | |

## Duplicates found (by SHA-256)
- **Removed in Tier 1:** `music-preview-a-r2/*.wav` duplicate `final-mix/` WAVs.
- **Kept on purpose:**
  - `narration/auditions/weekly-001-reel/george-full-r2/*` duplicates `narration/final/weekly-001-reel/*` (provenance named in FROZEN.json).
  - `voice-preview-george-r2/…r2.mp3` = `narration.approved.mp3`.
  - `music-preview-a-r2/a-r2-music-preview.mp3` = `final-mix/weekly-001-final-music.mp3`. Both are 3 MB and sit with their reviews.

## Archive structure (no moves)
`archive/` would hold an index rather than copies, so nothing is moved or duplicated:
- `archive/RELEASE-MANIFEST.md`: every retained release asset with its path, purpose and SHA-256.
- `archive/release-checksums.sha256`: machine-checkable, `sha256sum -c` from the episode folder.

`PUBLICATION-RECORD.md` and `CLEANUP-REPORT.md` are written after approval and after cleanup.

## Questions before execution
1. **Which file was uploaded:** `weekly-001-review-4.mp4` (with the chapter sounds) or `weekly-001-review-4-original-mix.mp4`? Was it re-exported or trimmed anywhere else?
2. **Platforms and status:** YouTube Shorts, Instagram Reels or both? For each, is it uploaded (private), scheduled or public? Supply the URLs and publication date/time if you want them recorded.
3. **Which cover/thumbnail and caption were used:** were `cover/` and `publishing/caption.txt` used as delivered, or edited at upload?
4. **Tier 2 decisions:** A to E.
