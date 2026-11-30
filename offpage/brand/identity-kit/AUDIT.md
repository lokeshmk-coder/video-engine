# OFFPAGE: audit of the existing brand assets

Audited 2026-11-24. Source: `offpage/brand/` (46 files). Nothing in the source directory was modified. Every original is byte-identical to a SHA-256 snapshot taken before work began (see QC-REPORT.md).

## 1. What exists

| Asset | Files | Notes |
|---|---|---|
| Wordmark, ink | `logo/offpage-wordmark.svg`, `-2000.png`, `-800.png` | Traced artwork, one path per letter plus a `<circle>` full stop. viewBox 4425 × 964 (aspect 4.59 : 1). PNG files are 2000×436 and 800×174, transparent. |
| Wordmark, reverse | `logo/offpage-wordmark-reverse.svg`, `-2000.png`, `-800.png` | Same geometry. Ivory letters, signal full stop. |
| Geometry | `logo/offpage-wordmark.json` | Cap height 962 units, width 4.60 × cap. Stems 216–218. Full stop r = 165 (0.343 × cap), 54 units clear of the E, on the baseline. |
| Tokens | `brand.mjs`, `categories.mjs`, `formats.mjs`, `bumpers.mjs` | Palette, derived paper tones, type roles, label styles, pillars, safe zones, intro/outro rules. |
| Fonts | `fonts/` | Space Grotesk, Playfair Display (+ italic), Inter, IBM Plex Mono (400/500/600), Barlow Condensed 800. All OFL 1.1, with checksums. |
| Reference board | `reference/00`–`18` | Raster crops of the approved board v1.0 (1536×1024). They are not vector, not transparent and not editable. |
| Textures | `textures/` | **Empty.** |

## 2. Colours

`brand.mjs` matches the brief exactly: Ink/Charcoal `#171717`, Ivory `#F1EDE2`, Signal Yellow `#F1CC3D`. The board's printed hex labels agree.

The board's raster pixels drift from these values. The yellow samples at about `#F8C508` and the ink at about `#151514`. That is a rendering artefact of the board image, not a second palette. The kit uses the hex values throughout.

## 3. Mark construction (measured, because the marks had no vector source)

| Mark | Source crop | Construction used in the kit |
|---|---|---|
| Stacked logo | `17-logo-stacked.png` (wordmark cap 50 px) | MEDIA cap 0.32 × wordmark cap, 2.92 × cap wide, 0.26 × cap below the baseline. Signal rule 0.10 × cap thick, 2.52 × cap wide. Tagline cap 0.18, 4.30 × cap wide. All centred. Accuracy is about ±2 % (1 px at this crop size). |
| Horizontal + tagline | `16-logo-horizontal.png` | Tagline cap 0.166 × wordmark cap, 0.198 × cap below the baseline, 85.4 % of the logo width, centred. |
| O-dot | `01-mark-o-dot.png` (117 px disc) | Disc. A near-circular O ring (48 × 49 px, stroke about 12.5 px). A dot of diameter 0.347 × O height that sits on the O's baseline. **The O is not the wordmark's O:** the wordmark O has an aspect of 0.774, and the mark's O is almost round. The mark was rebuilt from its own measurements. Its dot ratio (0.347) matches the wordmark (0.343). |
| Folded paper | `18-mark-folded-paper.png` | Ink square. The top-right corner is folded along a 45° line from 45 % across the top, and the flap is shown in signal yellow with a rounded curl. A flat version and a "dimensional" version (gradient and shadow, as on the board) are both supplied. |

## 4. Templates that existed before this kit

There were no editable templates. The covers, carousel, thumbnail, intro, outro and labels existed only as raster crops on the board. Motion versions of the intro and outro exist as code in `paper/js/bumpers.js`.

## 5. Variants missing before this kit

The source `logo/README.md` lists these as missing: the stacked logo, the `OFFPAGEMEDIA.` lock-up, the tagline lock-up, the folded-paper mark, the O-dot mark and the avatar. Also missing: mono black and mono ivory versions, a favicon package, a YouTube avatar, pillar badges as artwork, and texture files.

## 6. Inconsistencies found (to decide; nothing was changed in the source)

