/**
 * Sciensmith Timeline — the single source of truth for *when* things
 * happen in a video.
 *
 * Scene start/duration come from each video's own
 * `public/audio/{video}/narration-manifest.json` (electricity's stayed at
 * the flat `public/audio/` path it started at — see
 * scripts/generate-narration.mjs's VIDEO_REGISTRY) via a build-time JSON
 * import, not hand-picked frame counts. That was a deliberate choice over
 * reading the manifest at runtime (e.g. Remotion's `calculateMetadata`):
 * Sequences need `from`/`durationInFrames` synchronously, identically, in
 * both Studio preview and render, and a build-time import gives exactly
 * that — one source of truth, no async, no risk of Studio and render
 * resolving different numbers mid-session. The tradeoff: if you re-run
 * `npm run narrate` and durations change, the bundle needs a fresh
 * build/reload to pick them up — Studio's own file-watcher already does
 * this automatically when a narration-manifest.json changes on disk.
 *
 * Everything else works the same as Day 6: per-scene, per-element timing
 * objects (when it appears, how long its local animation runs), plus
 * `getVisibility` / `useElementVisibility` as the read-side API for "am I
 * visible right now, and how far along am I."
 *
 * Five videos live here side by side — `timeline.electricity`,
 * `timeline.magnets`, `timeline.motor`, `timeline.generators`,
 * `timeline.aiOrigin` — each with its own scene ids (all five reuse
 * "intro"/"outro" as scene ids, which is exactly why they're namespaced
 * instead of flat top-level keys the way Day 6 originally had it).
 * `aiOrigin` is the first video outside the electricity/magnets/motor/
 * generators subject line — see ARCHITECTURE.md for the "AI Fundamentals"
 * subject line this starts.
 */
import { useCurrentFrame } from 'remotion';
import electricityManifest from '../public/audio/narration-manifest.json';
import magnetsManifest from '../public/audio/magnets/narration-manifest.json';
import motorManifest from '../public/audio/motor/narration-manifest.json';
import generatorsManifest from '../public/audio/generators/narration-manifest.json';
import aiOriginManifest from '../public/audio/aiOrigin/narration-manifest.json';
import aiMlDlManifest from '../public/audio/aiMlDl/narration-manifest.json';
import aiLearnManifest from '../public/audio/aiLearn/narration-manifest.json';

// ---------------------------------------------------------------------
// Scenes — built from each video's narration manifest
// ---------------------------------------------------------------------

export type ElectricitySceneId =
  | 'intro'
  | 'electronsStill'
  | 'currentFlow'
  | 'resistance'
  | 'circuitLoop'
  | 'outro';

export type MagnetsSceneId = 'intro' | 'domains' | 'field' | 'poles' | 'realWorld' | 'outro';

export type MotorSceneId = 'intro' | 'magneticField' | 'currentInCoil' | 'forceOnWire' | 'keepsSpinning' | 'outro';

export type GeneratorsSceneId =
  | 'intro'
  | 'bridge'
  | 'spinningInField'
  | 'currentAppears'
  | 'commutatorRole'
  | 'realWorld'
  | 'outro';

export type AiOriginSceneId =
  | 'intro'
  | 'turingQuestion'
  | 'dartmouth'
  | 'firstPrograms'
  | 'winterScene'
  | 'reboot'
  | 'breakthrough'
  | 'transformerBridge'
  | 'outro';

// v2 scene ids (full rework 2026-08-29 — v1's intro/aiOuter/machineLearning/
// deepLearning ids are archived with the rest of that build). One per
// narration beat in scripts/narration/aiMlDl.mjs.
export type AiMlDlSceneId =
  | 'hook'
  | 'ai'
  | 'ml'
  | 'dl'
  | 'nesting'
  | 'whyItMatters'
  | 'outro';

// AI Fundamentals video 3 — "How Does a Machine Actually 'Learn'?" One id
// per narration beat in scripts/narration/aiLearn.mjs (7 locked content
// beats + a standard `outro`).
export type AiLearnSceneId =
  | 'intro'
  | 'humanAnalogy'
  | 'dataAsExamples'
  | 'guessAndCheck'
  | 'adjustLoop'
  | 'feedbackIsTheEngine'
  | 'whyItMatters'
  | 'outro';

