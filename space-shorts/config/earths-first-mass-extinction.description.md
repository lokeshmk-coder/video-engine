# earths-first-mass-extinction — video description

**Title:** Earth's First Mass Extinction (Caused By Plants)
_(thumbnail uses a shortened "Earth's First Mass Extinction" — see notes)_

**Series:** The Great Oxidation Event — a standalone-viewable short (no
prior segment required).

**Short (pinned / social):**
For millions of years, a microbe called cyanobacteria had been pumping
oxygen into the air — a gas that was toxic to nearly everything alive at
the time. Free oxygen kept building, and for almost everything alive, that
was a death sentence. Most species on Earth at the time went extinct. It's
arguably the first mass extinction in Earth's history — and it was caused
by photosynthesis.

**Long (YouTube / description box):**
About 2.4 billion years ago, a microbe called cyanobacteria evolved
photosynthesis and started pumping oxygen into Earth's atmosphere — a gas
that was toxic to nearly everything alive at the time. Free oxygen isn't
just something anaerobic organisms couldn't use — it actively destroyed
them. Oxygen is chemically reactive: it strips electrons from whatever it
touches, and for microbes with no way to tolerate it, that meant their own
cellular machinery being destroyed from the inside.

As cyanobacteria kept producing oxygen and the ocean's iron sinks filled
up, free oxygen built up in the atmosphere — and most of the species alive
at the time went extinct. It's a serious argument that this is Earth's
first mass extinction, caused not by an asteroid or a volcano, but by
photosynthesis itself. The organisms responsible very nearly wiped
themselves out too.

Space Shorts — 30-second questions, answered accurately.

---
## Credits (copy into the YouTube description verbatim)

Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures),
CC BY 4.0.

Video clips (hook/explain beats — see revision note below): "Aerial View of
Algae Patterns on a Reservoir," **Frank Litschel** (Pexels), Pexels
License. "Green Algae on a Flowing River Surface," **Engin Akyurt**
(Pexels), Pexels License. "Vibrant Microscopic Particles in Motion,"
**Nicola Narracci** (Pexels), Pexels License. "Microscopic View of
Bacteria or Cells in Motion," **Rony Way** (Pexels), Pexels License.

