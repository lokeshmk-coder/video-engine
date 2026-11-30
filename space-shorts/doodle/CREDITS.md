# Doodle pipeline + hidden-n01-outlook: credits & licences

Everything on screen is drawn in code (Canvas2D + rough.js). No footage, no photos, no 3D models, no third-party artwork.

## Renderer

- **rough.js 4.6.6** (npm `roughjs`), MIT License, Copyright (c) 2019 Preet Shihn. Vendored at `doodle/vendor/rough.js`
  (the unmodified `bundled/rough.js` from the npm package); licence text in `doodle/vendor/rough-LICENSE.txt`.
  https://github.com/rough-stuff/rough
- **Patrick Hand** (Regular), SIL Open Font License 1.1, Copyright (c) 2010-2012 Patrick Wagesreiter.
  Bundled at `doodle/fonts/PatrickHand-Regular.ttf` (from github.com/google/fonts, `ofl/patrickhand`); licence in
  `doodle/fonts/PatrickHand-OFL.txt`. Loaded locally, no CDN.
- Playwright (Chromium) and ffmpeg-static are the build tools already used by the other pipelines.

## Characters and artwork

All original designs, drawn in `doodle/js/chars.js` and `doodle/episodes/hidden-n01.js`: the server cabinet, the envelope
characters, the phone with its generic mail app, the stick-figure cooks, supervisor and doorman, the Wi-Fi router, the globe
(abstract land shapes, not a map), the chart, the hooded figure, the lever box, the clock.

**No logos or brand marks.** The Outlook, Microsoft, Teams and Downdetector logos/icons are never drawn. A generic envelope
icon labeled "MAIL" stands in for the app. Company and product names appear only as words in captions and labels.

## Facts shown on screen

Every label repeats the script supplied for this episode; nothing is added.
"131,000+ REPORTS" is labeled "Downdetector peak, via TechRadar". The cause, the rollback and "not a hack" are labeled
"Per Microsoft". "STATIONS OPEN" counts the stations drawn in the cartoon kitchen (18), not real servers.

## Audio

- **VO:** ElevenLabs, voice "Alistair - Clear, Neutral and Informative" (`l30f87tf05uxyknGdDw6`), `eleven_multilingual_v2`,
  stability 0.45, similarity 0.8, style 0.25, speaker boost on, speed 0.95, 0.3 s gaps. Frozen 2026-11-14: 66.50 s,
  sha256 `eb41a785d815dc1a0d9768f03d095f47d31d20b440aa9022ab6036f521f45aa8` (`doodle/episodes/hidden-n01.timing.json`).
  Speech-to-text check (`scribe_v1`): all 10 lines word for word (L2: the transcript writes the spoken
  "a hundred and thirty thousand" as "130,000").
- **Sound effects:** ElevenLabs Sound Effects, generated 2026-11-14 by `doodle/scripts/audio-gen.mjs`
  (prompt influence 0.5). Prompts (`doodle/episodes/hidden-n01.audio.mjs`):
  - `pencil-scribble`: "pencil scribbling quickly on paper, short sketching strokes, dry and close"
  - `paper-pop`: "short soft cartoon pop, like a paper bubble popping, light and playful, dry"
  - `paper-swish`: "quick sheet of paper sliding across a desk, soft short swish"
  - `boing`: "short cartoon spring boing, playful and light, single bounce"
  - `stamp-thud`: "rubber stamp slammed onto paper on a wooden desk, single firm thud"
  - `envelope-rustle`: "a big pile of paper envelopes and letters tumbling and rustling, continuous paper cascade"
  - `alarm-ding`: "small cartoon alert ding, single short bright bell with a slightly worried tone"
  - `check-ding`: "single short happy confirmation chime, bright and soft, positive"
  - `clock-spin`: "cartoon clock hands spinning fast, rapid ticking winding up then stopping with a small ding"
  - `lever-clunk`: "big mechanical lever pulled back, ratchet then a solid clunk, cartoonish"
- **Music bed:** ElevenLabs Music (`music_v1`), 68 s, instrumental. Prompt: "Playful, plucky, light instrumental underscore
  for a hand-drawn explainer cartoon: pizzicato strings, marimba and muted ukulele plucks, soft shaker, curious and friendly,
  steady 104 bpm, simple and unobtrusive under narration, no vocals, no drums kit, gentle resolved ending".
  Mixed about 20 dB under the VO (static 12 dB + VO-keyed duck).
- **Mix:** -14 LUFS integrated, true peak <= -1 dBFS (`audio/hidden-n01-outlook/mix.report.json`).

## Build

```
node doodle/scripts/vo.mjs          # VO: generate, STT-check, freeze (refuses if frozen)
node doodle/scripts/audio-gen.mjs   # SFX + music bed
node doodle/scripts/mix.mjs         # VO + SFX + bed -> mix.wav
node doodle/scripts/qa.mjs          # readability QA -> out/hidden-n01/qa-text.json
node doodle/scripts/capture.mjs     # frames/hidden-n01/f_%05d.png
node doodle/scripts/encode.mjs      # out/hidden-n01/hidden-n01_final.mp4 + _preview_lowres.mp4
node doodle/scripts/capture.mjs --thumbs out/hidden-n01/thumbnails
```