export type SceneDefinition = {
  /** Absolute composition frame the scene starts on. */
  from: number;
  /** How many frames the scene lasts — the real measured narration length. */
  durationInFrames: number;
  /** Path relative to public/, for staticFile(). */
  audioSrc: string;
};

type NarrationManifest = { scenes: { id: string; durationFrames: number }[] };

/** Builds a video's `scenes` record from its narration manifest — cumulative offsets, in script order. */
function buildScenes<Id extends string>(
  manifest: NarrationManifest,
  audioDirRel: string,
): Record<Id, SceneDefinition> {
  return manifest.scenes.reduce((acc, scene, i, arr) => {
    const from = arr.slice(0, i).reduce((sum, s) => sum + s.durationFrames, 0);
    acc[scene.id as Id] = {
      from,
      durationInFrames: scene.durationFrames,
      audioSrc: `${audioDirRel}/${scene.id}-narration.mp3`,
    };
    return acc;
  }, {} as Record<Id, SceneDefinition>);
}

const totalDurationOf = (scenes: Record<string, SceneDefinition>) =>
  Object.values(scenes).reduce((sum, s: SceneDefinition) => sum + s.durationInFrames, 0);

const electricityScenes = buildScenes<ElectricitySceneId>(electricityManifest, 'audio');
const magnetsScenes = buildScenes<MagnetsSceneId>(magnetsManifest, 'audio/magnets');
const motorScenes = buildScenes<MotorSceneId>(motorManifest, 'audio/motor');
const generatorsScenes = buildScenes<GeneratorsSceneId>(generatorsManifest, 'audio/generators');
const aiOriginScenes = buildScenes<AiOriginSceneId>(aiOriginManifest, 'audio/aiOrigin');
const aiMlDlScenes = buildScenes<AiMlDlSceneId>(aiMlDlManifest, 'audio/aiMlDl');
const aiLearnScenes = buildScenes<AiLearnSceneId>(aiLearnManifest, 'audio/aiLearn');

// ---------------------------------------------------------------------
// Element timing shapes
// ---------------------------------------------------------------------
// Every element records at minimum an `appearAt` — the *local* frame
// (relative to its scene's start) it begins animating in, matching what
// each component already takes as a prop. Anything a component needs
// beyond that lives alongside it here too, so all of a scene's authored
// timing sits in one place. Geometry (positions, path strings) is NOT
// timing and stays in the scene file (HowElectricityFlows.tsx /
// HowMagnetsWork.tsx).

export type ElementTiming = {
  appearAt: number;
  durationInFrames?: number;
};

export type WireTiming = {
  appearAt: number;
  drawDuration: number;
  breakAt?: number;
  breakDuration?: number;
  breakPosition?: number;
  /** 0-1 fraction of the wire's length — see Wire.tsx's WireProps for why this isn't pixels. */
  breakSize?: number;
};

export type BulbTiming = {
  appearAt: number;
  litAt?: number;
  darkAt?: number;
};

export type ElectronFlowTiming = {
  mode?: 'flow';
  appearAt: number;
  travelDuration: number;
  loop: boolean;
  stopAt?: number;
};

export type ElectronJiggleTiming = {
  mode: 'jiggle';
  appearAt: number;
  seed?: number;
};

export type ElectronTiming = ElectronFlowTiming | ElectronJiggleTiming;

/** Magnet's prop pattern is x/y/rotation/appearAt — same shape as ElementTiming. */
export type MagnetTiming = ElementTiming;

export type FieldLinesTiming = {
  appearAt: number;
  drawDuration: number;
  stagger?: number;
};

export type ForceArrowTiming = {
  appearAt: number;
  mode: 'repel' | 'attract';
};

// ---------------------------------------------------------------------
// Electricity — per-scene element timing
// ---------------------------------------------------------------------

