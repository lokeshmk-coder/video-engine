# the-survivors-that-became-us — video description

**Title:** The Survivors That Became Us

**Series:** The Great Oxidation Event — a standalone-viewable short (no
prior segment required).

**Short (pinned / social):**
2.4 billion years ago, a poisonous gas called oxygen wiped out most life
on Earth. Most life on this planet died. A minority didn't. A few
organisms found a way to tolerate oxygen — then to actually use it,
through aerobic respiration: burning oxygen for energy, far more efficient
than anything before it. Every complex animal alive today descends from
those survivors. Including you.

**Long (YouTube / description box):**
About 2.4 billion years ago, a poisonous gas called oxygen — a byproduct
of cyanobacteria's photosynthesis — wiped out most of the life that
existed at the time. But not all of it. A minority of organisms evolved a
way to first tolerate, and then actively exploit, the oxygen that was
poisoning everything else: aerobic respiration, a far more energy-efficient
way to extract power from food than anything that came before it.

Every complex, multicellular animal alive today — every organism with a
brain, a heartbeat, a body built of trillions of cooperating cells —
descends from those survivors. That includes you. You're not just
breathing the air cyanobacteria made two and a half billion years ago;
you're built from the lineage of microbes that learned to survive it.

Space Shorts — 30-second questions, answered accurately.

---
## Credits (copy into the YouTube description verbatim)

Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures),
CC BY 4.0.

Cyanobacterial mat photograph: **Wei86 Travel** (Pexels), Pexels License.

Amoeba proteus micrograph: **Berkshire Community College Bioscience Image
Library**, CC0 1.0.

Sea sponge photograph: **James Lee** (Pexels), Pexels License.

Elephants photograph: **Mehmet Turgut Kirkgoz** (Pexels), Pexels License.
<!--
  SERIES STRUCTURE: segment 5 of 6 — see
  the-plant-that-poisoned-the-planet.description.md for series-wide notes.

  VISUAL SUBSTITUTION (confirmed with the person directing this build,
  flagged before locking in): the brief called for a literal "branching
  tree animation." Building that as a new SVG/diagram overlay would have
  been a SECOND new rig module this series — declined to protect the
  one-new-module budget (rig/atmosphere-composition-diagram.js, used only
  in segment 2, is the one new system). Instead, this segment is a
  SEQUENCE OF FOUR REAL PHOTOS implying the lineage — cyanobacterial mat ->
  aerobic microbe micrograph -> simple modern aerobic animal (a sea sponge)
  -> a complex modern animal (elephants) — dissolve-cut (fade 0.4s) between
  them, same rig/photo-panel.js overlay used throughout this series, same
  multi-panel-sequence technique already proven in
  the-real-reason-challenger-exploded.js's hook. The VO carries the
  branching *claim* ("every complex animal alive today... descends from
  those survivors"); the photos carry real evidence at each step rather
  than an abstract diagram.

  PHOTO SOURCING: the aerobic-microbe micrograph was substituted from the
  originally-targeted CDC PHIL specimens (Acanthamoeba / Naegleria
  gruberi) to a CC0 Amoeba proteus photomicrograph, purely because the CDC
  hi-res files were gated behind a download handler this pipeline couldn't
  reach — not a licensing downgrade, and arguably a better textbook example
  of a free-living aerobic protist. Full reasoning for every asset in
  assets/CREDITS.md.

  VOICE: "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.

  STANDALONE-SHORT REVISION: these are watched as standalone Shorts, not a
  series. "Most life on this planet died" used to open with no stated
  cause — added a cold-open line naming it ("a poisonous gas called
  oxygen") before the original hook line. cta_sub replaced "Subscribe for
  the rest of the story" with a generic follow line. MINOR REVISION: that
  line was first "Follow for more science, explained simply," then
  shortened by request to just "Follow for more science."

  PHOTO-PANEL LAYOUT FIX (rig/photo-panel.js, shared component): all four
  photos in this segment's lineage sequence used the old width-only box
  sizing, which for the three landscape-aspect photos (mat, micrograph, sea
  sponge — all measured well under 50% fill of the available frame height)
  left large empty margins above/below. Fixed in the shared component:
  measures the real available height and sizes the box to fill it, image
  via object-fit:cover — all four photos now measure 100% fill, confirmed
  on a re-rendered frame. See earths-first-mass-extinction.description.md
  / rig/photo-panel.js for the full investigation and why it deliberately
  does not touch the one other existing video that relies on uncropped
  region-label positioning.
-->

---
## Tags

great oxidation event, aerobic respiration, evolution, common ancestor, cyanobacteria, complex life, mitochondria, earth history, science shorts, space shorts
