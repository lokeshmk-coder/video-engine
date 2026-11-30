# Asset credits — Inside Your Phone #1, "Your Phone Never Talks to GPS"

No footage, no photos, no music bed (series rule: VO + minimal SFX). Every
visual is original and built in the rig (listed below).

**CC BY (attribution-required) assets used: NONE.** Third-party items are the
font (SIL OFL 1.1) and SFX we generated earlier via ElevenLabs.

## Font

- **JetBrains Mono, Bold (700), latin subset** — number readouts and the
  hero-scene message tag. `assets/fonts/JetBrainsMono-Bold.woff2`, licence
  `assets/fonts/JetBrainsMono-OFL.txt` (**SIL Open Font License 1.1**;
  Copyright 2020 The JetBrains Mono Project Authors,
  https://github.com/JetBrains/JetBrainsMono). Fetched 2026-10-22 from the
  Fontsource package (`@fontsource/jetbrains-mono@5.0.20`). See
  `assets/fonts/CREDITS.md`.

## Sound effects (generated via ElevenLabs SFX — reused from earlier Shorts)

Mixed as a separate track (`audio/phone-01-gps/sfx.wav`, `scripts/sfx.mjs
--stem`) under the untouched frozen VO, then normalized to −17.6 LUFS.

- `sfx/whoosh-air.wav` — copy of `assets/leftovers-06/sfx/whoosh-air.wav`
  (= `assets/two-suns/sfx/whooshair-2.wav`): generated via ElevenLabs SFX,
  2026-10-07, prompt: "an airy mid-range whoosh, bright, no sub-bass, about
  0.8 s". Sphere emission: 12.49 s (L3), 26.18 s (L4), −24 dB.
- `sfx/pop.wav` — copy of `assets/leftovers-06/sfx/pop.wav` (=
  `assets/yawn/sfx/pop-1.wav`): generated via ElevenLabs SFX, 2026-10-01,
  prompt: "a soft subtle pop, short, clean, no reverb". Readout-change ticks
  (L3 16.83 / 19.72 / 20.76, L5 31.50 / 33.30 / 35.13, L7 51.98 s), −32 dB.
- `sfx/rise.wav` — copy of `assets/two-suns/sfx/rise-3.wav`: generated via
  ElevenLabs SFX, 2026-10-06, prompt: "a soft rising cinematic tone, warm,
  about 1.5 s" (trimmed to 1.05 s with a 0.4 s fade-out). Used as the soft
  "chime" (the library has no chime) on the L4 convergence (27.90 s) and the
  L8 snap-back (60.10 s), −22 dB.

## Voice

- ElevenLabs, voice "Tony" (`voiceId 1OaX9RPWpMIJElNXQlIp`),
  `eleven_multilingual_v2`, stability 0.45 / similarity 0.8 / style 0.25 /
  speaker boost / speed 1.0 (same as Evolution's Leftovers). Generated
  2026-10-22; frozen take 66.24 s, no trims (sha256 dfeff68f…). ElevenLabs
  STT transcript matches the script word for word.

## Textures and imagery — none from files

**No third-party imagery is used.** No image or texture file is loaded by
this episode. Every texture is generated at runtime from code and a fixed
seed (licence: original work, ours):

- Earth night side: seeded 3D value-noise land mask + clustered city-light
  dots, drawn to a 4096×2048 canvas (`OrbitShell.earthTexture`); atmosphere
  glow is a shader, not a texture
- Phone screen: generic dark street map (seeded roads/parks/river), cyan blue
  dot, true-position marker, crossed-out transmit icon — canvas (`makeScreen`
  / `drawScreen`); no OS UI, no logos
- Satellite solar-panel grid and the glow sprite — small canvases
- Starfield — seeded points (`rig/starfield.js`)

The thumbnails (`out/phone-01/thumb_a|b|c.png`) are frames of this same
scene with captions, badge and honesty labels hidden.

## Original (built in the rig)

- Hero scene "Orbit Shell": procedural night Earth (seeded land mask +
  city-light dots, no imagery), atmosphere glow, generic phone + zoom-in
  inset with a generic dark map UI (no OS UI, no logos), SAT 1–4, signal
  spheres, sphere∩Earth rings, fix point — `rig/orbit-shell.js`
- EARTH / SATELLITE clock dials, breakdown chips, launch-to-orbit —
  `rig/clock-dials.js`
- Live number readouts — `rig/number-readout.js`; honesty labels —
  `rig/honesty-label.js`
- Series title, badge, signature — `rig/series-*.js`, `rig/phone-series.js`
