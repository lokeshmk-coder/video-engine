# Repo overview — `videoengine`

> Orientation doc for an AI/engineer picking this repo up cold. First written
> 2026-08-30; `space-shorts/` section rewritten 2026-10-01 (`ada3ef7`) and
> re-verified against the working tree 2026-10-02 (adds the untracked
> `music-videos/` pipeline and `own-voice` staging; fixes series grouping).
> The `sciensmith-video-engine/` section is unchanged — that project has had no
> commits since `114e95a` (2026-08-30).

This is **one git repo (`main`, remote `Terazion/video-engine`) containing two
independent video-generation projects** that share nothing but the machine
they run on:

| Dir | What it makes | Stack | Runtime |
|---|---|---|---|
| `sciensmith-video-engine/` | 60–90 s landscape (1920×1080) **science explainer videos**, narrated | React + **Remotion 4** + TypeScript | `remotion render` (deterministic) |
| `space-shorts/` | 30–45 s vertical (1080×1920) **YouTube Shorts** (plus a few landscape cuts), narrated, kinetic captions | **Three.js r128** + GSAP + Playwright + ffmpeg | headless-Chromium frame capture → ffmpeg mux |

Both follow the same core philosophy: **an LLM writes the narration; TTS
makes the audio; code owns every frame; scene/beat timing is *measured*
from the real audio, never guessed.**

There is no shared code, no monorepo tooling, no root `package.json`. Treat
each subdir as its own project with its own `node_modules`. The only root
files are this doc, a root `.gitignore` (`.claude/settings.local.json`) and
`.claude/settings.json` (shared, reusable permissions only).

---

## Machine / environment facts (both projects)

- **OS:** Windows 11. Shells: PowerShell 7 (primary) + Git Bash. Node v24, npm 11.
- **No `python` on PATH** (scripting is Node or shell only).
- **No `ffmpeg`, `ffprobe`, `espeak` on PATH.** Each project brings its own binaries:
  - `sciensmith`: uses Remotion's bundled ffmpeg (`node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe` / `ffprobe.exe`), also reachable as `npx remotion ffmpeg`.
  - `space-shorts`: `ffmpeg-static` + `ffprobe-static` npm packages (full ffmpeg 6.0, includes libvpx for VP9).
