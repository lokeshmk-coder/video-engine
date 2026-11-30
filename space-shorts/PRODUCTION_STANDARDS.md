# PRODUCTION_STANDARDS.md

Standing reference for the **"Black Holes: Everything We Know"** compilation
(and every Space Shorts segment after it). Read this before starting any new
segment build — the same way a `SKILL.md` gets read before touching code it
governs. It is not a one-off instruction.

Location note: this file lives in `space-shorts/` (alongside the build
tooling and configs it governs), not the outer git root.

---

## Toolkit status — what each capability actually is right now

| Capability | Status | Notes |
|---|---|---|
| NASA / public-domain imagery & video | **Proven — keep reusing** | Validated via `scripts/broll.mjs` on segment 1. Sourcing rule: verify **per asset**, not per site. SVS pages vary — most are pure NASA public domain, some co-credit external researchers (e.g. the 14719 binary-BH sim). Check each page; don't assume. |
| Simple 2D diagrams | **Proven — keep reusing** | The `cannonball-diagram` / `scale-comparison-diagram` opaque-panel overlay pattern. New *content* in this pattern is cheap; a new pattern is not. |
| Typography | **Proven — keep reusing** | The existing `rig/captions.js` + `scripts/thumbnail.mjs` system. |
| Camera movement (orbit-pass etc.) | **Proven — keep reusing** | Validated on video 4, confirmed again on segment 1's rebuild. Azimuth **and** elevation change so a tilted disk visibly rotates in view. Not a static push-in. |
| Animated maps | **Newly approved** | Treat as new *content* inside the existing 2D overlay pattern (e.g. an Earth-to-black-hole distance map for segment 6), **not** a new rendering mechanism. Same low-risk category as the diagrams. |
| Sound design (SFX) | **Newly approved — genuinely new; see rules below** | Nothing in this pipeline has any audio besides VO today. Real gap worth closing, but isolate and review it like any first-time addition. |
| ElevenLabs Sound Effects (generated) | **Newly approved** (yawn Short, 2026-10-01) | `POST /v1/sound-generation` with the same `ELEVENLABS_API_KEY`. Generate several takes, pick by ear, then log each used file in that video's CREDITS as "generated via ElevenLabs SFX, <date>, prompt: …". Same mixing rules as any SFX (below): under the VO, subtle emphasis only. API minimum duration is 0.5 s; trim shorter cues at mix time. |
| Particle simulations | **Deferred by default — case-by-case sign-off required** | The astronaut spaghettification deliberately used a scale + colour + opacity animation instead of a particle/fracture system, specifically to avoid this scope/risk. Don't reverse that by default. If a segment seems to genuinely need one, flag it as its own scoped decision **before** building — never fold it in silently. |
| AI-generated cinematic video / images | **Out of scope — not available** | No image/video generation tool is wired into this pipeline or available to the person directing the build. Do not assume it exists or fake it with another method. Any change here is a deliberate, separate integration decision. |

---

## Sound design — sourcing and mixing rules

