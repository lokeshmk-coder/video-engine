# how-plants-ended-one-world-to-build-ours — video description

**Title:** How Plants Ended One World to Build Ours

**Series:** The Great Oxidation Event — a standalone-viewable short (no
prior segment required). Visually loops back to a companion short, "The
Plant That Poisoned the Planet," for rewatch value.

**Short (pinned / social):**
2.4 billion years ago, one microbe nearly destroyed every living thing on
Earth. It didn't stop — it kept going, until the air itself was
transformed. Plants didn't just make oxygen. They ended one world to build
the one you're breathing in right now. That's the story of the day one
microbe nearly ended the world — and built the one you're standing on.

**Long (YouTube / description box):**
This is the story of the Great Oxidation Event: cyanobacteria's
photosynthesis didn't just add a new gas to the atmosphere. It poisoned
almost every organism alive at the time, triggered what's arguably Earth's
first mass extinction, and then — through the survivors that adapted to
exploit it — built the oxygen-breathing biosphere every complex animal
alive today, including us, depends on.

Plants didn't just make oxygen. They ended one world to build the one
you're breathing in right now.

Space Shorts — 30-second questions, answered accurately.

---
## Credits (copy into the YouTube description verbatim)

Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures),
CC BY 4.0.

Cyanobacterial mat photograph: **Wei86 Travel** (Pexels), Pexels License.

"Ancient Earth" / "modern Earth" renders: original real-time 3D renders
(Three.js), Space Shorts.
<!--
  SERIES STRUCTURE: segment 6 of 6, the finale — see
  the-plant-that-poisoned-the-planet.description.md for series-wide notes.

  LOOP CUT: the cta beat hard-cuts back to segment 1's EXACT opening
  camera keyframe (`{t:0, pos:[0,10,52], look:[0,-6,-170]}`) on the SAME
  ancient-Earth body config — confirmed by directly comparing a rendered
  frame from this beat against segment 1's frame 0; they match. Intended
  for rewatch value if this segment and segment 1 are ever played back to
  back or on loop.

  MODERN EARTH: a second `CelestialBody` instance (`modernEarth`, id
  distinct from `ancientEarth` so both can coexist in one scene), same
  real Solar System Scope textures, `nightMap` left at its default (real
  city-lights emissive map) instead of the ancient body's `nightMap:false`,
  and a blue Fresnel atmosphere instead of the orange haze — same class,
  same textures, different atmosphere tint, which is literally the visual
  argument of this payoff ("the same planet, atmosphere transformed").
  CAUGHT A BUG here during build: passing `nightMap: true` (rather than
  omitting the field) made the loader try to fetch a texture literally
  named "true" — celestial-body.js expects `nightMap` to be a filename
  string or `false`, never a boolean. Fixed by omitting the field (the
  night-lights map loads by default unless explicitly `false`).

  VOICE: "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.

  STANDALONE-SHORT REVISION: these are watched as standalone Shorts, not a
  series. Replaced "This is where it all started" (a series-loop reference)
  with a self-contained closing line — the visual callback to the ancient-
  Earth hero pose stays (it still reads fine as "the same planet shown
  earlier in this video," which is true regardless of whether the viewer
  has seen any other segment). cta_sub replaced "Watch the whole series
  from the beginning" with a generic follow line — "watch the whole
  series" assumed serialized viewing. MINOR REVISION: that line was first
  "Follow for more science, explained simply," then shortened by request
  to just "Follow for more science."

  PHOTO-PANEL LAYOUT FIX (rig/photo-panel.js, shared component): this
  segment's recap photo (the same landscape cyanobacterial-mat image used
  in segment 1) had the same width-only box sizing bug as segments 4 and 5
  — measured well under 50% fill of the available frame height. Fixed in
  the shared component: measures the real available height and sizes the
  box to fill it, image via object-fit:cover — now 100% fill, confirmed on
  a re-rendered frame. See earths-first-mass-extinction.description.md /
  rig/photo-panel.js for the full investigation.
-->

---
## Tags

great oxidation event, earth history, cyanobacteria, photosynthesis, evolution, mass extinction, oxygen, earth from space, science shorts, space shorts