const intro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const electronsStill = {
  // Beat 1: a lone wire, electrons jiggling — nothing else on screen yet.
  wireTop: { appearAt: 6, drawDuration: 30 } satisfies WireTiming,
  jigglingElectrons: [40, 46, 52, 58, 64, 70].map(
    (appearAt, i): ElectronJiggleTiming => ({ mode: 'jiggle', appearAt, seed: i }),
  ),

  // Beat 2 (~"connect it to a battery, and something changes"): the rest
  // of the loop completes.
  wireLeft: { appearAt: 210, drawDuration: 24 } satisfies WireTiming,
  wireRight: { appearAt: 222, drawDuration: 24 } satisfies WireTiming,
  wireBottom: { appearAt: 234, drawDuration: 26 } satisfies WireTiming,
  battery: { appearAt: 210 } satisfies ElementTiming,
  bulb: { appearAt: 236 } satisfies BulbTiming, // appears, stays unlit — not flowing yet
  labelBattery: { appearAt: 230 } satisfies ElementTiming,
};

const currentFlow = {
  // Circuit re-establishes fast (already seen last scene) rather than a
  // slow full redraw.
  wireLeft: { appearAt: 0, drawDuration: 10 } satisfies WireTiming,
  wireTop: { appearAt: 4, drawDuration: 10 } satisfies WireTiming,
  wireRight: { appearAt: 8, drawDuration: 10 } satisfies WireTiming,
  wireBottom: { appearAt: 12, drawDuration: 10 } satisfies WireTiming,
  battery: { appearAt: 0 } satisfies ElementTiming,
  bulb: { appearAt: 0 } satisfies BulbTiming, // stays unlit — resistance/heat is its own scene
  arrow: { appearAt: 40 } satisfies ElementTiming,
  labelCurrentFlow: { appearAt: 40 } satisfies ElementTiming,
  flowingElectrons: [15, 27, 39, 51, 63].map(
    (appearAt): ElectronFlowTiming => ({ mode: 'flow', appearAt, travelDuration: 80, loop: true }),
  ),
};

const resistance = {
  // Zoomed-in framing: just the bulb, large and centered — no wider circuit.
  bulb: { appearAt: 0, litAt: 90 } satisfies BulbTiming,
  labelBulbLights: { appearAt: 112 } satisfies ElementTiming,
};

const circuitLoop = {
  wireLeft: { appearAt: 0, drawDuration: 10 } satisfies WireTiming,
  wireTop: { appearAt: 4, drawDuration: 10 } satisfies WireTiming,
  wireRight: { appearAt: 8, drawDuration: 10 } satisfies WireTiming,
  // The break lands in the bottom wire, centered, ~55% through the scene.
  wireBottom: {
    appearAt: 12,
    drawDuration: 10,
    breakAt: 175,
    breakDuration: 14,
    breakPosition: 0.5,
    // This wire runs from x=420 to x=1500 (1080px). 70/1080 reproduces
    // the exact same ~70px gap Wire's old pixel-based default drew here,
    // now expressed as the fraction Wire actually needs.
    breakSize: 70 / 1080,
  } satisfies WireTiming,
  battery: { appearAt: 0 } satisfies ElementTiming,
  bulb: { appearAt: 0, litAt: 8, darkAt: 178 } satisfies BulbTiming,
  flowingElectrons: [20, 30, 40, 50, 60].map(
    (appearAt): ElectronFlowTiming => ({
      mode: 'flow',
      appearAt,
      travelDuration: 70,
      loop: true,
      stopAt: 175,
    }),
  ),
  labelBroken: { appearAt: 192 } satisfies ElementTiming,
};

const electricityOutro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const electricity = {
  scenes: electricityScenes,
  intro,
  electronsStill,
  currentFlow,
  resistance,
  circuitLoop,
  outro: electricityOutro,
  /** What the root Composition's durationInFrames should be for this video. */
  totalDurationInFrames: totalDurationOf(electricityScenes),
};

// ---------------------------------------------------------------------
// Magnets — per-scene element timing
// ---------------------------------------------------------------------

