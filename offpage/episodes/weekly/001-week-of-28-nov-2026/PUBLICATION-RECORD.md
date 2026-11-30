# OFFPAGE WEEKLY 001 · Publication record

| Field | Record |
|---|---|
| Edition | OFFPAGE WEEKLY 001 |
| Coverage period | 21–28 November 2026 |
| Format | 9:16 Reel / Short, 128 s, narrated (George) |
| Record created | 29 Nov 2026, from details confirmed by the editor in chat |

**RELEASE STATUS: PUBLISHED — YOUTUBE + INSTAGRAM**

## Platform status
| Platform | Status | URL | Publication date/time |
|---|---|---|---|
| YouTube (Shorts) | **PUBLIC** (confirmed by the editor) | PENDING (not supplied or verified) | PENDING (not supplied or verified) |
| Instagram (Reels, @offpagemedia) | **PUBLIC** (confirmed by the editor) | PENDING (not supplied or verified) | PENDING (not supplied or verified) |

- **History:** the first record (29 Nov 2026) said "Uploaded — visibility/publication status not independently confirmed". It was updated to PUBLIC on both platforms on the editor's later confirmation (29 Nov 2026).
- **Source of the status:** the editor's confirmation in chat. It has not been checked against the platforms by this record.
- **Not recorded:** URLs, timestamps, view counts and engagement figures, because none have been supplied or verified. See `POST-PUBLICATION-CHECKLIST.md`.

## Uploaded video (confirmed by the editor)
| Field | Value |
|---|---|
| File | `reel/review-render-4/weekly-001-review-4.mp4` (with the chapter paper-slam sounds) |
| SHA-256 | `fd7fc045ce2d0cd26abcd0c1f8ea03911da1a6fea9b1aa6f37a3248c959530e1` (re-verified after cleanup, unchanged) |
| Size | 185,015,419 bytes |
| Duration | 128.000 s, 3,840 / 3,840 frames |
| Resolution / frame rate | 1080 × 1920, 30/1 fps |
| Video | H.264 High, yuv420p, CRF 16 |
| Audio | AAC 48 kHz stereo, **−16.0 LUFS integrated, −2.3 dBTP** |
| Audio master | `reel/review-render-4/audio/weekly-001-review-4-mix.wav` (`4de68723…0981`) = approved final mix (`e8d6b17f…`) + five chapter paper-slams; bit-identical to the final mix outside the slam windows |
| Sync | A/V duration difference 0 ms; offset against the master 0 ms |
| Narration | 291 words; speech-to-text matches the frozen script word for word |
| Subtitles (burned in) | 80 cues, text = script; file `reel/review-render-4/weekly-001-review-4.srt` (`4ebd6bf1…7603`) |
| Black frames | None |
| Source | `reel/review-render-4/render-report.json`, `RENDER-REPORT.md` |

## Cover, thumbnail and post text (used as delivered, per the editor)
| Asset | File | SHA-256 |
|---|---|---|
| Instagram Reel cover | `cover/offpage-weekly-001-instagram-cover.png` | `75958f5aec20c3d01a6a7f128ed6cc41f08289f82515e61019b15aef15c1ec68` |
| YouTube Shorts thumbnail | `cover/offpage-weekly-001-youtube-thumbnail.png` | `bc682602ea67a81808714f46c04ceea41083151b0c4ed151f2ceb6735226e7d2` |
| YouTube thumbnail, JPG version | `cover/offpage-weekly-001-youtube-thumbnail.jpg` | `3779fa76bdfc3a74b375e4c1e0d28e6e5bde95ea5918266fa02015edbf0ae77b` |
| Caption | `reel/review-render-4/publishing/caption.txt` | `264dd90e176fa1eb40bf95cd9135168d2106a3852bb7da6463c807cd3e849867` |
| First comment (source and image links) | `reel/review-render-4/publishing/first-comment.txt` | `4415c8ca8c72ab11fed9c73860cfd0a944d85ab82c65b512c4a30d1481728ab7` |

- **YouTube thumbnail uploaded:** the **PNG** (`offpage-weekly-001-youtube-thumbnail.png`), as delivered. The JPG version was not used; it is kept as an alternative export.
- **Instagram cover:** used as delivered.
- **Caption:** used as delivered. It carries CC BY attributions for the RBI (Sailko, CC BY 3.0) and Costa (Dati Bendo / European Union, CC BY 4.0) photos, with licence and Commons links.
- **Instagram first comment** with the source and image links: **POSTED** (confirmed by the editor).

## Release references
- **Checksums of all 87 retained release assets:** `archive/release-checksums.sha256`. Run `sha256sum -c archive/release-checksums.sha256` from this folder.
- **Release index:** `archive/RELEASE-MANIFEST.md`.
- **Editorial records:** `manuscript.md`, `verification.md` (claims and source register), `reel/PRODUCTION-PACKAGE.md`.
- **Licensing:** `reel/review-render-4/ASSET-REGISTER.md`, `reel/review-render-4/asset-manifest.json`.
- **Cleanup:** `CLEANUP-REPORT.md`.

## Outstanding follow-up (tracked in `POST-PUBLICATION-CHECKLIST.md`)
1. **URLs and times:** record the YouTube and Instagram URLs and publication dates/times (PENDING).
2. **Source links on YouTube:** not confirmed whether YouTube carries the source and image links (for example in the description). The Instagram first comment is confirmed posted.
3. **Graded footage (3.6 GB):** revisit removing `offpage/reel/public/weekly-001-reel/footage/*.mp4` only after the correction window has passed and no re-render is expected. Keep `raw/`, the grade commands and the checksums.
4. **Alistair reference WAVs:** kept by editor decision (29 Nov 2026).
5. **Not committed:** nothing for this edition is committed to git; the episode folder and WEEKLY working files are untracked. The editor decides whether and how to commit. Large video files would need handling outside normal git, since GitHub rejects files over 100 MB.
