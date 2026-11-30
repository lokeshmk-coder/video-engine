# First Light — Release 002 music video

A sunrise that follows the music's energy: night → blue hour → pre-dawn
mist → clouds catching fire → the sun breaking the horizon on the climax
downbeat → a calm golden morning and an end card. Stock timelapse footage
(Pexels/Pixabay, no people/text) composited in code with a section colour
grade, a restrained audio-reactive light layer, a thin melody line and
bar-accurate type. Track: *First Light*, D minor, 72 BPM, musical
v2.0.dev4 · preset `first_light` · seed 1, composed by The Ghost Composer.

Same side-pipeline pattern as `001-coffee-at-2am/` (capture contract
`SR_ready`/`SR_renderFrame(i)`, `scripts/lib/server.mjs`, `capture.mjs`,
`mux.mjs`, `verify.mjs`, `contact.mjs` are adapted copies). Reuses only
`space-shorts/node_modules` (Playwright, ffmpeg-static, ffprobe-static) and
`space-shorts/.env` (Pexels/Pixabay keys). Nothing outside this folder is
touched. CPU only.

## Tweak without touching code: `config.mjs`

Sections + chords, the shot list (clip, in-point, speed, push-in/pan per
shot, cut bars), dissolve length, per-section grades (exposure, contrast,
saturation, tint, lift, bloom), the reactive layer (envelope → brightness,
bloom, vignette; low-band hits → brightness + 1.5 % scale pulse, ~300 ms
decay, per-section gain), the melody line, all type, and both outputs'
windows/layouts. Positions are in bars; dissolves in beats.

The end card's lines are templates. `{title}`, `{engine}`, `{preset}` and
`{seed}` are read from the engine's render record
(`music/first-light.wav.metadata.json`); `{artist_name}` and `{artist_handle}`
come from the shared `../artist.mjs`. None of them is typed in the config.

The melody line (`pitchLine`) is **off** (`enabled: false`): on the full mix
the pitch tracker practically never loses confidence, so it read as a
permanent fixture. Its code is kept. Type readability on bright footage comes from
`type.readable`: a soft dark shadow on all type, plus a faint blurred backing
behind the section · chord label.

## Build

```sh
cd space-shorts/music-videos/002-first-light
# once: the release master (sha256 checked by every script)
cp <musical>/output/first_light/v2-trim/first-light.wav audio/
# once: footage (ids are in footage/footage.json; cached in footage/cache/)
node scripts/fetch-footage.mjs get pexels:27442169 pexels:35997189 …   # or: search "<query>"

node scripts/analyze-audio.mjs              # WAV → music/features.json (uv run + numpy/scipy, ~30 s)
node scripts/plates.mjs --scale 0.5         # half-size plates → plates-preview/ (~3 min, cached per shot)
node scripts/capture.mjs --scale 0.5        # preview frames (~3 min) …
node scripts/mux.mjs --preview              #   → out/002-first-light.preview.mp4
node scripts/capture.mjs --layout vert --scale 0.5 && node scripts/mux.mjs --preview --short

node scripts/plates.mjs                     # full plates → plates/ (~4 min, cached per shot)
node scripts/capture.mjs                    # 1920×1080 → frames/land/  (~12 min, resumable)
node scripts/capture.mjs --layout vert      # 1080×1920 → frames/vert/  (~4 min, resumable)
node scripts/mux.mjs && node scripts/mux.mjs --short
node scripts/fetch-footage.mjs credits      # footage/CREDITS.md from config + manifest
node scripts/verify.mjs
```

**Caching / resuming.** Plates are keyed per shot by a hash of their
inputs, so changing one shot rebuilds only that shot. `capture.mjs` stamps
each frames folder with a hash of config + renderer + features + plates:
an interrupted render resumes where it stopped; changed inputs clear the
folder and render again (`--fresh` forces it).

`capture.mjs --clean --times 79.4` renders picture-only frames (no type, line or
end card); `../branding/scripts/render.mjs` uses it for the thumbnail.

Review helpers: `capture.mjs --times 41.2,67 --tag x [--layout vert]` →
`review/x/`, `contact.mjs review/x [cols] [tileW] [vert]` → contact sheet,
`inspect-clip.mjs pexels:123 …` → frame strips of cached clips. Open
`index.html` through `scripts/lib/server.mjs` to play it with the song.

## Outputs

| File | What |
|---|---|
| `out/002-first-light.mp4` | 1920×1080, 30 fps, H.264 (CRF 16, `-tune film`) + AAC-LC 320 kb/s 48 kHz, full 109.97 s |
| `out/002-first-light.master.mov` | same video stream (copied) + the WAV's 24-bit PCM, bit-identical |
| `out/002-first-light-short.mp4` | 1080×1920, 30 fps, film time 56.667–96.667 s (last 3 bars of B → Climax → first Outro bar), 1 s audio + picture fades, AAC 320 kb/s |

Audio in the full film is never normalised, filtered or resampled
(`verify.mjs` checks the master's PCM hash and the AAC's level).

## How the picture follows the music

At 72 BPM and 30 fps a bar is exactly 100 frames and a beat 25, so every
cut and every label change lands on a whole frame (bar *n* = frame 100·*n*).
Dissolves (1 beat) are centred on the bar line; there are no hard cuts.

| Music | Bars / time | Picture |
|---|---|---|
| Intro | 1–4 · 0–13.3 | Stars over a ridge (title 0–5 s) → blue-hour mountain lake; slow push-in; dark cool grade |
| A | 5–12 · 13.3–40 | Sea of fog under an orange horizon → misty cove going pink → red sky over fog; grade warms |
| B | 13–20 · 40–66.7 | 2-bar cutting: clouds catching orange, birds over a misty sunrise, gulls over the sea, glow under the clouds |
| Climax | 21–28 · 66.7–93.3 | The sun's rim breaks the horizon on the climax downbeat (timpani hit → light pulse); sunburst over a sea of fog; sun in fog with rising aerial; sun rays; brightest/warmest grade; upward drift |
| Outro | 29–32 + tail · 93.3–110 | Golden sun on the cove → lone tree on a moor at half speed; dissolve to the end card on bar 33 (106.67, the bar after the final chord): "First Light — composed by The Ghost Composer" / "made with musical v2.0.dev4 · preset first_light · seed 1" / "@The-ghost-composer" |

Reactive layer (`music/features.json`, from `scripts/analyze_audio.py`):
RMS envelope (100 ms, attack/release smoothed) → exposure, bloom, vignette;
low-band (< 150 Hz) onsets → brightness/bloom/scale pulses, gain 0 in the
Intro up to 1 in the Climax. The dominant pitch in 250–2500 Hz is still
analysed (harmonic summation) but no longer drawn (see above).

## Files

`config.mjs` everything tweakable · `js/timing.mjs` bars → seconds/frames,
sections, chords, dissolves, grade interpolation (shared by browser and
scripts) · `js/film.mjs` the per-frame compositor · `js/main.mjs` boot +
`SR_*` contract · `scripts/` pipeline (above) · `music/` release metadata,
engine analysis, features · `footage/footage.json` + `footage/CREDITS.md`.
Font: Inter (SIL OFL 1.1, `assets/fonts/OFL-Inter.txt`).
