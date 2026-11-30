# OFFPAGE Brand Identity Kit v1.2

This is the production asset system for **OFFPAGE** (website: **offpagemedia.net**). It is built only from the approved identity: the traced wordmark in `../logo/`, the tokens in `../brand.mjs`, and the reference board in `../reference/`.

**Status:** the visual direction was approved at v1.1. v1.2 is the refinement pass and **awaits final approval**. Nothing from this kit has been applied to the website, the social accounts or the video pipeline.

## Start here

| File | What it is |
|---|---|
| `guidelines/offpage-brand-guidelines.pdf` | The brand guidelines: 22 pages, A4 landscape, with the evidence behind every numeric rule. An HTML version sits next to it. |
| `exports/board/offpage-master-brand-board.png` | Master brand board v1.2 (3000 × 2000). |
| `USAGE-GUIDE.md` | Consolidated usage guide: which file for which job, sizes, safe areas and the rules that must not be broken. |
| `AUDIT.md` | Audit of the source assets, the approved decisions, and the v1.2 corrections. |
| `QC-REPORT.md` | Automated quality gates, with the result of every check. |
| `INVENTORY.md` | Every file, with its format and dimensions. |

## Folders

| Folder | Contents |
|---|---|
| `logos/` | The primary logo (wordmark with tagline), the wordmark alone, and the stacked secondary lock-up (full and compact), each in primary, reverse, mono-black and mono-ivory. Also the O-dot and folded-paper marks, and the NOW, DISCOVER, FILES and WEEKLY badges for light and dark grounds. `svg/` holds the masters; `png/` holds transparent exports. |
| `favicon/` | `favicon.svg`, `favicon.ico` (16/32/48 px, using the small cut), PNGs, the small cut, the Apple touch icon, Android 192/512, a maskable icon and a sample `site.webmanifest`. |
| `avatars/` | Instagram avatar (wordmark, recommended), Instagram avatar (board, stacked), and YouTube avatar (O-dot). |
| `social/` | Reel covers for NOW, DISCOVER and FILES (9:16). Carousel cover and slide in 4:5, 3:4 and 1:1. Story (9:16). YouTube thumbnail. |
| `web/` | Open Graph share images: the site default and an article template (1200 × 630). |
| `editorial/` | OFFPAGE WEEKLY issue cover (4:5). |
| `video/` | Intro reference frames (FILES only, optional), outros in 16:9 and 9:16, watermarks, a lower third, four labels and the FILES title card. |
| `elements/` | Torn paper strips, crumpled paper and paper grounds. |
| `exports/` | The board, guideline page previews, safe-area guides, display-size tests, the overlay preview and the QC evidence (`exports/qc/`). |
| `_source/` | Generators, final safe-area values (`safe-areas.mjs`), tests, and the SHA-256 snapshot of the original source assets. |

## Rebuild and verify

Run this from the `offpage/` folder:

```
node brand/identity-kit/_source/build-all.mjs
```

It runs these steps in order:
1. Render all SVG and PNG files, plus `favicon.ico`.
2. Run the size sweep, the avatar display tests, the layout check and the contrast data capture.
3. Run the display-size tests.
4. Build the board, the guidelines (PDF and HTML) and `USAGE-GUIDE.md`.
5. Write `INVENTORY.md` and `QC-REPORT.md`.

The pipeline writes only inside `identity-kit/`. QC confirms that every original file in `brand/` still matches its pre-work SHA-256.

## Working with the templates

- **Logos.** Logo files are outlined vector art and need no fonts.
- **Fonts for templates.** Templates keep their text live: install the fonts from `../fonts/` before editing them in Illustrator, Figma or Inkscape.
- **Highlights.** Each yellow highlight is the `<rect class="highlight">` just before its text. Resize it when you change the copy.
- **Photographs.** Replace each grey `img-*` pattern with a duotone photograph mapped from ink to ivory.
- **Safe areas.** The final values are in `_source/safe-areas.mjs`, guidelines section 15 and `USAGE-GUIDE.md`.
