# OFFPAGE NOW — THE DAILY BRIEF 001: post-publication cleanup plan (AUDIT ONLY)

Audited 30 Nov 2026. **Nothing has been deleted, moved or modified.** This plan waits for the editor's approval.

Scope: `offpage/episodes/now/daily-brief-001/` (62 files, **193.18 MB**). The whole folder is **untracked by git**, so any deletion here is permanent: there is no git copy to restore from.

## Key findings

1. **Every file in this folder is a byte-identical copy** (verified by SHA-256) of a file that still exists under `offpage/reel/`. The folder is the archive copy; `reel/` is the production working area.
2. **No exact duplicates exist inside the folder.** The near-duplicate stills (`07-closing` vs `at-62.80`, `99-outro` vs `at-64.20`, `01-opening` vs `at-2.90`) are different frames.
3. **The four `at-*.png` stills are superseded intermediates.** They come from the first stills pass (22:16), before the copy and tone fixes. The numbered stills are from the final pass (22:18–22:19).
4. **Referenced by code or config:** only `script.txt`. It is cited, with its sha256, in `reel/reels/now-daily-brief-001.json` and in `reel/narration/now-daily-brief-001.script.json`. `research.md` is cited in a comment in `reel/src/now/db1.ts`, and `credits.md` in `offpage/assets/imagery/CREDITS.md`. All three are KEEP.
5. **Not shared with other episodes:** no other episode references any file here. The shared assets this episode uses live outside the folder and are not in scope: the original photos in `offpage/assets/imagery/daily-brief-001/` and `now-006/` (the Jansen photo is shared with NOW 006), the map in `offpage/assets/maps/`, and brand assets in `offpage/brand/`.
6. **Missing publishing records:** the folder has **no CAPTION.md and no publication record** (published caption, platform URLs, publication time). The CC BY-SA photos require credits with licence links in the caption, so the caption as published should be recorded here.
7. **Naming:** the brief's `SOURCES.md` and `CREDITS.md` correspond here to `research.md` (sources and fact-check) and `credits.md` (image, map, music and voice licences).

## File inventory

All files modified 2026-11-30, between 22:04 and 23:24.

### KEEP (18 files, 76.11 MB)

| Path | Type | MB | Reason |
|---|---|---|---|
| `final/offpage-now-daily-brief-001.mp4` | MP4 (H.264/AAC) | 56.65 | Published master |
| `final/offpage-now-daily-brief-001.srt` | Subtitles | 0.00 | Publishing metadata |
| `final/cover.png` | PNG | 3.06 | Cover frame; may have been used for publication (uncertain, so keep) |
| `final/cover-grid-4x5.png` | PNG | 1.82 | Grid-crop cover (uncertain, so keep) |
| `final/cover-grid-3x4.png` | PNG | 1.92 | Grid-crop cover (uncertain, so keep) |
| `script.txt` | Text | 0.00 | Approved script; referenced by config (sha256) |
| `research.md` | Markdown | 0.01 | Sources and fact-check |
| `credits.md` | Markdown | 0.00 | Image licences and attribution |
| `qa-report.md` | Markdown | 0.00 | QA record |
| `qa/BUILD.md` | Markdown | 0.00 | Reproduction record and hashes |
| `qa/qa.json` | JSON | 0.00 | QA results |
| `qa/verify.json` | JSON | 0.00 | Format and loudness verification |
| `voiceover/narration.wav` | WAV | 11.53 | Approved frozen narration |
| `voiceover/timing.json` | JSON | 0.01 | Narration word timings (drives cues and subtitles) |
| `voiceover/stt-check.json` | JSON | 0.00 | Narration verification record |
| `voiceover/now-daily-brief-001.script.json` | JSON | 0.00 | Narration script as sent to TTS |
| `voiceover/master-mix-16lufs.report.json` | JSON | 0.00 | Master loudness record |
| `scene-assets/stills/sheet.png` | PNG | 1.08 | One-page contact sheet of all scenes (visual record) |

### REVIEW (17.72 MB)

| Path | Type | MB | Note |
|---|---|---|---|
| `voiceover/master-mix-16lufs.wav` | WAV 24-bit | 17.72 | Lossless approved audio master; the MP4 carries AAC only. It is identical to `reel/out/audio/now-daily-brief-001/alistair/ambient/master-16.wav`. Recommendation: **keep this copy** (archive) and treat the `reel/out/audio` copy as the disposable one in any later production-area cleanup. |

### DELETE CANDIDATES (43 files, 99.36 MB)

All of these are regenerable, and every one still exists byte-identical under `reel/`.

