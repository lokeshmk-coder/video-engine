# Architecture

This document describes what's actually in this repo, read from the
current source — not a plan or a summary of how it was built. If something
here looks surprising, it's because the code is surprising in that way;
check the referenced file before assuming this doc is wrong.

## 1. Project overview

This is Sciensmith's programmatic video engine: a React + Remotion +
TypeScript pipeline that generates finished MP4 explainer videos from a
narration script, with zero manual keyframing.

**The core split of responsibility:**

- **Content is an LLM's job.** Someone (or something) writes the narration
  text for each scene, in order, as plain sentences.
- **Voice is ElevenLabs' job.** `scripts/generate-narration.mjs` sends that
  text to the ElevenLabs TTS API and gets back real `.mp3` files.
- **Timing is measured, never guessed — at BOTH levels.**
  (a) *Scene-to-scene* duration/timing: each generated `.mp3`'s actual
  duration is read with the `music-metadata` npm package and converted to
  frames at 30fps; that measured frame count — not an estimate — becomes
  the scene's length (and, cumulatively, every scene's `from`). This has
  always been the rule.
  (b) *Internal multi-beat timing within a single scene or component* —
  e.g. `NestingCallout`'s takeaway lines, `RuleFlow`'s rule-by-rule
  activation, `SpamSplit`'s dodge/email/model sequence, `LayerStack`'s
  layer reveals, `WhyItMattersPanels`' panel/caption reveals. **Before
  hardcoding ANY `appearAt` / `activateAt` / `drawFrom` value for an
  internal beat, run `silencedetect` (or equivalent phrase-boundary
  extraction) on that scene's actual narration `.mp3` and derive the
  value from the real spoken timestamp — never estimate or guess, even
  as a placeholder "to fix later".** If phrase-level data doesn't exist
  yet for a scene, generate it *before* building the component, not
  after. See section 5's "Guessed internal-beat timing" entry for the
  incident that made this explicit.
- **Animation is code's job, entirely.** Every component in
  `src/components/` is a plain React function driven by
  `useCurrentFrame()` and Remotion's `interpolate()`. There is no manual
  keyframing, no video-editing timeline, no drag-and-drop. A scene's visual
  timing (`appearAt`, `drawDuration`, etc.) is authored as plain numbers in
  `Timeline.ts`, scoped to whichever scene's measured duration it has to
  fit inside.

**Two videos exist right now**, both registered in `src/Root.tsx`:

- `HowElectricityFlows` — batteries, wires, current, resistance, a circuit
  that breaks. Built first; established the component library and the
  scene/Timeline pattern.
- `HowMagnetsWork` — domain alignment, field lines, repel/attract poles, an
  electromagnet. Built second, deliberately as a generalization test: it
  reuses `TitleCard`, `Label`, `Battery`, `Bulb`, and `Wire` unchanged, and
  only added three new components (`Magnet`, `FieldLines`, `ForceArrow`)
  for what the topic actually needed that electricity didn't have.

**For how much of each video's component library was actually new vs.
reused — and the checklist for when this engine is ready to attempt
8+ minute videos** — see **[GROWTH.md](./GROWTH.md)**, updated after every
new video.

## 2. Component library (`src/components/`)

Every component here imports its colors/fonts/easing curves from
`src/theme.ts` — never a hardcoded hex value or font string. All animation
runs through `useCurrentFrame()` + `interpolate()` with an explicit easing
curve from `theme.easing`: `standard` (`[0.4, 0, 0.2, 1]`) for anything that
arrives once (labels, arrows, cards, entrances), `smooth`
(`[0.25, 0.1, 0.25, 1]`) for continuous/looping motion (electron flow).