const magnetsIntro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const domains = {
  // 18 "iron atom" compass needles, staggered in, each starting at its
  // own scattered angle (see HowMagnetsWork.tsx for the actual angles —
  // that's geometry, not timing).
  atoms: Array.from({ length: 18 }, (_, i) => ({ appearAt: 10 + i * 3 }) satisfies ElementTiming),
  // The moment they all snap into alignment together.
  alignAt: 260,
  alignDuration: 40,
  labelAligned: { appearAt: 320 } satisfies ElementTiming,
};

const field = {
  magnet: { appearAt: 0 } satisfies MagnetTiming,
  fieldLines: { appearAt: 30, drawDuration: 30, stagger: 10 } satisfies FieldLinesTiming,
  labelField: { appearAt: 130 } satisfies ElementTiming,
};

const poles = {
  // One pair, one continuous animation: left magnet fixed, right magnet
  // starts N-facing-N (repel), then physically rotates 180° into
  // N-facing-S (attract) partway through the scene. The rotation itself
  // is computed with interpolate() in HowMagnetsWork.tsx (PolesScene) and
  // fed into Magnet's existing `rotation` prop — Magnet has no idea this
  // is animated.
  magnetLeft: { appearAt: 0 } satisfies MagnetTiming,
  magnetRight: { appearAt: 0 } satisfies MagnetTiming,

  // The flip: synced to the narration's pivot ("...they repel. But bring
  // a north pole close to a south pole...").
  flipAt: 170,
  flipDuration: 20,

  // Repel state — visible from the start until the flip finishes.
  repelArrow: { appearAt: 30, mode: 'repel' } satisfies ForceArrowTiming,
  labelRepel: { appearAt: 50 } satisfies ElementTiming,

  // "North Pole" callouts on both magnets' facing ends — both really are
  // North during repel (that's *why* it repels). Roughly synced to the
  // narration saying "two north poles" early in this scene. The left
  // one's polarity never changes, so its label just stays; the right
  // one's callout is the one that later swaps to "South Pole".
  labelPoleNorth: { appearAt: 70 } satisfies ElementTiming,

  // Attract state — hard-swaps in the instant the flip completes
  // (flipAt + flipDuration = 190). Its appearAt matches that exactly, so
  // it plays its own quick fade/grow-in right as the repel arrow/label
  // disappear, rather than popping in fully-formed. The right magnet's
  // pole callout ("South Pole" now) swaps on the same beat.
  attractArrow: { appearAt: 190, mode: 'attract' } satisfies ForceArrowTiming,
  labelAttract: { appearAt: 190 } satisfies ElementTiming,
};

const realWorld = {
  // A callback to the electricity video's circuit — Battery/Wire/Bulb,
  // same components, with a coiled segment in the top wire standing in
  // for a solenoid wrapped around a nail.
  wireLeft: { appearAt: 0, drawDuration: 20 } satisfies WireTiming,
  wireTop: { appearAt: 6, drawDuration: 40 } satisfies WireTiming,
  wireRight: { appearAt: 20, drawDuration: 20 } satisfies WireTiming,
  wireBottom: { appearAt: 26, drawDuration: 20 } satisfies WireTiming,
  battery: { appearAt: 0 } satisfies ElementTiming,
  bulb: { appearAt: 0, litAt: 70 } satisfies BulbTiming,
  // Staggered like a guided tour of the diagram: battery, then the coil
  // that's doing the actual electromagnet work, then the bulb once it's
  // lit, then the umbrella label last.
  labelBattery: { appearAt: 40 } satisfies ElementTiming,
  labelCoil: { appearAt: 60 } satisfies ElementTiming,
  labelBulb: { appearAt: 100 } satisfies ElementTiming,
  labelElectromagnet: { appearAt: 130 } satisfies ElementTiming,
};

const magnetsOutro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const magnets = {
  scenes: magnetsScenes,
  intro: magnetsIntro,
  domains,
  field,
  poles,
  realWorld,
  outro: magnetsOutro,
  totalDurationInFrames: totalDurationOf(magnetsScenes),
};

// ---------------------------------------------------------------------
// Motor — per-scene element timing
//
// Re-timed against the real measured narration (see
// public/audio/motor/narration-manifest.json), not the rough character-
// count placeholders HowASimpleElectricMotorWorks.tsx used before this —
// every appearAt below is chosen against each scene's real duration so
// reveals land near the narration beat they match, rather than all
// clustering early and leaving the back of the scene static.
// ---------------------------------------------------------------------