- **TTS:** real narration is **ElevenLabs** in both projects (`ELEVENLABS_API_KEY`
  in each project's `.env`). Windows SAPI (`System.Speech`) is a robotic offline
  placeholder only (`space-shorts` `vo.provider: 'sapi'`).
- **API keys in `space-shorts/.env`:** `ELEVENLABS_API_KEY` (TTS + Sound Effects),
  `PEXELS_API_KEY`, `PIXABAY_API_KEY` (stock search — no repo script uses them;
  searches are run ad hoc). `.env` is git-ignored.
- **whisper.cpp** prebuilt binaries live at `sciensmith-video-engine/tools/whisper/`
  (git-ignored, ~170 MB) — used for word-level forced alignment when generating `.srt`.
- **Playwright** browsers are installed in the user cache (`~/AppData/Local/ms-playwright`);
  `space-shorts` renders on **SwiftShader (CPU WebGL)** ≈ 1 fps at 1080×1920 with
  video overlays (a ~35 s Short ≈ 15–20 min full-res capture). Its Chromium has
  **no H.264 decoder** — footage used in a render must be VP9/WebM.
- Internet access is available (web search, ElevenLabs API, Pexels/Pixabay APIs + CDN, unpkg).

---

## Project A — `sciensmith-video-engine/`

### Purpose
A pipeline that turns a per-scene narration script into a finished MP4 with
zero manual keyframing. Videos are grouped into **subject lines**: a physics
line (electricity → magnets → motor → generators) and an **"AI Fundamentals"**
line (aiOrigin → aiMlDl → aiLearn → …, a planned 14-video playlist).

### Pipeline
1. `scripts/narration/<video>.mjs` — `NARRATION_SCRIPT`: array of `{ id, visual, text }`, one per scene.
2. `npm run narrate -- --video=<id>` → ElevenLabs TTS → `public/audio/<id>/<scene>-narration.mp3` + `narration-manifest.json` (measures each clip with `music-metadata`).
3. `src/Timeline.ts` imports the manifest **at build time**; `buildScenes()` turns measured durations into cumulative `{ from, durationInFrames }` per scene. This is the single source of truth for *when*.
4. `src/<Video>.tsx` — one `<Sequence>`/`<SceneTransition>` per scene, each with its `<Audio>`; visual components read timing from `src/Timeline.ts` (or, newer videos, from a component-local `DEFAULT_*` constant keyed to a measured phrase table).
5. `src/Root.tsx` registers each as a `<Composition>` with `durationInFrames` derived from the same Timeline.
6. `npx remotion render <CompId> out/<name>.mp4`.
7. `.srt` is generated **separately** (not burned in) via whisper word-level alignment on the *final rendered* audio — see `ARCHITECTURE.md` §5.

### Key files
- `ARCHITECTURE.md` — authoritative, read-from-source description + a "gotchas / lessons learned" section (real bugs, e.g. SVG `transform-origin`, `getTotalLength()` race, guessed-timing incidents). **Read this before touching the engine.**
- `GROWTH.md` — tracks new reusable components per video + a checklist gating "is this engine ready for 8-minute videos". **Must be updated after wiring any new video** (there's a standing rule / memory about this).
- `CREDITS.md` — third-party image attributions (mostly Wikimedia/Pexels).
- `src/theme.ts` — all colors/fonts/easing; nothing hardcodes these elsewhere.
- `src/Timeline.ts` — per-video namespaces (`timeline.electricity`, `…aiLearn`, etc.).
- `src/components/` — shared visual vocabulary (Battery, Wire, Magnet, TitleCard, …). `src/<video-id>/` dirs hold *scene-local* one-off visuals.
- `scripts/generate-narration.mjs` — TTS driver; `VIDEO_REGISTRY` maps video id → script path, audio dir, `voiceId`, and (aiLearn) a `status` marker. `VOICES` maps names → ElevenLabs voice ids.

### Registered compositions (`src/Root.tsx`)
`HowElectricityFlows`, `HowMagnetsWork`, `HowASimpleElectricMotorWorks`,
`HowGeneratorsWork`, `AIOrigin`, `AIvsMLvsDL`, `AILearn`.

### Current state (as of 2026-08-30, commit `114e95a`)
- **Video 3 of AI Fundamentals — `AILearn` ("How Does a Machine Actually 'Learn'?") — is DONE and rendered.** 8 scenes / 2464 frames / 82.13 s. Voice: **Josh** (`Rsz5u2Huh1hPlPr0oxRQ`); the config comment/`status` in `VIDEO_REGISTRY` says `"rendered, pending publish"`.
- Final artifacts (git-ignored, local only): `out/aiLearn-final.mp4`, `out/aiLearn.srt`. Word-level timing table: `out/ailearn-phrases/WORDS.txt`; `.srt` generator: `out/ailearn-phrases/gen-srt.mjs`.
- Images for `AILearn` are Pexels (no-attribution) in `public/images/aiLearn/`. **Policy going forward for AI Fundamentals: source photos from Pexels/Pixabay/Unsplash, not CC-BY-SA Commons.**
- Only remaining step for video 3: **manual publish** (YouTube upload + website article). Human listen-check already passed.
- `out/` holds lots of prior renders/scratch (all git-ignored).

### Conventions that bite if ignored
- Every internal multi-beat reveal must be timed from a real phrase/word boundary of the actual audio (`silencedetect` or whisper), never estimated — see ARCHITECTURE.md §1 rule (b) and the incident writeups.
- Frame-hash verification is done on **stills** (`remotion still`), not the mp4 (H.264 isn't bit-deterministic).
- Scene crossfades via `src/SceneTransition.tsx` are standard since `generators`; burned-in captions are **not** (only `generators` has them).
- New video's `outro` uses the standard line: *"That's the secret: understand it first, and it stops being boring."*

### Commands
`npm run start` (Remotion Studio) · `npm run lint` (`tsc -noEmit`) ·
`npm run narrate -- --video=<id>` · `npx remotion render <CompId> out/x.mp4` ·
`npx remotion compositions`.


---

## Project B — `space-shorts/`

### Purpose
A **reusable, config-driven rig** for narrated science Shorts. A video is
one config file (`config/<id>.js`) plus its generated VO; the engine (`rig/`)
is shared. It started as one Short ("Why is space silent?") and is now the
main production line — **34 configs**, 32 rendered MP4s in `out/`, organised
into series (below) — plus four side pipelines with their own code.

### Read first (in this order)
1. **`PRODUCTION_STANDARDS.md`** — standing rules for every build: approved
   tools (NASA/public-domain + Pexels/Pixabay footage, 2D diagrams, SFX incl.
   ElevenLabs Sound Effects; particle sims need sign-off; no AI-generated
   imagery/video), SFX licensing per file, review discipline (motion check,
   "earns its place"), pipeline order, **protected rig files**
   (`black-hole.js`, `camera-rig.js`, `starfield.js`, `orbit-ring.js`,
   `captions.js` — never edited by a segment build), plus hard-won pitfalls
   (daylight bloom, camera tracking, caption/fade collisions).
2. **`BACKLOG.md`** — known bugs deliberately left unfixed because a fix
   would change already-shipped renders: `photo-panel.js` % padding resolves
   against width; the 86%-wide caption box reaches into the Shorts right-side
   UI rail; `mux.mjs`'s `-shortest` drops every render's last frame (opt-in
   fix `CONFIG.padAudioToFrames`); a `photo-panel` `loop:false` hold past a
   clip's end hangs capture (workaround: pad the clip with its cloned last frame).
3. **`README.md`** — commands, ElevenLabs vs SAPI, "making the next video".

### Pipeline (`scripts/`)
Standing order: `tts` → `capture` → `broll.mjs` (if a cutaway) → `sfx.mjs`
(if SFX) → `mux` → `srt.mjs` → `thumbnail.mjs` → write
`config/<id>.description.md`. `npm run build` = tts + capture + mux
(`--skip-tts`, `--skip-capture`, `--scale 0.5`, `--crf`). Pick the video with
`SR_VIDEO=<id>`; `index.html` loads `config/<id>.js` from `?video=<id>`.

| Script | Does |
|---|---|
| `tts.mjs` | One ElevenLabs (or SAPI) clip per VO line → `audio/<id>/vo.wav` with gaps → **measures** every clip → `config/<id>.timing.json`. `vo.wordTimestamps: true` stores per-character alignment so configs can sync to real word times. `--force-tts` required for a `vo.frozen` config; `--reuse-clips` re-lays out gaps without re-synthesis. |
| `capture.mjs` | Headless Chromium, `index.html?mode=render`, one PNG per frame → `frames/<id>/`. `--times a,b,c`, `--from/--to`, `--scale`. Per-config lock against concurrent captures. |
| `broll.mjs` | Splices a **local** footage clip into already-captured frames and re-burns captions. Does not search or download. |
| `sfx.mjs` | Mixes cues under the VO (`--cue file@sec@dB`), stashing the pristine take as `vo.wav.orig`. |
| `mux.mjs` | PNGs + `vo.wav` → `out/<id>.mp4` (H.264/AAC). Optional frozen spoken CTA mix; `CONFIG.padAudioToFrames`. |
| `srt.mjs`, `thumbnail.mjs`, `gen-cta-clip.mjs` | Sidecar captions; thumbnails (`full` vertical with `--text-position top`, landscape `hook`/`split`); one-off frozen CTA line. |

### Determinism (still the whole point)
Every component's `update(t)` is a pure function of `t`; the GSAP master
timeline is paused and only seeked; randomness via `rig/prng.js`. Video
overlays seek their `<video>` to `t - start` and the frame waits for it.
Result: `SR_renderFrame(i)` is order-independent and reproducible.

### Frozen VO (important)
ElevenLabs takes are not reproducible, so a config whose captions/visuals are
keyed to word timings sets `vo.frozen: true` + `vo.frozenSha256`. `tts.mjs`
refuses to regenerate it without `--force-tts`; `build.mjs` refuses to
capture/mux if `vo.wav` doesn't match. If `sfx.mjs` has mixed cues into
`vo.wav`, restore `vo.wav.orig` before re-running `build` (then re-run sfx +
mux). An incident on 2026-09-26 (tickle Short VO silently regenerated)
is why this exists. `_corrupted-vo-backup-20260926/` (untracked) is left
over from it. It holds `timing.json.corrupted` (the tickle Short's overwritten
timing) and `vo.wav.corrupted` + `vo.wav.corrupted.verify`, two byte-identical
5.9 MB copies of the bad take. The live `audio/why-cant-you-tickle-yourself/vo.wav`
matches its config's `frozenSha256`, and nothing in the repo references the
backup folder.

### Rig (`rig/`, 30 modules)
- **Core:** `rig.js` (scene, bloom, master timeline, dispatch of `bodies` kinds
  and `overlays` types, optional `labels`/`titleCard` caption layers,
  `extendDurationTo`, `scene.blackout`), `camera-rig.js`, `captions.js`, `prng.js`.
- **3D bodies:** `celestial-body`, `starfield`, `black-hole`, `orbit-ring`,
  `particle-burst`, `breakup-sequence` (Challenger), `atpSynthase`,
  `brain-scene` (NIH brain GLB; `flow`/`mergeGlow` opts), `robotic-tickle-scene`,
  `finger-wrinkle`, `chess-scene`.
- **DOM overlays:** `photo-panel` (photos **and VP9 video**, full-bleed, crop,
  push-in), `ring-`, `cannonball-`, `scale-comparison-`, `nearest-`,
  `gps-disruption-`, `atmosphere-composition-` (bar/pie; many layout opts),
  `atp-comparison-`, `capsaicin-thermometer-`, `finger-cutaway-`,
  `chess-data-diagram`, `pulse-glow-overlay`, `heat-title-overlay`, `yawn-counter`,
  `voice-paths` (air vs bone conduction head diagram).
- Adding a module = new file + one dispatch line in `rig.js` + one `<script>`
  in `index.html`. Changes to shared modules are made **opt-in** (new opts with
  defaults that reproduce existing renders).

### Videos (configs) by series
| Series | Config ids | Notes |
|---|---|---|
| Space / **Black Holes: Everything We Know** | `why-space-is-silent`, `what-if-sun-disappeared`, `why-doesnt-moon-fall`, `black-hole-eats-earth`, `what-actually-is-a-black-hole`, `what-happens-if-you-fall-into-a-black-hole`, `whats-at-the-center-of-a-black-hole`, `why-doesnt-a-black-hole-suck-you-in`, `how-close-is-the-nearest-black-hole`, `the-first-real-photo-of-a-black-hole` | Procedural Three.js; black-hole segments follow the compilation rules + canonical camera poses in PRODUCTION_STANDARDS (`cta_sub` beat trimmed in the long cut). |
| **The Great Oxidation Event** | `earths-atmosphere-before-oxygen`, `the-great-oxidation-event`, `the-plant-that-poisoned-the-planet`, `earths-first-mass-extinction`, `the-survivors-that-became-us`, `how-plants-ended-one-world-to-build-ours`, `the-great-oxidation-event-full-landscape` | Six segments + a 1920×1080 compilation cut (`-full-landscape`; `the-great-oxidation-event-full.description.md` has no config of its own). |
| **Mitochondria / Endosymbiosis** | `the-invasion-inside-your-cells`, `why-your-cells-needed-an-invader`, `the-cell-that-ate-another-cell`, `the-bacterium-still-dividing-inside-you`, `the-second-invasion-that-built-plants`, `every-complex-cell-runs-on-captured-bacteria` | All rendered; manual publish pending. `how-your-cells-run-a-tiny-turbine` (ATP synthase) is related but a **standalone** Short — its header says explicitly it is not part of the series. |
| **Science Shorts** one-offs (hybrid real footage + rig) | `the-real-reason-challenger-exploded`, `the-day-a-computer-beat-the-world-chess-champion`, `why-cant-you-tickle-yourself`, `why-does-spicy-food-feel-hot`, `why-do-your-fingers-wrinkle-in-water` (+ `-3d`, `-footage`), `the-sun-can-break-your-gps` (series "Invisible Systems"), `your-goosebumps-are-ghost-fur`, `yawn`, `own-voice` | Voice: ElevenLabs "Tony", pinned `voiceId 1OaX9RPWpMIJElNXQlIp`. Chess and goosebumps configs only drive TTS — their videos render in the 2D side projects. |

**Latest:** `yawn` ("Try Not to Yawn", 2026-10-01) — 34.3 s, approved render.
Real Pexels footage per yawn, chimp still, brain-cooling beat, ranking chart,
live counter with SFX pops (ElevenLabs Sound Effects), and a seamless loop
(last frame pixel-identical to frame 0). Credits: `assets/yawn/CREDITS.md`.

**In review:** `own-voice` ("Why your voice sounds weird on recordings",
2026-10-02) — 31.5 s, rendered to `out/own-voice.mp4`, awaiting approval.
`yawn.js` as template: Pexels footage (a 0.6x motion-interpolated selfie
cringe that also forms the loop), the new `rig/voice-paths.js` air/bone
diagram for B2–B4, ElevenLabs SFX ("hello" playback, whooshes), and a
seamless loop. Credits: `assets/own-voice/CREDITS.md`; unpicked candidates
stay in the git-ignored `_candidates/` folders until approval.

### Assets and credits
- `assets/CREDITS.md` (main), plus per-video `assets/<video>/LICENSES.md` /
  `CREDITS.md` (tickle, spicy, wrinkle, yawn). Licence is checked **per
  asset**, not per site.
- Stock footage lives in `assets/broll/` (pre-trimmed VP9 `.webm` + source
  `.mp4`) and is **not versioned** — re-download from the CREDITS source URLs.
- `assets/textures/` (planet maps), `assets/sfx/` (rumbles), `assets/tickle/models/`
  (NIH brain GLB, CC BY 4.0), small stills per series.

### Side pipelines (separate code, inside `space-shorts/`)
- **`ocean-shorts/`** — "Deep Ocean" vertical, real-footage-first (ffmpeg +
  Playwright caption cards, ElevenLabs "Tony"). `video-01-dumbo-octopus` is
  **final**; `video-02-anglerfish` (hybrid footage + 3D insert) is in progress;
  `documentary-dumbo-octopus` is a longer cut; `_shelved-pistol-shrimp` is
  reference only. `oregon2005-visions-STAGED-UNCLEARED.mp4` is **not cleared**
  for use and is referenced by no script or render. `npm run ocean:*` scripts.
- **`deep-blue-2d/`**, **`goosebumps-2d/`** — standalone 2D renders
  (own `index.html`, capture, mux) of the chess and goosebumps Shorts, using
  VO generated by their `config/*.js`.
- **`music-videos/`** (**untracked** as of 2026-10-02) — code-generated music
  videos, one dir per release. `001-coffee-at-2am/`: 1920×1080, 24 fps, 83 s
  Canvas2D "rainy apartment at 2AM", with its own `js/` and
  `scripts/{analyze-music,capture,mux,verify,contact}.mjs`. It reuses only
  `space-shorts/node_modules` and `rig/prng.js`, both unchanged. See its
  `README.md`. ~6.1 GB on disk, but only ~25 small source files would be
  committed: `frames/` and `out/` are caught by `space-shorts/.gitignore`, and
  the folder's own `.gitignore` covers `frames-preview/`, `review/`, `*.log`
  and the release master `audio/*.wav` (copied in from the release folder;
  its SHA-256 is in `music/release.json`).
  `002-first-light/` (added 2026-10-02): 1920×1080 + a 1080×1920 Short, 30 fps,
  110 s, **stock-footage** sunrise (Pexels/Pixabay, fetched by its own
  `scripts/fetch-footage.mjs`) composited per frame in Canvas2D from cached
  JPEG "plates" (ffmpeg), with a section grade, an audio-reactive layer and
  bar-accurate type. Everything tweakable is in its `config.mjs`. Audio
  features come from `scripts/analyze_audio.py`, the repo's first Python, run
  via `uv run` with inline numpy/scipy deps. Same capture/mux/verify pattern
  as 001; renders are resumable. See its `README.md`.

### Commands
`npm run preview` (open `index.html?video=<id>`) · `SR_VIDEO=<id> npm run build`
(`-- --skip-tts`, `--scale 0.5`) · `npm run tts|capture|mux` ·
`node scripts/capture.mjs --times 1,5,9` for review stills ·
`node scripts/sfx.mjs --cue <wav>@<sec>@<dB>` · `node scripts/srt.mjs` ·
`node scripts/thumbnail.mjs <still> [--text-position top]`.

### Making the next Short
Copy the closest existing config (e.g. `yawn.js` or
`why-cant-you-tickle-yourself.js` for footage-led Shorts; a black-hole
segment for procedural space). Write `vo.lines` (pin Tony's voiceId, set
`wordTimestamps: true`), run `tts`, derive word-sync constants from
`timing.json`, then freeze the VO (`frozen` + `frozenSha256`). Sample frames
with `capture --times` before a full render; follow PRODUCTION_STANDARDS'
review checks; log every asset in a CREDITS file.

---

## What's git-ignored (i.e. must be regenerated / not in a fresh clone)

- Root: `.claude/settings.local.json` (one-off/machine-specific permissions).
- Both projects: `node_modules/`, `.env`.
- `sciensmith`: `out/`, `.remotion/`, `*.log`, `tools/whisper/`.
- `space-shorts`: `frames/`, `audio/<id>/`, `out/`, `config/*.timing.json`,
  `assets/broll/**/*.{mp4,webm,mov}`, `ocean-shorts/**/footage/**/*.{mp4,webm,mov}`,
  `assets/{yawn,own-voice}/_candidates/`, `assets/{yawn,own-voice}/sfx/_candidates/`,
  and a stray `Users*AppData*` scratch file in `space-shorts/`.

A fresh clone needs, per project: `npm install` and a real `.env`;
`space-shorts` also `npx playwright install chromium`, the footage re-downloaded
from the CREDITS source URLs (then trimmed/transcoded to VP9 as each config's
header describes), and `npm run tts` per config (frozen configs: `--force-tts`
and re-derive word constants — or restore the original `audio/<id>/` files);
`sciensmith` also the whisper binaries.

---

## Fast task-routing

| Goal | Go to |
|---|---|
| New AI-Fundamentals explainer (landscape, narrated) | `sciensmith-video-engine/` — new `scripts/narration/<id>.mjs`, wire `Timeline.ts` + `Root.tsx`, follow `ARCHITECTURE.md` §"How to add a video"; update `GROWTH.md` afterwards |
| New vertical Short | `space-shorts/` — read `PRODUCTION_STANDARDS.md`, copy the closest `config/*.js` |
| Add/adjust a rig module | `space-shorts/rig/` — opt-in opts only; never touch the protected files; register in `rig.js` + `index.html` |
| Publish AILearn video 3 | manual: upload `sciensmith-video-engine/out/aiLearn-final.mp4` + `.srt`; attribution block is in `CREDITS.md` |
| Publish a Short | `space-shorts/out/<id>.mp4` + `.srt` + `.png`, description from `config/<id>.description.*` |
| Known bugs before touching shared files | `space-shorts/BACKLOG.md` |
| Understand a weird rendering bug in sciensmith | `sciensmith-video-engine/ARCHITECTURE.md` §5 (gotchas) |