| Component | What it does | Key props |
|---|---|---|
| **Battery** | SVG battery symbol — rounded body, terminal cap, +/− markers. Scales in (0.55→1) from its center on `appearAt`. | `x, y, width?, height?, rotation?, appearAt` |
| **Wire** | A path that draws itself in via `stroke-dasharray`/`stroke-dashoffset`, normalized with SVG's `pathLength={1}` attribute — see the gotcha below on why this matters. Optionally opens a gap partway through (`breakAt`), e.g. simulating a switch. | `d, appearAt, drawDuration, breakAt?, breakDuration?, breakPosition?, breakSize?` |
| **Electron** | A glowing dot, either `mode: 'flow'` (constant-speed travel between two points, loops with a fade at each restart) or `mode: 'jiggle'` (jitters in place at a fixed point via two out-of-phase sine waves per axis, seeded per-instance so multiple electrons don't move in lockstep). Either mode can `stopAt` a frame to freeze and fade out (e.g. a broken circuit). | flow: `x1, y1, x2, y2, travelDuration, loop?`; jiggle: `x, y, jiggleRadius?, seed?`; both: `appearAt, stopAt?` |
| **Bulb** | SVG lightbulb with a zig-zag filament. Scales in unlit, transitions to a glowing lit state at `litAt` (drop-shadow filter), and can go back dark at `darkAt` — `lit = litProgress - darkProgress`, clamped at 0, so re-darkening is a fast snap-off rather than a slow fade. | `x, y, size?, appearAt?, litAt?, darkAt?` |
| **Arrow** | A straight line + arrowhead between two points, growing from its tail while fading in. | `x1, y1, x2, y2, appearAt, color?, strokeWidth?` |
| **Label** | Small pill-shaped text annotation, tinted background matching one of three accent variants. Fades + slides up on appear. | `text, x, y, variant: 'teal' \| 'orange' \| 'green', appearAt` |
| **TitleCard** | Full-screen title, fades + slides up. `variant: 'dark'` (teal background, white text, the Bricolage Grotesque wordmark font) is used only for the brand outro card; `'light'` (default) is the general title-card look. | `title, subtitle?, appearAt?, appearDuration?, variant?` |
| **Magnet** | SVG bar magnet, N (orange) / S (teal) halves split by a `clipPath`, each labeled. See the gotcha below — the N/S label text was fixed twice: once for counter-rotation (so labels stay upright regardless of the bar's `rotation`), once for vertical centering. | `x, y, width?, height?, rotation?, appearAt` |
| **FieldLines** | Multiple parallel self-drawing arcs (one `<path>` per string in `paths`), same `pathLength={1}` draw-in technique as Wire, staggered so they sweep in one after another. | `paths: string[], appearAt, drawDuration, stagger?, strokeWidth?, color?` |
| **ForceArrow** | A pair of arrows between two magnet poles — pointing apart (`mode: 'repel'`) or together (`mode: 'attract'`). Composes two `<Arrow>`s at computed endpoints rather than duplicating or extracting arrowhead geometry — see below. | `x1, y1, x2, y2, mode: 'repel' \| 'attract', appearAt, color?, strokeWidth?, gap?, armLength?` |

**Why ForceArrow composes `<Arrow>` instead of sharing/duplicating its
geometry:** the arrowhead math (angle, wing points) lives entirely inside
`Arrow.tsx`. `ForceArrow` doesn't reimplement it or extract it into a
shared helper — it just computes two `{x1,y1,x2,y2}` endpoint pairs (near
the gap center for `repel`'s tails, far out for `attract`'s tails; swapped
tip/tail depending on mode) and renders two `<Arrow>`s at those points. No
duplicated code, and any future change to how `Arrow` draws or animates
itself applies to `ForceArrow` automatically, for free.

## 3. Timeline.ts — multi-video structure

`Timeline.ts` is the single source of truth for *when* things happen, for
**every** video. It holds two independent namespaces:

```ts
export const timeline = {
  electricity: { scenes, intro, electronsStill, currentFlow, resistance, circuitLoop, outro, totalDurationInFrames },
  magnets:     { scenes, intro, domains, field, poles, realWorld, outro, totalDurationInFrames },
};
```

**Why namespaced, not flat top-level keys:** electricity and magnets both
have scenes named `"intro"` and `"outro"`. When there was only one video,
`Timeline.ts` had `intro`, `outro`, etc. as flat top-level exports. Adding
a second video with its own `intro`/`outro` scenes made that shape
impossible — hence `timeline.electricity.intro` vs `timeline.magnets.intro`
as separate objects. Any future video needs its own top-level key here
too, for the same reason.

**`buildScenes()`** is the helper that turns a raw narration manifest into
a video's `scenes` record:

```ts
function buildScenes<Id extends string>(manifest: NarrationManifest, audioDirRel: string): Record<Id, SceneDefinition>
```

For each scene in the manifest (in script order), it computes `from` as the
sum of every prior scene's `durationFrames` — i.e. cumulative offsets, so
scene N+1 starts exactly where scene N ends — and builds `audioSrc` as
`` `${audioDirRel}/${scene.id}-narration.mp3` `` for `staticFile()`. Each
video's `scenes` record is built once, at module load, from a **build-time
JSON import**:

```ts
import electricityManifest from '../public/audio/narration-manifest.json';
import magnetsManifest from '../public/audio/magnets/narration-manifest.json';
```

This is deliberate, not the obvious choice — an alternative would be
reading the manifest at runtime (e.g. Remotion's `calculateMetadata`).
Build-time import wins because Remotion's `<Sequence from durationInFrames>`
needs those numbers synchronously and identically in both Studio preview
and `remotion render`; a build-time import gives exactly one source of
truth with no async step and no risk of Studio and a render process
resolving different numbers mid-session. The tradeoff: if you re-run
`npm run narrate` and durations change, the bundle needs a fresh
build/reload to see the new numbers — Studio's own file-watcher already
triggers that automatically when a `narration-manifest.json` changes on
disk.

Beyond `scenes`, each video's namespace holds one object per scene (e.g.
`magnets.poles`), each a plain object of per-element timing — every entry
has at least `appearAt` (the *local* frame, relative to that scene's
start, matching the prop each component takes), and per-component-type
extras (`drawDuration` for wires, `litAt`/`darkAt` for bulbs, `mode` for
electrons/force arrows, etc.), typed via `WireTiming`, `BulbTiming`,
`ElectronFlowTiming` / `ElectronJiggleTiming` (unioned as `ElectronTiming`),
`MagnetTiming` (a plain alias of `ElementTiming` — Magnet's prop shape
needs nothing extra), `FieldLinesTiming`, `ForceArrowTiming`. **Geometry
(pixel positions, SVG path strings) is deliberately not here** — it lives
as module-scope constants in the scene file itself
(`HowElectricityFlows.tsx` / `HowMagnetsWork.tsx`), because it's *what/where*,
not *when*.

`Timeline.ts` also exports `getVisibility(frame, timing)` and its hook form
`useElementVisibility(timing)` — pure functions answering "is this element
visible right now, and what's its 0-1 progress." **As of this writing,
nothing outside `Timeline.ts` imports either one** — every component still
takes its own raw `appearAt` (etc.) props directly and runs its own
`interpolate()` calls. They're written and exported as the intended API
for a component to ask the Timeline directly, but no component has been
switched over to actually call them yet.

### How to add a third video

1. **Write the narration script**: `scripts/narration/{id}.mjs`, exporting
   `NARRATION_SCRIPT` — an array of `{ id, visual, text }`, one per scene,
   in play order (see `scripts/narration/magnets.mjs` for the shape).
2. **Register it** in `VIDEO_REGISTRY` inside
   `scripts/generate-narration.mjs`:
   ```js
   yourvideo: { scriptPath: join(__dirname, 'narration', 'yourvideo.mjs'), audioDirRel: 'public/audio/yourvideo' },
   ```
3. **Generate narration**: `npm run narrate -- --video=yourvideo` (needs
   `ELEVENLABS_API_KEY`). This writes
   `public/audio/yourvideo/{sceneId}-narration.mp3` for every scene plus
   `public/audio/yourvideo/narration-manifest.json`.
4. **Wire it into `Timeline.ts`**:
   - `import yourManifest from '../public/audio/yourvideo/narration-manifest.json';`
   - Add a `YourVideoSceneId` union type listing your scene ids.
   - `const yourVideoScenes = buildScenes<YourVideoSceneId>(yourManifest, 'audio/yourvideo');`
   - Define one per-scene timing object per scene (following the existing
     `electricity`/`magnets` sections as a template), then assemble them
     into `const yourvideo = { scenes: yourVideoScenes, ...perSceneObjects, totalDurationInFrames: totalDurationOf(yourVideoScenes) };`
   - Add `yourvideo` to the exported `timeline` object.
5. **Build the scene file**: `src/HowYourVideo.tsx`, following
   `HowMagnetsWork.tsx`'s structure — one `<Sequence from={scenes.X.from} durationInFrames={scenes.X.durationInFrames}>`
   per scene, each with its own `<Audio src={staticFile(scenes.X.audioSrc)} />`,
   geometry as module-scope constants, components reading their timing
   from `timeline.yourvideo.X`.
6. **Register the composition** in `src/Root.tsx`:
   ```tsx
   <Composition id="HowYourVideo" component={HowYourVideo}
     durationInFrames={timeline.yourvideo.totalDurationInFrames}
     fps={video.fps} width={video.width} height={video.height} />
   ```

## 4. Narration pipeline (`scripts/generate-narration.mjs`)

One script, shared across every video. What it does, in order:

1. Loads `.env` (a hand-rolled parser, no `dotenv` dependency — see below)
   and reads `ELEVENLABS_API_KEY`, exiting with a clear error if it's
   missing. Optional overrides: `ELEVENLABS_VOICE_ID` (default
   `Xb7hH8MSUJpSbSDYk0k2`, "Alice" — chosen because the more commonly-used
   example voice, "Rachel" (`21m00Tcm4TlvDq8ikWAM`), is a Voice Library
   voice that 402s on ElevenLabs' free plan; Alice is a premade voice that
   works on it) and `ELEVENLABS_MODEL_ID` (default `eleven_multilingual_v2`).
2. Parses `--video=<id>` (default `electricity`) and any remaining bare
   arguments as scene ids to selectively regenerate.
3. Looks up `{ scriptPath, audioDirRel }` for that video in
   `VIDEO_REGISTRY`, dynamically imports its `NARRATION_SCRIPT`.
4. For each scene: if a scene filter was given and this scene isn't in it,
   reuse its entry from the existing `narration-manifest.json` verbatim
   (no API call). Otherwise, POST the text to ElevenLabs'
   `/v1/text-to-speech/{voiceId}` endpoint, write the returned MP3 to
   `{audioDirRel}/{sceneId}-narration.mp3`, and measure its real duration
   with `music-metadata`'s `parseBuffer()`.
5. Prints a table (scene, character count, seconds, frames, running total)
   and whether the total falls inside the intended 60–90s target range.
6. Writes `{audioDirRel}/narration-manifest.json` — the file `Timeline.ts`
   imports at build time.

**The `--video=` namespacing — why it was needed:** electricity and
magnets' narration scripts both use the scene ids `"intro"` and `"outro"`.
Before `VIDEO_REGISTRY` existed, output always went to a flat
`public/audio/{sceneId}-narration.mp3`. Generating magnets' narration under
that scheme would have silently overwritten electricity's
`intro-narration.mp3` and `outro-narration.mp3` — same filenames, no
collision detection. `VIDEO_REGISTRY` gives each video its own output
directory (`electricity` kept the original flat `public/audio/` path for
backward compatibility; every video after it gets `public/audio/{id}/`),
eliminating the collision entirely rather than just detecting it.

**Where `ELEVENLABS_API_KEY` comes from:** a git-ignored `.env` file in the
project root (see `.gitignore` — `.env` is excluded, `.env.example` is the
checked-in template with a blank key), or a real shell environment
variable — `.env` is optional and simply pre-populates `process.env` for
anything not already set there. The key is never hardcoded anywhere in
this repo; the script refuses to run without it.

## 5. Known gotchas / lessons learned

These are things that actually went wrong during development, with real
symptoms — not hypothetical risks.

### aiMlDl was fully reworked from scratch (2026-08-29) — v1 archived, not deleted

AI Fundamentals video 2 (`aiMlDl`, "AI vs. Machine Learning vs. Deep
Learning") was rebuilt from zero: new locked script, new voice (Brian
instead of Daniel — now the AI Fundamentals voice going forward), and
all-new scene-local visual metaphors (`ConfusionScramble`, `RuleDial`,
`SortingGate`, `LensStack`, `NestingDolls`, `TwoBoxes`), with **no code
reused from v1**. The v1 build is archived intact at
**`src/_archive/aiMlDl-v1/`** (components + composition) and
**`public/audio/_archive/aiMlDl-v1/`** (Daniel audio + manifest);
`src/_archive` is excluded from `tsconfig.json`.

**Why it was reworked** (both problems compounding):
1. **Guessed internal-beat timing across four components** — the
   incident documented in the entry just below. Re-timed after the
   fact, but the pattern had already spread through the video.
2. **A subtitle-sync issue that was never fully root-caused.** The
   published `.srt` verified against manifest math + source-mp3
   `silencedetect` and still played back desynced; a later pass keyed
   it to `silencedetect` on the *final rendered MP4's own audio* and
   drove the residual to ~0, attributing the ~40-50ms lead to the
   Remotion audio pipeline (mp3 decode → 48k resample → mix → AAC
   encode). That was mitigation, not a confirmed cause, and the video
   never passed a clean listen-check on it.
   **Root cause found 2026-08-29** (during the v2 rework's own `.srt`
   step, which hit the same bug): mapping script clauses to
   `silencedetect` onsets *by index* assumes the narrator pauses exactly
   at the script's punctuation. Brian doesn't, so cues slip one
   speech-chunk early and cascade. Fixed by switching `.srt` generation
   to word-level forced alignment (whisper.cpp) — see section 5's
   "`.srt` generation — word-level forced alignment".

The rework does the phrase-table-first discipline (section 1, rule b)
properly from the start: Brian narration generated, `silencedetect`
phrase table built for all seven beats
(`out/aimldl-v2-phrases/TABLE.txt`), *then* components built one at a
time against real anchors.

### Guessed internal-beat timing (aiMlDl `nesting` v1, fixed — the rule this created is in section 1)

`NestingCallout`'s three takeaway lines (aiMlDl v1's `nesting` scene) were
given `appearAt` values of local `70 / 260 / 470` when the component was
built — an estimate, because the scene's phrase-level narration
timestamps hadn't been extracted yet. A real listen-through caught it:
all three lines were on screen ~10–20 seconds *ahead* of the sentences
they paraphrase (line 1 at local 70 ≈ 2.3s in, but "Every deep learning
system is machine learning" isn't spoken until ~22s in). The scene-level
timing was perfect (as always — it's manifest-derived); the *internal*
beats were guessed.

Fix: `silencedetect` on `nesting-narration.mp3` → a fileT→frame phrase
table → each line re-keyed to the frame its own sentence actually
starts (`662 / 727 / 770`, +5f so the fade begins just after the
sentence, never before). An audit then found the *same* guessed-timing
pattern, milder, in `RuleFlow` / `SpamSplit` / `LayerStack` /
`WhyItMattersPanels` — all built before their scenes' phrase tables
existed.

**Lesson (now section 1, rule b):** phrase-level narration timestamps
are a prerequisite for building any multi-beat component, not a
post-hoc polish. Extract them first; key every internal `appearAt` /
`activateAt` / `drawFrom` to a real spoken timestamp.

### Wire's `getTotalLength()` race condition (fixed — don't reintroduce it)

`Wire` and `FieldLines`' internal `FieldArc` both draw themselves in via
`stroke-dasharray`/`stroke-dashoffset`. The *original* implementation
measured each path's real on-screen length with a `useRef` + `useEffect` +
`element.getTotalLength()`, falling back to a hardcoded length of `1` if
the effect hadn't fired yet by the time a frame was captured. That fallback
is the bug: with a fallback length of `1` against a path that's actually
~1000px long, the dash pattern is wildly undersized — the wire doesn't
render as "not yet drawn," it renders as a fine dashed/dotted line instead
of a solid one, because a 1-unit-long dash barely covers any real distance
along the path.

**The fix**, now in both `Wire.tsx` and `FieldLines.tsx`: set `pathLength={1}`
as an SVG attribute on the `<path>`. This tells the browser to treat the
path's length as exactly `1` for `stroke-dasharray`/`stroke-dashoffset`
purposes, so `strokeDasharray={1}` and a `strokeDashoffset` computed
directly from a 0–1 `interpolate()` progress value work correctly with
**zero DOM measurement** — no ref, no effect, no state, and therefore no
race to have in the first place. **If you build another self-drawing SVG
path component, use `pathLength={1}`, not `getTotalLength()`.**

One consequence: `Wire`'s `breakSize` prop (how wide a gap opens) had to
change from a pixel value to a **0-1 fraction of the path's length**,
because `pathLength={1}` means there's no real measured pixel length left
to express a fixed-pixel gap against. The one caller that needs a specific
pixel-equivalent gap size computes the fraction explicitly at the call
site (`Timeline.ts`'s `electricity.circuitLoop.wireBottom`: `breakSize: 70 / 1080`,
commented with the wire's known 1080px length) rather than Wire trying to
guess it.

### ForceArrow needs real open space between magnets

`ForceArrow`'s defaults (`gap=14`, `armLength=70`) assume there's
meaningfully open space between the two magnets it's drawing between. If
the magnets are placed too close together (this actually happened: an
early version of the "poles" scene placed magnet pairs only ~20px apart),
the arrows' far endpoints land **inside the magnet bodies** instead of in
open space between them. Worse, since `ForceArrow`'s default color is
orange and a magnet's N-half is also orange, an arrow overlapping the N
half becomes visually invisible — the repel/attract arrows appeared to
vanish entirely with no error or warning, just a diagram that silently
looked wrong. Fix was geometric (space magnet pairs ~250-300px+ apart at
the gap, not just "not touching"), not a change to `ForceArrow` itself.
**If a `ForceArrow` looks like it's not rendering, check the actual gap
distance against `armLength` before suspecting the component.**

### AtomArrow: position must stay fixed, only rotation should animate — and `transform-origin` on SVG is not what you'd guess

The "domains" scene (`HowMagnetsWork.tsx`) needed 18 atom icons to read as
*the same atoms reorienting in place* (unaligned → aligned), not new atoms
appearing at new positions. The private `AtomArrow` component animates
rotation via a CSS `transform: translate(x, y) rotate(angle) scale(s)` on
an SVG `<g>`. An early version also set `transformOrigin: 'center'`
explicitly on that `<g>` — which turned out to be the bug. **SVG elements'
CSS `transform-origin` defaults to `0 0`, not `50% 50%`** the way HTML
elements' does. Explicitly forcing `'center'` on a `<g>` with no intrinsic
width/height/geometry box resolved inconsistently in Chromium (effectively
against something like the SVG viewport's center rather than the shape's
own local center), so each atom's rotation pivoted around the wrong point
— displacing it from its true `(x, y)` by an amount that grew with *that
atom's own rotation angle*. The visible symptom: partway through the
scene, atoms with different (still-unaligned) angles appeared scattered at
wrong, seemingly random positions across the whole canvas; only once every
atom's angle converged to the same aligned target (rotation → 0, where the
pivot error also happens to vanish) did they snap into their correct grid
positions — reading as atoms multiplying or teleporting rather than
reorienting.

**Fix:** removed the `transformOrigin` override entirely. SVG's actual
default (`0 0`) already matches this shape's own authored center (it's
drawn symmetric around local `(0, 0)`), so no override was needed at all.
**Lesson:** don't set an explicit `transformOrigin` on an SVG element
unless you've verified what it actually resolves against. Where an
explicit rotation pivot is genuinely needed, prefer the SVG `transform`
*attribute* form — `rotate(angle, cx, cy)`, as used in `Magnet.tsx` for its
label counter-rotation — since that form takes its pivot as an explicit
argument with no ambiguity, rather than the CSS `transform` property +
`transform-origin`.

### Smaller ones worth knowing

- **Magnet's N/S label centering** originally used a hand-tuned
  `y = height / 2 + 16` offset, eyeballed to approximate the font's
  baseline. Replaced with `dominantBaseline="central"` against
  `y = height / 2` exactly — confirmed correct by rendering a still with a
  guide line through the intended center, not assumed from reading docs.
  If you add more SVG text that needs vertical centering, use
  `dominantBaseline`, not a guessed offset.
- **`FPS = 30`** is hand-duplicated in `scripts/generate-narration.mjs`
  (as a literal constant, commented "must match `src/theme.ts`'s
  `video.fps`") rather than imported from `theme.ts` — the script is plain
  Node/`.mjs` and doesn't go through the TypeScript/bundler pipeline, so it
  can't `import` from `src/`. If `theme.ts`'s `video.fps` ever changes,
  this constant needs updating by hand too.

## 6. Per-video conventions

### Standard outro line

As of 2026-08-26, every **new** video's `outro` scene uses this line by
default:

> "That's the secret: understand it first, and it stops being boring."

This replaces the original "Understand it. Now go build one." —
**existing videos keep their original outro lines unchanged**; this only
applies going forward. Current state:

| Video | Outro line |
|---|---|
| electricity | "Now go flip a switch — you'll never look at it the same way." *(its own, pre-dates the standard line)* |
| magnets | "Understand it. Now go build one." *(the old standard — unchanged)* |
| motor | "Same current, same field, same force — just arranged in a loop. Now go build one." *(its own, pre-dates the standard line)* |
| generators | "That's the secret: understand it first, and it stops being boring." *(first video to use the new standard)* |

A future video's `outro` should use the new standard line unless there's a
specific reason to write a custom one (as electricity's and motor's own
outros already do, deliberately, from before this standard existed).

### Every video must be self-contained

**Never write narration that assumes the viewer has watched a different
video in this catalog.** Concretely: no "the same one from the motor,"
"like we saw in the last video," "as covered before," or any phrasing
that only makes sense to someone arriving from another Sciensmith video.

This was caught and fixed in `HowGeneratorsWork.tsx`'s `commutatorRole`
scene (2026-08-26): the original line, "A spinning switch called a
commutator, the same one from the motor, keeps that current flowing the
same direction...", assumed the viewer had already watched How a Simple
Electric Motor Works. Fixed to introduce the commutator entirely on its
own terms:

> "A spinning switch called a commutator flips which way the current goes
> every half-turn, so the electricity keeps flowing steady instead of
> stopping and starting."

It's completely fine — good, even — for a scene's *visuals* to reuse an
established component (this scene still literally reuses `Commutator`
and its rotation-driven crossfade technique, unchanged) or for a video's
premise to build on a prior topic (generators as "a motor in reverse" is
still the whole point of `bridge`). What's not fine is the *narration*
leaning on that prior video as something the viewer is assumed to have
already seen — every video needs to work as someone's first and only
Sciensmith video, both the copy this rule covers and the separate,
already-documented "Burned-in captions" case elsewhere in this section
(understandable with the sound off).

### Per-video voice

`scripts/generate-narration.mjs`'s `VIDEO_REGISTRY` carries a `voiceId`
per video (see that file's `VOICES` constant) rather than one global
voice — electricity/magnets/motor all use "Alice" (the original default,
unchanged); `generators` is the first video to use a different voice
("Daniel"), picked by synthesizing the same line through several
candidates and comparing (see `public/audio/voice-tests/`) before locking
one in. `ELEVENLABS_VOICE_ID` still overrides whichever voice a video's
registry entry specifies, for one-off comparisons.

**A real constraint worth knowing:** unlike this engine's rendering (which
is fully deterministic — same code and inputs always produce the same
video, byte-for-byte), ElevenLabs TTS synthesis is *not* deterministic.
Regenerating the exact same text through the exact same voice/model/
settings produces audio that's very close in length but not byte-
identical. The `Wire.tsx`/`Electron.tsx`-style "regenerate and hash-compare"
verification that works perfectly for confirming a shared *code* change
didn't alter rendering doesn't carry over to confirming a narration
*regeneration* didn't change anything — expect small duration drift
(single-digit percent, a few frames on a short line) any time a scene's
audio is regenerated, even with nothing else different.

### Scene-to-scene transitions

`HowGeneratorsWork.tsx` is the first video whose scenes crossfade into
each other (a short opacity blend at each boundary, via
`src/SceneTransition.tsx`) instead of hard-cutting. See that file's header
comment for how it does this without disturbing a scene's own internal
timing.

**This has not been retrofitted to `HowElectricityFlows`, `HowMagnetsWork`,
or `HowASimpleElectricMotorWorks` — those three still hard-cut between
scenes.** That's a known, deliberate inconsistency, not an oversight to
silently leave undocumented: `SceneTransition` was proven out on
generators first, and applying it to the other three videos (swapping
each `<Sequence from=... durationInFrames=...>` wrapper for
`<SceneTransition from=... durationInFrames=... hasPrev=... hasNext=...>`,
with no other changes needed) is a real follow-up task, not yet done.

### Burned-in captions — generators only, not a standard (reversed 2026-08-27)

Burned-in (hard) captions — text drawn directly into the frames via
`components/CaptionOverlay.tsx`, styled from `theme.ts`'s `captionStyle`
— were built for `HowGeneratorsWork.tsx` and, briefly, tried on
`AIOrigin.tsx` too, with the explicit intent of making this standard for
every future video. **That intent has been reversed.** Current, final
state:

- **`HowGeneratorsWork.tsx` is the only video with burned-in captions**,
  unchanged, not retrofitted or touched by this reversal.
- **Every other video — `HowElectricityFlows`, `HowMagnetsWork`,
  `HowASimpleElectricMotorWorks`, and `AIOrigin` onward — uses an
  uploaded `.srt` instead.** This repo has no `.srt` export pipeline and
  isn't expected to grow one for this purpose; a `.srt` is produced and
  uploaded to YouTube outside this codebase, the same way it always was
  for the first three videos. `AIOrigin.tsx` had `CaptionOverlay` removed
  (it's still available on generators; nothing about the component itself
  changed) to fall back to this same approach.
  *(Update 2026-08-29: there is now a deterministic, re-runnable `.srt`
  generator — still not part of the render, but a checked-in script. See
  "`.srt` generation — word-level forced alignment" below.)*

**Why the reversal:** burned-in captions added real, recurring
maintenance cost, not a one-time cost paid once and done — every video
that used them hit its own layout collision once new visual elements were
added around them:

- **generators**: the caption band's background defaulted to 85% opacity,
  which read fine in isolation but fully obscured the coil/electron
  animation playing underneath it during `currentAppears` — fixed by
  dropping to 50% opacity (see `theme.ts`'s `captionStyle` comment).
- **aiOrigin**: the `Timeline` graph's dip points (and their labels) at
  the original baseline landed inside the caption band's screen region —
  a second, independent collision with a second kind of new visual
  element, not a repeat of the same bug.

Two collisions from two different causes, both only surfacing once each
video's *specific* visuals were built out, is the actual pattern: burned-
in captions sit in a fixed screen region every other visual element has
to be checked against, indefinitely, for as long as a video keeps
evolving — not a cost that amortizes to zero after the first fix. Going
back to `.srt` removes that ongoing tax for every video except generators,
which absorbs it because it's already built and working.

### `.srt` generation — word-level forced alignment (standing method, 2026-08-29)

**This replaces the "map script clauses to `silencedetect` onsets by
index" approach entirely. Do not go back to it.** That approach assumed
*clause count == pause count, in order*: cue N anchors to the Nth
`silence_end`. It is wrong whenever the narrator pauses somewhere the
script's punctuation doesn't imply (mid-sentence breath) or *doesn't*
pause where it does (gliding a comma/period). One such mismatch slips
every downstream cue one speech-chunk early, and it cascades to the end
of that scene's audio. It produced a real, human-confirmed desync across
~17 of the 19 cues in aiMlDl's `ml` scene (caption 21 "but the one that
changed everything." was showing while Brian was still saying "not the
only way,"). `silencedetect` tells you *where* pauses are, not *which
words* sit on each side — so it cannot verify a clause→audio mapping.

**The method now:**

1. Extract the audio from the **final canonical render** (not source
   mp3s, not the manifest) to 16 kHz mono WAV:
   `ffmpeg -i out/<video>-full.mp4 -vn -ac 1 -ar 16000 -c:a pcm_s16le audio16k.wav`
2. Transcribe it **with word-level timestamps** using whisper.cpp:
   `tools/whisper/bin/Release/whisper-cli.exe -m tools/whisper/ggml-base.en.bin -f audio16k.wav -l en -ml 1 -sow -oj -ojf -of whisper-words`
   → `whisper-words.json`, one `{text, offsets:{from,to}}` per word.
   (`tools/whisper/` = the prebuilt `whisper-blas-bin-x64` release +
   `ggml-base.en.bin` from Hugging Face; ~170 MB, git-ignored, not a repo
   dependency. Re-download from `github.com/ggml-org/whisper.cpp/releases`
   if missing. No compiler needed — the binaries are prebuilt.)
3. The generator (`out/srt-v2/gen-srt-v3.mjs` is the reference impl)
   holds the **verbatim** cue-text list (hand-split at clause
   boundaries, asserted against `NARRATION_SCRIPT`), flattens it to
   words, and runs an **LCS alignment** of script-words against
   transcript-words. Each cue's start = the real timestamp of its first
   word (transcript match, or linear-interpolated between the nearest
   matched neighbours for the handful of ASR mishears — expect ≥98%
   direct match on clean TTS). No `silencedetect`, no onset indexes, no
   `['step', seconds]` hacks.
4. End = next cue's start; caps unchanged (≤7 s, ≥0.9 s floor, last cue
   clamped below the video's frame-count duration). A small fixed
   `LEAD` (0.10 s) shows each cue a hair before the word, clamped to not
   overlap the previous cue.
5. **Verify** by sampling ~15 cues spanning early/mid/late, cutting each
   one's exact audio window fresh from the render (`ffmpeg -ss … -t …`)
   and re-transcribing *just that window* — the words heard must be the
   cue's words. This is the same "extract the window, confirm the words
   are in it" check used for visual timing, now with ASR instead of a
   human doing every one.

The clause→onset generator (`gen-srt-v2.mjs`) and its output are kept
under `out/srt-work/` / `out/srt-v2/` for history only. `out/<video>.srt`
is always the word-aligned output.
