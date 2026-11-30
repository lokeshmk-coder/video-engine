# OFFPAGE asset usage guide (v1.2)

**Who this is for:** anyone placing OFFPAGE brand assets on the website, social accounts, video or print. It answers which file to use, where, at what size, and what never to do. The rules themselves, with their evidence, are in `guidelines/offpage-brand-guidelines.pdf`.

**Status:** approved visual direction, final refinement pending approval. Nothing here has been applied yet.

## The brand in one minute

- **Name:** OFFPAGE, always in capitals.
- **Website:** offpagemedia.net.
- **Handle:** @offpagemedia.
- **Tagline:** Beyond the Obvious.
- **Primary logo:** OFFPAGE. with the tagline (`logos/svg/offpage-logo-horizontal-tagline-*`). Use the wordmark alone below 200 px wide.
- **Secondary lock-up:** the stacked OFFPAGE. / MEDIA. There is no one-line OFFPAGEMEDIA. logo.
- **Supporting marks:** the O-dot (small sizes, apps, favicon) and the folded paper (decorative only).
- **Architecture:** master brand OFFPAGE. → editorial pillars NOW, DISCOVER and FILES (yellow-block badges, one per story) → the series OFFPAGE WEEKLY (neutral-block badge, never yellow).
- **Colours:** Charcoal #171717, Ivory #F1EDE2 and Signal Yellow #F1CC3D. Nothing else.
- **Type:** Space Grotesk (brand and UI), Playfair Display (DISCOVER, FILES, editorial), Barlow Condensed (NOW headlines only), Inter (body), IBM Plex Mono (labels and data).

## Which file for which job

| Job | File | Notes |
|---|---|---|
| Website header (light) | `logos/svg/offpage-logo-horizontal-primary.svg` | Wordmark short form; ≥ 80 px wide; ½ X clear space |
| Website header (dark) / footer | `logos/svg/offpage-logo-horizontal-reverse.svg` | On ink only |
| Hero, about page, print cover | `logos/svg/offpage-logo-horizontal-tagline-primary.svg` | Primary logo; ≥ 200 px wide |
| Favicon | `favicon/favicon.svg + favicon.ico` | The .ico uses the small cut at 16/32 px |
| Apple / Android home screen | `favicon/apple-touch-icon.png, android-chrome-192/512.png, maskable-512.png` | Sample manifest: favicon/site.webmanifest |
| Share image (og:image) | `web/png/offpage-og-default-1200x630.png` | Article template: web/svg/offpage-og-article-1200x630.svg |
| Instagram profile picture | `avatars/png/offpage-avatar-instagram-wordmark-1080.png` | Recommended (passes feed size); board avatar: offpage-avatar-instagram-1080.png |
| YouTube profile picture | `avatars/png/offpage-avatar-youtube-800.png` | Simplified O-dot |
| Reel / Short cover | `social/svg/offpage-reel-cover-{now,discover,files}-9x16.svg` | Key content in y 300–1498 |
| Feed post / carousel | `social/svg/offpage-ig-carousel-{cover,slide}-{4x5,3x4,1x1}.svg` | 4:5 or 3:4 recommended |
| Instagram story | `social/svg/offpage-ig-story-9x16.svg` | Key content in y 250–1670 |
| YouTube thumbnail | `social/svg/offpage-yt-thumbnail-16x9.svg` | Keep the bottom-right 180 × 80 px clear |
| WEEKLY issue cover | `editorial/svg/offpage-weekly-cover-4x5.svg` | Series badge: logos/svg/offpage-badge-weekly-on-*.svg |
| Section / pillar marker | `logos/svg/offpage-badge-{now,discover,files}-on-{light,dark}.svg` | One per item |
| Video intro (FILES, optional) | `video/svg/offpage-intro-frame-{1,2,3}-16x9.svg` | Reference frames; animation lives in paper/js/bumpers.js |
| Video outro | `video/svg/offpage-outro-{16x9,9x16}.svg` | 1–1.5 s, no engagement buttons |
| On-screen watermark | `video/png/offpage-watermark-overlay-16x9.png` | Or offpage-watermark-wordmark-600.png / -odot-160.png |
| Lower third / labels | `video/svg/offpage-lower-third-title-16x9.svg, offpage-label-*.svg` | Above y 880 (caption zone) |
| Documentary title card | `video/svg/offpage-documentary-title-card-16x9.svg` | OFFPAGE FILES |
| One-colour print / emboss | `logos/svg/offpage-logo-*-mono-black.svg` | Or mono-ivory on dark |
| Square / avatar-like spaces | `logos/svg/offpage-logo-stacked-compact-*.svg` | Secondary lock-up; ≥ 100 px |
| Decorative paper | `elements/svg/offpage-torn-strip-*.svg, offpage-paper-*.svg` | Never behind the logo inside its clear space |

