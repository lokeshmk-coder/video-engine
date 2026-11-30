# OFFPAGE WEEKLY 001 · Reel cover artwork · QC

**Status:** artwork for review. Not uploaded, published, scheduled, committed or pushed. Built 29 Nov 2026 by `../build/build-cover.mjs`.

## Files
| File | Use | Size |
|---|---|---|
| `offpage-weekly-001-instagram-cover.png` | Instagram Reel cover | 1080 × 1920, PNG, 1.1 MB |
| `offpage-weekly-001-youtube-thumbnail.png` | YouTube Shorts thumbnail | 1080 × 1920, PNG, 1.1 MB (under YouTube's 2 MB thumbnail limit) |
| `offpage-weekly-001-youtube-thumbnail.jpg` | The same thumbnail as JPG, if a JPG is preferred | 1080 × 1920, 0.56 MB |
| `offpage-weekly-001-instagram-cover.svg`, `offpage-weekly-001-youtube-thumbnail.svg` | **Editable sources** in the kit's template format (SVG). Hook, edition and tagline are live text; the WEEKLY masthead is outlined artwork, as in the kit template | — |
| `qc/qc-instagram-crops.png` | Full 9:16, feed 4:5 crop, profile-grid 3:4 crop and a 130 px grid tile | — |
| `qc/qc-youtube-small.png` | Full 9:16 and Shorts tiles at 180, 120 and 90 px wide | — |
| `qc.json` | Measured boxes of every text and logo element, as rendered | — |

No existing file was overwritten (the folder was new). The build script picks a `-v2`, `-v3` … name if one already exists.

## Copy (verbatim from the brief; nothing else on the artwork)
- **Hook:** ANNOUNCED. / APPROVED. / DEFERRED.
- **Title:** OFFPAGE WEEKLY (official wordmark + WEEKLY masthead).
- **Edition:** 001 · 21–28 NOVEMBER 2026. The dates match the approved carousel and the Reel (21–28 Nov 2026).
- **Tagline:** The week, in perspective. (Instagram cover only; see the deviations below.)
- **Instagram cover extra:** ISSUE 001 at top right, as in the WEEKLY cover template.
- Spelling checked against the brief.
- No figures, story names, flags, money imagery or other claims.

## Logo and brand assets
- **Wordmark:** the official traced OFFPAGE. artwork (`brand/logo/offpage-wordmark.json`), placed by the kit's own `wordmark()` helper. It uses one uniform `scale()` (0.0520 on Instagram, 0.0603 on YouTube), with no stretch, skew or recolour beyond the kit's reverse colourway (ivory letters, signal full stop). Its cap height is 50 / 58 px, so it is 230 / 267 px wide, above the 80 px minimum, with clear space above the ½ X minimum.
- **WEEKLY masthead:** outlined Barlow Condensed 800 in signal yellow on ink, built with the same helper and settings as `editorial/svg/offpage-weekly-cover-4x5.svg` and the approved Issue 001 carousel cover.
- **Identity kit:** read only, never written. Zero files under `brand/` were modified (checked by modification time after the build).

## Typography
| Element | Typeface | Size (Instagram / YouTube) |
|---|---|---|
| Hook | Space Grotesk 700, capitals, ink on torn ivory strips | 145 / 153 px (cap height 102 / 107 px) |
| Masthead | OFFPAGE. wordmark + WEEKLY (Barlow Condensed 800 outlines) | cap 50 + 118 / 58 + 150 px |
| Edition, ISSUE 001 | IBM Plex Mono 600, tracked | 30 / 34 px; 28 px |
| Tagline | Playfair Display Italic 700 | 54 px (Instagram only) |

## Colour and contrast (palette only: #171717, #F1EDE2, #F1CC3D)
| Pair | Where | Contrast |
|---|---|---|
| Ink on ivory | Hook | 15.3 : 1 |
| Ivory on ink | Edition, tagline, wordmark | 15.3 : 1 |
| Signal on ink | WEEKLY masthead and ISSUE 001 (short accents the guidelines allow) | 11.5 : 1 |

No yellow-on-ivory or ivory-on-yellow text. Signal is used only for the masthead, the issue number, a short rule above the edition and the torn corner. There are no gradients, glows, 3-D effects, icons, flags or photographs.

## Safe areas (measured on the rendered artwork, rotations included)
**Instagram Reel cover:** all text and logo inside x 64–1016, y 300–1498 (kit rule: top UI and bottom 22 %).
- Masthead y 344–538.
- Hook y 694–1269.
- Edition and tagline y 1346–1477.
- Both grid crops keep every text and logo element: the 4:5 feed crop (y 285–1635) and the 3:4 profile grid (y 240–1680). This also meets the brief's central 1080 × 1350 area.
- Only paper decoration lies in the bottom UI zone.

**YouTube Shorts thumbnail:** all text and logo inside x 40–1040, y 200–1440.
- Masthead y 280–518.
- Hook y 627–1241.
- Edition y 1320–1364.
- The top-right corner (Shorts menu) and the bottom ≈25 % (title overlay on shelf tiles) carry no text.

**Both:** nothing clipped (every box inside 0–1080 × 0–1920) and no overlapping text.

## Mobile legibility
- **Instagram profile grid tile (≈130 px wide on a phone):** ANNOUNCED. APPROVED. DEFERRED. and WEEKLY are clearly readable. The edition and tagline are not readable at that size, which is expected for secondary text (see `qc/qc-instagram-crops.png`).
- **YouTube Shorts tiles at 180, 120 and 90 px wide:** the hook and WEEKLY stay readable down to 90 px (`qc/qc-youtube-small.png`).
- **Hook size on a phone:** the Instagram hook is about 37 pt cap height on a 390-pt-wide phone at full size.

## Editorial check
- **No implied approval or disbursement.** The three words are equal-weight status labels: same size, same ivory strip, no highlight on APPROVED. They carry no amounts, story names or money imagery, so the cover does not suggest that any proposal or announced funding has been approved or paid.
- **Consistency with Issue 001.** The design matches the approved Issue 001 package:
  - the carousel cover: wordmark over the WEEKLY masthead, ISSUE 001, ink ground, torn ivory paper and a signal corner;
  - the Reel's opening: the same three words on torn ivory strips over ink.

## Deviations from the brand guidelines and templates
1. **No WEEKLY 9:16 cover template exists in the kit** (Reel covers exist only for NOW, DISCOVER and FILES). The layout combines the WEEKLY 4:5 cover's masthead with the 9:16 Reel cover's safe areas and torn footer.
2. **The tagline is set in Playfair Display Italic.** The guidelines reserve Playfair for DISCOVER, FILES and editorial use. The approved WEEKLY 001 carousel cover already uses Playfair Italic for its deck, so this follows that precedent. Space Grotesk is used for the headline, as the brief requires.
3. **The YouTube thumbnail omits the tagline and ISSUE 001.** The tagline is unreadable at shelf size, and the top-right corner carries YouTube's menu. The edition line keeps "001". These are deliberate platform adjustments.
4. **No domain line.** The kit's WEEKLY cover carries OFFPAGEMEDIA.NET. It is left out because the brief rules out extra text, and on a 9:16 cover it would sit in the UI zone.

## Rebuild
`node episodes/weekly/001-week-of-28-nov-2026/build/build-cover.mjs` (from `offpage/`). It needs the brand fonts in `brand/fonts/` and Playwright's Chromium via `tools/lib/common.mjs`.
