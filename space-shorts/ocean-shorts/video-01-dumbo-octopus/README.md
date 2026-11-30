# Video 1 — "Dumbo Octopus"

First video of the **Deep Ocean** vertical (pivoted from pistol shrimp,
now shelved at [`../_shelved-pistol-shrimp/`](../_shelved-pistol-shrimp/)
as reference — its sourcing-policy work and approved stills are still
useful for a later video, just not this one). Real-footage-first, same
pipeline shape as the shelved video: ffmpeg edit of real NOAA footage +
Playwright-rendered caption cards + ElevenLabs narration, no per-frame 3D
render loop. See [`../README.md`](../README.md) for the vertical's
tone/brand context.

**Status: FINAL.** Narration generated, footage/captions locked and
verified, full video assembled, and the final cut has been reviewed and
approved. Output: [`out/final/dumbo-octopus-final.mp4`](out/final/dumbo-octopus-final.mp4)
(40.13s video / 40.26s audio, 1080x1920, 30fps, gitignored — regenerate
via the pipeline below if missing locally). Only publish-prep (thumbnail,
title, description, upload) remains, and hasn't been started.

## Why the pivot

Dumbo octopus is genuinely deep-sea, directly covered by NOAA Okeanos
Explorer ROV footage, with real confirmed public-domain video — unlike
pistol shrimp (shallow-reef, no usable NOAA video, CC-stills-only
workaround). Better fit to lead this vertical with a real ROV clip
rather than a stills-composite.

## What this is

- **Script (locked):** [`script.md`](script.md) — beat-by-beat VO, target
  timing, and the full footage-content review.
- **Machine-readable timeline:** [`config/timeline.mjs`](config/timeline.mjs).
- **Source footage:** ONE NOAA clip
  (`assets/footage/dumbo-ex1907-dumbo1.mp4`) shared across six beats via
  per-beat `footage.trim` — not one file per beat. See
  [`assets/footage/README.md`](assets/footage/README.md).
- **Credits:** [`assets/CREDITS.md`](assets/CREDITS.md) — NOAA entry
  already logged for the downloaded clip.

## Licensing

NOAA Ocean Exploration, public domain, U.S. federal government work — no
Commons/CC fallback needed for this video (unlike the shelved one).
Credit required in the description: **"NOAA Ocean Exploration, 2019
Southeastern U.S. Deep-sea Exploration"** — see `assets/CREDITS.md`.

## Footage check — locked

Downloaded and probed: 41.4s, 1920x1080, 29.97fps, H.264+AAC — good
technical quality. It is NOAA's own pre-edited short (burned-in captions
+ a branded end card baked into the file), not raw ROV footage. Full
findings, the precise caption-position map, and final per-beat
trim/cropFocus values (with the corrections found along the way) are in
`script.md`'s "Locked windows" table. Summary:

1. **Not enough distinct gliding footage for 3 separate beats — RESOLVED
   by rewriting `curious-humor`'s VO** to match the actual resting
   footage instead of asking for a second gliding shot that doesn't
   exist. New line: *"So it just... sits there. Unbothered. Main
   character energy, from a beanbag chair on the ocean floor."*
2. **NOAA's own burned-in depth caption — resolved by DESIGN, not
   avoidance.** `stat`'s trim is deliberately placed right over it;
   `depth-card.html` got a new opaque top bar sized to fully occlude it
   (confirmed via a rendered still — zero bleed-through).
3. **Center-crop losing the octopus — fixed, with a correction along the
   way.** The resting-phase beats use a safe plain center crop. The
   gliding beats (`hook`/`payoff`) needed real iteration: an initial
   cropFocus (0.45) was based on a low-res misreading of the octopus's
   position and rendered **empty water** when tested — caught via
   rendering, corrected to 0.88 after re-measuring at full resolution,
   verified via a 9-frame crop test across the whole window.
4. **Footage-capacity concern — resolved by design decision.** The four
   resting beats are treated as ONE continuous shot under changing
   narration/captions (standard B-roll-under-VO) rather than four
   separately-cut clips, per your call — this removes the requirement
   for each to have visually distinct footage.