## Sizes and spacing

| Item | Minimum | Clear space |
|---|---|---|
| Wordmark | 80 px wide (tested floor 64 px), 20 mm in print | ½ X minimum, ¾ X standard (X = cap height) |
| Primary logo (with tagline) | 200 px, 40 mm | ½ X / ¾ X |
| Stacked compact | 100 px, 25 mm | ½ X |
| Stacked with tagline | 180 px, 40 mm | ½ X |
| O-dot | 24 px full disc; small cut at 16–23 px | ¼ of the disc diameter |
| Badges | cap height 14 px, 3 mm | ½ cap height |

## Safe areas (final)

- **Reels / Shorts covers and frames (9:16)** (1080 × 1920): text in x 64–1016, y 300–1498. Avoid: action rail (brand/formats.mjs). Crops: Profile grid 3:4 (x 0–1080, y 240–1680); Feed preview 4:5 (x 0–1080, y 285–1635).
- **Instagram Stories (9:16)** (1080 × 1920): text in x 64–1016, y 250–1670.
- **Feed post / carousel 4:5 (recommended feed format)** (1080 × 1350): text in x 64–1016, y 64–1286. Crops: Profile grid 3:4 (x 34–1046, y 0–1350).
- **Feed post / carousel 3:4 (matches the profile grid)** (1080 × 1440): text in x 64–1016, y 64–1376.
- **Feed post / carousel 1:1** (1080 × 1080): text in x 60–1020, y 60–1020. Crops: Profile grid 3:4 (x 135–945, y 0–1080).
- **Video 16:9 (OFFPAGE FILES, YouTube)** (1920 × 1080): text in x 96–1824, y 54–1026. Avoid: caption zone (brand/formats.mjs caption top 880): no graphics during captioned speech.
- **YouTube thumbnail** (1280 × 720): text in x 56–1224, y 36–684. Avoid: duration badge.
- **Website Open Graph / share image** (1200 × 630): text in x 60–1140, y 40–590. Crops: X / Twitter 2:1 (x 0–1200, y 15–615); Messaging square (x 285–915, y 0–630).

Overlay guides are in `exports/guides/`.

## Colour pairs for text

- **Always fine:** ink on ivory (15.3 : 1), ivory on ink (15.3 : 1), ink on yellow (11.5 : 1).
- **Yellow text on ink (11.5 : 1):** only for short accents, such as the handle, the WEEKLY masthead, an issue number or a single "?".
- **Never:** yellow text on ivory, or ivory text on yellow (1.34 : 1), at any size.

## Profile pictures

- **Instagram:** `avatars/png/offpage-avatar-instagram-wordmark-1080.png`. It is legible at every Instagram app size, including the 32 pt feed. The board avatar `offpage-avatar-instagram-1080.png` fails at 32 pt.
- **YouTube:** `avatars/png/offpage-avatar-youtube-800.png`, the simplified O-dot. It is legible at every size tested, down to 24 px.

## Working with templates

1. Install the fonts from `brand/fonts/`. The SVG templates keep their text live and editable.
2. Replace each grey `img-*` pattern with a monochrome photograph mapped to a duotone from ink to ivory.
3. Each yellow highlight is the `<rect class="highlight">` just before its text. Resize it when you change the copy.
4. Keep readable content inside the safe areas above. Photographs and torn paper may bleed off the edge.
5. Export at the template's own size: 9:16 at 1080 × 1920, 4:5 at 1080 × 1350, 3:4 at 1080 × 1440, 16:9 at 1920 × 1080, thumbnails at 1280 × 720, share images at 1200 × 630.

## Never

- Redraw, retype, stretch, recolour or outline the wordmark.
- Move the full stop, or add it to a badge ("OFFPAGE. NOW").
- Invent an OFFPAGEMEDIA. one-line logo, or any new mark or lock-up.
- Put two badges on one item. Use the yellow block for WEEKLY.
- Add like, subscribe or notify graphics, or platform logos.
- Use any website address other than offpagemedia.net.

## Rebuilding the kit

Run `node brand/identity-kit/_source/build-all.mjs` from `offpage/`. It renders every asset, runs the tests, builds the board and guidelines, and writes QC-REPORT.md.
