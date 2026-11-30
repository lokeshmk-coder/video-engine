# OFFPAGEMEDIA — Repository Audit & Brand Migration

Audit date: 2026-11-15. Repository: `<repo>` (remote `Terazion/video-engine`).

This is a read-only audit. Nothing in the repository was modified, installed, deleted or reset; the only file created is this document. The commands run were read-only git queries, file reads, text searches and `ffprobe` on existing MP4s.

**How to read the evidence labels**

- **[V] Verified** — read directly from files, git or `ffprobe` during this audit.
- **[D] Documented** — stated in a repo document or code comment, not independently re-checked.
- **[A] Assumption / judgement** — my inference or recommendation.
- **[?] Unknown** — could not be determined from the repository.

---

## 1. Executive summary

1. **The repository is three independent production projects, not one engine.** `sciensmith-video-engine/` (Remotion, landscape explainers), `space-shorts/` (browser-rendered Shorts, with six sub-pipelines inside it) and `music-videos/` (code-rendered music videos). They share no code and there is no root `package.json`. [V]

2. **The biggest risk is not architectural, it is that most of the work exists only on this machine.** `main` is 35 commits ahead of `origin/main`, whose last commit is dated 2026-08-31. On top of that, 12 tracked files are modified and roughly 290 files are untracked, including all of `rig-v2/`, `doodle/` and `music-videos/`. Every video made after August is unpushed. Fix this before any migration work. [V]

3. **No paper-cut animation exists in the repository today.** A search for paper-cut, cutout, collage and stop-motion terms across all source found only incidental hits. What exists is one hand-drawn "doodle" pipeline that already has several paper elements. [V]

4. **`space-shorts/doodle/` is the right foundation for the OFFPAGEMEDIA paper-editorial style.** It is the only pipeline that already draws on a textured paper background, uses torn-edge paper caption strips, highlighter marks, stamps and paper tags, and has a stop-motion-like "line boil". Its palette (ink `#14213D`, gold `#FFB627`, paper `#F6EFDD`) is one step from ivory, black and signal yellow. It also has the cleanest production chain in the repo: speech-to-text checked voice-over, frozen timing, a loudness-normalised mix, automated readability QA and parallel capture. It produced the Outlook outage Short. [V]

5. **The doodle pipeline is a one-episode prototype and needs extending, not replacing.** It cannot place photographs or cutouts, has no layer or shadow system, is locked to 1080×1920 at 30 fps, hard-codes its palette and font, and has no subtitle file output. Those are additions to a 284-line engine, not a rewrite. [V]

6. **Sciensmith branding is thin in the code but baked into finished media.** The name appears 97 times across 63 files, mostly comments, docs and `.env` fallback paths. The parts that matter are few: the Remotion theme and end card, one Short's spoken call to action, and the ocean-shorts end cards. The larger branding problem is series identity baked into frozen voice-overs and rendered frames ("This is Hidden Tech", "Inside Your Phone", "Evolution's Leftovers"). [V]

7. **Recommendation:** keep the engines independent, add one small shared brand-and-tooling layer, make the doodle engine the house style for OFFPAGE NOW first, and treat the existing catalogue as an archive that is re-used selectively rather than re-rendered wholesale. [A]

---

## 2. Repository structure

```
videoengine/                          git root, branch main
├── REPO_OVERVIEW.md                  orientation doc (modified, partly stale)
├── .gitignore                        ignores .claude/settings.local.json only
├── .claude/                          settings.json (tracked), settings.local.json
├── sciensmith-video-engine/          PROJECT A — Remotion landscape explainers
│   ├── src/                          7 compositions, 16 shared components, theme.ts, Timeline.ts
│   ├── scripts/                      generate-narration.mjs, narration/<video>.mjs
│   ├── public/audio, public/images   narration clips + manifest, stills
│   ├── out/                          renders (git-ignored)
│   └── ARCHITECTURE.md, GROWTH.md, CREDITS.md, README.md
├── space-shorts/                     PROJECT B — Shorts production line
│   ├── index.html, rig/ (65 modules) rig v1: Three.js r128 + GSAP + DOM overlays
│   ├── config/ (53 .js)              one config per video
│   ├── scripts/ (12 + lib)           tts, capture, broll, sfx, music-bed, mux, normalize, srt, thumbnail, build
│   ├── rig-v2/        (untracked)    rig v2: Three.js 0.160, GPU look stack, hybrid footage
│   ├── doodle/        (untracked)    hand-drawn Canvas2D + rough.js pipeline
│   ├── deep-blue-2d/                 standalone DOM/GSAP 2D Short (chess)
│   ├── goosebumps-2d/                standalone SVG/GSAP 2D Short
│   ├── ocean-shorts/                 real-footage pipeline (4 projects)
│   ├── assets/, audio/, frames/, out/
│   └── PRODUCTION_STANDARDS.md, BACKLOG.md, README.md
└── music-videos/      (untracked)    PROJECT C — "The Ghost Composer"
    ├── 001-coffee-at-2am/, 002-first-light/
    ├── branding/, shared/, artist.mjs
    └── package.json
```

A second git worktree exists outside this folder: `<repo-parent>/videoengine.worktrees/understanding-agent-functionality`, on branch `agents/understanding-agent-functionality` at commit `c96307a` (the same commit as `origin/main`). [V] Its contents were not inspected.

`REPO_OVERVIEW.md` is out of date in three ways: it places `music-videos/` inside `space-shorts/` (it is at the root), it counts 34 configs and 30 rig modules (there are 53 and 65), and it does not mention `rig-v2/`, `doodle/`, the phone, hidden-tech or leftovers work. [V]

---

## 3. Git safety report

### 3.1 State