- **License per file, not per site.** Freesound.org hosts a mix of CC0,
  CC-BY, and CC-BY-SA — set per individual file. Filter to **CC0** where
  possible. If a CC-BY sound is used, track its exact attribution with the
  same rigor as the NASA image credits: a running `assets/sfx/CREDITS.md`
  (same pattern as the vendored font's credits file).
- **Scope: subtle emphasis only.** A low rumble under the black hole, a
  whoosh on a hard camera cut, a soft transition stinger between beats.
  **Not** a constant music bed unless separately decided. SFX must never
  compete with or distract from the VO.
- **Mixing: SFX sits clearly under the VO in level.** If it's ever
  competing with the narration for attention, it's too loud.
- **Isolate first.** On whichever segment pilots a cue, test the mix in
  isolation (a short render with just the new SFX layered in) before wiring
  it into a full segment render.

### Leftovers series — audio: no music bed (decided 2026-10-13)

**No music bed — VO + SFX only** for all 6 episodes of Evolution's
Leftovers (the channel-wide "no constant music bed" rule above applies
unchanged). `rig/leftovers-series.js` → `music: { enabled: false }`;
`scripts/music-bed.mjs` is kept but unused (it refuses while disabled).

- **SFX:** minimal — soft whoosh on transitions, very quiet emphasis cues;
  the VO is always clearly dominant (same rules as "Sound design" above).
- **Loudness:** the final mix matches the channel's existing Shorts,
  **−17.6 LUFS integrated**. **Standard final-loudness step for the series:
  `scripts/normalize.mjs`** (one linear gain, no compression/limiting, warns
  if true peak > −1 dBFS). Order: `tts` → `capture` → `sfx` → `normalize`
  → `mux`. `sfx.mjs` rebuilds `vo.wav` from `vo.wav.orig`, so re-run
  `normalize` after any SFX re-mix.

### Leftovers series template rules (all 6 episodes)

- **End signature starts ON the VO signature line**, not a fixed final
  2.5 s. The card (`rig/series-signature.js`) resolves its start from
  `beats[SR.Series.leftovers.signature.beat]` and runs to the end, so
  "Your body is full of leftovers." appears as it is spoken. Same motion
  every episode. Episodes pass only
  `{ type: 'seriesSignature', series: 'leftovers', beats: B }` and must
  name their signature VO line `beat: 'signature'`. (Ep01: 39.58 s -> end,
  ~4.3 s on screen.)
- **Captions:** series band at 25 % from the bottom, size 50. Keep the
  natural phrase chunks and their real word timings — do not split chunks to
  fit. Instead constrain width: `captions.opts.inset: 141` (rig.js mounts
  the protected `rig/captions.js` layer in an inset container) caps the wrap
  box at 686 px centred, so a chunk wraps to **at most 2 lines** and **every
  line ends at or left of x ≈ 883** (Shorts right rail at 918). **No chunk on
  screen for less than ~0.8 s** — widen its window into the neighbouring
  silence if needed. Verify line count + per-line text extent in the live
  page (not the caption container box).
- **Shorts UI zones:** 3D geometry may sit partly under the right-side
  buttons; labels, highlight rings and text may not.
- **photoPanel fades in before its start and out after its end — set
  dissolve windows so the fade lands where intended.** The fade envelope
  sits OUTSIDE `[start, end]`: it fades in over `[start − fade, start]` and
  out over `[end, end + fade]`. To dissolve a footage plate out across
  `X → X + d`, set `end: X, fade: d` (not `end: X + d`). Found on Ep04 (the
  hook dissolve first landed 0.8 s late); Ep03's dog dissolve runs
  5.45–6.25 s as approved.

---

## Inside Your Phone series (Phone) — template rules (from Ep1, 2026-10-22)

Series template: `rig/phone-series.js` → `SR.Series.phone` (same shape as
`rig/leftovers-series.js`, so the shared series components read it with
`series: 'phone'`). Configs are `config/phone-NN-<topic>.js` and set
`seriesKey: 'phone'`.

- **Identity.** Badge top-left `INSIDE YOUR PHONE · #N` (`seriesBadge`, same
  slot as Leftovers). Accent **#22D3EE** (electric cyan). Never the Leftovers
  orange #FF6B2C.
- **Reused unchanged from Leftovers:** caption rules (inset 141 box, ≤ 2
  lines, every line ends at x ≤ 883, no chunk on screen < ~0.8 s — verify in
  the live page), safe zones (nothing key in the bottom ~22 % or under the
  right-rail Shorts UI), `bottomShade` where footage/scene is bright, and the
  hook title (`seriesHookTitle`, 92 px, auto-fit, exactly 2 lines).
- **Signature card** starts ON the VO line "There's physics in your pocket."
  (`seriesSignature`, beat `signature`). Card: "There's physics in your
  pocket." (accent underline on "pocket.") + second line "Send this to
  someone who'd never guess." (`signature.sub`). The card carries the whole
  line, so no captions run under it.
- **Honesty labels** (`rig/honesty-label.js`, `type: 'honestyLabel'`): 28 px
  minimum, low-contrast, bottom-left in ONE slot just above the caption band
  (bottom 625 px -> ends at y 1295). Not under the band: only ~49 px remain
  before the safe zone and the captions' 26 px pop-in slide dips into it. Use them
  whenever a visual is magnified, illustrative, uncorrected or not to scale.
  Source-line variant: `text` = the value, `source` = where it comes from
  (two lines). `top`/`left`/`width`/`align` place an informational line
  elsewhere (e.g. under readouts).
- **Live number readouts** (`rig/number-readout.js`, `type: 'numberReadout'`):
  monospace value (vendored JetBrains Mono, OFL; components gate `.ready` on it
  loading, so no frame uses a fallback face) under a small label; each value change is a GSAP tween on a
  paused, seeked component timeline (tweening a 0→1 progress — GSAP rounds
  tiny raw values like 1e-9), rounded to the key's decimals when drawn.
  Units per key or as a unit ladder (`ns → µs`, `cm → m`); colour states
  `normal` = white, `changed` / `alert` = accent. Two readouts that must stay
  linked (e.g. timing error × c = position error) use identical windows and
  eases.
- **ONE hero scene per episode**, reused across every beat by camera moves,
  zooms, highlights and relabelling — never a new scene per sentence. The
  hero scene is a body (`kind`) that may drive the rig camera from its own
  eased keys and re-centres the starfield after moving it.
- **Bloom only on the hero scene's glowing elements**: keep `bloom.threshold`
  above every lit/textured surface (Ep1: 0.85) so only additive glows cross it.
- **CPU-only machine:** before any full capture, do a 3 s test capture and
  report per-frame render time + projected full render time.
- **Length (frozen VO):** target ≤ 72 s, accept ≤ 75 s (`length` in the series
  file; `scripts/tts.mjs` reports against it when the config sets
  `seriesKey`). Leftovers keeps its own limits.
- **Audio:** same as Leftovers — ElevenLabs "Tony" (voiceId
  1OaX9RPWpMIJElNXQlIp, eleven_multilingual_v2, stability 0.45, similarity 0.8,
  style 0.25, speaker boost, speed 1.0), 0.35 s gaps, one line per beat, frozen
  with the sha256 guard (`vo.frozen` + `frozenSha256` of the pristine take).
  No music bed; minimal reused SFX. Order: `tts` → `capture` → `sfx` →
  `normalize` (−17.6 LUFS) → `mux`.

---

## Hidden Tech series (rig v2) — rules for every episode (from #2, 2026-11-12)

Series file: `rig-v2/ui/series-hidden.js` (`series: 'hidden'` in the config). Badge
`HIDDEN TECH · #N`, signature "This is Hidden Tech." + "Follow for the tech you use every day
but never see." Global audience: US spelling on screen, no country-specific currency, no
bank / card-network / maker / app / OS names or logos (masked in footage, generic in 3D).

**Writing standard (every script, before the VO is frozen):**
- **Story, not a fact list.** Open on a relatable moment the viewer has lived ("You just paid
  for a coffee…") plus a question they want answered ("So where did the power come from?").
- **Every line answers the previous one and raises the next.** Link with "so", "that's why",
  "but", "and"; if a line could be moved elsewhere without breaking anything, rewrite it.
- **Natural spoken English:** contractions, short sentences, one idea per sentence; nothing
  that reads like a spec sheet.
- **End with a payoff that calls back to the opening scene** (the coffee, the card going back
  in the pocket), then the signature line.

**Production defaults** (as #1 and #2): VO Alistair (`l30f87tf05uxyknGdDw6`, eleven_multilingual_v2,
stability 0.45, similarity 0.8, style 0.2, speaker boost, speed 0.95), 0.35 s gaps, STT word-for-word
check, frozen with sha256 (`rig-v2/scripts/freeze-vo.mjs`). Footage Pexels first, Pixabay video second,
never AI-generated; ranked review sheets in `out/<ep>/footage_review/`; navyGold grade (`navyGoldWarm`
for warm café / shop interiors: gold overlays must still be the warmest thing in frame). Frame 0 is a
fully visible hook card over the hero shot. Music bed ~20 dB under the VO; mix −14 LUFS, TP ≤ −1 dBFS.

---

## Review discipline addendum (permanent, every future segment)

1. **Motion check.** Pull frames at 4–5 timestamps spread across the
   segment's runtime and confirm there is visible camera/scene movement
   between them. This is the check that would have caught segment 1's
   original static-camera problem before it shipped.
2. **Earns-its-place check.** For every new toolkit element used (real
   footage, a new diagram, an SFX cue), ask whether it is doing real work —
   clarifying the science, creating motion, or reinforcing the hook — or
   whether it is decoration added because it is now available. **Available
   does not mean mandatory.** This project's biggest wins (the astronaut's
   dual-state reuse, the event-horizon footage placement) came from an
   element doing double duty on the substance, not from stacking elements.

---

## Compilation — `scripts/concat.mjs` conventions

- **`cta_sub` beat.** Each standalone segment ends with a `cta_sub` beat
  carrying an explicit subscribe ask ("Subscribe for more like this."),
  after the `cta` insight-close/segue. `concat.mjs` **trims each segment's
  `cta_sub` beat by default** (its frames and its slice of the VO/mux
  audio) when building the long-form cut, so segments 1-6 flow together on
  their `cta` closes and the subscribe ask only survives on whichever
  segment is published standalone. Segment 7's own closing subscribe line
  is the series closer and is kept either way (it is written as part of
  `cta`, not `cta_sub`). A `--keep-sub` flag may override the trim.
- Trim point per segment = `timing.json.beats.cta.end + <cta tail>` (the
  `cta_sub` beat and everything after it is dropped). SRT cues for
  `cta_sub` are likewise dropped; remaining cue timestamps are offset by
  the cumulative trimmed duration of the preceding segments.

## Canonical camera poses (procedural black hole)

Scene assumptions: `blackHole` body at `[0, 0, -80]`, `horizonRadius: 10`,
`disk.outerRadius: 34`, `disk.tilt: 32`, `scene.fov: 55`. If a segment's
body sits elsewhere, translate `pos`/`look` by the same offset.

### Hero establishing pose — STATIC / opening moments ONLY

x = 0 so the hole sits dead-centre and left/right symmetric; low camera;
dist ≈ 126 to the hole centre. The tilted disk reads as a gentle ellipse
(a truly edge-on line is not achievable from a front pose — it needs a
steep overhead angle — and the disk keeps its Doppler bright-limb
asymmetry, which is baked into rig/black-hole.js).

```js
{ t: 0, pos: [0, 3, 46], look: [0, 0, -80] }
```

**Confirmed / locked** (segment 4). Video 5 has no symmetric keyframe of
its own — its `t:0` is an off-axis "already mid-fall" pose — so this pose
was derived fresh. Reuse it verbatim for any future static opening on the
procedural black hole.

Use for: `hook`, `question`, an establishing hold, a "behold this" beat.
Hold it genuinely still — the accretion disk's own spin gives it enough
life; the camera should not drift.

**Real footage as a hero substitute.** A real NASA/public-domain
black-hole visualization — e.g. NASA/SVS 13326, the Schnittman
accretion-disk simulation — is an acceptable, often *preferable* stand-in
for a procedural hero shot when higher visual fidelity matters. It is
especially the right call in a segment that explicitly contrasts real vs.
animated content (segment 4 does: its hook line is "…including ours — is
an animation", and SVS 13326 is itself a simulation, so the line still
holds). Splice it over the hook/question frame range with
`scripts/broll.mjs`, audio stripped, and credit it as its own line —
never merged with any observational-image credit (see segment 4, which
uses SVS 13326 for the hook AND the ESO/EHT photograph in the panel, with
two separate credit lines). The procedural hero pose above stays the
default when no suitable clip exists or fidelity is not the point.

### NOT for motion moments

Closing beats, or explanatory beats that need to *demonstrate* movement,
must use the **orbit-pass** technique instead — azimuth **and** elevation
sweep (video 4's explain sweep / segment 1's rebuild), dist ≈ 85–140, so
the tilted disk visibly rotates through view. A segment that opens on the
hero pose should generally **close on an orbit pass**, not return to the
hero pose (that just repeats the opening's stillness). See segment 4:
static hero on hook/question, orbit pass on cta/cta_sub.

## Standing pipeline order

`npm run tts` → `npm run capture` → `scripts/broll.mjs` (if a cutaway) →
`scripts/sfx.mjs` (if an SFX cue) → `npm run mux` → `scripts/srt.mjs` →
`scripts/thumbnail.mjs` → write `config/<id>.description.md`.

Re-running an earlier step reverts the later in-place edits (broll/sfx) —
re-run those afterward. `broll.mjs` and `sfx.mjs` import nothing from
`capture.mjs` / `mux.mjs` and modify no `rig/` file.

Protected rig files — never edited by a segment build, mtime-checked before
and after every render: `rig/black-hole.js`, `rig/camera-rig.js`,
`rig/starfield.js`, `rig/orbit-ring.js`, `rig/captions.js`.

## Daylight scenes: the bloom pitfall (learned on the Challenger short)

Every prior segment's `scene.background`/lighting was tuned for deep space,
where most surfaces are dark and only deliberately-bright elements (disk
rim, corona) approach 1.0 luminance. The first daylight scene (blue sky,
lit white/orange geometry) reused those bloom numbers (`strength 0.5,
threshold 0.75`) and every lit near-white `MeshStandardMaterial` clamped to
pure white and bloomed into a shapeless glowing bar — not visible in any
single-frame mental read of the config, only in an actual rendered frame.
For any future daylight/bright-scene segment:
- Keep `bloom.threshold` high (~0.9+) and `strength` low (~0.25-0.3) so only
  genuinely additive/emissive elements (a flash, a glow sprite) cross it —
  see `the-real-reason-challenger-exploded.js`'s `bloom` block.
- Keep ordinary lit materials' colors and ambient/light intensity low
  enough that their rendered luminance stays under that threshold (e.g.
  `rig/breakup-sequence.js`'s materials target ~0.85 lit luminance, not
  near-white base colors).
- This is exactly why the **motion check** above should be a **frame
  content check**: sample frames and look at what's actually in them, not
  just whether the camera moved.

## Camera-tracking a moving body (new pattern)

Hand-picked fixed `look` keyframe targets work for a static or orbiting
body, but not for one with real analytic motion of its own (e.g. a falling
object on a `position + velocity*t + 0.5*gravity*t^2` arc) — a first pass
at the Challenger short's cabin-fall shot used guessed fixed `look` points
and the cabin drifted out of frame by the reveal's end, only caught by
sampling frames at several timestamps. Fix: compute the body's exact
analytic world position at each keyframe's time (duplicating the same
formula the rig module uses — see `the-real-reason-challenger-exploded.js`'s
`cabinPosAt`, which must mirror `rig/breakup-sequence.js`'s cabin math
exactly) and set `look` to that computed point, not a guess. `pos` can then
be that same point plus a growing offset for a pull-back/pull-out. Also
tune any fall/drift physics constants against the scene's actual geometry
(e.g. an "ocean plane" a fixed distance below the start) — a first pass had
the cabin's gravity constant so aggressive it fell ~3.5x past the ocean
plane's depth before the pull-out finished, so the plane never entered
frame at all.

## Generic engine hooks added by the Challenger short (reusable, not
## Challenger-specific)

- `rig.js`: `CONFIG.bodies` is now run through the same `resolve(x, B)`
  helper as `camera.keyframes`/`overlays`/`tweens`/`captions.cues` — a
  config can express a body's `start`/`end` etc. as a function of the beats
  table, not just literal numbers. Backward compatible (a plain array still
  works unchanged).
- `rig.js`: a generic `scene.blackout` tween target (0..1, lerps
  `scene.background` toward black) for a "hold on black" closing shot —
  not specific to any one video.
- `scripts/tts.mjs`: an optional per-line `vo.lines[].voiceSettings`
  override, merged over the config's base `voiceSettings`, for flattening
  delivery on one emotionally-sensitive or "quiet" line without touching
  the rest of the VO. Omitted on a line -> identical behavior to before.

## Multi-piece labels synced to VO (added on the Challenger short's v2 revision)

When several on-screen objects each need a name-label timed to when the VO
says that word (not just one caption per line), reuse `rig/captions.js`
directly rather than building a bespoke overlay: `rig.js` now supports an
optional SECOND `SR.Captions` instance via `CONFIG.labels` (own `opts`/
`cues`, positioned independently via `opts.bottom` — e.g. above the main
caption band), instantiated and updated exactly like the primary
`captions`. The protected `rig/captions.js` file itself is never touched,
just instantiated twice — reuse the *class*, not the file.

**Word-level sync is a proportional estimate, not forced alignment.** This
pipeline's TTS step measures only whole-line duration. To fire a label near
a specific word inside a line, estimate its time as
`line.start + (word.charIndex / line.text.length) * (line.end - line.start)`
(see `wordTime` in `the-real-reason-challenger-exploded.js`). This is close
enough at ElevenLabs' fairly steady speed but is an estimate — **sample
frames at the estimated cue times before shipping** (this is a multi-piece
sync, more failure-prone than a single caption; v2 verified tank/orbiter/
cabin labels against real `timing.json` this way before the full render).
Keep multiple labels' windows non-overlapping if they share one anchor
point (`SR.Captions` stacks everything on the same spot) — check the gaps
between estimated cue times, not just each cue's own duration.

## Caption/overlay scheduling: don't let two fades collide (also v2)

`rig/captions.js` itself always renders solid white at full opacity once
settled — a "low-contrast gray" caption is almost never a styling bug, it's
a **scheduling** one: two independent fades (a caption's own ~0.3s
ENTER/EXIT pop, a `scene.blackout` ramp, a `photoPanel` fade in/out, a hard
visual cut) landing on the same instant and both being mid-transition at
once. Found on the Challenger short by sampling frames at a beat boundary,
not by reading the config. Two concrete fixes worth reusing:
- If a caption/end-card is meant to land on a stable black (or any other
  tweened background), schedule the background tween to **finish before**
  that caption's cue `start`, not overlapping it.
- If a caption's cue `start` coincides with a hard cut (an overlay
  disappearing, a scene change), give the cue's `start` a small delay
  (~0.1-0.15s) past the actual beat-start time so its fade-in begins over
  an already-settled frame, not mid-cut. `end` stays at the real line end,
  so on-screen duration barely changes. Applying this uniformly to every
  caption (not just the risky ones) is cheap insurance.