const motorIntro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const magneticField = {
  magnetLeft: { appearAt: 0 } satisfies MagnetTiming,
  magnetRight: { appearAt: 0 } satisfies MagnetTiming,
  // "...with their field looping through the gap between them" — arcs
  // start once that line is reached, not immediately with the magnets.
  fieldLines: { appearAt: 190, drawDuration: 45, stagger: 12 } satisfies FieldLinesTiming,
  // "It's waiting for current" — the label lands on that closing beat,
  // then holds through the rest of the scene.
  label: { appearAt: 320 } satisfies ElementTiming,
};

const currentInCoil = {
  battery: { appearAt: 0 } satisfies ElementTiming,
  // Both connecting wires draw in alongside the coil (same appearAt),
  // finishing at or just before it, so the full closed loop — battery,
  // lead-in, coil, return path — reads as one circuit before current
  // starts flowing at electronAppearAt.
  wireIn: { appearAt: 0, drawDuration: 20 } satisfies WireTiming,
  wireReturn: { appearAt: 0, drawDuration: 30 } satisfies WireTiming,
  coil: { appearAt: 0, drawDuration: 30 } satisfies WireTiming,
  electronAppearAt: 30,
  electronTravelDuration: 60,
  label: { appearAt: 90 } satisfies ElementTiming,
};

const forceOnWire = {
  coil: { appearAt: 0, drawDuration: 15 } satisfies WireTiming, // fast redraw — already seen
  // The two arrows no longer appear together: "On one side of the coil,
  // that push is upward" lands the near arrow; "On the opposite side...
  // it's downward" lands the far one — sequential, matching the
  // sequential narration, not simultaneous like the placeholder guess.
  arrowNear: { appearAt: 390 } satisfies ElementTiming,
  arrowFar: { appearAt: 490 } satisfies ElementTiming,
  label: { appearAt: 520 } satisfies ElementTiming,
};

const keepsSpinning = {
  magnetLeft: { appearAt: 0 } satisfies MagnetTiming,
  magnetRight: { appearAt: 0 } satisfies MagnetTiming,
  coil: { appearAt: 0, drawDuration: 15 } satisfies WireTiming,
  // Current is already flowing (one direction, steady) well before the
  // commutator starts turning — matches "push one side up and the other
  // down" describing an already-established push, not a new current.
  electronAppearAt: 20,
  electronTravelDuration: 60,
  // "...doesn't just twitch — it turns." The commutator sits at rest
  // (rotation 0, current steady) until this frame, then starts spinning —
  // a real beat, not spinning wildly from frame 0 before the setup line
  // even finishes. See HowASimpleElectricMotorWorks.tsx's KeepsSpinningScene.
  rotationStartAt: 150,
  // Frames per full 360° revolution once it does start — unchanged from
  // the value already verified visually in the Commutator.tsx review.
  rotationPeriod: 75,
  labelCommutator: { appearAt: 150 } satisfies ElementTiming,
};

const motorOutro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const motor = {
  scenes: motorScenes,
  intro: motorIntro,
  magneticField,
  currentInCoil,
  forceOnWire,
  keepsSpinning,
  outro: motorOutro,
  totalDurationInFrames: totalDurationOf(motorScenes),
};

// ---------------------------------------------------------------------
// Generators — per-scene element timing
//
// Re-timed against the real measured narration (see
// public/audio/generators/narration-manifest.json), the same discipline
// motor's timing followed: appearAt values chosen against each scene's
// real duration so reveals land near the narration beat they match.
// ---------------------------------------------------------------------

