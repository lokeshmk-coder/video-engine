# Video 1 — "The Shrimp That Fights With Sunlight" (pistol shrimp)

First video of the **Deep Ocean** vertical, and a deliberate pipeline
experiment: **real-footage-first**, not 3D-rendered. See
`../README.md` for the vertical's tone/brand context and how this differs
from the Space vertical's Three.js pipeline.

**Status: scaffolded, no footage sourced, no narration generated yet.**
Nothing has been assembled. Sourcing candidates for `hook`/`normal` have
been located on Wikimedia Commons and are pending your review (see
"Licensing" below) — nothing has been downloaded into `assets/` yet. See
the checklist at the bottom.

## What this is

Real public-domain/CC-licensed ocean imagery, edited with ffmpeg, with:
- burned-in captions (plain text via ffmpeg `drawtext`, or an HTML/CSS
  "card" rendered to PNG via Playwright for the two graphic beats), and
- ElevenLabs narration (voice **Tony**, pinned `voiceId
  1OaX9RPWpMIJElNXQlIp`)

composited together — no per-frame 3D render loop like the Space rig.

- **Script (locked):** [`script.md`](script.md) — beat-by-beat VO, target
  timing, and per-beat footage needs.
- **Machine-readable timeline:** [`config/timeline.mjs`](config/timeline.mjs)
  — same beats, structured for the scripts below.

## Licensing (read before sourcing anything) — two tracks, different obligations

**NOAA Ocean Exploration doesn't fit this species.** Pistol shrimp are
shallow-water/reef animals; NOAA Ocean Exploration/Okeanos Explorer is a
deep-sea ROV program — confirmed via direct search of
oceanexplorer.noaa.gov, which surfaces nothing relevant. NOAA stays the
vertical's default/preferred rule for future genuinely deep-sea species,
but sourcing for **this** video is broadened:

- **Track A — NOAA** (still usable if anything relevant turns up): public
  domain, credit "NOAA Ocean Exploration" in the description, no
  per-image attribution chain.
- **Track B — Wikimedia Commons CC stills** (stills only, not for `snap`):
  CC BY needs a photographer-credit string; **CC BY-SA needs that PLUS a
  share-alike flag for a per-image sign-off decision** — this is a
  commercial channel. Verify the license on the actual file page, never
  the category page.
- **The `snap` beat has no free source at all** (video or still) — see
  "Known footage risk" below. Not a sourcing gap; a decision.

Full rule: [`assets/footage/README.md`](assets/footage/README.md).
Per-asset tracking with both entry formats:
[`assets/CREDITS.md`](assets/CREDITS.md) (fill in as assets are chosen and
approved — never before).

## Pipeline / run order

```
node scripts/render-card.mjs --all      # build the caption/graphic cards
node scripts/check-footage.mjs          # audit assets/footage/ vs. beat needs
node scripts/caption-still.mjs          # ← REVIEW STAGE: one still per beat
                                         #   (real frame + caption, or an
                                         #   explicit magenta "FOOTAGE
                                         #   NEEDED" placeholder — never a
                                         #   silent stand-in)
node scripts/tts.mjs                    # real ElevenLabs narration + measured
                                         #   timing.json (billed API call —
                                         #   run deliberately)
node scripts/assemble.mjs               # final cut — refuses to run if any
                                         #   beat still has no sourced footage
node scripts/assemble.mjs --allow-placeholder   # rough draft only, never final
```

Each script can also target a single beat where useful:
`node scripts/caption-still.mjs snap`, `node scripts/tts.mjs hook`.

### Why the order matters

- `assemble.mjs` **will not run** without `config/timeline.timing.json`
  (from `tts.mjs`) — cut points come from measured narration duration per
  beat, never the script's target seconds (same "measure, don't guess"
  rule as the Space pipeline).
- `assemble.mjs` **will not run** over a beat with no real footage sourced
  unless you pass `--allow-placeholder`, and even then it names the
  placeholder beats in its output and in the output filename
  (`*-DRAFT-with-placeholders.mp4`) so a draft can never be mistaken for a
  final.
- Nothing renders a final asset from a description alone — `caption-still.mjs`
  is the required look-before-you-assemble step, matching the Space
  pipeline's stage-gate discipline in `../../PRODUCTION_STANDARDS.md`.

## Known footage gap — a decision, not a sourcing task

The `snap` beat (9-15s, "it rips a bubble out of the water itself") has
**no public-domain or CC-licensed video of an actual pistol shrimp snap**.
The well-known slow-mo traces to Versluis et al., *Science* 2000 (an
academic paper) — not freely reusable; do not source or use it, and do
not substitute an unrelated species. This needs an explicit choice:
(a) a short **licensed stock clip** (cost, needs sign-off), or (b) a small
**Three.js-rendered insert** for just this beat. `check-footage.mjs` and
`caption-still.mjs` flag this beat as ⛔ **DECISION NEEDED** — visually
and textually distinct from an ordinary missing-footage warning — and
`assemble.mjs` refuses to proceed past it under any flag (including
`--allow-placeholder`) until it's actually resolved.

More generally: verify resolution before use regardless of source — NOAA
footage is often only 1920x1080/72dpi, Commons images vary widely.
`check-footage.mjs` flags anything under ~1920x1080 (video) or otherwise
low-res (stills) per beat so it's a decision point, not a surprise in the
final render.

## Stage-gate checklist (work through top to bottom)

- [ ] Approve (or reject) the Commons still candidates for `hook`/`normal`
      pending your review, and/or source NOAA footage if anything relevant
      turns up. Drop approved files into `assets/footage/` or
      `assets/stills/` (see that folder's README for naming convention).
- [ ] Decide `snap`: licensed stock clip vs. 3D-rendered insert — then
      source/build it and drop it in as `snap-*`. Not deferrable to
      `--allow-placeholder`.
- [ ] `node scripts/check-footage.mjs` — clean run (no missing-required
      beats, no open decisions, no resolution warnings) or an explicit
      decision logged here per flagged beat.
- [ ] `node scripts/caption-still.mjs` — every still in `out/review/`
      looked at and approved (no magenta/decision placeholders remaining).
- [ ] `node scripts/tts.mjs` — narration generated, listened to.
- [ ] `assets/CREDITS.md` filled in for every asset actually used (correct
      track/format per asset — see the file).
- [ ] `node scripts/assemble.mjs` (no `--allow-placeholder`) — final MP4
      reviewed in full before publish.
- [ ] Video description includes the correct credit line(s) for whichever
      track(s) were actually used (NOAA / named Commons photographers).

Note: `GROWTH.md`-style component tracking is a `sciensmith-video-engine`
(Remotion) convention, not part of this `space-shorts` project — nothing
to update there for this video.
