# OFFPAGEMEDIA — Target Architecture

Date: 2026-11-15. This is a proposal. Nothing described here exists yet, and no existing folder moves.

## 1. Design rules

1. **Existing engines stay where they are and stay independent.** `sciensmith-video-engine/`, `space-shorts/` (rig v1, `rig-v2/`, `doodle/`, `deep-blue-2d/`, `goosebumps-2d/`, `ocean-shorts/`) and `music-videos/` are not moved, renamed or edited.
2. **OFFPAGE is additive.** All new code lives in one new top-level folder.
3. **The shared layer holds only what does not depend on a renderer:** brand data, audio tooling, subtitles, encoding, QA rules.
4. **The approved identity is data, not code.** Colours, fonts and the wordmark are defined once and never restyled inside an episode.
5. **Every frame is a pure function of its frame number.** This is the rule that makes doodle reproducible and parallel; the paper engine keeps it.

## 2. Folder layout

```
videoengine/
├── sciensmith-video-engine/        unchanged
├── space-shorts/                   unchanged (doodle/ stays as the Outlook episode's home)
├── music-videos/                   unchanged
└── offpage/                        NEW — everything OFFPAGEMEDIA
    ├── package.json                own dependencies: playwright, ffmpeg-static, ffprobe-static
    ├── .env                        ELEVENLABS_API_KEY (ignored by git)
    ├── brand/
    │   ├── brand.mjs               identity, palette, type roles, layout constants, loudness
    │   ├── categories.mjs          NOW / DISCOVER / FILES profiles
    │   ├── formats.mjs             9:16, 1:1, 16:9 sizes and safe zones
    │   ├── logo/                   OFFPAGE. wordmark files as supplied
    │   ├── fonts/                  four families with their licence files
    │   └── textures/               paper scans or generated texture seeds
    ├── tools/                      renderer-independent Node scripts
    │   ├── lib/                    env loader, ffmpeg helpers, hashing, argument parsing
    │   ├── vo.mjs                  synthesise, speech-to-text check, freeze
    │   ├── audio-gen.mjs           SFX and music bed from prompts
    │   ├── mix.mjs                 stems, ducking, two-pass loudness normalisation, report
    │   ├── srt.mjs                 subtitles from frozen word timings
    │   ├── encode.mjs              final and preview MP4 with integrity checks
    │   ├── qa-text.mjs             readability and safe-zone rules
    │   ├── qa-sources.mjs          every on-screen claim has a source entry
    │   └── check.mjs               runs all gates for one episode
    ├── paper/                      the OFFPAGE paper engine (copied from doodle, then extended)
    │   ├── index.html
    │   ├── engine/                 core, paper, pieces, cutouts, shadows, type, captions, transitions
    │   ├── kit/                    reusable characters, props, annotation marks
    │   ├── templates/              now/, discover/, files/ scene templates
    │   ├── vendor/                 rough.js with its licence
    │   └── scripts/                capture.mjs, thumbs.mjs, sheet.mjs
    └── episodes/
        ├── now/<yyyy-mm-dd>-<slug>/
        ├── discover/<slug>/
        └── files/<slug>/
```

A single `offpage/` folder with its own `package.json` means the new engine depends on nothing in `space-shorts/`. Its `node_modules` is about 0.4 GB, the same as `space-shorts/node_modules` today. If disk space matters more than isolation, the alternative is to resolve Playwright and ffmpeg from `space-shorts/node_modules`, as `doodle/` does now; that saves the space and keeps the coupling.

### Episode folder

```
episodes/now/2026-11-20-example/
├── episode.mjs        id, category, format(s), voice, title, description
├── script.md          the approved script
├── sources.json       claim → source URL, publisher, access time, exact wording
├── vo.mjs             lines, gaps, voice settings
├── timing.json        frozen word timings and the audio hash (kept in git)
├── scenes.js          scene and caption data, drawing code only where a template does not cover it
├── audio.mjs          SFX and music prompts, cue list
├── assets/            cutout images with a licence sidecar per file
├── CREDITS.md
└── manifest.json      written by encode: input hashes, engine version, output hash
```

Audio, frames and renders go to `offpage/audio/<id>/`, `offpage/frames/<id>/` and `offpage/out/<id>/`, all ignored by git. `timing.json` stays in git, which is how doodle already protects its timings.

## 3. Shared layer evaluation