All 7 beats' review stills were rendered and visually inspected.

## Captions

`hook`/`payoff`/`curious-fact`/`curious-humor`/`button` carry static,
whole-sentence burned-in captions (`captions/cards/line-caption.html`,
one PNG per beat via `render-card.mjs --captions`) — a floating
semi-transparent rounded bar, Inter SemiBold on warm paper, deliberately
distinct from `stat`'s bold gradient data-card and positioned to clear
the platform-UI safe zone without ever covering the octopus's face.
`stat` is untouched (still just its depth card). `outro` has no separate
caption bar — it's graphic-only, so rather than build a second-overlay
mechanism for one beat, the endcard's own tagline was edited to match
the VO verbatim (see `endcard.html`'s comment). All 6 verified via
mid-beat frames pulled from the actual assembled final video.

## Two real bugs found and fixed during first assembly

1. **A card-overlay duration bug**: `-i cardPng` without `-loop 1` fed
   into `overlay` produced a wildly wrong clip length (`stat`'s 5.48s
   beat rendered as 22.37s) instead of stopping when the footage input
   ended. Root-caused via an isolated ffmpeg run, fixed in
   `assemble.mjs` (all card-overlay branches) and pre-emptively in
   `caption-still.mjs` (same bug, latent there, masked by `-frames:v 1`).
2. **Audio/video drift**: `tts.mjs` inserted a 0.3s silence gap between
   every beat's narration, but `assemble.mjs` concatenates video beats
   with zero gap — an accumulated 1.8s desync by the final beat of the
   first assembled cut. Fixed at the root (`GAP_SECONDS = 0`); existing,
   already-generated narration audio was rebuilt into `vo.wav`/
   `timing.json` via a new `tts.mjs --relink` mode, at no additional
   ElevenLabs cost.

A third, smaller issue (`curious-fact`'s opening frame showing a fading
residual of NOAA's own caption) was caught the same way — by pulling
actual beat-transition frames from the assembled file rather than
trusting the coarse caption-position map — and fixed by nudging
`curious-fact.trim.start` from 15 to 15.5.

## Pipeline / run order (for a future re-run)

```
node scripts/render-card.mjs --all       # depth-card.html + endcard.html
node scripts/render-card.mjs --captions  # the 5 line-caption PNGs
node scripts/check-footage.mjs           # all beats resolved
node scripts/caption-still.mjs           # per-beat review stills
node scripts/tts.mjs                     # billed ElevenLabs call — only if VO changes
node scripts/tts.mjs --relink            # rebuild vo.wav/timing.json from existing audio, no API cost
node scripts/assemble.mjs                # final MP4
```

## Stage-gate checklist

- [x] Fetch confirmed NOAA clip into `assets/footage/`, log in `CREDITS.md`.
- [x] Probe clip (ffprobe) and inspect content (contact sheets + crop tests).
- [x] Resolve `curious-humor`'s footage approach — VO rewritten to match
      resting footage.
- [x] Map NOAA's burned-in caption positions precisely.
- [x] Resolve the depth-caption conflict — `depth-card.html` occlusion bar.
- [x] Resolve the footage-capacity question — one continuous resting shot.
- [x] Lock `trim`/`cropFocus` per beat in `config/timeline.mjs`.
- [x] `node scripts/check-footage.mjs` — clean run.
- [x] `node scripts/caption-still.mjs` — every still reviewed.
- [x] `node scripts/tts.mjs` — narration generated.
- [x] Burned-in line captions added (5 beats) and verified.
- [x] `node scripts/assemble.mjs` — final MP4 assembled, verified
      (ffprobe + beat-transition frames + 6 caption mid-beat frames),
      and approved as final.
- [ ] Video description includes the NOAA credit line from `CREDITS.md`.
- [ ] Publish-prep: thumbnail, title, description, upload — not started.

## Housekeeping note

The pre-pivot folder was copied to `../_shelved-pistol-shrimp/` (diff-verified
identical) and the original `../video-01-pistol-shrimp/` has been removed —
an initial delete attempt hit an OS-level file lock (likely an
editor/indexer), which cleared on retry.
