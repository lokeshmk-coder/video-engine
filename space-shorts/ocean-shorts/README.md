# ocean-shorts — "Deep Ocean" vertical

Second content arc for the Sciensmith YouTube Shorts channel, sitting
alongside (not replacing) the completed Space vertical in this same
`space-shorts/` project. **Separate pipeline, separate code** — nothing in
here touches `../rig/`, `../scripts/`, `../config/`, `../frames/`, which
stay owned by the Three.js/procedural Space pipeline.

## Tone

Shift from pure spectacle to **curious humor**. Humor is used only on
genuinely odd/delightful biology — never on violent, tragic, or morbid
material, which stays played straight. Same "what if X" hook energy as
Space, aimed at "wait, THAT'S real?" biology instead of astrophysics.

## Pipeline (real-footage-first)

Video 1 pilots a deliberately different mechanism from the Space vertical:

- **Space vertical:** Three.js procedural scene → Playwright captures a PNG
  per frame → ffmpeg muxes frames + VO into the final MP4.
- **Ocean vertical, video 1:** real public-domain footage clips, edited and
  captioned with ffmpeg (+ Playwright for HTML/CSS caption/graphic cards),
  narrated with ElevenLabs VO. No per-frame render loop.

Later ocean videos may go back to a 3D-rendered insert for anything real
footage can't cover (see each video's README for footage-availability
flags) — this is a pipeline experiment, not a permanent replacement.
Video 2 is the first to actually do this: a hybrid of real NOAA footage
+ a small abstract 3D-illustrative segment (reusing the Space vertical's
Three.js rig) for a fact that doesn't apply to the real-footage species.

## Brand constants (shared with Space vertical)

- Colors: teal `#0F6E8C`, orange `#F2994A`, green `#27AE60`,
  ink `#1E293B`, warm paper `#F7F5F0`.
- Fonts: Bricolage Grotesque (wordmark), Space Grotesk (display/captions),
  Inter (body), JetBrains Mono (mono).
- Voice: ElevenLabs "Tony", **voiceId `1OaX9RPWpMIJElNXQlIp`** — always pin
  the voiceId explicitly in config, never resolve by name.

## Videos

- [`video-01-dumbo-octopus/`](video-01-dumbo-octopus/README.md) — "Dumbo
  Octopus." **Final** — narration, footage, captions, and thumbnail all
  locked and signed off. (`_shelved-pistol-shrimp/` was the original
  video 1 concept, pivoted away from before assembly — kept as reference
  for its sourcing-policy work, not a published video.)
- [`video-02-anglerfish/`](video-02-anglerfish/README.md) — "Anglerfish."
  In progress — hybrid real-footage + 3D-illustrative build; see its
  README for status.