const generatorsIntro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const bridge = {
  // The motor's setup, briefly recalled — battery, connecting wires, coil,
  // force-arrow callback — then the whole group fades as one, timed to
  // "...just in the opposite order."
  battery: { appearAt: 0 } satisfies ElementTiming,
  wireIn: { appearAt: 0, drawDuration: 20 } satisfies WireTiming,
  wireReturn: { appearAt: 0, drawDuration: 30 } satisfies WireTiming,
  coil: { appearAt: 0, drawDuration: 30 } satisfies WireTiming,
  arrowNear: { appearAt: 50 } satisfies ElementTiming,
  arrowFar: { appearAt: 70 } satisfies ElementTiming,
  // Frame the whole "motor setup" group starts dissolving, and how long
  // the dissolve takes — long and gradual (most of the scene's back
  // third) rather than a quick fade-then-blank-hold, so the fade itself
  // is the thing happening through that stretch of narration, not dead air.
  groupFadeOutAt: 260,
  groupFadeOutDuration: 110,
};

const spinningInField = {
  magnetLeft: { appearAt: 0 } satisfies MagnetTiming,
  magnetRight: { appearAt: 0 } satisfies MagnetTiming,
  coil: { appearAt: 0, drawDuration: 25 } satisfies WireTiming,
  // "Now something else spins it:" — the rotation cue fades in and starts
  // turning on the same beat; nothing happens before this, no current yet.
  spinAt: 150,
  rotationPeriod: 70,
};

const currentAppears = {
  // Magnets/coil/spin continue from spinningInField — each scene resets
  // its own Sequence, so they're redrawn here too, fast ("already
  // established"), same convention as electricity's currentFlow scene
  // re-drawing its circuit quickly rather than a slow full redraw.
  magnetLeft: { appearAt: 0 } satisfies MagnetTiming,
  magnetRight: { appearAt: 0 } satisfies MagnetTiming,
  coil: { appearAt: 0, drawDuration: 15 } satisfies WireTiming,
  rotationPeriod: 70,
  // "...it pushes electrons through the wire all by itself" — the aha
  // moment. electronAppearAt also drives the camera push-in (see
  // HowGeneratorsWork.tsx's CurrentAppearsScene) — both triggered by the
  // same beat, not two separately-tuned numbers that could drift apart.
  electronAppearAt: 110,
  electronTravelDuration: 60,
  pushInDuration: 24,
};

const commutatorRole = {
  // Already spinning throughout (no rotationStartAt delay, unlike motor's
  // keepsSpinning) — this scene is revealing the mechanism behind motion
  // already established over the last two scenes, not starting it.
  magnetLeft: { appearAt: 0 } satisfies MagnetTiming,
  magnetRight: { appearAt: 0 } satisfies MagnetTiming,
  coil: { appearAt: 0, drawDuration: 15 } satisfies WireTiming,
  electronAppearAt: 15,
  electronTravelDuration: 60,
  rotationPeriod: 70,
  labelCommutator: { appearAt: 40 } satisfies ElementTiming,
};

const generatorsRealWorld = {
  // Sequenced to each example as the narration names it — bike light,
  // then hand-crank flashlight, then power plants.
  labelBikeLight: { appearAt: 45 } satisfies ElementTiming,
  labelFlashlight: { appearAt: 130 } satisfies ElementTiming,
  labelPowerPlant: { appearAt: 250 } satisfies ElementTiming,
};

const generatorsOutro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

const generators = {
  scenes: generatorsScenes,
  intro: generatorsIntro,
  bridge,
  spinningInField,
  currentAppears,
  commutatorRole,
  realWorld: generatorsRealWorld,
  outro: generatorsOutro,
  totalDurationInFrames: totalDurationOf(generatorsScenes),
};

// ---------------------------------------------------------------------
// AI Origin — per-scene element timing
//
// Real measured narration (see public/audio/aiOrigin/narration-manifest.json)
// — same discipline as every video since motor: appearAt values chosen
// against each scene's real duration, no placeholder guesses.
//
// The `components/Timeline.tsx` graph is a single persistent element
// spanning turingQuestion through transformerBridge (not re-drawn per
// scene the way Magnet/Wire are elsewhere) — so its own timing lives here
// as one `timelineGraph` object with *absolute* composition frames, not
// nested under any one scene. See AIOrigin.tsx for why it's rendered
// outside every scene's own Sequence.
// ---------------------------------------------------------------------

