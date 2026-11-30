# the-great-oxidation-event-full — video description

**Title:** The Great Oxidation Event

**Format:** Long-form compilation (2:25) assembled from the 6 standalone
"Great Oxidation Event" Shorts, trimmed and concatenated into one
continuous narrative for separate upload. The 6 standalone .mp4 files are
untouched — this is an additional output, not a replacement.

**Short (pinned / social):**
2.4 billion years ago, a plant started poisoning the entire planet. It's
still doing it right now. This is the full story of the Great Oxidation
Event — from the world before oxygen, through the microbe that filled the
air with it, the mass extinction that followed, and the survivors that
became every complex animal alive today, including you.

**Long (YouTube / description box):**
About 2.4 billion years ago, a microbe called cyanobacteria evolved
photosynthesis and started releasing oxygen as a byproduct — a gas that
was toxic to nearly everything alive at the time. This is the complete,
continuous story of what happened next: Earth's early CO2/nitrogen/methane
atmosphere, the ocean and rock that absorbed the new oxygen for millions
of years before it reached the air, the mass extinction free oxygen
triggered once those sinks filled up, and the minority of survivors that
evolved aerobic respiration — the ancestors of every complex animal alive
today, including us.

Plants didn't just make oxygen. They ended one world to build the one
you're breathing in right now.

Space Shorts — 30-second questions, answered accurately.

---
## Credits (copy into the YouTube description verbatim)

Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures),
CC BY 4.0.

Cyanobacterial mat photograph: **Wei86 Travel** (Pexels), Pexels License.

Ocean water photograph: **Tahir Osman** (Pexels), Pexels License.

Iron-oxide water photograph: **Emilio Sánchez Hernández** (Pexels), Pexels
License.

Banded iron formation photograph: **James St. John**, CC BY 2.0
(https://www.flickr.com/photos/jsjgeology/50724194581).

Amoeba proteus micrograph: **Berkshire Community College Bioscience Image
Library**, CC0 1.0.

Sea sponge photograph: **James Lee** (Pexels), Pexels License.

Elephants photograph: **Mehmet Turgut Kirkgoz** (Pexels), Pexels License.

"Ancient Earth" / "modern Earth" renders and the atmosphere-composition
chart: original real-time 3D renders (Three.js), Space Shorts.

**Landscape cut only** (`the-great-oxidation-event-full-landscape` —
native 1920x1080, full-bleed video backdrops replacing several of the
above still photos; see config/the-great-oxidation-event-full-landscape.js
and assets/CREDITS.md "full-landscape backdrop swaps" for the per-beat
breakdown). In addition to the credits above (textures, cyanobacterial
mat, iron-oxide water, banded iron formation — all still used, now
full-bleed instead of boxed):

Lava volcano video: **Anoop A Nair** (Pexels), Pexels License.

Underwater light reflections video: **Frank Litschel** (Pexels), Pexels
License.

Marine life / coral reef video: **Magda Ehlers** (Pexels), Pexels License.

Wild animals video: **Magda Ehlers** (Pexels), Pexels License.

Cloud timelapse video: **Naga Sumanth L** (Pexels), Pexels License.

Forest canopy sunlight video: **LIUKAI** (Pexels), Pexels License.

Algae, microscopic-organism and bacteria b-roll videos: **Engin Akyurt**,
**Nicola Narracci**, **Rony Way** (Pexels), Pexels License — same clips
already credited for `earths-first-mass-extinction`, reused full-bleed.
<!--
  COMPILATION BUILD: assembled from the 6 already-rendered standalone
  .mp4 outputs via ffmpeg trim + concat, NOT a re-render — no frames were
  recaptured. Trim points were taken from each segment's own
  config/<id>.timing.json beat boundaries (the same source of truth used
  for motion-check sampling), not guessed from the rendered video.

  TRIM PLAN (per segment, [kept range] of the segment's own timeline):
  - the-plant-that-poisoned-the-planet: [0, 26.374] — full cold open +
    resolution, cta_sub ("Follow for more...") trimmed.
  - earths-atmosphere-before-oxygen: [3.179, 25.628] — hook trimmed,
    explain->payoff kept, cta+cta_sub trimmed.
  - the-great-oxidation-event: [8.891, 31.200] — hook (cold-open
    reintroduction) trimmed, explain->payoff kept, cta_1/cta_2/cta_sub
    trimmed.
  - earths-first-mass-extinction: [9.754, 35.892] — hook_1 (reintroduction)
    trimmed, hook_2 (original "free oxygen kept building" line) kept
    through payoff, cta+cta_sub trimmed.
  - the-survivors-that-became-us: [6.039, 33.199] — hook_1 (reintroduction)
    trimmed, hook_2 kept through payoff, cta+cta_sub trimmed.
  - how-plants-ended-one-world-to-build-ours: [5.780, 26.396] — hook
    trimmed (redundant with segment 1's opener), explain through the full
    closing line AND final cta_sub kept — this is the compilation's ending.

  Each segment's real-render mp4 was trimmed with ffmpeg re-encoding
  (libx264 preset medium crf 18, aac 192k — matching scripts/mux.mjs's own
  settings) rather than stream-copy, so cuts land frame-accurately at the
  exact beat boundaries above rather than snapping to the nearest keyframe.
  All 6 trimmed clips share identical codec/resolution/frame-rate
  parameters, so the final concat (ffmpeg concat demuxer) used stream copy
  cleanly with no re-encode artifacts.

  RUNTIME: 145.3s (2:25) — under the ~2:30-3:00 target by about 5 seconds,
  a direct consequence of trimming exactly the beats specified above rather
  than padding. Not adjusted further.

  TRANSITION SPOT-CHECK: sampled frames ±0.15s on both sides of all 5
  segment boundaries (26.4s, 48.9s, 71.2s, 97.4s, 124.6s). All 5 are clean
  hard cuts with no technical artifacts (no frozen frame, no audio pop, no
  resolution/aspect mismatch) — consistent with the hard-cut house style
  already used for every photo-panel transition within each segment. Three
  of the five (segment 2->3, 3->4, 4->5) read as direct narrative
  continuations, almost as if written for this exact splice. The other two
  (1->2, 5->6) read as a mild topical "rewind" — segment 1 and segment 6
  each independently arrive at the story's endpoint before the compilation
  continues/restarts into more detail — an inherent property of splicing
  together shorts that were each written to be individually complete, not
  a cut-point defect.

  SUBTITLES: out/the-great-oxidation-event-full.srt was built by filtering
  each segment's own already-generated .srt to only the cues inside its
  kept range, then offsetting timestamps by that segment's cumulative
  position in the final concat — not regenerated from scratch, so wording
  matches the burned-in captions exactly.

  VOICE: "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, throughout.
-->

---
## Tags

great oxidation event, cyanobacteria, photosynthesis, early earth, mass extinction, evolution, aerobic respiration, earth history, oxygen, science documentary, science shorts, space shorts