| Item | Value | |
|---|---|---|
| Branch | `main` | [V] |
| Remote | `origin` → `https://github.com/Terazion/video-engine.git` | [V] |
| Commits on `main` | 40, from 2026-08-24 to 2026-10-16 | [V] |
| Ahead of `origin/main` | **35 commits** (origin's last commit: `c96307a`, 2026-08-31) | [V] |
| Stashes | none | [V] |
| Tags | none | [V] |
| Deleted tracked files | none | [V] |
| Other branches | `agents/understanding-agent-functionality` (checked out in the second worktree) | [V] |

Whether `origin/main` has moved since the last fetch is unknown; no fetch was run, to avoid changing local refs. [?]

### 3.2 Modified tracked files (12 files, +291 / −20)

| File | Nature of the change |
|---|---|
| `REPO_OVERVIEW.md` | Doc refresh (+62) |
| `space-shorts/.gitignore` | Ignore rules for hiccups, two-suns, leftovers and rig-v2 footage staging |
| `space-shorts/BACKLOG.md`, `PRODUCTION_STANDARDS.md` | New rules for the phone and Hidden Tech series (+46, +83) |
| `space-shorts/assets/fonts/CREDITS.md` | JetBrains Mono credit |
| `space-shorts/index.html` | Loads the phone-series modules and font |
| `space-shorts/rig/rig.js` | Opt-in `glscale`, dispatch for `orbitShell`, `honestyLabel`, `numberReadout`, `clockDials` |
| `space-shorts/rig/series-signature.js` | Optional per-series underline and sub-line |
| `space-shorts/scripts/capture.mjs` | `--lowres` preview mode |
| `space-shorts/scripts/lib/common.mjs` | `loadSeries()` helper |
| `space-shorts/scripts/sfx.mjs` | `--stem` mode |
| `space-shorts/scripts/tts.mjs` | Per-series length limits |

All of these are additive, opt-in changes that support the phone series; none removes existing behaviour. [V]

### 3.3 Untracked work

| Path | Files not ignored | What it is |
|---|---|---|
| `music-videos/` | 68 | Entire Ghost Composer project |
| `space-shorts/rig-v2/` | 89 | Entire rig v2 engine |
| `space-shorts/doodle/` | 20 | Entire doodle engine and the Outlook episode |
| `space-shorts/assets/footage/` | 39 | Footage sidecar JSONs and screen tracks |
| `space-shorts/assets/phone-02/` | 33 | Phone #2 assets |
| `space-shorts/assets/{phone-01,phone-02-long,phone-03,phone-04,hidden-01,hidden-02,hiccups,own-voice}/` | 19 | Per-video assets and credits |
| `space-shorts/config/` | 14 | hiccups, own-voice, hidden-01/02, phone-01 to 04 and variants |
| `space-shorts/rig/` | 5 | clock-dials, honesty-label, number-readout, orbit-shell, phone-series |
| `space-shorts/assets/fonts/` | 2 | JetBrains Mono woff2 and licence |
| `space-shorts/_corrupted-vo-backup-20260926/` | 3 | Leftover from the 2026-09-26 voice-over incident; nothing references it [D] |

### 3.4 Not in git by design (git-ignored)

`node_modules/`, `.env` files (three exist: one per project), all `frames/`, all `out/`, `space-shorts/audio/*/`, `config/*.timing.json`, stock footage, and the whisper binaries. [V]

This matters for migration: **frozen voice-over audio and its timing files are git-ignored.** The config records a SHA-256 of the audio, but the audio itself (`space-shorts/audio/<id>/vo.wav`) and `config/<id>.timing.json` live only on this disk. ElevenLabs output is not reproducible [D], so losing this disk loses the ability to rebuild any frozen video without re-voicing and re-deriving every timing constant. The doodle pipeline is the exception: it keeps its timing file inside `doodle/episodes/`, which is not ignored. [V]

### 3.5 Safety rules for the migration

- Push or otherwise back up the 35 commits before anything else. Pushing is your decision; it publishes to the remote.
- Commit the untracked engines (`rig-v2/`, `doodle/`, `music-videos/`) in separate, reviewable commits. Check each for secrets first: `.env` files are ignored in all three projects, but `music-videos/.env` (123 bytes) and the others were not opened in this audit. [V]
- Back up `space-shorts/audio/`, `config/*.timing.json` and the final MP4s outside git. They are the irreplaceable part.
- Never use `git clean`, `git reset --hard`, `git checkout -- <path>` or `git stash -u` in this repository in its current state.
- Do the migration on a new branch created from the current `main`, after the backup commit.

---

## 4. Existing engine architecture

Seven distinct production pipelines exist. They are described separately because they do not share an architecture.

### 4.1 Summary

| # | Pipeline | Renderer | Timing source | Audio chain | QA | Git status |
|---|---|---|---|---|---|---|
| A | `sciensmith-video-engine` | React + Remotion 4.0.516, TypeScript | Per-scene MP3 durations in `narration-manifest.json` → `src/Timeline.ts` | Per-scene `<Audio>`, no mix stage | `tsc`, still-frame hashes [D] | Tracked, pushed |
| B1 | `space-shorts` rig v1 | Three.js r128 + GSAP 3.12.5 + DOM overlays, Playwright capture | `config/<id>.timing.json` from `tts.mjs`; optional word timestamps | `vo.wav` + `sfx.mjs` (+ optional `music-bed.mjs`, `normalize.mjs`) | Manual review stills | Tracked; 12 files modified |
| B2 | `space-shorts/rig-v2` | Three.js 0.160 (vendored), GPU post stack, DOM captions | Frozen VO word timestamps (`freeze-vo.mjs`) | VO stem + SFX + ducked bed → −14 LUFS (`mix.mjs`) | `qa-text.mjs`, `sync-check`, resumable render manifest | **Untracked** |
| B3 | `space-shorts/doodle` | Canvas2D + rough.js 4.6.6 (vendored) | Frozen VO word timestamps in `episodes/<id>.timing.json` | VO + SFX + ducked bed → two-pass loudnorm, −14 LUFS | `qa.mjs` over every frame, speech-to-text check of each VO line | **Untracked** |
| B4 | `deep-blue-2d`, `goosebumps-2d` | DOM/CSS (deep-blue) and one large SVG world (goosebumps), GSAP | VO generated by a rig-v1 config, copied in as `audio/vo.wav` | VO only | Runtime layout asserts | Tracked |
| B5 | `ocean-shorts` | ffmpeg assembly of real footage + Playwright-rendered caption cards | Own `tts.mjs` and `config/timeline.mjs` per project | Own per-project mix | `check-footage.mjs` | Tracked |
| C | `music-videos` | Canvas2D, Playwright capture, ffmpeg plates | Audio analysis of the release master (`analyze-music` / `analyze_audio.py`) | Release master WAV, no voice | `verify.mjs`, contact sheets | **Untracked** |

### 4.2 Pipeline A — `sciensmith-video-engine` (Remotion)

- **Stack:** `remotion` and `@remotion/cli` 4.0.516, React 18.3.1, TypeScript 5.5.4, `music-metadata`. [V]
- **Entry points:** `npm run start` (Studio), `npm run narrate -- --video=<id>`, `npx remotion render <CompId> out/<name>.mp4`, `npm run lint`. [V]
- **Composition:** `src/Root.tsx` registers 7 compositions; each video is one `.tsx` with a `<Sequence>` per scene. 16 shared components in `src/components/` (Battery, Wire, Magnet, TitleCard, CaptionOverlay and others). [V]
- **TTS:** `scripts/generate-narration.mjs` calls ElevenLabs once per scene and writes MP3s plus a duration manifest. A `VIDEO_REGISTRY` maps each video to its script and voice. [D]
- **Subtitles:** generated separately with whisper.cpp from the rendered audio; not burned in. The whisper binaries are git-ignored (~170 MB). [D]
- **Thumbnails:** none in this project. [V]
- **Brand surface:** `src/theme.ts` is the single source for colours (teal `#0F6E8C`, orange `#F2994A`, green `#27AE60`, paper `#F7F5F0`) and four fonts including a dedicated wordmark font. The end card in `AILearn.tsx` renders `TitleCard title="Sciensmith" subtitle="Learn it. Build it. Prove it."`. [V]
- **Limitations:** landscape 1920×1080 only; narration scripts repeat a standard Sciensmith outro line; no loudness normalisation; no commits since 2026-08-30. [V]/[D]

### 4.3 Pipeline B1 — `space-shorts` rig v1

- **Stack:** `three` 0.128.0, `gsap` 3.12.5, `playwright` 1.49.1, `ffmpeg-static` 5.2.0, `ffprobe-static` 3.1.0. ES modules for scripts; browser globals (`window.SR`) for the rig. [V]
- **Entry points:** `SR_VIDEO=<id> npm run build` (tts → capture → mux), or each script alone. The video is chosen by the `SR_VIDEO` environment variable; `index.html?video=<id>` loads `config/<id>.js`. [V]
- **Composition:** `rig/rig.js` (391 lines) builds the scene, a paused GSAP master timeline and dispatches config `bodies` and `overlays` to 65 modules. Every module's `update(t)` is a pure function of time. [V]/[D]
- **TTS:** `scripts/tts.mjs` (417 lines). ElevenLabs or Windows SAPI placeholder. One clip per line, measured, written to `config/<id>.timing.json`. Optional character-level timestamps. A `vo.frozen` guard refuses regeneration without `--force-tts`, and `build.mjs` refuses to render if `vo.wav` does not match `vo.frozenSha256`. [V]
- **Audio:** `sfx.mjs` mixes cues into `vo.wav`, keeping the original as `vo.wav.orig`. `music-bed.mjs` and `normalize.mjs` were added for the Leftovers series. [V]
- **Render:** `capture.mjs` screenshots one PNG per frame; `mux.mjs` encodes H.264/AAC. Rendering is CPU WebGL (SwiftShader) at about 1 fps. [D]
- **Subtitles:** `srt.mjs`, one cue per spoken line. **Thumbnails:** `thumbnail.mjs` (443 lines), composites a title over a supplied still, with vertical and landscape layouts. [V]
- **Brand surface:** series templates as plain data (`rig/leftovers-series.js`, `rig/phone-series.js`) feeding badge, hook-title and signature modules. No channel-level brand file. [V]
- **Limitations:**
  - Protected rig files and "opt-in only" changes mean old renders are kept reproducible at the cost of accumulating flags. [D]
  - Known unfixed bugs in `BACKLOG.md` (caption box overlapping the Shorts UI rail, `-shortest` dropping the last frame, a capture hang). [D]
  - `PRODUCTION_STANDARDS.md` documents `scripts/concat.mjs`, which is not present in `scripts/`. [V]
  - Chromium has no H.264 decoder, so footage must be VP9. [D]

### 4.4 Pipeline B2 — `space-shorts/rig-v2`

- **Stack:** Three.js 0.160.0 vendored under `rig-v2/vendor/`, loaded by import map; bundled OFL fonts (Barlow Condensed, Bebas Neue, Fira Sans Condensed). Reuses `space-shorts/node_modules` for Playwright and ffmpeg. [V]
- **Entry points:** `node rig-v2/scripts/capture-v2.mjs --video <id>`, `freeze-vo.mjs`, `sfx-gen.mjs`, `mix.mjs`, `mux-v2.mjs`, `srt-v2.mjs`, `qa-text.mjs`, `footage.mjs`. Page: `rig-v2/index-v2.html`. [V]
- **Composition:** `core/rig2.js` drives the 3D set modules in `world/` (20 files), `ui/` overlays and captions. `core/post.js` is a look stack: selective bloom, depth of field, colour grade, vignette, grain, optional motion blur by sub-frame accumulation. Runs on the GPU. [D]
- **Hybrid footage:** `scripts/footage.mjs` searches Pexels and Pixabay, downloads with a sidecar JSON (source, author, licence, SHA-256), and conforms clips to graded JPEG sequences. `core/footage.js` adds plate layers, brand-safety masks and transitions. [D]
- **Render:** resumable, chunked, validated frames with a manifest that refuses to mix settings. [D]
- **Brand surface:** `ui/series-v2.js` (PHONE2, navy and gold) and `ui/series-hidden.js` (HIDDEN). The Hidden Tech file also holds editorial rules (US spelling, no country-specific currency, masking of logos) and two named ElevenLabs voices. [V]
- **Limitations:**
  - Only the badge and signature read the series; everything else reads PHONE2 directly, so a new look needs wiring first. [V, stated in the file header]
  - Overlay files are per-episode (`overlays-atm.js`, `overlays-otp.js`, `overlays-fastag.js`, `overlays-tap.js`, `overlays-long.js`), which is per-video code rather than reusable components. [V]
  - One-off scripts are accumulating (`sync-hidden.mjs`, `sync-hidden02.mjs`, `sync-long.mjs`, a `_pending/` folder). [V]

### 4.5 Pipeline B3 — `space-shorts/doodle`

- **Stack:** Canvas2D plus rough.js 4.6.6 (MIT, vendored), Patrick Hand font (OFL, bundled). No footage, photos or 3D. Imports `scripts/lib/common.mjs` from rig v1 and `stt-compare.mjs` from rig-v2. [V]
- **Entry points, in order:** `vo.mjs` → `audio-gen.mjs` → `mix.mjs` → `qa.mjs` → `capture.mjs` → `encode.mjs` → `capture.mjs --thumbs`. Page: `doodle/index.html?ep=<id>`. [V]
- **Composition:** `js/engine.js` (284 lines) exposes `DOODLE.renderFrame(f)`. An episode file registers scenes, captions and SFX cues. `js/chars.js` (280 lines) holds reusable characters and props: faces with seven expressions, person, server, envelope, phone, router, door, stamp, lever, clock, globe. [V]
- **TTS:** `vo.mjs` synthesises each line with timestamps, transcribes it with ElevenLabs `scribe_v1`, compares word for word against the script and retries up to three takes. It then freezes the result and refuses to regenerate without `--force`. [V]
- **Audio:** SFX and a music bed are generated by ElevenLabs from prompts in the episode. `mix.mjs` builds separate stems, ducks the bed under the voice and applies two-pass loudness normalisation; the report for the Outlook episode reads −14.0 LUFS, −1.5 dBTP, bed 20.6 dB under the voice. [V]
- **QA:** the engine records every piece of text it draws; `qa.mjs` checks minimum size (28 px), Shorts safe zones, caption line count and minimum on-screen time across every frame. The Outlook episode passes with no issues. [V]
- **Render:** four parallel browser workers, since frames are independent. `encode.mjs` writes a final and a low-res preview and refuses if a frame is missing or the voice-over hash differs. [V]
- **Thumbnails:** defined per episode as `EP.thumbs`, rendered by `capture.mjs --thumbs`. [V]
- **Limitations:**
  - Hard-coded to 1080×1920 at 30 fps, one font and one palette, all as constants inside `engine.js`.
  - Every script defaults to `--episode hidden-n01`.
  - No image support: the only `drawImage` call draws the generated paper background.
  - One transition type (a 0.3 s horizontal slide).
  - No `.srt` output.
  - The 502-line episode file mixes data and drawing code.
  - Only one episode has ever been made with it. [V]

### 4.6 Pipeline B4 — `deep-blue-2d` and `goosebumps-2d`

- Standalone folders with their own `index.html`, `capture.mjs` and `mux.mjs`. They reuse `rig/prng.js` and `rig/captions.js` from rig v1 and the same render contract (`SR_renderFrame`). [V]/[D]
- `deep-blue-2d` is DOM and CSS with GSAP: duotone photographs pre-baked by ffmpeg (`bake-images.sh`) into an ink-and-paper treatment, a chess board, grain and glitch effects. [V]
- `goosebumps-2d` is one 9000×5000 SVG world with a virtual camera that pans and zooms between three panels, with typed-on labels and a data card. [V]
- `goosebumps-2d/js/effects.js` is a deliberate copy of the deep-blue file ("so neither video can break the other"). [V]
- **Limitations:** each is a single-video codebase (scene files of 789 and 1,068 lines); there is no episode abstraction, no audio mix stage and no QA script. [V]

### 4.7 Pipeline B5 — `ocean-shorts`

- Four projects (`video-01-dumbo-octopus`, `video-02-anglerfish`, `documentary-dumbo-octopus`, `_shelved-pistol-shrimp`), each with its own copy of `scripts/` including its own `lib/common.mjs` and `tts.mjs`. [V]
- Real footage assembled by ffmpeg with HTML caption cards rendered by Playwright. [D]
- **Brand surface:** every project's `captions/cards/endcard.html` contains a `Sciensmith` wordmark. [V]
- **Limitations:** scripts are duplicated per project; one staged clip is marked uncleared for use. [V]/[D]

### 4.8 Pipeline C — `music-videos`

- Canvas2D frames captured by Playwright; stock footage pre-rendered to JPEG plates; audio-reactive layers driven by an analysis step (one release uses Python via `uv run`). [D]
- `artist.mjs` is a single identity file (`The Ghost Composer`, `@The-ghost-composer`) templated into end cards and the `branding/` channel art renderer. [V]
- **Relevance:** this is a separate brand and is out of scope for OFFPAGEMEDIA, but `artist.mjs` plus `branding/scripts/render.mjs` is the best existing pattern for a single brand file feeding both videos and channel art. [A]

### 4.9 Environment requirements (all pipelines)

- Windows 11, Node 24, npm 11; PowerShell and Git Bash. [D]
- No system ffmpeg or Python; each project brings its own binaries. [D]
- ElevenLabs API key in each project's `.env`; Pexels and Pixabay keys in `space-shorts/.env`. [D]
- Playwright Chromium installed in the user cache. [D]
- A fresh clone cannot render anything without `npm install`, `.env` files, re-downloaded footage and the voice-over audio. [D]

### 4.10 Cross-cutting technical debt

1. **Seven copies of the same ideas.** `.env` key loading is re-implemented in at least five scripts; `capture`, `mux` and `tts` exist in four or more variants. [V]
2. **Cross-project path coupling.** `space-shorts/scripts/tts.mjs`, `gen-cta-clip.mjs`, `rig-v2/scripts/freeze-vo.mjs`, `sfx-gen.mjs`, `doodle/scripts/vo.mjs` and `audio-gen.mjs` all fall back to `../sciensmith-video-engine/.env`. Renaming that folder is safe only because `space-shorts/.env` is read first. [V]
3. **Doodle depends on two sibling pipelines** (`scripts/lib/common.mjs` and `rig-v2/scripts/stt-compare.mjs`). [V]
4. **No tests and no CI** in any project. [V]
5. **Per-video code keeps growing** in rig v1 (65 modules) and rig-v2 (per-episode overlay and world files). [V]
6. **Documentation drift:** `REPO_OVERVIEW.md` and the `concat.mjs` reference. [V]
7. **Inconsistent output conventions:** flat `out/<id>.mp4` for older Shorts, `out/<id>/<id>_final.mp4` for newer ones. [V]

---

## 5. Generated content inventory

Durations, resolutions and dates come from `ffprobe` and file timestamps on the final MP4s. [V] Titles, series and voices come from the config files. [V] "Frozen" means the config declares `vo.frozen: true`. Publish status is not recorded in the repository except where a doc says so; treat it as [?] unless noted.

Category mapping is my proposal [A]: **NOW** = news, **DISCOVER** = short evergreen science and technology, **FILES** = long-form deep dives.

Reuse codes:
- **R1** — re-usable as-is; no brand or series name on screen or in the voice-over that I found.
- **R2** — needs a new end card, call to action or badge; the body is neutral.
- **R3** — series identity is spoken in a frozen voice-over or rendered throughout; re-use means keeping the series name as a sub-brand or re-voicing.
- **R4** — not for OFFPAGEMEDIA (different brand, test, or unfinished).

R1 and R2 ratings for older Shorts are provisional: I checked configs for brand strings, not every rendered frame. [A]

### 5.1 `space-shorts` — rig v1 (1080×1920, 30 fps unless noted)

| Video (config id) | Topic | Cat. | Dur. (s) | Voice / frozen | Render | Reuse |
|---|---|---|---|---|---|---|
| why-space-is-silent | Why space is silent | DISCOVER | 33.3 | Valf / no | Final 08-30 | R1 |
| what-if-sun-disappeared | If the sun vanished | DISCOVER | 37.4 | Valf / no | Final 08-31 | R1 |
| why-doesnt-moon-fall | Why the moon stays up | DISCOVER | 39.3 | Valf / no | Final 09-01 | R1 |
| black-hole-eats-earth | Black hole vs Earth | DISCOVER | 36.4 | Valf / no | Final 09-02 | R1 |
| what-happens-if-you-fall-into-a-black-hole | Falling in | DISCOVER | 43.0 | Valf / no | Final 09-05 | R1 |
| what-actually-is-a-black-hole | What a black hole is | DISCOVER | 43.0 | Valf / no | Final 09-06 | R1 |
| the-first-real-photo-of-a-black-hole | EHT photo | DISCOVER | 34.2 | Valf / no | Final 09-06 | R1 |
| whats-at-the-center-of-a-black-hole | Singularity | DISCOVER | 35.2 | Valf / no | Final 09-08 | R1 |
| how-close-is-the-nearest-black-hole | Nearest black hole | DISCOVER | 32.0 | Valf / no | Final 09-09 | R1 |
| why-doesnt-a-black-hole-suck-you-in | Orbits vs suction | DISCOVER | 23.8 | Valf / no | Final 09-10 | R1 |
| the-real-reason-challenger-exploded | Challenger O-rings | DISCOVER | 45.4 | Tony / no | Final 09-15 | R1 |
| earths-atmosphere-before-oxygen | Great Oxidation 1 | DISCOVER | 36.3 | Tony / no | Final 09-19 | R1 |
| the-great-oxidation-event | Great Oxidation 2 | DISCOVER | 47.6 | Tony / no | Final 09-19 | R1 |
| the-plant-that-poisoned-the-planet | Great Oxidation 3 | DISCOVER | 30.1 | Tony / no | Final 09-19 | R1 |
| earths-first-mass-extinction | Great Oxidation 4 | DISCOVER | 41.5 | Tony / no | Final 09-21 | R1 |
| the-survivors-that-became-us | Great Oxidation 5 | DISCOVER | 41.5 | Tony / no | Final 09-21 | R1 |
| how-plants-ended-one-world-to-build-ours | Great Oxidation 6 | DISCOVER | 25.9 | Tony / no | Final 09-21 | R1 |
| the-great-oxidation-event-full (no config) | Compilation, vertical | FILES | 145.3 | Tony | Final 09-19 | R1 |
| the-great-oxidation-event-full-landscape | Compilation, 1920×1080 | FILES | 145.3 | Tony | Final 09-24 | R1 |
| the-invasion-inside-your-cells | Mitochondria 1 | DISCOVER | 17.9 | Tony / no | Final 09-20 | R1 |
| why-your-cells-needed-an-invader | Mitochondria 2 | DISCOVER | 39.8 | Tony / no | Final 09-20 | R1 |
| the-cell-that-ate-another-cell | Mitochondria 3 | DISCOVER | 32.6 | Tony / no | Final 09-20 | R1 |
| the-bacterium-still-dividing-inside-you | Mitochondria 4 | DISCOVER | 39.2 | Tony / no | Final 09-20 | R1 |
| the-second-invasion-that-built-plants | Mitochondria 5 | DISCOVER | 40.9 | Tony / no | Final 09-20 | R1 |
| every-complex-cell-runs-on-captured-bacteria | Mitochondria 6 | DISCOVER | **7.2** | Tony / no | See note 1 | R1 |
| how-your-cells-run-a-tiny-turbine | ATP synthase | DISCOVER | 42.7 | Tony / no | Final 09-24 | R1 |
| why-cant-you-tickle-yourself | Tickle prediction | DISCOVER | 31.0 | Tony / yes | Final 09-26 | R1 |
| why-does-spicy-food-feel-hot | Capsaicin | DISCOVER | 33.8 | Tony / yes | Final 09-26 | R1 |
| why-do-your-fingers-wrinkle-in-water | Wrinkling (output of the `-3d` config [A]) | DISCOVER | 39.1 | Tony | Final 09-27 | R1 |
| why-do-your-fingers-wrinkle-in-water-footage | Wrinkling, footage cut | DISCOVER | 37.6 | Tony / yes | Final 09-27 | R1 |
| yawn | Try not to yawn | DISCOVER | 34.3 | Tony / yes | Final 10-01, approved [D] | R1 |
| own-voice | Recorded voice | DISCOVER | 31.5 | Tony / yes | Final 10-02 | R1 |
| hiccups | Hiccups and evolution | DISCOVER | 33.8 | Tony / yes | Final 10-05 | R1 |
| two-suns (+ `two-suns-ig`) | Two suns | DISCOVER | 31.7 | Tony / yes | Final 10-07, published [D] | R1 |
| the-sun-can-break-your-gps | Solar storms and GPS | DISCOVER | — | Valf / no | **No MP4 in `out/`** | R3: VO says "Follow Sciensmith" |
| leftovers-01-blind-spot | Blind spot | DISCOVER | 43.8 | Tony / yes | Final 10-13, published [D] | R3 |
| leftovers-02-goosebumps | Goosebumps | DISCOVER | 46.2 | Tony / yes | Final 10-13 | R3 |
| leftovers-03-vitamin-c | Vitamin C gene | DISCOVER | 41.0 | Tony / yes | Final 10-13 | R3 |
| leftovers-04-ear-bones | Ear bones | DISCOVER | 44.0 | Tony / yes | Final 10-14 | R3 |
| leftovers-05-lost-nerve | Laryngeal nerve | DISCOVER | 45.7 | Tony / yes | Final 10-14 | R3 |
| leftovers-06-built-from-fish | Fish ancestry | DISCOVER | 40.0 | Tony / yes | Final 10-16 | R3 |
| phone-01-gps | How phone GPS works | DISCOVER | 66.2 | Tony / yes | Final 10-23 | R3 |

Note 1: the Mitochondria finale MP4 is 7.2 s, far shorter than its siblings. It may be a stale partial render or a deliberately short closer; the repository does not say. [?]

Configs that are not videos: `why-do-your-fingers-wrinkle-in-water` (shared VO source), `your-goosebumps-are-ghost-fur` and `the-day-a-computer-beat-the-world-chess-champion` (drive TTS for the 2D projects), `phone-02-long-thumbs`, `phone-03-hybrid-test`, `phone-03-hybrid-components`. [V]

### 5.2 `space-shorts/rig-v2`

| Video | Topic | Cat. | Dur. (s) | Aspect | Voice | Render | Reuse |
|---|---|---|---|---|---|---|---|
| phone-02-upi | Where a UPI payment goes | DISCOVER | 108.7 | 9:16 | "soundbox" treatment, frozen | Final 10-28 | R3, India-specific |
| phone-02-long | How UPI works | FILES | 382.0 | 16:9 | frozen | Final 11-04 | R3, India-specific |
| phone-03-otp | How an OTP is checked | DISCOVER | 69.9 | 9:16 | Varsha, frozen | Final 11-04 | R3 |
| phone-04-fastag | FASTag tolls | DISCOVER | 56.4 | 9:16 | Varsha, frozen | Final 11-04 | R3, India-specific |
| hidden-01-atm | What an ATM does | DISCOVER | 65.3 | 9:16 | Alistair, frozen | Final 11-10 | R3 |
| hidden-02-tap | Tap-to-pay power | DISCOVER | 63.6 | 9:16 | Alistair, frozen | Final 11-13 | R3 |

### 5.3 `space-shorts/doodle`

| Video | Topic | Cat. | Dur. (s) | Aspect | Voice | Render | Reuse |
|---|---|---|---|---|---|---|---|
| hidden-n01-outlook | Why Outlook went down | **NOW** | 66.5 | 9:16 | Alistair, frozen 11-14 | Final 11-15, QA pass, 3 thumbnails | R3: final line and signature card say "This is Hidden Tech" |

### 5.4 Other `space-shorts` pipelines

| Video | Pipeline | Cat. | Dur. (s) | Aspect | Render | Reuse |
|---|---|---|---|---|---|---|
| deep-blue-2d (chess vs Deep Blue) | deep-blue-2d | DISCOVER | 39.7 | 9:16 | Final 09-28; copy in `out/` | R1; uses CC BY-SA and CC BY photos, attribution required |
| goosebumps-2d | goosebumps-2d | DISCOVER | 37.1 | 9:16 | Final 10-01 | R1 |
| dumbo-octopus-final | ocean-shorts | DISCOVER | 40.0 | 9:16 | Final 09-12 [D] | R2: Sciensmith end card |
| anglerfish-final | ocean-shorts | DISCOVER | 34.0 | 9:16 | 09-13, in progress [D] | R2 |
| dumbo-documentary-final | ocean-shorts | FILES | 162.9 | 16:9 | Final 09-14 | R2 |

### 5.5 `sciensmith-video-engine` (1920×1080, 30 fps)

| Video | Topic | Cat. | Dur. (s) | Render | Reuse |
|---|---|---|---|---|---|
| electricity-demo | How electricity flows | FILES | 59.6 | 08-25 | R2 |
| magnets-demo | How magnets work | FILES | 73.8 | 08-25 | R2 |
| motor-demo | Simple electric motor | FILES | 78.5 | 08-26 | R2 |
| generators-demo | How generators work | FILES | 78.3 | 08-26 | R2 |
| aiOrigin-demo | Origins of AI | FILES | 129.0 | 08-27 | R2 |
| aimldl-v2-full (and v1 `aimldl-full`, 232.6 s) | AI vs ML vs DL | FILES | 166.2 | 08-29 | R2 |
| aiLearn-final | How a machine learns | FILES | 82.2 | 08-30, pending publish [D] | R2: end card is the Sciensmith wordmark |

These are 1 to 4 minute explainers in a teal-and-orange classroom style. They fit FILES by format only; the tone is educational, not editorial. [A]

### 5.6 `music-videos`

`001-coffee-at-2am` (83 s, 1920×1080, 24 fps), `002-first-light` (110 s landscape plus a 40 s vertical Short). Separate brand, The Ghost Composer. **R4.** [V]

### 5.7 What the inventory does not tell us

- Which videos are actually published, and on which channel or account. Only a few are noted in docs. [?]
- Whether any published video carries the Sciensmith name in its title, description or channel art. Descriptions exist as `config/<id>.description.md` but were not all read. [?]
- Licence position of older assets under a new commercial brand. Credits files exist per video; some assets are CC BY-SA. [D]

---

## 6. Paper animation assessment

### 6.1 What "paper-editorial" requires

Based on the brief: realistic paper textures, layered cutouts, shadows between layers, annotations, and stop-motion-inspired transitions, in ivory, black and signal yellow.

### 6.2 Candidates compared

| Capability | doodle | deep-blue-2d | goosebumps-2d | rig-v2 | rig v1 |
|---|---|---|---|---|---|
| Paper background texture | **Yes**: seeded blotches, grain, fibres, dot grid, vignette | No (flat ink, film grain) | No (skin gradient) | No | No |
| Torn or cut paper shapes | **Yes**: `strip()` caption box with jittered edges and offset shadow | No | No | No | No |
| Annotation marks | **Yes**: highlighter `marker()`, draw-on arrows, ticks, crosses, tags, stamps, speech bubbles | Stamps, type | Typed labels, pills | Gold labels | Labels |
| Stop-motion feel | **Yes**: line boil every 3 frames, squash-and-stretch pop-ins | Glitch bursts | Smooth camera | Smooth 3D | Smooth 3D |
| Photograph or cutout support | **No** | **Yes**: baked duotone photos | No | Yes (plates, masks, tracking) | Yes (photo-panel) |
| Layers with depth and shadow | Partial: one shadow helper, no layer model | CSS layers | SVG groups, one camera | Full 3D | Full 3D |
| Camera moves | `cam()` zoom/pan with shake | Limited | **Yes**: world camera across panels | Yes | Yes |
| Palette near ivory/black/yellow | **Yes**: `#F6EFDD`, `#14213D`, `#FFB627` | Paper `#efe6d2` on ink `#07080a` | No | Navy and gold | Varies |
| Episode abstraction | **Yes** (`episodes/<id>.js`) | No, single video | No, single video | Yes (config) | Yes (config) |
| Frozen, checked VO | **Yes**, with speech-to-text check | Inherited from rig v1 | Inherited | Yes | Guard only |
| Loudness-normalised mix | **Yes** | No | No | Yes | Optional |
| Automated text QA | **Yes**, data-driven, every frame | Runtime asserts | Runtime asserts | Yes, screenshot-based | No |
| Render speed | Fast: 2D, 4 parallel workers | Slow per frame historically [D] | Moderate [A] | GPU, resumable | ~1 fps [D] |
| Proven on news | **Yes**: Outlook outage | No | No | No | No |

### 6.3 Finding

**`doodle/` is the best foundation.** It already has the paper surface, the annotation vocabulary, the stop-motion cadence and the strongest production discipline, and it is the only pipeline that has shipped a breaking-news piece. Nothing else in the repository starts closer.

It is **not yet a paper-cut engine**. Today it draws sketchy ink outlines with flat fills on paper. A paper-cut look needs solid cut shapes with cast shadows, visible paper grain on each piece, and photographic cutouts.

### 6.4 What to add to doodle, and where to take it from

| Gap | Extension | Existing source to adapt |
|---|---|---|
| No images | An asset loader awaited before the first frame, plus a `cutout()` primitive that draws an image clipped to a rough or torn outline | Preload pattern in `rig-v2/core/rig2.js`; duotone baking from `deep-blue-2d/scripts/bake-images.sh` |
| No layers or shadows | A `piece()` primitive: fill, per-piece grain, soft offset shadow, optional lifted-edge highlight; a simple z-ordered layer list with parallax | The shadow already used in `strip()` |
| One transition | Paper transitions: page turn, tear-away, slide-in from off-desk, frame-stepped "on twos" moves | Existing `TR` slide in `engine.js`; boil timing |
| Hard-coded palette and font | Move `C`, `FONT`, `SAFE`, `CAP` into a brand file read at load | `music-videos/artist.mjs`; `rig-v2/ui/series-hidden.js` |
| 1080×1920 only | Make `W`, `H`, `FPS` and safe zones per-episode so FILES can be 16:9 | `rig-v2` handles both aspects |
| No subtitle file | Add an `.srt` writer from the frozen word timings | `rig-v2/scripts/srt-v2.mjs` |
| Sketch look vs cut look | A style switch per shape: `sketch` (current rough.js) or `cut` (clean edge, grain, shadow) | New code, small |
| Default episode hard-coded | Require `--episode`, remove the `hidden-n01` default | — |
| Cross-pipeline imports | Move `common.mjs` and `stt-compare.mjs` into a shared folder | See section 7 |

`goosebumps-2d`'s world-camera idea (one large canvas, camera travels between panels) suits FILES-style long takes and can be reproduced with doodle's existing `cam()` helper. Do not merge the goosebumps or deep-blue code; they are single-video codebases. [A]

`rig-v2` should stay as it is: a 3D engine with its own look. It is the wrong base for paper but a good source of patterns (resumable render, footage sidecars, QA). [A]

---

## 7. Proposed OFFPAGEMEDIA architecture

### 7.1 Principles

1. **Do not unify the renderers.** Remotion/React, Three.js and Canvas2D have incompatible frame models. A shared rendering core would be a rewrite of working, shipped code. [A]
2. **Share what is renderer-independent:** brand tokens, voice-over generation and freezing, mixing, subtitles, encoding, QA rules, and the episode manifest.
3. **Old engines stay frozen.** Existing videos must keep rendering exactly as they do now. New shared code is used by new work only, until an old pipeline is deliberately migrated.
4. **One house style, three formats.** The paper engine serves all three categories; rig-v2 and Remotion remain available for pieces that need 3D or data-heavy diagrams.

### 7.2 Target layout

Additive: nothing existing moves in phase 1.

```
videoengine/
├── offpage/                         NEW — shared, renderer-independent
│   ├── brand/
│   │   ├── brand.mjs                name, handle, tagline, palette, type, safe zones, loudness
│   │   ├── categories.mjs           NOW / DISCOVER / FILES: badge, length limits, pacing, voice, music policy
│   │   └── fonts/                   bundled, licence files alongside
│   ├── audio/
│   │   ├── env.mjs                  one .env loader
│   │   ├── vo.mjs                   TTS + speech-to-text check + freeze + sha256
│   │   ├── sfx.mjs, music.mjs       generation from prompts
│   │   └── mix.mjs                  stems, ducking, two-pass loudnorm, report
│   ├── publish/
│   │   ├── srt.mjs                  subtitles from frozen word timings
│   │   ├── encode.mjs               final + preview, hash and frame checks
│   │   └── thumbnail.mjs            brand-styled thumbnails
│   ├── qa/
│   │   ├── text-rules.mjs           min size, safe zones, caption rules
│   │   └── sources.mjs              claim-to-source ledger check (NOW)
│   └── episode.schema.md            what an episode folder must contain
├── paper/                           NEW — the doodle engine, extended (copied, not moved)
│   ├── engine/                      core, pieces, cutouts, transitions, captions
│   ├── kit/                         reusable characters, props, annotation marks
│   └── episodes/<category>/<id>/    script, sources, vo, timing, scenes, audio prompts, credits
├── space-shorts/                    unchanged (rig v1, rig-v2, doodle, 2D, ocean)
├── sciensmith-video-engine/         unchanged
└── music-videos/                    unchanged, out of scope
```

Whether `paper/` is a copy of `doodle/` or `doodle/` itself evolved in place is a judgement call. I recommend a copy: the Outlook episode stays reproducible in `doodle/` with its frozen voice-over, and the new engine is free to change. [A]

### 7.3 Brand layer

A single `brand.mjs` as plain data, importable by Node scripts and loadable in the page, following the existing series-file pattern:

- Identity: `OFFPAGEMEDIA`, `@offpagemedia`, `Beyond the Obvious`.
- Palette: ivory, black, signal yellow, plus a small set of functional colours (alert red, confirm green) with rules for when they are allowed. Exact hex values are not specified in the brief and need your decision. [?]
- Typography: a serif or grotesque editorial face for headlines, a hand or annotation face for marks, a mono for data. The current fonts (Patrick Hand, Barlow Condensed, Bebas Neue, Anton, JetBrains Mono) are all OFL and already bundled; whether any of them suits "mysterious, exclusive, intellectual" is a design decision. [?]
- Standard elements: category badge, source label slot, signature card, end card, watermark.
- Technical constants: Shorts safe zones, minimum text size (28 px), caption rules, loudness target (−14 LUFS, −1 dBTP). These already agree across doodle and rig-v2. [V]

### 7.4 Category profiles

| | OFFPAGE NOW | OFFPAGE DISCOVER | OFFPAGE FILES |
|---|---|---|---|
| Format | 9:16, 45–75 s | 9:16, 30–60 s | 16:9, 3–8 min, plus a 9:16 cut |
| Turnaround | Hours | Days | Weeks |
| Engine | paper | paper; rig-v2 for 3D-led topics | paper with world-camera scenes; Remotion or rig-v2 inserts |
| Visuals | Kit characters, props, stamps, source tags; no footage by default | Kit plus bespoke cutouts and photo cutouts | Bespoke sets, documents, maps, photo cutouts, chapters |
| Sources on screen | Mandatory tag on every claim | Citation tag on data beats | Citations plus a sources list in the description |
| Captions | Burned in | Burned in | Sidecar `.srt`; burned in for the 9:16 cut |
| Music | Short stock bed or none | Generated or licensed bed | Scored sections |
| QA gate | Text QA, source ledger, STT check | Text QA, STT check, review stills | All of the above plus chapter review |

Length ranges are proposals based on what exists (Outlook 66.5 s; Shorts 30–46 s; UPI long-form 6 min 22 s). [A]

### 7.5 Shared vs independent — decision table

| Concern | Decision | Reason |
|---|---|---|
| Frame rendering | Independent per engine | Incompatible frame models |
| Brand tokens | Shared | Pure data; every engine can read it |
| VO generation and freezing | Shared for new work | Doodle's `vo.mjs` is the best version; five scripts duplicate the idea |
| Mixing and loudness | Shared for new work | Doodle and rig-v2 `mix.mjs` are near-identical in intent |
| Subtitles | Shared | Word timings have one format in doodle and rig-v2 |
| Encoding | Shared | Same ffmpeg settings already |
| Thumbnails | Shared templates, per-engine capture | Needs a still from the engine plus brand typography |
| Text QA rules | Shared rules, per-engine collectors | Doodle records labels; rig-v2 measures the DOM |
| Animation components | Per engine; a growing `paper/kit` | Reuse within the paper engine only |
| Episode config | One documented shape for `paper/`; old configs untouched | Avoid rewriting 53 configs |

### 7.6 Reliability additions

- Keep frozen voice-over timing in git (as doodle does) and store audio in a backed-up, non-git location with its hash recorded.
- A per-episode `manifest.json` listing every input hash (script, voice-over, assets, engine version) and the output hash, written by the encode step.
- A `sources.json` per episode: each on-screen claim, its source URL, access date and the exact wording. The Outlook episode already does this in prose in `doodle/CREDITS.md`. [V]
- One `check` command per episode that runs text QA, the mix report and the source ledger, and blocks encode on failure.

---

## 8. Production workflows

Both workflows end in the same technical chain: frozen VO → mix → QA → capture → encode → subtitles and thumbnails. They differ in what happens before the script is locked and in how much is built new.

### 8.1 Breaking news — OFFPAGE NOW

Goal: publish within hours without sacrificing accuracy.

| Step | Action | Output | Gate |
|---|---|---|---|
| 1. Topic and sources | Confirm the event from at least two independent sources, one primary (company status page, official statement). Record what is confirmed, what is claimed and what is unknown. | `sources.json` | No primary source → do not produce |
| 2. Angle | One question the piece answers ("what actually broke?"), one analogy if needed. | One-line brief | — |
| 3. Script | 8–12 lines. Every factual sentence maps to a source entry. Attribute causes ("Microsoft says"). Mark analogy as analogy. | `script.md`, `vo.mjs` | Human read-through against sources |
| 4. Voice-over | Generate, speech-to-text check, freeze. | `vo.wav`, `timing.json` | All lines word for word; numbers checked by ear |
| 5. Visual selection | Pick from `paper/kit` only. No logos or brand marks; names as words. New props only if the kit lacks them. | Scene list | — |
| 6. Animation | Scenes anchored to spoken words; captions chunked; source tags placed. | `scenes.js` | Text QA pass |
| 7. Sound | Stock SFX set reused across NOW pieces; short bed. | `mix.wav`, report | −14 LUFS, bed ≥ 18 dB under VO |
| 8. Render | Low-res preview first, then final. | `_preview.mp4`, `_final.mp4` | Full watch of the preview |
| 9. Fact-check | Re-check every source for updates since step 1. Re-read every on-screen number against the ledger. | Signed-off ledger | Any changed fact → back to step 3 |
| 10. Publish | Thumbnail, `.srt`, description with sources and a "last verified" time. Plan for a correction if the story moves. | Upload package | Your approval |

The Outlook episode already follows steps 3 to 8 [V]. What is missing as tooling is step 1 and step 9: a structured source ledger and a final re-verification gate. The biggest speed lever is a reusable NOW kit and a stock SFX set, so that a new piece is mostly script and scene data. [A]

A frozen voice-over is a liability for news: if a fact changes after freezing, every word-anchored scene after the changed line shifts. Keep news lines short and independent so a single line can be re-voiced, and design `vo.mjs` to re-freeze one line while preserving others where gaps allow. [A]

### 8.2 Evergreen discovery — OFFPAGE DISCOVER and FILES

Goal: durable, distinctive pieces; time is spent on research and visual design.

| Step | Action | Output | Gate |
|---|---|---|---|
| 1. Research | Primary literature and reputable secondary sources; note what is established, contested, or only shown in animals or models. | Research notes, `sources.json` | — |
| 2. Story development | Hook, turn, payoff. For FILES: chapter outline. Decide the one image people should remember. | Outline | Your approval |
| 3. Script and narration | Draft, tighten to length, read aloud. Honesty labels where evidence is limited. | `script.md` | Approval before any audio is generated |
| 4. Voice-over | Audition if a new voice; generate, STT check, freeze. | Frozen VO | Listen-through |
| 5. Visual storytelling | Storyboard as stills from the engine. Design bespoke cutouts and sets; source photos with licences recorded per asset. | Checkpoint A: hook and style frames | Approval |
| 6. Animation | Build scenes against word timings. | Checkpoint B: sample frames across the piece | Approval |
| 7. Sound design | Bespoke SFX and bed; music policy per series. | Mix and report | Loudness and balance check |
| 8. Render and review | Preview, then final. Motion check, caption check, loop check for Shorts. | Checkpoint C: final | Approval |
| 9. Package | Thumbnails (three options), `.srt`, description, credits. | Upload package | — |

The three-checkpoint rhythm (A: voice-over and hook, B: body samples, C: final) is already how the Leftovers, phone and Hidden Tech work was produced, as the commit history shows. [V] Keep it.

---

## 9. Migration roadmap

### Phase 0 — Secure the repository (before anything else)

- Back up `space-shorts/audio/`, all `*.timing.json`, and every final MP4, SRT and thumbnail to storage outside this disk.
- Commit current work on `main` in logical commits: tracked modifications; `rig-v2/`; `doodle/`; phone and hidden configs and assets; `music-videos/`.
- Push, or create a second remote or bundle if you do not want this on the existing GitHub remote yet.
- Decide what to do with `_corrupted-vo-backup-20260926/` and the stray worktree. Leave both alone until you decide.

Exit: `git status` clean apart from deliberate leftovers; a restore from backup has been tested for one frozen video.

### Phase 1 — Brand foundation (no existing code changes)

- Decide the open brand questions: hex values, typefaces, logo or wordmark, badge and end-card design, voices per category.
- Create `offpage/brand/` as data only.
- Produce brand style frames as static renders before any animation work.

Exit: an approved style frame for each category.

### Phase 2 — Paper engine

- Copy `doodle/` to `paper/`; leave `doodle/` intact.
- Parameterise size, fps, palette, font and safe zones from the brand file.
- Add the `piece`, `cutout`, layer and shadow primitives; add two or three paper transitions.
- Move `common.mjs` and `stt-compare.mjs` dependencies into `offpage/`; add `.srt` output.
- Regression check: render the Outlook episode through the old `doodle/` and confirm it is unchanged.

Exit: a 10-second test piece in the new style passes QA.

### Phase 3 — First OFFPAGE NOW episode

- Build the NOW kit (characters, props, source tag, badge, signature) in the new style.
- Produce one real news piece end to end using the workflow in 8.1, including the source ledger and re-verification gate.
- Time each step; the result sets the realistic turnaround.

Exit: one published or publish-ready NOW piece and a measured turnaround.

### Phase 4 — DISCOVER and FILES

- One DISCOVER Short in the paper style on an evergreen topic.
- Add 16:9 support and chapter structure; produce one FILES pilot.
- Decide whether rig-v2 gets an OFFPAGEMEDIA series profile (ivory, black, yellow grade and captions). This needs the reader wiring noted in `series-hidden.js`.

### Phase 5 — Back catalogue and cleanup

- Decide per series: keep as a named sub-brand, re-voice the signature line, or retire.
- Re-end-card the R2 items (ocean-shorts, Remotion explainers) if they will be republished.
- Update `REPO_OVERVIEW.md`, `PRODUCTION_STANDARDS.md` and READMEs.
- Only now consider renaming `sciensmith-video-engine/` or the GitHub repository.

### What goes where

| Bucket | Items |
|---|---|
| **Reuse as-is** | Doodle's VO, mix, QA, capture and encode chain; rig-v2's footage tooling, resumable capture and SRT writer; `PRODUCTION_STANDARDS` review discipline and licence-per-asset rule; frozen-VO guard; checkpoint A/B/C process; the R1 back catalogue |
| **Rebrand** | Remotion `theme.ts`, `TitleCard` end card and outro narration line; ocean-shorts `endcard.html` files; series badge and signature text in `series-hidden.js`, `series-v2.js`, `phone-series.js`, `leftovers-series.js` for any series that continues; thumbnail house style; video descriptions; `package.json` descriptions and doc titles |
| **Refactor** | `.env` loading into one helper; doodle engine constants into a brand file; doodle's cross-pipeline imports; default-episode arguments; per-episode overlay files in rig-v2 if that engine gets new series |
| **Leave untouched** | Rig v1 protected files and all 65 modules; all existing configs and frozen voice-overs; `deep-blue-2d/`, `goosebumps-2d/`; `music-videos/` (separate brand); `_corrupted-vo-backup-20260926/`; rendered outputs; the folder name `sciensmith-video-engine/` until phase 5 |
| **Build new** | `offpage/brand`; paper-cut primitives (pieces, cutouts, layers, shadows, transitions); the NOW kit; source ledger and re-verification gate; episode manifest; brand thumbnail templates; 16:9 and chapter support in the paper engine |

---

## 10. Risks and recommendations

### Risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Loss of unpushed commits and untracked engines (single disk) | Medium | Severe | Phase 0 |
| 2 | Loss of frozen voice-over audio and timing files, which git ignores | Medium | Severe for rebuilds | Off-disk backup; keep timing JSON in git for new work |
| 3 | A cleanup command destroys untracked work | Low, but one command | Severe | No `clean`, `reset --hard` or `stash -u`; commit first |
| 4 | Back catalogue carries old series names in frozen audio | Certain | Medium | Decide sub-brand policy per series before republishing |
| 5 | Paper-cut look takes more engine work than expected | Medium | Medium | Style frames first (phase 1); time-box primitives; keep the sketch style as a fallback |
| 6 | News errors published under a new brand | Medium | High, reputational | Source ledger, attribution wording, re-verification gate, correction policy |
| 7 | Frozen VO makes late news edits expensive | High for NOW | Medium | Short independent lines; single-line re-freeze |
| 8 | Asset licences that suited an educational channel may not suit a media brand | Unknown | Medium | Review CC BY-SA and editorial-use assets before republishing; keep per-asset credits |
| 9 | Real company names and outage data in news pieces | Ongoing | Medium | Continue the no-logos rule and "per <source>" labels already used in the Outlook episode |
| 10 | Engine sprawl grows from seven pipelines to eight | Medium | Medium | New work goes to `paper/` or rig-v2 only; no new standalone folders |
| 11 | ElevenLabs dependency for voice, SFX, music and transcription | Ongoing | Medium | Keep stems; record prompts and settings as already done; confirm commercial terms for the new brand [?] |
| 12 | Renaming folders breaks `.env` fallbacks and doc links | Low | Low | Defer renames to phase 5; centralise the loader first |

### Recommendations, in priority order

1. Do phase 0 now. It is independent of every branding decision.
2. Settle the visual identity with static style frames before writing engine code.
3. Extend the doodle engine into the paper engine by copying it; do not start a new engine and do not merge the 2D one-offs.
4. Keep rig v1, rig-v2 and Remotion as they are. Add a brand profile to rig-v2 only when a topic needs 3D.
5. Introduce the shared `offpage/` layer for new work only, starting with the brand file and the audio chain.
6. Make the first OFFPAGEMEDIA release a NOW piece: it exercises the whole chain on the pipeline that is already closest.
7. Decide the back-catalogue policy explicitly, series by series, instead of re-rendering.

### Open questions for you

1. Exact palette values and typefaces for ivory, black and signal yellow.
2. Is there a logo or wordmark, and does `@offpagemedia` exist on YouTube as well as Instagram?
3. Do "Hidden Tech", "Inside Your Phone" and "Evolution's Leftovers" continue as named series under OFFPAGEMEDIA, or are they retired?
4. Which existing videos are already published, and where?
5. Is the 7.2-second Mitochondria finale intentional?
6. Should the GitHub remote keep the name `Terazion/video-engine`, and is it acceptable to push the unpublished work there?
7. Are India-specific pieces (UPI, FASTag) in scope for a global publication?
8. What is the intended voice per category? The Alistair voice is already defined as the Hidden Tech primary.

---

*Prepared without modifying any existing file. All findings marked [V] can be re-checked with the paths given.*
