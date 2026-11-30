# Script — "Dumbo Octopus" (locked)

Total target ~35-38s. Beat seconds below are the **script-locked target**,
not the final cut — actual cut points are measured from the real
narration audio duration per beat (same rule as the rest of this
pipeline: timing is measured, never guessed). See `config/timeline.mjs`
for the structured, machine-readable version, including the per-beat
footage `trim` points into the single shared source clip.

| Beat | Target window | VO line | Visual | Overlay |
|---|---|---|---|---|
| `hook` | 0-4s | "This is one of the deepest-living octopuses we know of. And it swims by flapping its ears." | Dumbo gliding footage | none |
| `payoff` | 4-9s | "Yes — ears. That's the actual reason it's called the dumbo octopus." | Continued gliding footage | none |
| `curious-fact` | 9-15s | "It also doesn't have an ink sac. It doesn't need one — nothing's hunting it a mile underwater." | Footage, close on body | none |
| `stat` | 15-21s | "Some live over 7,000 meters down. Most submarines can't even follow it that far." | Footage continues | depth-comparison caption card (`captions/cards/depth-card.html`) |
| `curious-humor` | 21-28s | "So it just... sits there. Unbothered. Main character energy, from a beanbag chair on the ocean floor." | Resting/settled footage (REWRITTEN — see §1) | none |
| `button` | 28-33s | "No predators, no rush, no ink required. Honestly? Living its best life." | Footage, settling/resting | none |
| `outro` | 33-38s | "That's the secret: the deep ocean's scariest reputation, and its chillest resident." | Sciensmith end card | wordmark + subscribe |

## Source footage — ONE shared clip, NOT raw ROV footage

`assets/footage/dumbo-ex1907-dumbo1.mp4` — NOAA Ocean Exploration, 2019
Southeastern U.S. Deep-sea Exploration. 41.4s, 1920x1080, 29.97fps,
H.264+AAC. See `assets/CREDITS.md` for the full citation.

**This is NOAA's own pre-edited short, not a raw ROV clip** — confirmed
via a 12-frame contact sheet across the full duration plus a 1fps
contact sheet of the first 12s. It contains:

- **~0-7s:** the octopus floating/drifting in open blue water, genuinely
  moving through frame — this is the only real "gliding" motion in the
  whole clip.
- **~7-9s:** descending toward the seafloor, into the ROV's light cone.
- **~9s onward (to ~38s):** settled on the sandy bottom, essentially
  **stationary** for the rest of the clip — close-up on the mantle/ears,
  but no swimming/gliding motion.
