# Footage credits — "Dumbo Octopus"

One row per asset actually used in the final cut. Same format as the
shelved pistol-shrimp video's CREDITS.md (`../../_shelved-pistol-shrimp/assets/CREDITS.md`)
— NOAA entries need no per-image attribution chain, just the description
credit line below.

---

## NOAA Ocean Exploration (public domain)

- `dumbo-ex1907-dumbo1.mp4` —
  https://oceanexplorer.noaa.gov/wp-content/uploads/2021/03/ex1907-dumbo1.mp4
  — **2019 Southeastern U.S. Deep-sea Exploration**, dive dated
  2019-11-18 (per the clip's own end card).
  - Content: a dumbo octopus filmed by ROV at **1,200 m (3,940 ft)**
    depth (per the clip's own burned-in caption — this is the depth of
    THIS filmed individual, not a species-wide figure; see script.md's
    flagged note on the "7,000 m" stat line).
  - Technical: 1920x1080, 29.97fps, H.264+AAC, 41.4s total.
  - **Important — this is NOT raw ROV footage.** The file is NOAA's own
    pre-edited short: it has burned-in captions ("Weird squishy ball?" /
    "Nope." / "Just a squishy dumbo octopus!" and a "1,200 meters
    (3,940 feet) depth" caption at various points) and a branded NOAA end
    card in the final ~2-3s. See script.md's "Footage content review" /
    "Locked windows" sections for the full mapping.
  - Credit (verbatim, required in video description): **"NOAA Ocean
    Exploration, 2019 Southeastern U.S. Deep-sea Exploration"**.
  - License: U.S. federal government work, public domain. No additional
    permission needed.
  - Used in (video, via `footage.trim`): `hook`, `curious-fact`, `stat`,
    `curious-humor`, `button` — all LOCKED, confirmed via
    check-footage.mjs + rendered caption-still.mjs review.

- `payoff-freeze.jpg` (in `../stills/`) — **not a new external source**:
  a single frame extracted from the same `dumbo-ex1907-dumbo1.mp4` above,
  at source timestamp t=6.5s. Same credit line and license apply
  (U.S. federal government work, public domain, "NOAA Ocean Exploration,
  2019 Southeastern U.S. Deep-sea Exploration"). Noted as its own row
  only for attribution clarity — it's an extraction, not an independent
  asset needing separate sourcing/licensing review.
  - Why a still: the `payoff` beat's real measured VO (4.74s) exceeds the
    source's remaining usable footage after `hook`'s chained trim
    consumes almost all of the clip's clean gliding window — past
    source t≈6.8s the octopus leaves frame and NOAA's own "Nope."
    caption bleeds into the crop (confirmed via rendered stills, see
    script.md). t=6.5s is the last verified-clean instant.
  - Used in: `payoff` (still, via `footage.pattern: 'payoff'` +
    Ken-Burns zoom, LOCKED).

## Description credit line (for YouTube)

> Footage: NOAA Ocean Exploration, 2019 Southeastern U.S. Deep-sea Exploration (oceanexplorer.noaa.gov)
