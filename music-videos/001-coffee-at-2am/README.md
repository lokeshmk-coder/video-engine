# Coffee at 2AM — Release 001 music video

A 1920×1080, 24 fps, 83.000 s landscape music video for *Coffee at 2AM*
(release 001 of the music-composed-by-code project). A small rainy
apartment at 2AM, built entirely in code: a real perspective camera
projecting 3D geometry into a Canvas2D, computed lamp/window lighting,
depth of field, disc bokeh, rain-on-glass droplets that refract the city,
film grain. No footage, no stock, no AI imagery.

Self-contained side pipeline (same pattern as `goosebumps-2d/`,
`deep-blue-2d/`): it reuses only `space-shorts/node_modules` (Playwright,
ffmpeg-static) and the shared `rig/prng.js` **unchanged**. Nothing in the
Shorts rig or the sciensmith engine is touched.

## Build

```sh
cd space-shorts/music-videos/001-coffee-at-2am
# once: the release master (sha256 checked by mux.mjs)
cp <releases>/001-coffee-at-2am/001-coffee-at-2am.wav audio/

node scripts/analyze-music.mjs          # MIDI + WAV → music/timeline.json (committed)
node scripts/capture.mjs --scale 0.5    # optional half-res preview → frames-preview/
node scripts/mux.mjs --preview          #   → out/001-coffee-at-2am.preview.mp4
node scripts/capture.mjs                # full 1080p → frames/   (~14 min, 6 workers)
node scripts/capture.mjs --thumb        # → out/001-coffee-at-2am-thumbnail.png
node scripts/mux.mjs                    # → out/001-coffee-at-2am.mp4 + .master.mov
node scripts/verify.mjs                 # duration/res/audio/bit-exactness/determinism/git
```

Review helpers: `capture.mjs --times 7.3,36.4 --tag x` → `review/x/`,
`contact.mjs review/x` → contact sheet. `index.html` (served by
`scripts/lib/server.mjs`) plays the film in real time with the song.

## Outputs

| File | What |
|---|---|
| `out/001-coffee-at-2am.mp4` | H.264 (CRF 16, `-tune grain`) + AAC-LC 320 kb/s 48 kHz — universal playback |
| `out/001-coffee-at-2am.master.mov` | same video stream (copied) + the WAV's 24-bit PCM, **bit-identical** to the release — upload this one to YouTube |
| `out/001-coffee-at-2am-thumbnail.png` | 1920×1080 YouTube thumbnail, no text |

Audio is never normalised/filtered/resampled. The MP4's AAC encode is the
only lossy step, and only in the MP4.

## How the picture follows the music

All boundaries come from `music/timeline.json` (66 BPM, bar = 3.636 s):

| Music | Time | Picture |
|---|---|---|
| Intro | 0.00–7.27 | Black → the cup in the dark; the lamp warms up; rain on the glass. No person. |
| Theme | 7.27 (melody enters 8.18) | Dissolve lands on the melody entrance: over-the-shoulder wide, slow push in. The hand comes up from their lap to the cup as phrase 1 answers itself (~15.6 s). |
| Theme, bar 7 | 21.82 | Side close-up: hand around the cup, the theme pencilled on the notebook's staff, rain behind. Bar 9 (29.09): they turn the cup absent-mindedly. |
| Variation | 36.36 | Rising past their shoulder as they lift their head to the window; rain heavier; focus pulls to the glass; tilt down to the street (headlights, sodium lamps); settle on their faint reflection over the city. |
| Return | 50.91 | Back to the exact opening frame — the cup is carried in and set down on bar 16's downbeat (54.55); the hand leaves; slow pull back to the wide room. |
| Outro | 72.73 | Dissolve (time cut) to the empty chair, clock 2:58. Lamp fades with the final chord (75.3–80.6); title over the rain; fade to black as the tail dies (~81–82.8). |

Throughout: the closed laptop's sleep LED breathes once per bar, in phase
with the downbeats.

## Files

`js/core.js` camera/projection/DOF compositor · `js/city.js` outside world ·
`js/glass.js` rain on the window · `js/room.js` apartment + lighting ·
`js/figure.js` the person + reflection · `js/film.js` shots, state curves,
post · `js/main.js` boot + `SR_renderFrame` contract.
Font: Cormorant Garamond (SIL OFL 1.1, `assets/fonts/OFL.txt`).
