# Script — "The Shrimp That Fights With Sunlight" (locked)

Total target ~35-40s. Beat seconds below are the **script-locked target**,
not the final cut — actual cut points are measured from the real narration
audio duration per beat (same rule as the Space pipeline: timing is
measured, never guessed). See `config/timeline.mjs` for the structured,
machine-readable version of this table.

| Beat | Target window | VO line | Visual | Overlay |
|---|---|---|---|---|
| `hook` | 0-4s | "This shrimp is 4 centimeters long. It could still knock you out." | Shrimp sitting still | none |
| `claw` | 4-9s | "Not with venom. Not with a bite. With a sound." | Close-up on claw | none |
| `snap` | 9-15s | "It snaps its claw so fast, it rips a bubble out of the water itself." | The snap — slow-mo if sourced, else freeze-frame | caption reinforcing the freeze if not slow-mo |
| `decibels` | 15-21s | "That bubble collapsing is louder than a gunshot. Underwater. From a shrimp." | Claw/bubble footage continues | **"218 decibels"** stat card (`captions/cards/decibel-card.html`) |
| `heat` | 21-28s | "And for a split second, it's nearly as hot as the surface of the sun." | Claw/bubble footage or cutaway | sun-comparison graphic (`captions/cards/sun-comparison-card.html`) |
| `normal` | 28-33s | "It just casually has a sun-hot cannon on its face. And goes back to vacuuming sand." | Shrimp back to normal behavior (foraging/sifting sand) | none |
| `endcard` | 33-38s | "That's the secret: the ocean's smallest weapons are its scariest." | Sciensmith end card | wordmark + subscribe |

## Per-beat footage needs — sourcing split (updated)

**NOAA Ocean Exploration doesn't fit this species** (pistol shrimp are
shallow-water/reef, outside NOAA's deep-sea ROV coverage — confirmed via
direct search of oceanexplorer.noaa.gov). Sourcing for this video is
broadened to NOAA (still preferred where applicable) + Wikimedia Commons
CC stills, with different attribution obligations per track — see
`assets/footage/README.md` for the full rule and `assets/CREDITS.md` for
the two credit-entry formats.

- `hook` — a static/near-static shot of a pistol/snapping shrimp (genus
  *Alpheus* or *Synalpheus*), full body visible, claw visible. **Video OR
  a CC-licensed Commons still** — this is a static beat either way.
  Candidates under review (not yet approved): Commons
  `Category:Alpheus_heterochaelis`, `Category:Alpheus`, and the
  Aguilar/Smithsonian and CSIRO specimen photos (both CC BY, no
  share-alike) — see chat history / CREDITS.md draft notes for the
  specific files pulled for review. A landscape specimen photo may need
  reframing (not a plain center-crop) to keep the claw in frame once
  cropped to vertical — confirm in `caption-still.mjs` output, don't
  assume it crops cleanly.
- `claw` — a close-up/macro shot isolating the oversized claw. **Video OR
  a CC-licensed Commons still** — the same specimen photos that work for
  `hook` are often even better here (claw fills more of the frame).
- `snap` — **no free/CC source exists, video or still, full stop.** The
  well-known slow-mo of the snap traces to Versluis et al., *Science*
  2000 (academic paper, not freely reusable) — do not source or use it,
  and do not substitute an unrelated species. This is a **decision**:
  (a) a short licensed stock clip (cost, needs sign-off), or (b) a small
  Three.js-rendered insert for just this beat. `check-footage.mjs` /
  `caption-still.mjs` flag this beat as ⛔ DECISION NEEDED, distinct from
  an ordinary missing-footage gap, and `assemble.mjs` refuses to proceed
  past it under any flag until one of the two is actually chosen and
  dropped in.
- `normal` — shrimp doing ordinary burrow/foraging/sand-sifting behavior,
  to land the "casually" contrast beat. **Video OR a CC-licensed Commons
  still** — the Hobgood *Alpheus djiboutensis*-with-goby photo (CC
  BY-SA 3.0 — share-alike, flag before use) is a strong candidate: shows
  the shrimp at its burrow entrance with a goby partner, exactly this
  beat's behavior.
- `decibels` / `heat` — no new asset strictly required; these can reuse
  `claw` (video or still) under the caption cards. Don't burn sourcing
  effort here before the harder beats are covered.
- `endcard` — no footage; Sciensmith end card graphic only.
