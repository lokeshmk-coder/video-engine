# Component Library Growth

This document tracks how much *new* visual vocabulary each video actually
required, and defines the concrete, checkable conditions for deciding this
engine is ready to attempt longer-form (8+ minute) videos — not a date on
a calendar, a set of facts that have to be true first.

**Maintenance note (read this before adding a video):** update the table
in section 1 — and re-check the section 3 checklist — after every new
video is built, without being asked. This is a standing habit now, the
same as the per-video render/verification checklists ARCHITECTURE.md
already documents; it doesn't need to be re-requested each time a video
ships.

## 1. Growth table

"Library size" counts real, reusable files in `src/components/` only.
Scene-local *patterns* (one-off visuals like `AtomArrow` or `coiledWireD`,
defined inside a scene file rather than promoted to `src/components/` —
see ARCHITECTURE.md's component library section) are listed alongside for
context but deliberately don't add to the count: they're the thing this
library does instead of a new shared component when a visual genuinely is
one-scene-only, not a gap in the count.

| Video | New components | New scene-local patterns | Library size after this video |
|---|---|---|---|
| `HowElectricityFlows` (electricity) | Battery, Wire, Electron, Bulb, Arrow, Label, TitleCard (7) | — | 7 |
| `HowMagnetsWork` (magnets) | Magnet, FieldLines, ForceArrow (3) | AtomArrow, coiledWireD (2) | 10 |
| `HowASimpleElectricMotorWorks` (motor) | Commutator (1) | coiledWireD *(reused, not new — see below)* | 11 |
| `HowGeneratorsWork` (generators) | CaptionOverlay (1, infra — see note below); BikeLightIcon, HandCrankFlashlightIcon, PowerPlantIcon (3, topic — added in a follow-up pass for realWorld) | RotationCue (new); coiledWireD *(reused again)* | 15 |
| `AIOrigin` (aiOrigin) | Timeline (1) *(new subject line — see note below)* | — | 16 |
| `AIvsMLvsDL` (aiMlDl) — **v2, full rework** | 0 | ConfusionScramble, RuleDial, SortingGate, LensStack, NestingDolls, TwoBoxes (6) | 16 |
| `AILearn` (aiLearn) — video 3 | 0 | BikePhoto, ExampleGrid, GuessCard, AdjustLoop, FeedbackRing, GoodBadPanel (6) | 16 |

**`aiLearn` ("How Does a Machine Actually 'Learn'?", built 2026-08-30)**
adds **zero** new shared `src/components/` files (library size stays 16).
Its six scene visuals are all one-scene-only scene-local patterns in
`src/aiLearn/`, exactly like aiMlDl v2. Two small *video-local* helper
files sit alongside them and are deliberately **not** counted, same as
`SceneTransition`/`CaptionOverlay` infra: `src/aiLearn/primitives.tsx`
(`Verdict` ✓/✗ stamp, `CountUp` tally, `AccuracyMeter` bar — shared by
guessAndCheck/adjustLoop/feedbackIsTheEngine) and
`src/aiLearn/photoFrame.tsx` (`Photo` — one consistent frame + crop for
this video's real photos, with a labelled placeholder fallback, the
same idea as AIOrigin's `ArchivePhoto`). Nothing was reached for from
the shared library or from aiOrigin's `Timeline`/aiMlDl's patterns —
this video's metaphors (trial-and-correction loop, spinning
feedback ring, good-vs-unfair training set) are all its own.

**`aiMlDl` was fully reworked from scratch on 2026-08-29** (new script,
new voice, all-new visuals — v1 archived at `src/_archive/aiMlDl-v1/`,
not deleted). *Why:* v1 guessed internal-beat timing across four
components and shipped a subtitle-sync issue that was never fully
root-caused — see ARCHITECTURE.md section 5. The row above is v2. It
adds **zero** new shared `src/components/` files (library size stays
16): all six of its visuals are one-scene-only scene-local patterns —
exactly what a scene-local pattern is *for* (see ARCHITECTURE.md's
component-library section), not a gap in the count. This is a strong
data point for section 2's trend, not a regression: a whole video's
worth of new visuals with nothing promoted to the shared library.
*(v1 was never added to this table; it's superseded, so only v2 gets a
row.)*

Verified against `src/components/` directly (16 files: Arrow, Battery,
BikeLightIcon, Bulb, CaptionOverlay, Commutator, Electron, FieldLines,
ForceArrow, HandCrankFlashlightIcon, Label, Magnet, PowerPlantIcon,
Timeline, TitleCard, Wire) rather than hand-counted — the same "pull it
from the real source, don't hand-maintain a list that can go stale" rule
`scripts/generate-scene-plan.mjs` already follows for its component
vocabulary.

*Why aiOrigin's 1 new component doesn't extend section 2's
electricity→...→generators trend:* aiOrigin is the first video in a brand
new subject line ("AI Fundamentals"), not another physics topic. A fresh
subject needing its own starting vocabulary (here, `Timeline` — a
self-drawing graph with rising/dipping year markers, built reusable
across future AI Fundamentals videos, not just this one) is expected and
not a regression of anything — section 2's trend is about a subject
line's vocabulary maturing as *more topics in that same subject* get
covered, and this is topic #1 of a new one. Worth its own row here
regardless, so the AI Fundamentals line gets the same honest tracking
electricity's did starting from its own first video.

*Why motor's row says "reused, not new" for coiledWireD:* the motor video
reused the coiledWireD pattern (for its coil geometry) rather than adding
a new pattern — worth noting explicitly, because reusing an existing
pattern is itself a small positive data point for section 2's trend, the
same way reusing a full component is.

*Generators' first build needed zero new components* — Magnet, Wire,
Electron, and Commutator (reused exactly, including its rotation-driven
crossfade technique) covered everything the topic needed at first. Its one
new scene-local pattern, `RotationCue`, is a simple spinning-needle visual
(deliberately not promoted to a full component — see
`HowGeneratorsWork.tsx`), in the same spirit as `AtomArrow`. Generators
also introduced a composition-*level* technique that isn't a visual
component or pattern at all — `src/SceneTransition.tsx`, scene-to-scene
crossfades — which is why it doesn't appear in either count column here;
see ARCHITECTURE.md's per-video conventions section for that.

A follow-up pass then added three real-world example icons
(`BikeLightIcon`/`HandCrankFlashlightIcon`/`PowerPlantIcon`) to realWorld,
which *is* genuine topic vocabulary the first build didn't need —
recorded honestly below as 3, not folded into "0" just because it landed
in a second pass on the same video. `CaptionOverlay`, added in the same
follow-up round, stays out of that count for the same reason as
`SceneTransition` above: it's cross-cutting infra (burned-in captions,
meant for every video), not something generators-the-topic needed.