| Area | Share? | Source to build from | Notes |
|---|---|---|---|
| Brand tokens and identity | Yes | New `brand.mjs`; pattern from `music-videos/artist.mjs` and `rig-v2/ui/series-hidden.js` | Plain data, loadable in Node and in the page |
| Logo and typography assets | Yes | Supplied wordmark; four OFL families | Fonts bundled locally, never loaded from a CDN, as every existing pipeline does |
| Paper textures and visual components | Inside the paper engine only | `makePaper()` and `strip()` in `doodle/js/engine.js` | Other engines cannot use Canvas2D components, so sharing wider has no benefit |
| Audio and voice-over utilities | Yes, for new work | `doodle/scripts/vo.mjs`, `audio-gen.mjs` | Best existing version: speech-to-text check, retries, freeze guard |
| Subtitle generation | Yes | `rig-v2/scripts/srt-v2.mjs` | Works from frozen word timings; doodle has no subtitle output today |
| Loudness normalisation | Yes | `doodle/scripts/mix.mjs` | Two-pass, −14 LUFS, −1 dBTP, with a JSON report |
| Quality assurance | Rules shared, collection per engine | `doodle/scripts/qa.mjs` | The paper engine records every label it draws |
| Rendering utilities | Partly | `doodle/scripts/capture.mjs`, `encode.mjs` | Encode is generic. Capture is tied to the page contract. |

Old pipelines are not switched to the shared tools. Each keeps its own scripts so that every existing video still builds the way it did.

One coupling is removed in the copy: doodle imports `space-shorts/scripts/lib/common.mjs` and `rig-v2/scripts/stt-compare.mjs`, and falls back to `../sciensmith-video-engine/.env` for the API key. The shared layer gets its own copies and its own `.env`.

## 4. Brand layer

### 4.1 `brand.mjs` contents

| Group | Values |
|---|---|
| Identity | name `OFFPAGEMEDIA`, wordmark `OFFPAGE.`, tagline `Beyond the Obvious`, handle `@offpagemedia`, positioning line |
| Palette | `ivory #F1EDE2`, `ink #171717`, `signal #F1CC3D` |
| Type roles | `logo` and `headline`: Space Grotesk Bold. `editorial`: Playfair Display. `body` and `caption`: Inter. `label` and `timestamp`: IBM Plex Mono. |
| Imagery | monochrome treatment parameters for photo cutouts |
| Layout | minimum text size, caption rules, badge and source-label slots per format |
| Audio | loudness target, music-under-voice minimum |

### 4.2 Things the three colours do not cover

The approved palette has three colours. A paper collage also needs tones the brief does not list. These are the cases, with my proposed handling; each needs your confirmation against the reference board, because I have not seen it.

| Need | Proposal |
|---|---|
| Cast shadows | Ink at low opacity; no new colour |
| Paper variation between layers | Lighter and darker steps of ivory, generated from `#F1EDE2` |
| Mid-greys in monochrome photos | Ink-to-ivory duotone, so photos contain only brand tones |
| "Wrong" or "alert" marks in news pieces | Ink and yellow only (strike-through, stamp), no red |
| Text on yellow | Ink only |

If the reference board specifies any of these differently, the board wins.

## 5. Paper engine

### 5.1 Relationship to doodle

`offpage/paper/` starts as a copy of `space-shorts/doodle/` (engine, characters, index page, scripts, vendored rough.js). The original is not edited and continues to own the Outlook episode, its frozen voice-over and its timing file. A regression check after the copy confirms the original still renders the same frames.

### 5.2 Work required

Effort is in working sessions of focused implementation plus your review, and is an estimate.

| # | Capability | What exists in doodle | Work | Effort |
|---|---|---|---|---|
| 1 | Configurable palette | 17 colours hard-coded in `engine.js` | Read palette from `brand.mjs`; replace named colours with brand roles | Small |
| 2 | Four typefaces | One font, one `setFont()` | Font roles, weights and italics; preload all faces before the first frame; per-role tracking and line height | Small |
| 3 | Image and photo cutouts | None; the only image drawn is the paper background | Asset preloader awaited before rendering; `cutout()` that clips an image to a torn or scissor-cut outline; monochrome duotone baked offline with ffmpeg | Medium |
| 4 | Layered composition | Painter's order inside each scene function | A layer list per scene: z-order, parallax factor, per-layer transform and opacity | Medium |
| 5 | Realistic shadows and depth | One offset shadow under caption strips | Per-piece soft shadow with height-dependent offset and blur; contact shadow; lifted-edge highlight; a single light direction set in the brand file | Medium |
| 6 | Paper textures | Procedural grain, fibres, blotches, dot grid | Per-piece grain and fibre so each cutout reads as paper; optional scanned textures; remove the dot grid unless the board has it | Medium |
| 7 | Torn-paper transitions | One 0.3 s horizontal slide | Tear-away reveal, page turn, drop-in and lift-off, all frame-stepped for a stop-motion feel | Medium |
| 8 | Highlighter and annotations | Highlighter, draw-on arrows, ticks, crosses, tags, stamps, bubbles | Restyle to ink and yellow; add circle-round, underline, margin note, redaction bar, timestamp label | Small |
| 9 | 9:16, 1:1 and 16:9 | 1080×1920 constants | Format table (size, safe zones, caption band); layout helpers that place by zone instead of pixel; capture and encode take a format argument | Medium |
| 10 | Category templates | None; one 502-line episode file | NOW, DISCOVER and FILES scene templates: headline card, fact card, quote, timeline, map pin, data bar, source strip, signature | Large |
| 11 | Captions | Torn paper strip, upper-case hand font | Inter captions on paper strip per format; yellow keyword highlight kept | Small |
| 12 | Tooling | Scripts default to `--episode hidden-n01` | Required episode argument; subtitle output; episode manifest; single `check` command | Small |

