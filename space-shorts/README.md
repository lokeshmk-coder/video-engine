# Space Shorts — reusable Three.js rig for animated science Shorts

A config-driven rig for vertical (1080×1920) science explainer Shorts.
Write one config file per video (script beats, camera keyframes, caption
cues); the engine stays untouched.

First video: **"Why is space silent?"** (`config/why-space-is-silent.js`).

```
rig/        engine — no video-specific content lives here
config/     one file per video (+ a generated .timing.json)
scripts/    tts → capture → mux pipeline
audio/<id>/ generated VO
frames/<id>/ captured PNG frames
out/<id>.mp4 final render
```

---

## Prerequisites

- **Node 18+** (tested on 24).
- `npm install` — pulls `three@0.128`, `gsap`, `playwright`,
  `ffmpeg-static`, `ffprobe-static` (ffmpeg/ffprobe binaries come with
  those last two — nothing to install system-wide).
- `npx playwright install chromium` — one-time browser download.
- **Windows** for the placeholder voice (uses built-in SAPI via
  PowerShell). On macOS/Linux, replace `scripts/tts.mjs`'s synth call or
  just drop in a real `audio/<id>/vo.wav` and run
  `npm run build -- --skip-tts` (see below).

---

## Quick start

```bash
npm run preview          # open the printed URL — loops in real time
npm run build            # VO → measure timing → capture frames → mux MP4
```

`npm run build` produces **`out/why-space-is-silent.mp4`**.

Pick a different video with `SR_VIDEO=<id>` (matches
`config/<id>.js`), e.g. `SR_VIDEO=black-holes npm run build`.

### Pipeline stages (also runnable individually)

| Command | Does |
|---|---|
| `npm run tts` | Synthesizes one VO clip per beat, assembles `audio/<id>/vo.wav` with the silent-hook lead and inter-beat gaps, measures every clip, writes `config/<id>.timing.json`. |
| `npm run capture` | Boots the rig in **render mode** in headless Chromium and screenshots every frame. `--scale 0.5` = fast half-res proof. `--from N --to M` = a range. `--every K` = sample every Kth frame (review only). |
| `npm run mux` | `ffmpeg` the PNG sequence + `vo.wav` → `out/<id>.mp4` (H.264/AAC, yuv420p, +faststart). Captions are already burned into the frames. |
| `npm run build` | All three. `--skip-tts` reuses existing audio/timing; `--skip-capture` just re-muxes; `--scale 0.5` for a proof. |

---

## Voice / TTS provider

`scripts/tts.mjs` picks the provider from `config/<id>.js` → `vo.provider`:

### `vo.provider: 'elevenlabs'` — real TTS (use this to publish)

```js
vo: {
  provider: 'elevenlabs',
  voice: 'Aaron',                 // account voice NAME, or a raw voice_id
  voiceId: '88jkr7fyGsrKtFzwHFII',// optional explicit id (wins over `voice`)
  modelId: 'eleven_multilingual_v2',
  voiceSettings: { stability: 0.35, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
  lines: [ ... ],
}
```

- **API key:** `ELEVENLABS_API_KEY`, read from `space-shorts/.env`, then
  `../sciensmith-video-engine/.env`, then the process env.
- `vo.voice` is resolved against the account's own voices by name. If the
  voice only exists in the shared **Voice Library**, either add it to the
  account or paste its id into `vo.voiceId` (shared premade ids work
  directly).
- `voiceSettings` maps 1:1 to the ElevenLabs API. Lower `stability` =
  more inflection (good for short-form); `style` adds expressiveness.
- `timing.json` comes out with **`placeholder: false`** and records the
  voice/model/settings used.

`npm run tts` then re-synthesizes every spoken beat, re-assembles
`audio/<id>/vo.wav` (silent-hook lead + `gapAfter` gaps), **re-measures**,
and rewrites `config/<id>.timing.json`. Because camera keyframes and
caption cues are all expressed **relative to beats** (`B.explain.start`,
not `11.4`), a longer/shorter VO just reflows — no keyframe edits. Then
`npm run build -- --skip-tts` (or `npm run capture && npm run mux`) to
re-render frames against the new timing.

### `vo.provider: 'sapi'` (default) — Windows SAPI placeholder

Robotic offline voice (`vo.voice` = SAPI name, `vo.rate` = -10..10). Runs
the pipeline end-to-end with no API key so timing is still real measured
audio. `timing.json` carries `"placeholder": true`; `mux` prints a
reminder. **Swap to `elevenlabs` before publishing.**

---

## Making the next video in the series

1. **Copy the config:** `config/why-space-is-silent.js` →
   `config/<new-id>.js`. Change `meta.id` to `<new-id>`.
2. **Rewrite `vo.lines`** — one entry per beat. `hook` stays
   `text: null` with a `holdSeconds` (silent visual). Give each spoken
   beat a `gapAfter`. Keep total in the 30–45 s zone (the SAPI voice is
   verbose — trim wording or raise `vo.rate` if `npm run tts` warns).