1. **Outro buttons.** The board's outro shows LIKE / SUBSCRIBE / GET NOTIFIED icons. `bumpers.mjs` (approved 2026-11-15) says *"No like / subscribe buttons and no platform-specific elements, on any platform."* The kit follows `bumpers.mjs`.
2. **`OFFPAGEMEDIA.` one-line lock-up.** It appears on the board (intro frame 3 and the outro), but the traced wordmark has no artwork for M, D or I. The kit does **not** invent those letters. Its intro and outro use the stacked OFFPAGE. / MEDIA lock-up instead, as `paper/js/bumpers.js` already does. This is listed as a gap.
3. **Brand name.** `brand.mjs` sets `IDENTITY.name = 'OFFPAGEMEDIA'`, but the brief says the official brand is **OFFPAGE**. The kit uses OFFPAGE as the public name, and OFFPAGE MEDIA only inside the stacked logo, as on the board. `brand.mjs` was not changed.
4. **Tagline punctuation.** The brief and the board use "Beyond the Obvious." with a full stop. `brand.mjs` has `'Beyond the Obvious'` without one. The kit uses the full stop in running text, and drops it in the all-caps logo lock-ups as the board does.
5. **Pillar badges.** On the board, "OFFPAGE" in the badges has no full stop, and its letters look narrower than the wordmark (closer to condensed type). The kit builds the badge from the traced wordmark letters without the full stop. **Please confirm this.**
6. **Colour naming.** The board says "Ink" and the brief says "Charcoal". The kit labels the colour "Charcoal (Ink)" and keeps the token name `ink`.
7. **Typography.** The board lists four faces. Barlow Condensed was approved on 2026-11-15 for NOW headlines only, and the kit documents it that way. The board's sample text contains typos ("Timestapps", "How Yoal Phone"). They were not copied.
8. **Textures.** `textures/` is empty, and the board's crumpled paper is a photograph. The kit's textures are generated (SVG filters plus torn-edge geometry). They are close in spirit to the board but are not the board image.
9. **Website (read only, nothing changed).** `src/components/layout/Wordmark.tsx` is a typeset Barlow approximation with a yellow underline instead of the yellow full stop. Its own comment says "Swap for the official logo asset when available". `src/app/icon.svg` uses an Arial Narrow "O". `layout.tsx` does not load Space Grotesk. All three differ from the official identity and are candidates for the review step.

---

# v1.2 refinement (2026-11-24)

The visual direction of board v1.1 is approved. This pass applies the approved decisions and the required corrections, and adds the missing deliverables. The original source files are still unchanged: QC re-checks all 46 against `_source/source-snapshot.sha256`.

## Approved decisions, as applied

| # | Decision | Where it is applied |
|---|---|---|
| 1 | OFFPAGE is the official public name | All documents. "OFFPAGE MEDIA" appears only inside the stacked lock-up. |
| 2 | Primary logo = OFFPAGE. with the tagline | `logos/svg/offpage-logo-horizontal-tagline-*` is labelled "Primary logo" on the board and in guidelines §3. The wordmark alone is the short form, for widths below 200 px. |
| 3 | The stacked OFFPAGE. / MEDIA is secondary | Labelled "Secondary lock-up" on the board and in guidelines §4. |
| 4 | No one-line OFFPAGEMEDIA. logo | Not built. Listed under incorrect usage. |
| 5 | O-dot and folded paper approved | Listed as supporting marks. The folded paper is decorative only. |
| 6 | NOW, DISCOVER, FILES and WEEKLY badges approved | Brand architecture added (guidelines §2, the board, USAGE-GUIDE). |
| 7, 8 | Palette and the five typefaces approved | No change. |
| 9 | FILES intro optional; outro platform-neutral | Unchanged artwork. The wording in the board and guidelines now says so explicitly. |
| 10 | Simplified O-dot for small sizes | It is the YouTube avatar and the 16/32 px favicon, and is documented for any use below 24 px. |

Interpretation, for the record: inside the logo lock-up the tagline stays in tracked capitals without the full stop, exactly as on the approved board. In running text it is written "Beyond the Obvious."

## Required corrections

1. **Domain.** Every displayed domain now reads **offpage.in**. It comes from a single constant (`_source/lib.mjs`) and appears on the share images, the Story, the WEEKLY cover, the board, the guidelines, the README and the USAGE-GUIDE.
   - QC scans every SVG, HTML, MD, JSON and manifest file in the kit for the retired domain and finds none. The generators contain no hard-coded copy of it either.
   - **Outside the kit, unchanged:** the live website still sets `domain: "offpagemedia.net"` and `url: "https://offpagemedia.net"` in `src/lib/site.ts`. Updating them is an apply-stage task.
   - **Still to confirm:** the handle `@offpagemedia` (from `brand.mjs`) was not part of the correction and is unchanged. Please confirm it is still correct.