Items 1, 2, 8, 11 and 12 are restyling and tidying. Items 3 to 7 and 9 are the real new engine work. Item 10 grows with each episode and does not need to be complete before the first release.

### 5.3 Sketch style and cut style

Doodle draws wobbly ink outlines with flat fills. The approved style is cut paper: clean or torn edges, no outline, texture and shadow doing the work. The engine therefore gets a second drawing mode.

- **Cut mode (default):** shape filled with textured paper, shadow beneath, no stroke.
- **Sketch mode (annotations only):** rough.js strokes for arrows, circles, underlines and margin notes, so marks look hand-drawn on top of the collage.

rough.js stays, used for the annotation layer and for generating irregular torn outlines.

### 5.4 Stop-motion cadence

Doodle redraws its sketch seeds every 3 frames ("boil") at 30 fps. For paper, the same clock drives small per-piece jitter in position and rotation and steps large moves on twos or threes. The cadence is a brand-file setting so it can be tuned once.

### 5.5 Formats

| Format | Size | Use | Safe zones |
|---|---|---|---|
| 9:16 | 1080×1920 | Reels, Shorts | Existing doodle zones: top 130 px, bottom 22 %, right rail |
| 1:1 | 1080×1080 | Instagram feed | To be defined from Instagram's feed overlays |
| 16:9 | 1920×1080 | OFFPAGE FILES, YouTube | Title-safe margins; no platform rail |

A scene written against zones, not pixels, renders in all three. Bespoke scenes may declare the formats they support.

## 6. Category profiles

| | OFFPAGE NOW | OFFPAGE DISCOVER | OFFPAGE FILES |
|---|---|---|---|
| Purpose | Breaking news and developments | Science, technology, behaviour, discoveries | Deep dives and investigations |
| Primary format | 9:16, with 1:1 on request | 9:16 | 16:9, with a 9:16 cut |
| Length | 45–75 s | 30–60 s | 3–8 min |
| Headline type | Space Grotesk Bold | Space Grotesk Bold | Playfair Display |
| Visual load | Kit pieces and templates | Kit plus bespoke cutouts | Bespoke sets, documents, chapters |
| Sources | Label on every factual beat, IBM Plex Mono | Citation on data beats | Citations plus a full list in the description |
| Timestamp | "As of" time on screen | None | Dates where relevant |
| Captions | Burned in | Burned in | Subtitle file; burned in for the 9:16 cut |

Lengths are proposals drawn from existing work (Outlook 66.5 s, science Shorts 30–46 s, UPI long-form 6 min 22 s).

## 7. Quality gates

`tools/check.mjs` blocks the encode unless all of these pass:

| Gate | Rule | Origin |
|---|---|---|
| Voice-over integrity | `vo.wav` hash equals the frozen hash | Doodle and rig v1 guard |
| Speech check | Every line transcribed word for word; numbers reviewed by ear | Doodle `vo.mjs` |
| Text size | Every label at least 28 px after transforms | Doodle `qa.mjs` |
| Safe zones | No key text in platform UI areas | Doodle `qa.mjs` |
| Captions | At most 2 lines, each at least 0.8 s | Doodle `qa.mjs` |
| Loudness | −14 LUFS ±0.5, true peak at most −1 dBFS, music at least 18 dB under voice | Doodle `mix.mjs` |
| Sources (NOW) | Every on-screen claim maps to a `sources.json` entry | New |
| Palette | Only brand colours and their permitted derivatives are drawn | New |
| Frames | No missing frame; frame count equals timing | Doodle `encode.mjs` |

## 8. What is deliberately not in this architecture

- No shared renderer across Remotion, Three.js and Canvas2D.
- No migration of old configs to a new format.
- No change to any old series file, voice-over or render.
- No rename of `sciensmith-video-engine/` or the repository.
- No remote, hosting or publishing automation.