3. **Reskin the scene** (optional): `scene.starfield`, `bloom`,
   `bodies[]` (planets/stars — `kind: 'planet' | 'star'`), `bursts[]`
   (explosions — `startTime` may be a number or a `"beat.start"` string).
4. **Camera:** `camera.keyframes` is `(B) => [ {t, pos:[x,y,z],
   look:[x,y,z], ease} , ... ]`. First keyframe `t: 0`; make the **last
   keyframe equal the first** for a seamless loop. `t` values are
   `B.<beat>.start` / `.end` (optionally `lerp`'d).
5. **Captions:** `captions.cues` is `(B) => [ {start, end, text, sub?,
   accent?} ]`. Keep them SHORT (2–5 words) — they're kinetic titles,
   not the VO transcript. Use the `seg(B,'beat',a,b)` helper to place a
   cue at a fraction of a beat.
6. **Overlays** (optional): `overlays` is `(B) => [ {type:'ringDiagram',
   start, end, fade} ]`. Add new overlay types by dropping a component in
   `rig/` (must expose `update(t)` and mount into `#ui`) and handling its
   `type` in `rig/rig.js`.
7. `SR_VIDEO=<new-id> npm run build`.

No engine files change. That's the whole point.

---

## How timing stays correct (the important bit)

Frame capture does **not** run in real time, so anything driven by
`Date.now()` / elapsed time / rAF deltas would drift from the audio. This
rig avoids that completely:

- Every component's `update(t)` is a **pure function of one number** —
  the master-timeline time `t` in seconds. Nothing integrates
  frame-to-frame.
- The GSAP master timeline is **created paused and only ever seeked**
  (`master.seek(i / fps)`), never played.
- The particle burst is **closed-form**: a particle's position is
  `origin + dir · v₀ · (1−e^(−k·τ))/k`, evaluated fresh each frame — so
  jumping straight to any `t` gives the exact same result as stepping
  there.
- All randomness goes through a seeded PRNG (`rig/prng.js`); never
  `Math.random()`.

Result: `SR_renderFrame(i)` is deterministic and order-independent.
Render the same frame twice → identical pixels. Render frame 900 before
frame 5 → both correct.

`t = i / fps` and `fps` comes from `timing.json` (which comes from the
measured VO), so the frame grid and the audio share one clock.

---

## Rig components (`rig/`)

| File | Exports | Notes |
|---|---|---|
| `prng.js` | `SR.mulberry32`, `SR.makeRng` | seeded RNG; determinism |
| `starfield.js` | `SR.Starfield` | N parallax layers of `THREE.Points`, each `drift` rate |
| `celestial-body.js` | `SR.CelestialBody` | `kind:'planet'` (lit sphere + rim) or `'star'` (+ additive corona that blooms + optional `PointLight`) |
| `particle-burst.js` | `SR.ParticleBurst` | closed-form silent explosion + one-shot central flash |
| `ring-diagram.js` | `SR.RingDiagram` | SVG cutaway: rings propagate "in air", die "in vacuum" |
| `captions.js` | `SR.Captions` | kinetic DOM titles, heavy outline, burned into the screenshot; each cue absolutely pinned to the same bottom-centre mark |
| `camera-rig.js` | `SR.CameraRig` | builds position/look tweens on the master timeline from keyframes |
| `rig.js` | `SR.createRig(CONFIG, TIMING)` | wires it all; exposes `SR_renderFrame`, `SR_meta`, `SR_ready`, `SR_seek` |

`index.html` loads three + its bloom passes + gsap + the rig + the config
(picked by `?video=` is **not** how it works — the HTML hard-references
one config; the pipeline scripts use `SR_VIDEO`. For multiple videos,
duplicate `index.html` or parameterise the `<script src>` — a 1-line
change).

---

## Tuning notes

- **Render speed:** headless Chromium here uses SwiftShader (CPU), ~1–3
  fps at 1080×1920. A ~34 s short ≈ 1000 frames ≈ 10–30 min. Use
  `--scale 0.5` for a fast look; full res only for the final.
  On a machine with a real GPU + `chromium` (not headless-shell) this is
  far quicker.
- **Bloom** (`config.bloom`): `threshold` low = more things glow;
  `strength`/`radius` = how much. The `tweens` block can ramp
  `bloom.strength` per beat (e.g. spike on the blast).
- **Camera:** keep `pos.z` changes gradual; big look-target jumps
  between adjacent keyframes read as cuts (sometimes what you want).
- **Captions:** `opts.size` is px at 1080 wide. 2-5 words per cue.

---

## Files you can delete safely

`frames/<id>/` (regenerated by capture), `audio/<id>/*.wav` &
`config/<id>.timing.json` (regenerated by tts), `out/*.log`.