2. **Accessible colour.** Guidelines §9 adds a full matrix of text/background pairs with WCAG ratios, plus usage rules. Yellow text on ivory, and ivory on yellow (1.34 : 1), are banned at any size.
   - Every one of the 99 live text runs in the templates was measured against its real rendered background, with opacity included. All pass AA; the lowest is 7.83 : 1.
   - No yellow text sits on ivory anywhere.
   - Two video texts were at 26 px, below the brand's own 28 px floor in `brand.mjs` STANDARDS. They are now 28 px.
3. **Avatar legibility.** Each avatar was rasterised at 10 typical platform display sizes, on desktop at 1× and in the apps at 3×:

   | Avatar | Legible | Fails at |
   |---|---|---|
   | Board (stacked) | 6 / 10 | Instagram feed (app 32 pt and web 32 px), YouTube watch page (web 40 px), YouTube comments (web 24 px) |
   | Wordmark | 7 / 10 | Desktop-web list sizes only |
   | O-dot | 10 / 10 | — |

   **Recommendation:** the wordmark avatar for Instagram and the O-dot avatar for YouTube. Display sizes are approximate and change with platform redesigns.
4. **Clear space and minimum sizes, with evidence.**
   - **Clear space:** measured from the approved board. The tightest spacing is 0.73 X (the thumbnail's top edge, from `reference/11`); inside the lock-ups, elements come as close as 0.198 X and 0.26 X. The rule is therefore a ½ X minimum and a ¾ X standard. Every wordmark placement in the templates now keeps ¾ X (lowest 0.83 X), and every badge keeps ½ its cap height.
   - **Minimum sizes:** each logo file was rasterised at 40–160 px and probed pixel by pixel (counters, letter gaps, E arms, the full stop). Both colourways pass from 64 px, so the documented minimum is 80 px. Lock-up minimums follow a 7 px cap-height floor for supporting text. Print sizes are still proposals and have not been press-tested.
5. **Master brand, pillars and series.** Guidelines §2 adds a three-tier architecture: master brand → pillars → series.
   - The full stop belongs to the master brand only.
   - Pillar badges use the yellow block.
   - WEEKLY uses a neutral block. **This is changed from v1.1**, where WEEKLY on dark grounds turned yellow and was indistinguishable from a pillar badge; on dark grounds it is now an ivory block.
6. **Source assets.** None were modified (SHA-256 verified).

## Missing deliverables, now supplied

| Deliverable | Files |
|---|---|
| Website Open Graph image | `web/` site default and article template, 1200 × 630. Tested at large-card, compact-card, X 2:1 and messaging-square sizes. |
| Instagram 3:4 profile-grid guidance | Reel covers were re-laid out (v1.1 badges sat at y 170 and would have been cut off). Key content now sits in y 300–1498, inside both the 3:4 grid crop and the Reels UI-safe area. 1:1 covers keep key content in x 135–945. A 3:4 carousel format was added. Test renders: `exports/display-tests/`. |
| Final 1:1 and 16:9 safe areas | `_source/safe-areas.mjs`, guidelines §15 and `exports/guides/`. `brand/formats.mjs` is unchanged; copy the values in at the apply stage. |
| Consolidated usage guide | `USAGE-GUIDE.md`, mirrored as guidelines §22. |

## Other fixes found during verification

- **Italic headlines.** Playfair italic overhang put five headlines 4–12 px outside the left text margin. Their positions were corrected; layout check: 0 issues.
- **Lower third.** It now sits above the 16:9 caption zone (y < 880).
- **3:4 carousel headline.** Enlarged to stay at or above 12 pt in the mobile grid.
- **Share-image domain.** Enlarged for compact cards.

## Remaining gaps

- Templates still use grey image placeholders; real duotone photography is needed.
- CMYK and Pantone values are not press-verified.
- Platform display sizes are approximations; check on real devices at the apply stage.
- Applying the kit is not done: website domain constant, favicon and OG wiring, the `Wordmark.tsx` replacement, the `formats.mjs` values, and social profile pictures.

---

# v1.2.1 domain correction (2026-11-25)

The registered and approved domain is **offpagemedia.net**. The v1.2 correction to "offpage.in" is withdrawn.

- **What changed:**
  - The kit's single domain constant (`_source/lib.mjs`).
  - The QC domain rule (`_source/qc.py`).
  - The README.
  - All generated deliverables, regenerated from those three: share images, the Story and WEEKLY cover templates, guides, the board, the guidelines (HTML and PDF), the USAGE-GUIDE, and the PNG exports.
- **What did not change:** the 46 original brand source files (SHA-256 verified), and every artwork rule.
- **Historical note:** the v1.2 section above still mentions offpage.in. It is kept as the record of what was done then, and is superseded by this note.
- **Website:** it already used offpagemedia.net throughout. Its share images were re-rendered with OFFPAGEMEDIA.NET when they were integrated.
