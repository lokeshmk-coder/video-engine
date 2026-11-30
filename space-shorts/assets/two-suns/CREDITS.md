# Credits — "What if Earth had two suns?" (config id `two-suns`)

Licences (checked per asset, not per site — PRODUCTION_STANDARDS.md):
- **Pexels License**: free for commercial use, no attribution required,
  modification allowed. Not allowed: selling unaltered copies, implying
  endorsement by people shown, or portraying identifiable people in an
  offensive way. https://www.pexels.com/license/
- **NASA/JPL-Caltech images**: JPL Image Use Policy
  (https://www.jpl.nasa.gov/jpl-image-use-policy/): images on JPL public
  sites "may be used for any purpose without prior permission", credit line
  "Courtesy NASA/JPL-Caltech", and nothing may suggest endorsement by
  NASA, JPL or Caltech. None of the three candidates show people or
  logos, and none name a third-party owner in the caption. The credit
  goes in the description (and, optionally, a small burned-in credit on
  the B2 panel).
- **Solar System Scope textures** (rig/celestial-body.js Sun + Earth maps,
  used by rig/binary-orbit.js): CC BY 4.0, already credited in
  `assets/textures/CREDITS.md`; the description carries the line.

## Used

Picks approved 2026-10-07. Raw sources stay in `_candidates/<slot>/`
(git-ignored); the used cuts are listed per file.

| Slot / beat | ID | Source page | Author / credit | Licence | Local file(s) |
|---|---|---|---|---|---|
| B1, B6, B7 sky plate (+ thumbnail still) | Pexels video 33546123 | https://www.pexels.com/video/vivid-red-sunset-over-calm-ocean-horizon-33546123/ | Batu Akat (https://www.pexels.com/@batuakat) | Pexels License | `assets/broll/two-suns-plate-full.webm` (whole 3840x2160 frame scaled to 1920x1080, 30 fps, VP9 `-g 15`, 0–32 s; drawn zoomed out by rig/second-sun.js with the sky extended from its own top rows); `assets/two-suns/thumb-still.png` (rendered frame) |
| B2 Kepler-16b | PIA14724 "Where the Sun Sets Twice (Artist Concept)" | https://science.nasa.gov/photojournal/where-the-sun-sets-twice-artist-concept | Courtesy NASA/JPL-Caltech | JPL Image Use Policy | `assets/two-suns/kepler16-pia14724.jpg` (centre 9:16 crop, 1350x2400) |

The second sun is not a third-party asset: rig/second-sun.js lifts it from
the plate's own real sun every frame (disc + light in excess of the local
sky) and clones the real glitter path under it.

## SFX used