"Ancient Earth" render and organism stand-ins: original real-time 3D
renders (Three.js), Space Shorts.
<!--
  SERIES STRUCTURE: segment 4 of 6 — see
  the-plant-that-poisoned-the-planet.description.md for series-wide notes.

  REVISION: v1 of this segment's payoff/cta visual (three small dim
  organism-stand-in spheres + a `scene.blackout` tween meant to read as
  "the atmosphere/world darkening") had TWO real defects, both caught only
  by sampling actual rendered frames at the real (post-TTS) beat timings,
  not by reading the config:
   1. The organisms were too dim, too small, and positioned too far off
      the camera's look axis to be visible at all in the first real-frame
      check.
   2. `scene.blackout` (rig.js) only dims the flat BACKGROUND colour, not
      the ambient light or any body's own lit brightness — so the ancient-
      Earth body itself never visibly darkened, and the "atmosphere
      visibly changing" beat produced no visible change whatsoever.
  Fix: repositioned/enlarged/brightened the three organism bodies onto the
  camera's actual look axis; added an `ambientIntensity` tween alongside
  `blackout`; added a `body.ancientEarth` albedoMul/emissiveMul tween so
  the lit planet itself dims; and changed the organisms' fade target from
  pure black (which, against a still-partially-lit background, read as an
  unexplained stray black circle — indistinguishable from a rendering bug)
  to a low-but-nonzero value that dims in step with the darkening scene,
  so they read as fading into the dark rather than vanishing into a hole.
  Confirmed by re-sampling frames at the same real timestamps after the
  fix. All of this uses existing rig.js tween-proxy targets
  (`scene`/`body.<id>`) — no new rig module, no protected file touched.

  PHOTO -> VIDEO REVISION: the hook/explain beats used to hold ONE static
  photo (assets/cyanobacterial-algal-mat.jpg, same asset as segment 1)
  across all 4 caption changes (hook_1, hook_2, explain_1, explain_2) — a
  ~24.8s freeze on one still. Replaced with 4 distinct real Pexels VIDEO
  clips, one per beat, cut on each caption change: aerial algae-reservoir
  footage (hook_1) -> algae on a flowing river surface (hook_2) ->
  microscopic particles in motion (explain_1) -> microscopic cells in
  motion (explain_2). assets/broll/algae-reservoir-aerial.webm,
  algae-river-surface.webm, microscopic-organisms.webm,
  bacteria-cells-motion.webm — full sourcing in assets/CREDITS.md.

  ENGINEERING: rig/photo-panel.js only supported static <img> sources
  before this. Extended to support video: (1) Playwright's bundled
  Chromium has NO H.264 decoder at all — confirmed via a real
  `video.error` of DEMUXER_ERROR_NO_SUPPORTED_STREAMS on the downloaded
  .mp4 clips — fixed by transcoding to VP9/.webm (which Chromium decodes
  natively) via the project's vendored ffmpeg, not by depending on a
  system Chrome install. (2) a raw <video> element does not reliably show
  up in a Playwright screenshot even once it decodes (confirmed on a real
  render: chrome/title/credit painted, the video area was solid black) —
  fixed by decoding into an off-screen <video> and drawing its current
  frame onto a <canvas> every update() (canvas pixels are always included
  in a screenshot); cover-style cropping is replicated by hand since
  <canvas> has no object-fit. (3) frame-accurate capture: in render mode,
  the video is paused and seeked to `t - beatStart` on every frame, and
  photoPanel.update() now returns a Promise that resolves once the sought
  frame has actually been PRESENTED (requestVideoFrameCallback, falling
  back to the 'seeked' event) — rig.js's frameUpdate collects any such
  Promises and awaits them before compositing/screenshotting; preview mode
  is unaffected (the video just plays natively, muted + looped). Also
  added HTTP Range support + video MIME types to scripts/lib/server.mjs
  (Chromium's video seeking depends on Range requests working). Verified
  on real re-rendered frames at all 4 beats — correct clip, full-panel
  object-fit:cover framing (no dead space, same fix as the photo panels
  below), correct caption sync, no black frames. payoff_1 onward (the
  code-rendered ancient-Earth body) was not touched — confirmed on a
  re-rendered frame at that beat.

  THUMBNAIL: uses a shortened title override ("Earth's First Mass
  Extinction") via `scripts/thumbnail.mjs --title` — the full on-screen/
  video title ("...Caused By Plants") overflowed the thumbnail's two-line
  layout at this font size. The video's own title/captions are unaffected;
  only the thumbnail composite uses the shortened text.

  VOICE: "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.

  STANDALONE-SHORT REVISION: these are watched as standalone Shorts, not a
  series — a viewer landing on only this one gets zero prior context.
  Two fixes: (1) the hook used to open assuming the viewer already knew
  "the organism" from another segment (the photo panel literally said
  "Same organism, same mat — now filling the air"). Added a full
  reintroduction line ("For millions of years, a microbe called
  cyanobacteria had been pumping oxygen into the air...") before the
  original hook text, and changed the panel's title/subtitle to a plain
  self-contained "Cyanobacteria / The microbe that filled the air with
  oxygen" — no more cross-segment reference. (2) cta_sub replaced
  "Subscribe for the rest of the story" with a generic follow line — there
  is no serialized "rest" to promise. MINOR REVISION: that line was first
  "Follow for more science, explained simply," then shortened by request
  to just "Follow for more science."

  PHOTO-PANEL LAYOUT FIX (rig/photo-panel.js, shared component; historical
  — applied when this beat still held the static cyanobacterial-mat photo,
  before the PHOTO->VIDEO REVISION above replaced it): the box used to be
  sized by WIDTH ONLY (height:auto), so its rendered height was purely a
  function of the media's own aspect ratio at that width — with zero
  awareness of how much vertical space was actually available. Measured
  (getBoundingClientRect, not guessed) at ~45% fill for this segment's then
  landscape (3:2) photo, leaving large empty margins above/below inside the
  frame. Fixed by measuring the real available height and sizing the box to
  fill it, with the media using object-fit:cover (a manual equivalent for
  video, drawn onto canvas — see ENGINEERING above) to fill that box
  completely (cropping evenly rather than leaving dead space) — now 100%
  fill for every panel in this segment, image or video alike, confirmed on
  re-rendered frames. Root-caused and fixed in the shared component, so it
  also applies to segments 5 and 6 (also re-rendered) — see
  rig/photo-panel.js for the full investigation notes, including why this
  deliberately does NOT touch the one other existing video (the-first-
  real-photo-of-a-black-hole.js) that uses percent-position region labels
  assuming the full uncropped image.
-->

---
## Tags

great oxidation event, mass extinction, cyanobacteria, oxygen toxicity, anaerobic life, earth history, evolution, photosynthesis, science shorts, space shorts
