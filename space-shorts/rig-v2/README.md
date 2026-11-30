# Rig v2 — "Inside Your Phone" from episode 2

A separate, isolated render path for the stylized-3D "journey" look (dark navy world,
gold followed object, fog, DOF, bloom, condensed captions). The r128 rig
(`../index.html`, `../rig/`, `../scripts/capture.mjs`) is untouched and keeps rendering
every earlier Short; nothing in `rig-v2/` is loaded by it, and nothing here loads it.

```
rig-v2/
  index-v2.html          entry page: import map -> vendored three, bundled fonts
  vendor/three/          three@0.160.0 build + the examples/jsm files used (MIT)
  fonts/                 Barlow Condensed, Bebas Neue, Fira Sans Condensed (OFL)
  core/rig2.js           frame loop: world modules, camera/look tracks, sub-frames, DOM
  core/post.js           look stack (below)
  core/util.js           pure-fn math: eases, keyed tracks, Catmull-Rom paths, seeded RNG
  ui/series-v2.js        SERIES STYLE V2 (palette, type, slots, grade, loudness)
  ui/captions-v2.js      captions (timing ported from rig/captions.js)
  ui/overlays-v2.js      badge, honesty label, number readout, signature (ported) +
                         hook card, running clock, edge flash (new)
  world/                 3D modules: token, chai-stall, city, phone, qr-decode, radio-fibre
                         (tower / waves / fibre), app-bank, npci-switch, vault (also S8),
                         return-streams, scale-land (+ kit.js, models.js)
  scripts/capture-v2.mjs resumable, supersampled capture (+ stills / bench modes)
  scripts/audition.mjs   ElevenLabs voice auditions (+ soundbox voice treatment)
  scripts/freeze-vo.mjs  freeze the VO: per-line TTS with word timestamps -> vo.wav + timing.json
  scripts/sfx-gen.mjs    ElevenLabs sound effects (+ Music availability check / bed)
  scripts/mix.mjs        VO stem (untouched) + SFX + ducked bed -> mix.wav, -14 LUFS / -1 dBTP
  scripts/mux-v2.mjs     frames + mix -> MP4
  scripts/qa-text.mjs    readability QA (>= 28 px, safe zones, caption lines/durations/overlap, bloom bleed)
  scripts/scene-times.mjs  scene midpoints S1-S13 (for stills)
  scripts/fetch-models.mjs CC0-only model fetch (licence re-checked per model page)
  scripts/contact-sheet.mjs review sheets
  world/models.js        CC0 model loader + navy/gold restyle by material name
```

## Look stack (core/post.js), per output frame

Per sub-frame k of N: selective bloom (non-bloom objects swapped to black, UnrealBloomPass,
only the blur composite is added back; mask at half res) -> beauty pass into a half-float
target (4x MSAA only when not supersampling)
(linear HDR, scene FogExp2) -> + bloom -> BokehPass DOF (kernel rotated per sub-frame;
depth pass skips `userData.noDepth` objects like steam) -> accumulated with weight 1/N.
Once per frame: series colour grade (linear: exposure, saturation, shadows -> navy,
highlights -> warm) -> OutputPass (ACESFilmic + sRGB) -> vignette + film grain (seeded by
frame index). Renderer runs on the GPU (ANGLE/D3D11, headless Chromium).

## Quality levers

- **Supersampling** `--ss 2` (default `--ssmode gpu`): the page and canvas stay 1080x1920;
  WebGL renders every pass at 2160x3840 internally and the final image is resolved on the
  GPU with a Lanczos-2 filter (64 taps), then film grain is added at output resolution.
  DOM captions render at 1x (already crisp). No CPU downscale.
  `--ssmode dom` is the legacy fallback: page at deviceScaleFactor 2 (captions included),
  4K screenshot, ffmpeg lanczos downscale.
- With supersampling on, MSAA is off (redundant) and the bloom mask renders at half the
  internal resolution — the two biggest GPU savings per sub-frame.
- **Low-res preview** `--lowres`: 540x960 frames with the final layout (page laid out at
  1080x1920, WebGL + screenshot at 0.5), no supersampling, no motion blur ->
  `frames/<id>-lowres/`.
- **Motion blur** `--mb 1`: `CONFIG.quality.motionBlur(B)` windows `{start, end, samples}`
  (8 on fast shots, 1 elsewhere), 180° shutter (`quality.shutter: 0.5`). DOM overlays are
  evaluated once at the frame time and are never blurred.

## Resumable rendering (scripts/capture-v2.mjs)

- Frames -> `frames/<id>/f%06d.png`, written to `*.tmp` then renamed: a frame on disk is
  complete or absent.