Mixed with `scripts/sfx.mjs` (all cues in one run; the pristine VO is kept
as `audio/two-suns/vo.wav.orig`, sha256 = the config's frozenSha256).
VO speech level ≈ -21 dB mean.

| Cue | File | Source |
|---|---|---|
| Rising tone, frame 0 (0.00 s, -12 dB; ≈ -27 dB on frame 0, 4–10 dB under the first VO word where they overlap) | `sfx/rise-3.wav` (from `sfx/_candidates/rise-3.mp3`: leading silence trimmed, cut at 1.05 s, 0.4 s fade-out from 0.65 s) | generated via ElevenLabs SFX, 2026-10-06, prompt: "a soft rising cinematic tone, warm, about 1.5 s" (1.5 s, prompt_influence 0.5) |
| Whoosh, frame 0 (0.00 s, -12 dB; gone by 0.45 s, before the VO) | `sfx/whooshair-2.wav` (from `sfx/_candidates/whooshair-2.mp3`, leading silence trimmed) | generated via ElevenLabs SFX, 2026-10-07, prompt: "an airy mid-range whoosh, bright, no sub-bass, about 0.8 s" (0.8 s, prompt_influence 0.5) |
| Space shimmer bed under B3–B4 (7.96 s for 12.1 s, -8 dB; ≈ -37 dB, ~16 dB under the VO) | `sfx/shimmer-bed.wav` (from `sfx/_candidates/shimmer-1.mp3`: low-passed at 8 kHz to tame the hiss, 4 takes crossfaded (0.5 s) into 12.1 s, 0.5 s fade in / 0.8 s fade out) | generated via ElevenLabs SFX, 2026-10-07, prompt: "subtle shimmering space ambience, mid and high frequencies, loopable, about 4 s" (4 s, prompt_influence 0.5, loop) |

Frame 0 (first 33 ms) of the mixed track: -29.3 dB mean, -30.7 dB in
300 Hz–5 kHz — audible on phone speakers from the first frame.

## Candidates — B1 / B6 / B7 sky plate (`_candidates/plate/`)

Searches (Pexels + Pixabay, video and photo): "sunset horizon ocean",
"desert sunset wide", "golden hour landscape horizon", plus "sun setting
horizon", "desert sunset", "sunset sea horizon", "sun over horizon".
About 440 videos passed the size filter (4K landscape, or native vertical
≥1920 tall, ≥8 s). Rejected on sight: boats, people, piers, buildings or
skylines on the horizon, the sun hidden or already set, and Pixabay
desert clips that look AI-generated (fantasy ruins, pyramids, camel
caravans with long auto-tag lists).

`contact-sheet.jpg` shows the real centre 9:16 crop, 4 frames across each
clip. Sun drift was measured with a centroid track (pixels ≥ 250 luma) on
the 9:16 crop at 1080x1920.

| | ID | Source page | Author | Licence | Native | Sun drift (1080x1920 crop) | Notes |
|---|---|---|---|---|---|---|---|
| A ★ pick | Pexels video 33546123 | https://www.pexels.com/video/vivid-red-sunset-over-calm-ocean-horizon-33546123/ | Batu Akat (https://www.pexels.com/@batuakat) | Pexels | 3840x2160, 59.94 fps, 32.0 s | 14 px / 32 s (real sunset motion only; locked off) | Saturated red sky, crisp disc (r ≈ 86 px), clean flat horizon, real glitter path. Highest-contrast frame 0. Second-sun reflection is cloned from the real glitter path. |
| B | Pexels video 36058054 | https://www.pexels.com/video/stunning-4k-aerial-sunset-over-horizon-36058054/ | Jesus Alfonso (https://www.pexels.com/@jesus-alfonso-536420752) | Pexels | 3840x2160, 29.97 fps, 11.1 s | 184 px / 11 s (drone pan) | Dark land, flat horizon, no reflection to fake; a small cloud at right. Usable with the tracker, but it's short and the pan is visible. |
| C | Pexels video 4797160 | https://www.pexels.com/video/uninhabited-land-4797160/ | Amit Batra (https://www.pexels.com/@amit-batra-3062797) | Pexels | 3840x2160, 23.98 fps, 14.7 s | ~18 px | Desert, locked off, but hazy and washed out (no pixel reaches 250 luma) with a lens-flare ghost below the horizon; weakest frame 0. |

Measured on the full-frame cut (`two-suns-plate-full.webm`, 1920x1080): real
sun (986.5, 329.7) at t = 0, disc 100x92 px, drifts ~7 px over 32 s;
horizon y = 642 + 0.0068 x. (The earlier 9:16 test cut was deleted.)

## Candidates — B2 Kepler-16b artist concept (`_candidates/b2/`)

| | ID | Source page | Credit line | Native | Notes |
|---|---|---|---|---|---|
| A ★ pick | PIA14724 "Where the Sun Sets Twice (Artist Concept)", 2011-09-15 | https://science.nasa.gov/photojournal/where-the-sun-sets-twice-artist-concept | NASA/JPL-Caltech (produced by IPAC-Caltech) | 8000x6000 | The planet's silhouette crossing both stars, which is how Kepler found it. Full 9:16 crop at 8K. |
| B | "Kepler-16b: In the Light of Two Suns", 2011-09-15 | https://www.nasa.gov/image-article/kepler-16b-light-of-two-suns/ | NASA/JPL-Caltech/T. Pyle | 1041x833 | The gas giant itself under both suns, the most honest "not Earth" image. Too small for full-bleed, and a 9:16 crop loses the red dwarf, so it would have to run as a card. |
| C | PIA14727 "Bird's Eye View of Kepler-16 System" | https://science.nasa.gov/photojournal/birds-eye-view-of-kepler-16-system-artist-concept/ | NASA/Ames/JPL-Caltech | 3000x2400 | Labelled orbit diagram (A, B, Mercury, Earth). Duplicates what binary-orbit.js does. |

## SFX candidates (`sfx/_candidates/`)

All generated via ElevenLabs SFX on 2026-10-06 (`POST /v1/sound-generation`),
3 takes each; exact prompts and parameters in `sfx/_candidates/prompts.json`.
Envelope = RMS per 0.1 s; "mid" = 200 Hz–2 kHz mean, the band phone
speakers actually reproduce.

| Take | Prompt | Dur | Mean / peak | Mid | Shape |
|---|---|---|---|---|---|
| rise-1 | "a soft rising cinematic tone, warm, about 1.5 s" (influence 0.5) | 1.5 s | -30.7 / -12.9 dB | -34.9 dB | decays from t=0 (-22 → -59 dB by 0.9 s); not a rise |
| rise-2 | (same) | 1.5 s | -30.2 / -9.8 dB | -30.7 dB | decays from t=0, gone by 0.5 s |
| rise-3 ★ | (same) | 1.5 s | -16.7 / -0.8 dB | -20.0 dB | flat warm tone -12…-21 dB for 1.0 s, then a hard stop (needs a fade-out); strongest frame-0 presence |
| risealt-1 (extra) | "a warm cinematic swell that rises steadily in volume and pitch, building up, no impact at the end" (influence 0.6) | 1.5 s | -15.4 / 0.0 dB | -15.9 dB | true rise: -41 → -9 dB; nearly silent on frame 0 |
| risealt-2 (extra) | (same) | 1.5 s | -16.6 / 0.0 dB | -25.5 dB | true rise: -50 → -9 dB |
| risealt-3 (extra) | (same) | 1.5 s | -15.5 / -0.9 dB | -30.5 dB | true rise: -44 → -10 dB |
| whoosh-1 ★ | "a deep soft whoosh, about 0.8 s" (influence 0.5) | 0.8 s | -18.6 / -4.7 dB | -30.5 dB | swell peaks 0.1–0.2 s, done by 0.45 s |
| whoosh-2 | (same) | 0.8 s | -12.5 / -0.4 dB | -31.9 dB | peaks at 0.2 s; mostly sub-bass |
| whoosh-3 | (same) | 0.8 s | -12.6 / -0.4 dB | -36.7 dB | loud at t=0, mostly < 150 Hz (inaudible on phones) |
| ambience-1 ★ | "low space ambience pulse, subtle, loopable, about 4 s" (influence 0.5, `loop: true`) | 4.05 s | -10.8 / -0.7 dB | -27.4 dB | steady -9…-13 dB pulse, start/end levels match (clean loop) |
| ambience-2 | (same) | 4.05 s | -13.5 / -3.1 dB | -26.4 dB | flatter; tails off -17 dB at the end (loop seam) |
| ambience-3 | (same) | 4.05 s | -11.9 / -2.3 dB | -28.8 dB | similar to -1, slightly less mid |

Second round, 2026-10-07 (the first whoosh/ambience takes were sub-bass).
Picked on measured 300 Hz–5 kHz energy:

| Take | Prompt | Dur | Mean / peak | 300 Hz–5 kHz | < 150 Hz | > 5 kHz | Notes |
|---|---|---|---|---|---|---|---|
| whooshair-1 | "an airy mid-range whoosh, bright, no sub-bass, about 0.8 s" | 0.8 s | -22.4 / -2.4 dB | -28.5 dB | -53.2 dB | -25.0 dB | |
| whooshair-2 ★ | (same) | 0.8 s | -17.2 / 0.0 dB | **-22.7 dB** | -48.3 dB | -21.3 dB | loudest at t=0 (-13 dB first 0.25 s) |
| whooshair-3 | (same) | 0.8 s | -25.5 / -5.3 dB | -26.8 dB | -46.2 dB | -34.2 dB | |
| shimmer-1 ★ | "subtle shimmering space ambience, mid and high frequencies, loopable, about 4 s" (loop) | 4.05 s | -17.6 / -3.1 dB | **-35.4 dB** | -54.5 dB | -18.4 dB | flat -17 dB envelope, clean loop; mostly > 5 kHz hiss, low-passed at 8 kHz for the bed |
| shimmer-2 | (same) | 4.05 s | -22.2 / -6.1 dB | -36.6 dB | -64.4 dB | -23.6 dB | |
| shimmer-3 | (same) | 4.05 s | -23.4 / -7.6 dB | -41.5 dB | -57.0 dB | -24.3 dB | |
| (old) whoosh-1/2/3 | | | | -44.0 / -42.8 / -51.8 dB | | | sub-bass |
| (old) ambience-1/2/3 | | | | -43.5 / -41.2 / -42.0 dB | | | sub-bass |

The brief's rise prompt gave decaying tones on all three takes, so three
extra takes with a more explicit prompt are included (`risealt-*`).
All ambience takes carry almost all their energy below 150 Hz (mid band
~16 dB down), so on phone speakers they will read as a faint pulse at best.

## Drawn in code

`rig/second-sun.js` (the composited sun is lifted from the plate's own
real sun, no third-party asset), `rig/binary-orbit.js` (Sun/Earth maps:
Solar System Scope, above), `rig/double-shadow.js` (primitives + seeded
procedural sand, no third-party asset).