- **Final ~2-3s:** a NOAA-branded black end card ("2019 Southeastern
  U.S. Deep-sea Exploration", date, NOAA logo) — not usable octopus
  footage, must be excluded from every beat's trim range.

**Burned-in text is baked into the video itself** (not something we're
adding) — see the precise position map below; the original coarse
estimate of "~13-15s" for the depth caption was wrong, corrected to
~19-25s after finer sampling.

## Footage content review

**1. RESOLVED — not enough distinct gliding footage for 3 separate
beats.** `hook`/`payoff` map onto the clip's real ~0-7s gliding window,
but `curious-humor` also asked for gliding motion the source has no
second segment for. **Decision made: rewrite `curious-humor`'s VO to
match the actual resting footage** rather than reuse the gliding shot a
second time (visually obvious repetition) or source a second clip. New
line: *"So it just... sits there. Unbothered. Main character energy,
from a beanbag chair on the ocean floor."* `curious-humor` is now an
ordinary resting-footage beat like `curious-fact`/`stat`/`button` — see
issue #4 below for the capacity consequence of that.

## Caption position map (fine-grained, done)

Sampled at 1fps across 0-16s, 15-31s, and 30-41s (full frames, not just
crops) to find exactly where NOAA's burned-in text sits and how the
octopus moves relative to it. **Key correction to the pipeline's crop
model: the portrait crop (1920x1080 -> 1080x1920) trims ONLY left/right —
it keeps 100% of the source's height.** So vertical text position never
matters for dodging it; only horizontal position and width do, and the
kept horizontal slice is narrow (~31.6% of source width), which gives
real room to shift away from a corner caption IF the octopus isn't also
in that corner at the same time.

| Time (source) | Content | Caption (if any) | Octopus horiz. position |
|---|---|---|---|
| 0-2s | gliding, open water | none — clean | drifts ~20% → 46% of width |
| 2-4.5s | gliding, open water | "Weird squishy ball?" — **top-left, ~0-46% width** | drifts to ~72-97% (right side) |
| 4.5-7s | gliding fading to descent | caption fading / "Nope." top-right | drifts back left then far/tiny as ROV pulls back |
| 7-9s | wide shot, ROV descending, octopus tiny & far | "Nope." then fading | not usefully visible regardless of crop |
| 9-11s | brief clean gap during descent | none | small, centered, distant |
| 11-15s | settling close-up, camera approaching | "Just a squishy dumbo octopus!" — solid box, drifts right→center-left across this span | roughly centered, growing |
| **15-19s** | resting, stable, camera holds | **none — clean** | **dead-center, stable** |
| 19-21s | resting, stable | none — clean | dead-center |
| **19-25s** *(NOAA's own depth caption)* | resting | **"1,200 meters (3,940 feet) depth" — sweeps from center-right (~50-95%) at ~21s to top-left (~0-38%) by ~23s, fading by ~24-25s** | dead-center, large — overlaps the caption's sweep no matter where a single static crop is centered |
| **24/25-37.5s** | resting, stable, large in frame | **none — clean, by far the largest clean block (~13s)** | dead-center, stable |
| ~37.5-38.5s | cross-fade into NOAA's own end card (text over the still-visible octopus, then full black) | NOAA branding | fading out |
| 38.5-41.4s | full black NOAA end card | NOAA branding | not visible — excluded entirely |

## Locked windows (per beat) — confirmed via rendered stills

Recorded in `config/timeline.mjs` as real `footage.trim` / `cropFocus`
values. `check-footage.mjs` reports all beats resolved;
`caption-still.mjs` renders for all seven beats were visually reviewed.

| Beat | Trim (source time) | cropFocus | Why |
|---|---|---|---|
| `hook` | 0-2.2s | x=0.88 (right-leaning) | **Corrected from an initial x=0.45** — a first low-res read misjudged the octopus's position; that value rendered EMPTY WATER (verified, then fixed). Full-res sampling showed it sits consistently at ~80-97% of width throughout 0-4.5s, not drifting left-to-right as first thought. |
| `payoff` | 2.2-4.5s | x=0.88 (same as hook) | Continues hook's shot — genuinely one continuous stretch, not two distinct shots (the source doesn't have two). Same cropFocus works for the whole 0-4.5s span, confirmed via a 9-frame crop test. Minor note: at this beat's exact preview midpoint the octopus's head is slightly tight against the top edge — legible and clearly the subject, but noted rather than called perfect. |
| `curious-fact` | 15-19s | x=0.5 (center) | Moved OFF the original 9-15s target (fully caption-covered) onto the first clean resting window. First beat of the continuous 15-37.5s resting shot. |
| `stat` | 19-25s | x=0.5 (center) | **Deliberately placed over NOAA's own depth caption** (not avoided) — depth-card.html's new opaque top bar (560px, solid ink, non-transparent) fully occludes it. Confirmed via a rendered still: zero trace of NOAA's caption visible, our "7,000+ meters down" card displays cleanly. |
| `curious-humor` | 25-31s | x=0.5 (center) | Adjusted from the brief's 24s to 25s — the original numbers had a 1s overlap with `stat`'s end (19+6=25); this closes it so the four-beat resting sequence chains with no gaps or overlaps: 15→19→25→31→37.5. |
| `button` | 31-37.5s | x=0.5 (center) | Final beat of the continuous resting shot. Ends at 37.5s, confirmed as the last safe instant before NOAA's own end-card cross-fade. |

All four resting beats (`curious-fact`/`stat`/`curious-humor`/`button`)
are treated as **one continuous static shot under changing
narration/captions** (per your call) — standard B-roll-under-VO, not
four separately-cut clips. This fully resolves the earlier "clean
footage is shorter than 4 beats' combined target" concern: since it's
one ongoing shot, there's no requirement for each beat to have visually
distinct footage the way the gliding shot did (an actual repeated
action would read as a loop; a continuous static shot does not).

**Timing note on `curious-humor`:** its VO ("So it just... sits there.
Unbothered. Main character energy, from a beanbag chair on the ocean
floor.") is ~17 words with three deliberate comedic pauses, likely
running close to or slightly past the 6s window (25-31s) at a natural
deadpan pace — an estimate, not a measurement (real timing only comes
from `tts.mjs`, not run yet per your instruction). This isn't a risk the
way it would be for a separately-cut shot: because `curious-humor` and
`button` share one continuous source shot, `assemble.mjs` seeks to
`trim.start` and takes exactly the MEASURED narration length regardless
of `trim.end` — if the real line runs to 7-8s, it simply continues
drawing frames from the same continuous resting footage a bit further
before `button` picks up. Worth listening to once `tts.mjs` runs, but
not a structural problem.

## Fact-check note (not a problem, just keep the phrasing straight)

The `stat` beat's line — "some live over 7,000 meters down" — is a
**species-level max-depth claim**. The source clip's own burned-in
caption says THIS specific filmed individual was at 1,200m. Not
contradictory (different individual vs. a species record), but the VO
and any on-screen text must not imply this particular octopus was the
one recorded at 7,000m.
