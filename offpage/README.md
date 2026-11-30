# offpage/ — OFFPAGEMEDIA production

Independent of `space-shorts/`, `sciensmith-video-engine/` and `music-videos/`. Nothing here imports from them, and nothing in them was changed to create this folder.

Design authority: `brand/reference/` (approved identity board v1.0).

## Layout

```
offpage/
├── package.json            own dependency list (pinned); nothing installed yet
├── brand/
│   ├── brand.mjs           identity, 3-colour palette + derived tones, type roles, labels, standards
│   ├── categories.mjs      OFFPAGE NOW / DISCOVER / FILES profiles
│   ├── formats.mjs         9:16, 1:1, 16:9 sizes and safe zones
│   ├── reference/          approved board and crops (raster reference only)
│   ├── fonts/              four families — not downloaded yet (see fonts/README.md)
│   ├── logo/               recreated logos and marks — empty
│   └── textures/           paper textures — empty
├── tools/
│   ├── lib/base.mjs        paths, package loading, shell, hashing, API key lookup
│   ├── lib/common.mjs      base + ffmpeg / ffprobe / Chromium
│   ├── lib/stt-compare.mjs word-for-word transcript comparison (copy of the rig-v2 helper)
│   ├── modules.config.json opt-in reuse of another node_modules (currently off)
│   └── verify-env.mjs      environment check
├── paper/                  paper engine: a copy of space-shorts/doodle, to be extended
│   ├── js/engine.js, js/chars.js, index.html, vendor/rough.js
│   ├── scripts/            vo, audio-gen, mix, qa, capture, encode, sheet
│   └── episodes/hidden-n01.*   regression fixture only (see below)
└── episodes/now|discover|files/   new OFFPAGE episodes — empty
```

## Current state

The paper engine is a working copy of doodle with its scripts repointed at `tools/lib/`. Its drawing code is unchanged: it still uses doodle's palette and font. Applying the OFFPAGE identity is the next piece of work.

`paper/episodes/hidden-n01.*` is the Outlook episode kept as a **regression fixture**: after an engine change, its frames show what moved. It carries the retired "Hidden Tech" name and is never published from here. The production original stays in `space-shorts/doodle/`.

## Running

Dependencies are not installed in `offpage/`. Two ways to run:

```bash
# A. own install (needs approval; about 0.4 GB)
npm install

# B. reuse the existing install, verified compatible on 2026-11-15
OFFPAGE_MODULES_FROM=../space-shorts node tools/verify-env.mjs
```

To make B permanent, set `"modulesFrom": "../space-shorts"` in `tools/modules.config.json`. OFFPAGE then depends on that folder staying in place.

```bash
node tools/verify-env.mjs                                  # environment check
node paper/scripts/capture.mjs --frames 0,300 --out <dir>  # sample frames
node paper/scripts/qa.mjs                                  # text QA
```

Voice-over, SFX and music generation need `ELEVENLABS_API_KEY` in `offpage/.env` (ignored by git) or the environment.

## Rules

- Only ivory `#F1EDE2`, ink `#171717`, signal yellow `#F1CC3D` and tones derived from them in `brand.mjs`.
- Space Grotesk, Playfair Display, Inter and IBM Plex Mono in their defined roles.
- No retired names in new work: Sciensmith, Hidden Tech, Inside Your Phone, Evolution's Leftovers.
- Do not edit `space-shorts/doodle/` or any other existing engine from here.