| Path | Type | MB | Why |
|---|---|---|---|
| `preview/offpage-now-daily-brief-001-PREVIEW-540x960.mp4` | MP4 | 5.86 | Review preview; a downscale of the published master (regenerable with one ffmpeg command) |
| `qa/iphone-final.png` | PNG | 14.37 | QA mock-up (regenerable by `final-qa.mjs`) |
| `qa/iphone-final-safezones.png` | PNG | 14.58 | QA mock-up (regenerable) |
| `qa/sheet-01.png` … `qa/sheet-22.png` (22 files) | PNG | 13.09 | Extracted QA frames (every third frame; regenerable from the master) |
| `scene-assets/stills/01-opening.png` … `07-closing.png`, `99-outro.png` (8 files) | PNG | 24.89 | Review stills (regenerable by `scripts/now/stills.mjs`); `sheet.png` keeps the visual record |
| `scene-assets/stills/at-2.90.png`, `at-8.00.png`, `at-62.80.png`, `at-64.20.png` | PNG | 11.75 | Superseded intermediate stills (first pass) |
| `scene-assets/plates/bombayhouse.png`, `court.png`, `factory.png`, `jansen.png`, `market.png`, `welder.png` | PNG | 14.80 | Intermediate photo crops; regenerable from the SHA-checked originals by `prepare-assets.mjs` (the originals and attribution are outside this folder and untouched) |

## Totals

| | MB |
|---|---|
| Folder total | **193.18** |
| KEEP | **76.11** |
| REVIEW (recommend keep) | **17.72** |
| DELETE CANDIDATES (43 files) | **99.36** |
| **Estimated recoverable** | **≈ 99.4 MB** (about 51% of the folder) |

## Proposed commands (NOT executed)

From the repository root, after approval. Explicit paths, no recursive delete:

```bash
cd offpage/episodes/now/daily-brief-001
# 0. record what is deleted (hashes) before deleting
sha256sum preview/offpage-now-daily-brief-001-PREVIEW-540x960.mp4 qa/iphone-final.png qa/iphone-final-safezones.png qa/sheet-*.png \
  scene-assets/stills/0*.png scene-assets/stills/99-outro.png scene-assets/stills/at-*.png scene-assets/plates/*.png > CLEANUP-DELETED.sha256
# 1. preview video
rm -- preview/offpage-now-daily-brief-001-PREVIEW-540x960.mp4
rmdir preview
# 2. QA mock-ups and extracted frames (keeps qa/BUILD.md, qa/qa.json, qa/verify.json)
rm -- qa/iphone-final.png qa/iphone-final-safezones.png
rm -- qa/sheet-01.png qa/sheet-02.png qa/sheet-03.png qa/sheet-04.png qa/sheet-05.png qa/sheet-06.png qa/sheet-07.png qa/sheet-08.png \
      qa/sheet-09.png qa/sheet-10.png qa/sheet-11.png qa/sheet-12.png qa/sheet-13.png qa/sheet-14.png qa/sheet-15.png qa/sheet-16.png \
      qa/sheet-17.png qa/sheet-18.png qa/sheet-19.png qa/sheet-20.png qa/sheet-21.png qa/sheet-22.png
# 3. review stills (keeps scene-assets/stills/sheet.png)
rm -- scene-assets/stills/01-opening.png scene-assets/stills/02-india.png scene-assets/stills/03-business.png scene-assets/stills/04-economy.png \
      scene-assets/stills/05-world.png scene-assets/stills/06-sports.png scene-assets/stills/07-closing.png scene-assets/stills/99-outro.png \
      scene-assets/stills/at-2.90.png scene-assets/stills/at-8.00.png scene-assets/stills/at-62.80.png scene-assets/stills/at-64.20.png
# 4. intermediate photo crops
rm -- scene-assets/plates/bombayhouse.png scene-assets/plates/court.png scene-assets/plates/factory.png \
      scene-assets/plates/jansen.png scene-assets/plates/market.png scene-assets/plates/welder.png
rmdir scene-assets/plates
# 5. verify the preserved set is intact
sha256sum final/offpage-now-daily-brief-001.mp4   # expect b5b596a8fb6582d2c99fa3fac2b1e6722b6cfc43b136c97fae9c56598653638d
```

After deletion, append a short "Cleanup" note to `qa-report.md` (it lists the preview, stills, plates, QA sheets and iPhone mock-ups under "Review material"; those lines would otherwise point at deleted files) and write `CLEANUP-REPORT.md`. Both edits need approval.

## Risks and dependencies

- **Irreversible:** the folder is untracked, so there is no recycle bin or git restore. The only safety net is that the same files currently exist under `reel/out/` and `reel/out/_public/`. If the production area is cleaned later, the candidates must be regenerated from the pipeline: stills and QA sheets need a Remotion render; QA sheets and mock-ups need `final-qa.mjs`, which also re-runs speech-to-text (ElevenLabs credits).
- **Corrections window:** if a correction or re-cut is needed (open items: subtitle timing, the GDP line), the stills and plates help review; they are regenerable in minutes.
- **Cover images** are kept because I cannot confirm which cover was used at publication.
- **Out of scope, untouched:** the larger production copies in `offpage/reel/` (`out/daily-brief-001` ≈ 218 MB, including a 59.7 MB muted picture render and a duplicate of the master MP4; `out/audio/now-daily-brief-001` ≈ 107 MB; `out/_public/now-daily-brief-001` ≈ 35 MB; `public/now-daily-brief-001` ≈ 18 MB; `public/photos` crops ≈ 15 MB; music renders ≈ 19 MB). That area holds about 4× the reclaimable space of this folder, but `narration/final/`, the music plan and the reel config must stay to reproduce the episode. A separate audit can cover it if wanted.
- **Never touched:** original licensed images (`offpage/assets/imagery/daily-brief-001/`, `now-006/`), `assets/imagery/CREDITS.md`, maps, brand assets, source code and config.