const aiOriginIntro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
  // "AI FUNDAMENTALS" subject tag — see ARCHITECTURE.md's per-video
  // conventions section for the aiAccent color this and every other
  // AI-content annotation in this video uses.
  subjectTag: { appearAt: 10 } satisfies ElementTiming,
};

const turingQuestion = { topicLabel: { appearAt: 40 } satisfies ElementTiming };
const dartmouth = { topicLabel: { appearAt: 40 } satisfies ElementTiming };
const firstPrograms = { topicLabel: { appearAt: 40 } satisfies ElementTiming };
const winterScene = { topicLabel: { appearAt: 40 } satisfies ElementTiming };
const reboot = { topicLabel: { appearAt: 40 } satisfies ElementTiming };
const breakthrough = { topicLabel: { appearAt: 40 } satisfies ElementTiming };
const transformerBridge = { topicLabel: { appearAt: 40 } satisfies ElementTiming };

const aiOriginOutro = {
  titleCard: { appearAt: 0 } satisfies ElementTiming,
};

// The persistent Timeline graph — absolute composition frames (this
// element is never wrapped in a per-scene Sequence, so its own
// useCurrentFrame() reads the whole composition's frame directly, same
// as CaptionOverlay's entries).
const timelineGraph = {
  // Standing rule (see components/Timeline.tsx's doc comment): every
  // point's `event` must describe something its scene's narration
  // actually says, and every year mentioned in narration but not
  // reflected here is a bug. `reboot` deliberately has NO point — its
  // narration never states a year. `winterScene` has two points, not one
  // — its narration states two distinct years (1974, 1987), previously
  // shown on the graph as "1974"/"1980s" when neither was actually
  // spoken; both the narration and these points were fixed together.
  //
  // `drawFrom` (added 2026-08-27, fixing a real sync bug — see
  // components/Timeline.tsx's doc comment for the full story): each
  // segment starts drawing exactly at its own scene's `from`, EXCEPT
  // "Second AI Winter" — 1974 and 1987 both land in winterScene, so its
  // segment starts at 1974's own `appearAt` (where the line already is)
  // rather than winterScene.from again (which would overlap the 1974
  // segment still drawing). `breakthrough`'s segment starting at
  // breakthrough.from — not at 1987's appearAt, much earlier in
  // winterScene — is exactly what makes the line hold flat through the
  // entire `reboot` scene between them, instead of visually creeping
  // ahead of the story reboot's narration is still telling.
  points: [
    { year: '1950', event: 'Turing Test', offset: 0, drawFrom: 241, appearAt: 301 }, // turingQuestion.from -> +60
    { year: '1956', event: '"AI" Named', offset: -40, drawFrom: 888, appearAt: 928 }, // dartmouth.from -> +40
    { year: '1956', event: 'First AI Program', offset: -60, drawFrom: 1295, appearAt: 1345 }, // firstPrograms.from -> +50 — same year as dartmouth, a distinct later point in sequence (Timeline spaces by array order, not a true chronological x-axis)
    { year: '1974', event: 'First AI Winter', offset: 90, drawFrom: 1752, appearAt: 2070 }, // winterScene.from -> timed to "first from 1974 to 1980"
    { year: '1987', event: 'Second AI Winter', offset: 110, drawFrom: 2070, appearAt: 2160 }, // chains from 1974's own appearAt (see note above), not winterScene.from again -> timed to "again starting in 1987"
    // 2012 -> 2017 must read as continued acceleration, not decline — the
    // narration frames both as consecutive breakthroughs. 2017's offset
    // is more negative than 2012's (further rise), not less — a smaller
    // rise here would put 2017 lower than 2012 on the graph, visually
    // implying a setback the narration never states. Fixed 2026-08-27.
    { year: '2012', event: 'Deep Learning Breakthrough', offset: -130, drawFrom: 2893, appearAt: 2933 }, // breakthrough.from -> +40 — NOT 1987's appearAt; see reboot note above
    { year: '2017', event: 'Transformers Arrive', offset: -150, drawFrom: 3318, appearAt: 3358 }, // transformerBridge.from -> +40
  ],
};

