# why-your-cells-needed-an-invader — video description

**Title:** Why Your Cells Needed an Invader
_(must match the thumbnail text exactly)_

**Series:** Mitochondria / Endosymbiosis — a standalone-viewable short (no
prior segment required).

**Short (pinned / social):**
Without oxygen, a cell can only squeeze about 2 units of energy out of one
sugar molecule — never enough to build something like you. For two billion
years, that was the only option: fermentation. Then some cells learned to
burn oxygen instead — aerobic respiration, netting around 36 ATP per
glucose instead of 2. That eighteen-times efficiency jump is the reason
complex life exists at all.

**Long (YouTube / description box):**
Every cell needs energy to survive, and for most of life's history, cells
only had one way to get it: fermentation — breaking down sugar without
oxygen, for a net yield of about 2 ATP per glucose molecule. That's a tiny
amount, nowhere near enough to power something as complex as a multicellular
body.

Then some cells evolved a new trick: burning oxygen for energy instead,
known as aerobic respiration. The yield jumps to around 36 ATP per glucose
— roughly eighteen times more efficient. That leap in available energy is
what made complex, energy-hungry life possible in the first place.

Space Shorts — 30-second questions, answered accurately.

---
## Credits (copy into the YouTube description verbatim)

Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures),
CC BY 4.0.

ATP-comparison chart and "modern Earth" render: original real-time renders
(Three.js), Space Shorts.
<!--
  SERIES STRUCTURE: segment 2 of 6 in "Mitochondria / Endosymbiosis" — a
  from-scratch series reusing the space-shorts Three.js+GSAP+Playwright+
  ffmpeg pipeline and every house convention validated on the Great
  Oxidation Event series (PRODUCTION_STANDARDS.md).

  THE ONE NEW RIG MODULE THIS SERIES: rig/atp-comparison-diagram.js — a
  generic magnitude-comparison bar/pie overlay (opts: items + keyframes of
  RAW values, not shares of a whole — deliberately different normalization
  from rig/atmosphere-composition-diagram.js, since the point of an ATP
  comparison is that the two bars are wildly different heights). Used ONLY
  in this segment. Registered in rig/rig.js's overlay dispatch and
  index.html's script load order — same additive pattern as every prior
  diagram overlay; no protected rig file edited.

  MOTION-CHECK (extra scrutiny per this module's debut, per house
  precedent from the GOE series' own segment 2): a first pass held both
  bars flat at zero for the ~7s explain_2 line and gave the closing "18x"
  callout under 0.1s of dwell before the panel cut away — both caught by
  sampling frames at several timestamps, not by reading the config. Fixed:
  an intermediate keyframe gives the bars a visible early rise during the
  explain/gap window, each bar then locks to its true value exactly when
  the VO names it, and the panel now stays up into the first half of the
  cta line so the callout has real dwell time before the hard cut to Earth.

  ATP FIGURES: ~2 ATP (fermentation) vs. ~36 ATP (aerobic respiration) per
  glucose are the standard illustrative textbook figures for this
  comparison — real biochemistry gives a range (theoretical maximum is
  sometimes cited as high as 38, with ~30-32 more common in modern
  estimates that account for transport costs); "~36" and "eighteen-times"
  were chosen as the widely-taught approximation, consistent with how this
  project already treats other illustrative-but-accurate figures (e.g. the
  GOE series' gas-composition percentages).

  VOICE: "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.

  STANDALONE-SHORT: cold open assumes zero context from any other segment.
  Closes on a real payoff line ("...the reason complex life exists at
  all"), not a cliffhanger. cta_sub is a generic "Follow for more science,
  explained simply."

  REVISION (Fix 1 — Earth-as-default-filler audit, series-wide, applied
  after initial publish-ready render): hook_1/hook_2/explain_1 used to
  hold on modern Earth even though those lines are entirely about a
  cell's biochemistry, not the planet. The ATP diagram now covers that
  whole span instead (split into two instances around a real mitochondria-
  photo cutaway for explain_2, since "aerobic respiration" is the one line
  that's actually about the organelle) — full detail in the config's own
  header comment. Earth is kept for the back half of cta + cta_sub only,
  because that clause is explicitly life-scale. A second, unrelated fix
  (Fix 2) also corrected a vertical-centering bug in rig/photo-panel.js
  (affects every segment in the series, fixed once at the rig level).
-->

---
## Tags

mitochondria, endosymbiosis, ATP, cellular respiration, fermentation, aerobic respiration, cell biology, biochemistry, science shorts, space shorts
