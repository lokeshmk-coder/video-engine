# the-plant-that-poisoned-the-planet — video description

**Title:** The Plant That Poisoned the Planet
_(must match the thumbnail text exactly)_

**Series:** The Great Oxidation Event — a standalone-viewable short (no
other segment required).

**Short (pinned / social):**
2.4 billion years ago, something started poisoning the entire planet. It's
still doing it right now. It's called a plant — cyanobacteria, the first
organism to figure out photosynthesis. Its waste product was oxygen — and
it was so toxic it caused the first mass extinction in Earth's history.
That's the plant that nearly ended life on Earth — and started ours
instead.

**Long (YouTube / description box):**
About 2.4 billion years ago, a microbe called cyanobacteria evolved
photosynthesis — and started releasing oxygen as a byproduct. To nearly
every other living thing on Earth at the time, free oxygen was toxic. It
was so toxic, in fact, that it caused arguably the first mass extinction
in Earth's history.

That's the plant that nearly ended life on Earth — and started ours
instead. Photosynthesis filled Earth's atmosphere with oxygen, triggered
that extinction, and set up the conditions every complex animal alive
today — including us — depends on.

Space Shorts — 30-second questions, answered accurately.

---
## Credits (copy into the YouTube description verbatim)

Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures),
CC BY 4.0.

Cyanobacterial mat photograph: **Wei86 Travel** (Pexels), Pexels License.

"Ancient Earth" render: original real-time 3D render (Three.js), Space
Shorts.
<!--
  SERIES STRUCTURE: this is segment 1 of 6 in "The Great Oxidation Event"
  series, built to reuse the space-shorts/ Three.js+GSAP+Playwright+ffmpeg
  rig. Each segment is a standalone config (own hook/explain/payoff/cta
  beats, own title/thumbnail) rather than one long continuous video — see
  the header comment in each config file for why.

  ONE NEW RIG MODULE this whole series: rig/atmosphere-composition-diagram.js
  (an animated gas-ratio bar/pie overlay), used only in segment 2. Every
  other visual in every segment reuses existing rig modules/patterns:
  rig/celestial-body.js (the "ancient Earth"/"modern Earth" bodies, real
  Solar System Scope textures + a tinted Fresnel atmosphere standing in for
  the ancient haze) and rig/photo-panel.js (real photographs).

  VISUAL SUBSTITUTION NOTE: the original brief called for a literal
  ground-level "ocean surface" shot for the ancient-Earth establishing
  visual. No ocean-surface rendering module exists in this rig, and
  building one would have meant a second new rig system — declined to
  protect the "one new module" budget (confirmed with the person directing
  this build). Substituted an orbital establishing shot of a hazy,
  orange-tinted "ancient Earth" instead, using the same CelestialBody class
  and real Earth textures every other body in this pipeline uses, matching
  this project's own established "planet-from-space" opening grammar.

  PHOTO SOURCING: assets/cyanobacterial-algal-mat.jpg is a real modern
  cyanobacterial/algal mat on a rocky shoreline — the closest available
  real-world stand-in for the ancient oxygen-producing mat (no photograph
  of the actual 2.4-billion-year-old event exists). It is NOT literally
  Shark Bay, Australia, and not the classic dome-shaped stromatolite
  formation — the ideal source (USGS's public-domain Shark Bay stromatolite
  imagery) was unreachable when this was built (see assets/CREDITS.md for
  the full substitution note); filename deliberately avoids the "Shark Bay"
  claim. Same asset is reused verbatim in segments 4, 5, and 6 (per the
  brief: "same cyanobacteria mat from Segment 1").

  VOICE: "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp (per the production
  brief). Not the "Valf" voice used by this project's black-hole
  compilation — a deliberate, explicit choice for this series.

  DAYLIGHT BLOOM: the ancient-Earth body's Fresnel atmosphere initially
  rendered as a blown-out white/yellow halo (the exact daylight-bloom
  pitfall PRODUCTION_STANDARDS.md warns about) — fixed by lowering
  atmoIntensity/bloom.strength and raising bloom.threshold, then confirmed
  by sampling an actual rendered frame, not just reading the config.

  REWORK PASS (frame-by-frame review of the first render): two fixes.
  (1) The ancient-Earth body originally relied only on a warm scene
  ambient colour + a thin Fresnel rim, which still read as an ordinary
  modern Earth on the real render (vivid blue ocean, white clouds). Fixed
  by actually tinting the globe's own material: clouds disabled entirely,
  plus a near-instant `frost`/`albedoMul` tween (rig.js's existing
  `body.<id>` tween-proxy machinery, applied at t:0 as a static base value
  rather than an animation) lerping the daymap toward a custom desaturated
  ochre `frostColor` and dimming reflected brightness. Confirmed by placing
  a rendered frame from this segment next to a modern-Earth frame from
  segment 6 side by side — clearly different now, not just similarly
  tinted. (2) The closing beat was a two-line cliffhanger ("Here's how one
  microbe rewrote the entire planet" / "This is the story of the Great
  Oxidation Event") that never resolved this segment's own hook. Replaced
  with cta_1 (what the "poison" is, and its immediate consequence).

  STANDALONE-SHORT REVISION (supersedes the "watch in order" framing
  above): these are watched as standalone Shorts, not a series — every
  segment must resolve fully on its own. Added cta_2, a full closing line
  ("That's the plant that nearly ended life on Earth — and started ours
  instead"), so the segment lands fully resolved rather than mid-thought.
  cta_sub replaced "Subscribe for the rest of the story" with a generic
  "Follow for more science, explained simply" — there is no serialized
  "rest" to promise.
-->

---
## Tags

great oxidation event, cyanobacteria, photosynthesis, early earth, earth history, evolution, mass extinction, oxygen catastrophe, science shorts, space shorts