const aiOrigin = {
  scenes: aiOriginScenes,
  intro: aiOriginIntro,
  turingQuestion,
  dartmouth,
  firstPrograms,
  winterScene,
  reboot,
  breakthrough,
  transformerBridge,
  outro: aiOriginOutro,
  timelineGraph,
  totalDurationInFrames: totalDurationOf(aiOriginScenes),
};

// ---------------------------------------------------------------------
// AI vs. Machine Learning vs. Deep Learning (aiMlDl) — v2 full rework
// (2026-08-29). v1's per-scene timing (ConceptNest rings, RuleFlow /
// SpamSplit / LayerStack / WhyItMattersPanels beats) is archived at
// src/_archive/aiMlDl-v1/ — it was reworked because those internal beats
// were guessed before the phrase-level narration table existed (see
// ARCHITECTURE.md section 5).
//
// v2 deliberately does NOT carry per-scene element timing here. Each of
// the six scene-local components (ConfusionScramble / RuleDial /
// SortingGate / LensStack / NestingDolls / TwoBoxes, in src/aiMlDl/) is
// fully self-contained: its internal appearAt / openAt / activateAt /
// drawFrom values live in its own exported `DEFAULT_*` constant, every
// one derived from and approved against the real Brian phrase table
// (out/aimldl-v2-phrases/TABLE.txt). src/AIvsMLvsDL.tsx spreads those
// constants unchanged and supplies only each component's on-screen
// anchor (geometry). So this namespace carries just the manifest-derived
// scene offsets + total, same as it needs for Root.tsx.
// ---------------------------------------------------------------------

const aiMlDl = {
  scenes: aiMlDlScenes,
  totalDurationInFrames: totalDurationOf(aiMlDlScenes),
};

// ---------------------------------------------------------------------
// AI Fundamentals video 3 (aiLearn) — "How Does a Machine Actually
// 'Learn'?". Same shape as aiMlDl v2: this namespace carries only the
// manifest-derived scene offsets + total. Every scene-local component
// (BikePhoto / ExampleGrid / GuessCard / AdjustLoop / FeedbackRing /
// GoodBadPanel, in src/aiLearn/) is self-contained — its internal
// appearAt / at / *At values live in its own exported DEFAULT_* constant,
// each keyed to a real spoken-word frame from
// out/ailearn-phrases/WORDS.txt (silencedetect found no in-scene pauses
// for calm-voiced Josh, so word-level whisper alignment — the other
// method ARCHITECTURE.md §5 blesses — was used for the phrase table).
// src/AILearn.tsx spreads those constants and supplies only geometry.
// ---------------------------------------------------------------------

const aiLearn = {
  scenes: aiLearnScenes,
  totalDurationInFrames: totalDurationOf(aiLearnScenes),
};

// ---------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------

export const timeline = {
  electricity,
  magnets,
  motor,
  generators,
  aiOrigin,
  aiMlDl,
  aiLearn,
};

// ---------------------------------------------------------------------
// Read side: "am I visible, and what's my local progress?"
// ---------------------------------------------------------------------

export type VisibilityResult = {
  isVisible: boolean;
  /** Frames elapsed since appearAt (negative before it appears). */
  elapsed: number;
  /** 0-1 progress through durationInFrames, clamped — undefined if unbounded. */
  progress: number | undefined;
};

export const getVisibility = (frame: number, timing: ElementTiming): VisibilityResult => {
  const elapsed = frame - timing.appearAt;
  const isVisible =
    timing.durationInFrames === undefined
      ? elapsed >= 0
      : elapsed >= 0 && elapsed < timing.durationInFrames;
  const progress =
    timing.durationInFrames === undefined
      ? undefined
      : Math.min(Math.max(elapsed / timing.durationInFrames, 0), 1);
  return { isVisible, elapsed, progress };
};

/**
 * The hook version of `getVisibility` — reads the current frame itself,
 * so a component (or a scene composing them) can just ask "am I visible
 * right now?" instead of wiring frame math through props by hand.
 */
export const useElementVisibility = (timing: ElementTiming): VisibilityResult => {
  const frame = useCurrentFrame();
  return getVisibility(frame, timing);
};
