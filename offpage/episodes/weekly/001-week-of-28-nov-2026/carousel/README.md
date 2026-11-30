# OFFPAGE WEEKLY 001: publishing package

**Status:** final artwork for editorial approval. **Not published, scheduled, uploaded or committed.**
**Target:** Instagram carousel, Sat 28 Nov 2026, 18:00 IST (to be posted manually after approval).

## Contents

| Path | What it is |
|---|---|
| `upload-jpg/offpage-weekly-001-01.jpg` … `-13.jpg` | **Files to upload**, in this order. 1080 × 1350 (4:5), sRGB, JPEG at highest quality. |
| `png/` | Lossless masters of the same 13 slides |
| `svg/` | Editable sources (live text, kit fonts) |
| `mobile/` | Each slide at 390 px wide, the size it appears in a phone feed (QC only) |
| `offpage-weekly-001-contact-sheet-mobile.png` | All 13 slides at phone size on one sheet |
| `publishing/caption.txt` | Final caption, hashtags included (1,037 characters; Instagram's limit is 2,200) |
| `publishing/alt-text.md` | Alt text for each slide |
| `QC-REPORT.md` | Slide-by-slide quality-control report |
| `qc.json` | Machine measurements behind the QC report |
| `../build/build-carousel.mjs` | Rebuilds everything: `node build/build-carousel.mjs` from the episode folder |

## Posting steps (manual, after approval)

1. Choose New post → select the 13 JPEGs **in file-name order** (01 first).
2. Keep the crop at the original 4:5. Do not let Instagram crop to 1:1.
3. Paste `publishing/caption.txt` exactly.
4. Advanced settings → Accessibility: paste each slide's alt text.
5. No location, no collaborator tags, no music.

Related records: `../manuscript.md` (Rev 3) and `../verification.md` (Rev 3).