- On (re)start every target frame is validated (PNG signature, IHDR 1080x1920, IEND) and
  valid frames are skipped. Nothing is wiped unless `--clean`.
- Chunks of `--chunk` frames (default 90); a fresh browser per chunk; a failed chunk is
  retried up to 3x.
- `render-manifest.json` pins settings (ss, mb, shutter, fps) + a hash of the config,
  timing and rig-v2 code. Resuming with anything different is refused (mixed frames)
  unless `--clean` / `--allow-mixed`.
- Every screenshot hang / chunk failure is appended to `<frames dir>/hangs.jsonl`
  (`{at, kind, chunk, frame, firstInChunk, attempt, error}`); a screenshot slower than 20 s
  is logged as `slow-screenshot`. A hung screenshot times out after 120 s and the chunk is
  retried in a fresh browser.
- Progress: a line per frame (s/frame with render / screenshot / write split, rolling avg, ETA) on stdout and in
  `frames/<id>/render.log`; `frames/<id>/progress.json` for a quick look.
- Holds a Windows "system required" request while it runs (no idle sleep). If the laptop
  sleeps or reboots anyway, run the same command again.
- One writer per frames dir (`.lock` with a live-pid check).

```bash
node rig-v2/scripts/capture-v2.mjs --video phone-02-upi                 # full render, resumable
node rig-v2/scripts/capture-v2.mjs --times 0,58.4 --names a,b --outdir out/phone-02/lookdev
node rig-v2/scripts/capture-v2.mjs --bench 55 --seconds 2 --ss 2 --mb 1  # timing test
```

Preview in a browser: `npm run preview`, then open `/rig-v2/index-v2.html?video=phone-02-upi`
(add `&t=58.4` to hold a time).

## Hybrid footage (real video / photos + 3D) — added 2026-11-04

Real footage never plays as video in Chromium. `scripts/footage.mjs conform` turns each clip in
`CONFIG.footage.clips` into a graded JPEG sequence (trim, cover-crop to 9:16 or 16:9 x oversample,
conform to the render fps, the `navyGold` grade from `ui/footage-grade.js`); a photo becomes one
graded still. Before each frame rig2 awaits every `prepare(t)`, so the exact plate frame is decoded
first: a frame is still a pure function of t.

```
core/footage.js          FootageLayer (overlay 'footage' / 'kenBurns'): full-frame plate layer over
                         the WebGL canvas — view keys (pan / zoom / roll, Ken Burns), brand-safety
                         masks (blur / pixelate / fill, plate-pixel keys), 2D tracks, and transitions:
                         pushIn ("into the screen", CSS homography of the 3D canvas onto the tracked
                         screen quad), wipe (gold x-ray scanline), matchCut (shape match, in / out)
ui/overlays-hybrid.js    goldLabel (anchor = footage track | 3D point | fixed), lightLeak (flash cut)
world/footage-plane.js   world 'footagePlane': a clip / photo as a texture on a plane in the 3D world
ui/footage-grade.js      ffmpeg grade presets (navyGold)
scripts/footage.mjs      search (Pexels / Pixabay video + photo; AI-tagged uploads dropped) -> raw
                         sheets; sheet (ranked review PNG); get (download + sidecar JSON); conform;
                         credits (assets/<ep>/CREDITS.md "Footage" section from the sidecars)
scripts/track-screen.mjs lit-screen quad tracker -> assets/footage/<ep>/tracks/<clip>.screen.json
                         (pushIn.quadFile; also exposes tracks 'screen', 'screenTL' ... to labels)
```

Files: raw clips, `_candidates/` and `conformed*/` under `assets/footage/<ep>/` are git-ignored;
the sidecar JSONs and `tracks/` are versioned. `capture-v2.mjs --footage p0.5` renders with
half-size plates (`conform --preview 0.5`); a config with footage adds its plates' meta hashes
to the resume manifest.

**Core.** The hybrid hooks (an awaited `prepare(t)`, an overlay context, the hybrid registries, a camera
projector) went live in `core/rig2.js` on 2026-11-04; `index-v2.html` renders everything. Verified against phone-02
frames 270-300 in sequence and two-suns 0-149.
Test configs: `config/phone-03-hybrid-test.js` (push-in), `config/phone-03-hybrid-components.js`.

## Series

`ui/series-v2.js` (PHONE2, "Inside Your Phone") and `ui/series-hidden.js` (HIDDEN, "Hidden Tech", `series: 'hidden'` in a
config). Only the badge and signature card read the config's series (`octx.series`); the rest of the rig reads PHONE2, and
the shared values are equal today (see the header of `series-hidden.js`).
