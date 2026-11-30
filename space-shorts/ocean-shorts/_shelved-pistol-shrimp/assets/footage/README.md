# assets/footage/ — manual drop-in

Video clips go here manually (not fetched by any script). Naming
convention: prefix the file with the beat id it's for, so
`scripts/check-footage.mjs` and `scripts/caption-still.mjs` can find it —
e.g. `hook-alpheus-static.mp4`, `claw-macro-01.mov`, `normal-burrow.mp4`.
See `../../script.md` for what each beat needs.

**Still images go in `../stills/` instead**, same naming convention — see
`config/timeline.mjs`'s `footage.stillsOk` per beat for which ones accept
a still in place of video. `scripts/lib/common.mjs#findBeatAsset` checks
this folder first, then `../stills/`.

**Crop framing:** both the review still and the final render scale-to-cover
+ center-crop into 1080x1920 by default. A real photo's subject is often
NOT centered (the `normal` beat's approved still had the shrimp pushed to
one side, with a plain center-crop landing on the goby instead) — set
`footage.cropFocus: { x, y }` on a beat (0-1 fractions of the SOURCE
image; 0.5/0.5 is the old default) to shift the crop/Ken-Burns pan toward
the actual subject. Always re-check `caption-still.mjs` output after
adding or changing a file — don't assume the default center-crop works.

## Sourcing — updated for this video (pistol shrimp)

**Vertical-wide default/preferred rule: NOAA Ocean Exploration
(oceanexplorer.noaa.gov) or NOAA's Digital Photo/Video Collection —
public domain, "NOAA Ocean Exploration" credit required in the video
description, no attribution chain needed.** Keep using this as the
starting point for any future genuinely **deep-sea** species in this
vertical.

**It doesn't fit this video.** NOAA Ocean Exploration / Okeanos Explorer
is a deep-sea ROV program (hundreds to thousands of meters). Pistol
shrimp (*Alpheus* spp.) are shallow-water/reef animals — confirmed via
direct search of oceanexplorer.noaa.gov, which surfaces only unrelated
deep-sea shrimp species. **For this video, sourcing is broadened to two
tracks, with different obligations — do not treat them as equivalent:**

### Track A — NOAA Ocean Exploration (still preferred where it fits)
- License: U.S. federal government work, public domain.
- Obligation: credit "NOAA Ocean Exploration" in the video description.
  No per-image attribution chain, no share-alike concern.

### Track B — Wikimedia Commons, CC-licensed stills only
- Use for **still images only** (the `hook`/`claw`/`normal` beats can take
  a still — see `footage.stillsOk` in `config/timeline.mjs`). Not a
  source for the `snap` beat's motion — see the decision note below.
- License is **CC BY or CC BY-SA, per file — verify on the actual file
  page, never assume from the category page.** Category listings on
  Commons do not reliably show per-file license.
- **CC BY:** attribution required (photographer/uploader name + link to
  the license). No share-alike obligation. Straightforward to use.
- **CC BY-SA:** attribution required, AND share-alike — derivative works
  must carry a compatible license. **Flag any CC BY-SA candidate
  explicitly before use** so it's a deliberate per-image decision for a
  commercial channel, not a default acceptance.
- Track exact license + attribution string per file in `../CREDITS.md`
  (see its Commons entry format) before the file is used anywhere.

## Known gap with NO free source — the `snap` beat

No public-domain or CC-licensed **video** of an actual pistol shrimp claw
snap is known to exist. The well-known slow-motion footage of the snap
traces to an academic paper (Versluis et al., *Science* 2000) — **not
freely reusable; do not source or use it, and do not substitute an
unrelated species.**

This is a **decision**, not a sourcing task still in progress:
1. A short **licensed stock clip** (separate sourcing + cost, needs
   sign-off), or
2. A small **Three.js-rendered insert** for just this one beat (reuse the
   existing rig, composited into an otherwise real-footage video — see
   `../../../PRODUCTION_STANDARDS.md`).

`scripts/check-footage.mjs` and `scripts/caption-still.mjs` both surface
this beat distinctly (⛔ "DECISION NEEDED", not the ordinary "missing
footage" warning) and `scripts/assemble.mjs` refuses to proceed past it
under any flag — see `config/timeline.mjs`'s `decisionNote`.

## Resolution risk (still applies, whichever track)

Verify resolution before use, regardless of source — NOAA footage is
often only 1920x1080/72dpi, and Commons images vary widely.
`scripts/check-footage.mjs` flags anything under ~1920x1080 (video) or
otherwise low-res (stills). Run it after adding any file.

## Review discipline

Never assume a clip or still works from its filename/description or a
category-page thumbnail. After adding anything, run
`node ../../scripts/caption-still.mjs` and look at the actual composited
stills in `../../out/review/` before anything goes to `assemble.mjs`.