## 2. The metric that actually matters

The running library-size total (column 4 above) is not the interesting
number — it only ever goes up. What actually indicates a maturing,
reusable library is **new components needed per video, as a trend**:

| Video | New components needed |
|---|---|
| electricity | 7 *(first video — no library existed yet, so everything was new)* |
| magnets | 3 |
| motor | 1 |
| generators | 3 *(0 in the first build; 3 more — the realWorld icons — in a follow-up pass, see section 1)* |

**7 → 3 → 1 → 3.** Correcting the record from the previous version of
this table, which read generators as 0: that was accurate for the first
build, but a follow-up pass added 3 genuine topic-vocabulary components
(the realWorld icons), and this trend is about the topic's actual needs,
not about which pass they surfaced in — silently keeping the more
flattering "0" once more was known would defeat the point of tracking
this at all. The **real** takeaway isn't a clean decline to zero: motor
needed 1, generators needed 3 once its realWorld scene was actually built
out rather than left as bare labels. That's still a small number relative
to electricity's original 7, but it's not the "two videos in a row at
0-1" pattern the previous version of this doc flagged — that claim is
retracted here, not just quietly dropped.

**AI Fundamentals is a separate subject line with its own trend, starting
fresh** — it doesn't extend the table above:

| Video | New components needed |
|---|---|
| aiOrigin | 1 *(first video of this subject — expected, same as electricity's own first-video 7)* |
| aiMlDl (v2) | 0 *(6 scene-local patterns, nothing promoted to the shared library)* |
| aiLearn | 0 *(6 scene-local patterns + 2 uncounted video-local helper files; nothing promoted)* |

**1 → 0 → 0** for AI Fundamentals so far. Three data points now, and the
two zeros are real: aiLearn genuinely needed nothing from
`src/components/`, from aiOrigin's `Timeline`, or from aiMlDl's
patterns. The caveat from aiMlDl still applies — an all-new script with
all-new metaphors naturally leans on one-off scene-local visuals — but
two consecutive genuine zeros in this subject line is the strongest
evidence yet for section 3's third readiness condition (see the note
there). The `Timeline` component from aiOrigin has still never been
reused by a later AI Fundamentals video.

## 3. Readiness trigger for 8+ minute videos

Not a target date — a checklist. All three should be true before
extending past the current 60-90s format:

- [ ] **Retention data** from YouTube Analytics shows viewers consistently
      watching the current 60-90s videos to completion (or close to it).
      Check this before assuming there's appetite for longer content —
      short-form retention doesn't automatically predict long-form
      retention.
- [ ] **A candidate topic exists that genuinely needs 5+ minutes** to
      cover properly — not a short topic stretched/padded to hit a
      runtime target. The topic's actual content should demand the
      length, not the other way around.
- [ ] **Recent videos are trending toward 0-1 new components each**, not
      multiple — i.e., section 2's trend is holding near zero, not just
      the one-time electricity→magnets→motor drop. This is the evidence
      the library covers most of what a new topic *in this subject area*
      actually needs, so a longer video isn't going to spend most of its
      new length on unproven new visuals.
      *Status (2026-08-30): AI Fundamentals is now 1 → 0 → 0 over three
      videos (aiOrigin/aiMlDl/aiLearn). This condition is close to met
      for that subject line — the remaining hedge is that all three lean
      heavily on bespoke scene-local visuals, so "few new shared
      components" partly reflects that style, not only library maturity.
      The physics line's own trend (7 → 3 → 1 → 3) is not there yet.*

**Note explicitly: 8 minutes is the target, not 5.** YouTube's mid-roll ad
eligibility is a hard cutoff at 8 minutes with no benefit at 5 — a 5-6
minute video gets none of the upside long-form is for and still carries
all the added production risk. Once the checklist above holds and a
long-form video gets made, aim past the real threshold, not halfway to it.
