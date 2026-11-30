import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Arrow } from './components/Arrow';
import { Battery } from './components/Battery';
import { BikeLightIcon } from './components/BikeLightIcon';
import { CaptionOverlay } from './components/CaptionOverlay';
import { Commutator } from './components/Commutator';
import { Electron } from './components/Electron';
import { HandCrankFlashlightIcon } from './components/HandCrankFlashlightIcon';
import { Label } from './components/Label';
import { Magnet } from './components/Magnet';
import { PowerPlantIcon } from './components/PowerPlantIcon';
import { TitleCard } from './components/TitleCard';
import { Wire } from './components/Wire';
import { SceneTransition } from './SceneTransition';
import { timeline, type GeneratorsSceneId } from './Timeline';
import { colors } from './theme';

/**
 * "How Generators Work" — fourth video, the direct companion to How a
 * Simple Electric Motor Works: same component vocabulary (Magnet, Wire,
 * Electron, Commutator), zero new components — the motor's library
 * already covered everything this topic needed. See GROWTH.md.
 *
 * Two things are new here, both composition-level techniques rather than
 * new visual primitives:
 *   - Scene-to-scene crossfades (SceneTransition.tsx) instead of hard
 *     cuts — see that file's header for how it preserves each scene's
 *     internal timing unchanged.
 *   - A brief camera "push-in" (scale) in currentAppears, marking the
 *     scene's pivotal beat — see CurrentAppearsScene.
 */

// -----------------------------------------------------------------------
// Geometry — where things are. Local to this file, same convention every
// other scene file follows (HowASimpleElectricMotorWorks.tsx's own
// version of this same coil/magnet layout is NOT imported — geometry
// stays per-file, same reasoning as coiledWireD being redefined below
// rather than shared).
// -----------------------------------------------------------------------
const FIELD_MAGNET_LEFT = { x: 620, y: 540, rotation: 180 }; // N faces right, into the gap
const FIELD_MAGNET_RIGHT = { x: 1300, y: 540, rotation: 180 }; // S faces left, into the gap
const MAGNET_HALF_WIDTH = 140; // default Magnet width (280) / 2
const BATTERY_HALF_WIDTH = 117; // default Battery total rendered width (220 + ~13 terminal cap) / 2

const COIL_Y = FIELD_MAGNET_LEFT.y;
const COIL = { left: FIELD_MAGNET_LEFT.x + MAGNET_HALF_WIDTH, right: FIELD_MAGNET_RIGHT.x - MAGNET_HALF_WIDTH, coilStart: 800, coilEnd: 1120 };

/**
 * coiledWireD pattern — same helper as HowMagnetsWork.tsx's realWorld
 * scene and HowASimpleElectricMotorWorks.tsx's coil, redefined here per
 * the established convention: this is a scene-local *pattern* (like
 * AtomArrow), not a shared component, so each file that needs it keeps
 * its own copy.
 */
function coiledWireD(x1: number, y: number, x2: number, coilStartX: number, coilEndX: number, loops: number, loopHeight: number) {
  const loopWidth = (coilEndX - coilStartX) / loops;
  let d = `M ${x1} ${y} L ${coilStartX} ${y}`;
  for (let i = 0; i < loops; i++) {
    const xEnd = coilStartX + loopWidth * (i + 1);
    d += ` A ${loopWidth / 2} ${loopHeight / 2} 0 1 1 ${xEnd} ${y}`;
  }
  d += ` L ${x2} ${y}`;
  return d;
}

const COIL_PATH = coiledWireD(COIL.left, COIL_Y, COIL.right, COIL.coilStart, COIL.coilEnd, 4, 80);
const COIL_ELECTRON_PATH = { x1: COIL.coilStart, y1: COIL_Y, x2: COIL.coilEnd, y2: COIL_Y };

// Same position convention as motor's Commutator — below the coil — used
// here for the rotation cue too (spinningInField/currentAppears), so the
// real Commutator can later appear in the exact same spot with no visual
// jump when it's introduced in commutatorRole.
const ROTATION_ANCHOR_POS = { x: (COIL.left + COIL.right) / 2, y: 820 };
const LABEL_COMMUTATOR_POS = { x: ROTATION_ANCHOR_POS.x, y: 960 };

// bridge — the motor's setup, recalled and centered as a group (same
// "shift the whole cluster to center" technique used to fix motor's
// currentInCoil layout), then faded away as one unit.
const BRIDGE_BOUNDS = { left: 300 - BATTERY_HALF_WIDTH, right: COIL.right };
const BRIDGE_SHIFT_X = 960 - (BRIDGE_BOUNDS.left + BRIDGE_BOUNDS.right) / 2;
const BRIDGE_BATTERY_POS = { x: 300 + BRIDGE_SHIFT_X, y: COIL_Y };
const BRIDGE_BATTERY_TERMINAL = { right: BRIDGE_BATTERY_POS.x + BATTERY_HALF_WIDTH, left: BRIDGE_BATTERY_POS.x - BATTERY_HALF_WIDTH };
const BRIDGE_COIL = {
  left: COIL.left + BRIDGE_SHIFT_X,
  right: COIL.right + BRIDGE_SHIFT_X,
  coilStart: COIL.coilStart + BRIDGE_SHIFT_X,
  coilEnd: COIL.coilEnd + BRIDGE_SHIFT_X,
};
const BRIDGE_COIL_PATH = coiledWireD(BRIDGE_COIL.left, COIL_Y, BRIDGE_COIL.right, BRIDGE_COIL.coilStart, BRIDGE_COIL.coilEnd, 4, 80);
const BRIDGE_CIRCUIT_RETURN_Y = 780;
const BRIDGE_WIRES = {
  leadIn: `M ${BRIDGE_BATTERY_TERMINAL.right} ${COIL_Y} L ${BRIDGE_COIL.left} ${COIL_Y}`,
  return: `M ${BRIDGE_COIL.right} ${COIL_Y} L ${BRIDGE_COIL.right} ${BRIDGE_CIRCUIT_RETURN_Y} L ${BRIDGE_BATTERY_TERMINAL.left} ${BRIDGE_CIRCUIT_RETURN_Y} L ${BRIDGE_BATTERY_TERMINAL.left} ${COIL_Y}`,
};
// A callback to the motor's forceOnWire scene — same relative offsets.
const BRIDGE_ARROW_NEAR = { x1: BRIDGE_COIL.coilStart, y1: COIL_Y - 20, x2: BRIDGE_COIL.coilStart, y2: COIL_Y - 110 };
const BRIDGE_ARROW_FAR = { x1: BRIDGE_COIL.coilEnd, y1: COIL_Y + 20, x2: BRIDGE_COIL.coilEnd, y2: COIL_Y + 110 };

// realWorld — three labels, each with a small icon above it (icon +
// word together, not replacing the label — see the scene's own comment
// below). Each icon's accent color matches its label's variant, pairing
// them visually.
const REAL_WORLD_LABELS = [
  { text: 'Bike Light', x: 480, variant: 'teal' as const },
  { text: 'Hand-Crank Flashlight', x: 960, variant: 'orange' as const },
  { text: 'Power Plant', x: 1440, variant: 'green' as const },
];
const REAL_WORLD_ICON_Y = 400; // above the labels' y=540, clear of the pill's own bounds

const ROTATION_CUE_RADIUS = 60;

/**
 * A simple spinning needle — line + arrowhead, the same visual idea as
 * AtomArrow (HowMagnetsWork.tsx) but simpler, since this only needs to
 * read as "something is turning this," not represent a specific object.
 * Rotation uses the SVG `transform` *attribute* form (rotate(angle cx cy)),
 * the same safe technique Magnet/Commutator/AtomArrow all use — no
 * transform-origin ambiguity on an element with no intrinsic geometry box.
 * Purely presentational, like Commutator: no appearAt of its own: the
 * scene wraps it in an external opacity fade, same technique used for
 * Electron color sets in the motor video.
 */
const RotationCue: React.FC<{ x: number; y: number; rotation: number }> = ({ x, y, rotation }) => {
  const size = ROTATION_CUE_RADIUS * 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: 'absolute', left: x - ROTATION_CUE_RADIUS, top: y - ROTATION_CUE_RADIUS, overflow: 'visible' }}
    >
      <g transform={`rotate(${rotation} ${ROTATION_CUE_RADIUS} ${ROTATION_CUE_RADIUS})`}>
        <line
          x1={ROTATION_CUE_RADIUS - ROTATION_CUE_RADIUS * 0.7}
          y1={ROTATION_CUE_RADIUS}
          x2={ROTATION_CUE_RADIUS + ROTATION_CUE_RADIUS * 0.7}
          y2={ROTATION_CUE_RADIUS}
          stroke={colors.inkSoft}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <polygon
          points={`${ROTATION_CUE_RADIUS + ROTATION_CUE_RADIUS * 0.7},${ROTATION_CUE_RADIUS} ${ROTATION_CUE_RADIUS + ROTATION_CUE_RADIUS * 0.3},${ROTATION_CUE_RADIUS - 14} ${ROTATION_CUE_RADIUS + ROTATION_CUE_RADIUS * 0.3},${ROTATION_CUE_RADIUS + 14}`}
          fill={colors.orange}
        />
        <circle cx={ROTATION_CUE_RADIUS} cy={ROTATION_CUE_RADIUS} r={7} fill={colors.ink} />
      </g>
    </svg>
  );
};

// -----------------------------------------------------------------------
// Per-scene components — the ones that need their own useCurrentFrame(),
// same reason HowMagnetsWork.tsx's PolesScene / HowASimpleElectricMotorWorks.tsx's
// KeepsSpinningScene do.
// -----------------------------------------------------------------------

const BridgeScene: React.FC<{
  wireInAppearAt: number;
  wireInDrawDuration: number;
  wireReturnAppearAt: number;
  wireReturnDrawDuration: number;
  coilAppearAt: number;
  coilDrawDuration: number;
  arrowNearAppearAt: number;
  arrowFarAppearAt: number;
  groupFadeOutAt: number;
  groupFadeOutDuration: number;
}> = ({
  wireInAppearAt,
  wireInDrawDuration,
  wireReturnAppearAt,
  wireReturnDrawDuration,
  coilAppearAt,
  coilDrawDuration,
  arrowNearAppearAt,
  arrowFarAppearAt,
  groupFadeOutAt,
  groupFadeOutDuration,
}) => {
  const frame = useCurrentFrame();
  // The whole "motor setup" recalled here fades as one group — a single
  // opacity ramp, not per-element — matching "have it fade" as one idea,
  // timed to the narration's pivot to "opposite order."
  const groupOpacity = interpolate(frame, [groupFadeOutAt, groupFadeOutAt + groupFadeOutDuration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: groupOpacity }}>
      <Wire d={BRIDGE_WIRES.leadIn} appearAt={wireInAppearAt} drawDuration={wireInDrawDuration} />
      <Wire d={BRIDGE_WIRES.return} appearAt={wireReturnAppearAt} drawDuration={wireReturnDrawDuration} />
      <Battery x={BRIDGE_BATTERY_POS.x} y={BRIDGE_BATTERY_POS.y} appearAt={0} />
      <Wire d={BRIDGE_COIL_PATH} appearAt={coilAppearAt} drawDuration={coilDrawDuration} />
      <Arrow {...BRIDGE_ARROW_NEAR} appearAt={arrowNearAppearAt} color={colors.orange} />
      <Arrow {...BRIDGE_ARROW_FAR} appearAt={arrowFarAppearAt} color={colors.orange} />
    </AbsoluteFill>
  );
};

const SpinningInFieldScene: React.FC<{ coilAppearAt: number; coilDrawDuration: number; spinAt: number; rotationPeriod: number }> = ({
  coilAppearAt,
  coilDrawDuration,
  spinAt,
  rotationPeriod,
}) => {
  const frame = useCurrentFrame();
  const spinElapsed = Math.max(0, frame - spinAt);
  const rotation = interpolate(spinElapsed % rotationPeriod, [0, rotationPeriod], [0, 360]);
  const cueOpacity = interpolate(frame, [spinAt, spinAt + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      <Magnet {...FIELD_MAGNET_LEFT} appearAt={0} />
      <Magnet {...FIELD_MAGNET_RIGHT} appearAt={0} />
      <Wire d={COIL_PATH} appearAt={coilAppearAt} drawDuration={coilDrawDuration} />
      <div style={{ position: 'absolute', inset: 0, opacity: cueOpacity }}>
        <RotationCue x={ROTATION_ANCHOR_POS.x} y={ROTATION_ANCHOR_POS.y} rotation={rotation} />
      </div>
    </AbsoluteFill>
  );
};

const CurrentAppearsScene: React.FC<{
  coilAppearAt: number;
  coilDrawDuration: number;
  rotationPeriod: number;
  electronAppearAt: number;
  electronTravelDuration: number;
  pushInDuration: number;
}> = ({ coilAppearAt, coilDrawDuration, rotationPeriod, electronAppearAt, electronTravelDuration, pushInDuration }) => {
  const frame = useCurrentFrame();
  // Already spinning from frame 0 — continuing from spinningInField, not
  // starting here (that scene's own beat already established motion).
  const rotation = interpolate(frame % rotationPeriod, [0, rotationPeriod], [0, 360]);

  // The camera "push-in": a deliberately unmistakable scale-up around the
  // canvas center (25%, not a subtle nudge — this is THE pivotal beat in
  // the video, meant to read as clearly distinct from every surrounding
  // scene at a glance, not something a viewer has to look closely to
  // notice), triggered by the exact same beat the electrons appear on —
  // not a separately-tuned number that could drift out of sync with it.
  // Holds at the pushed-in scale afterward rather than reverting, marking
  // this as the scene's new, elevated state, not a momentary flourish.
  const scale = interpolate(frame, [electronAppearAt, electronAppearAt + pushInDuration], [1, 1.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const electronAppearAts = [0, 15, 30, 45].map((offset) => electronAppearAt + offset);

  return (
    <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
      <Magnet {...FIELD_MAGNET_LEFT} appearAt={0} />
      <Magnet {...FIELD_MAGNET_RIGHT} appearAt={0} />
      <Wire d={COIL_PATH} appearAt={coilAppearAt} drawDuration={coilDrawDuration} />
      <RotationCue x={ROTATION_ANCHOR_POS.x} y={ROTATION_ANCHOR_POS.y} rotation={rotation} />
      {electronAppearAts.map((appearAt, i) => (
        <Electron
          key={i}
          x1={COIL_ELECTRON_PATH.x1}
          y1={COIL_ELECTRON_PATH.y1}
          x2={COIL_ELECTRON_PATH.x2}
          y2={COIL_ELECTRON_PATH.y2}
          appearAt={appearAt}
          travelDuration={electronTravelDuration}
          loop
        />
      ))}
    </AbsoluteFill>
  );
};

const CommutatorRoleScene: React.FC<{
  coilAppearAt: number;
  coilDrawDuration: number;
  electronAppearAt: number;
  electronTravelDuration: number;
  rotationPeriod: number;
  labelAppearAt: number;
}> = ({ coilAppearAt, coilDrawDuration, electronAppearAt, electronTravelDuration, rotationPeriod, labelAppearAt }) => {
  const frame = useCurrentFrame();
  // Same rotation-driven color-swap technique as motor's KeepsSpinningScene,
  // reused exactly (see that file) — no rotationStartAt delay here, since
  // this scene reveals the mechanism behind motion already established,
  // not the start of it.
  const rotation = interpolate(frame % rotationPeriod, [0, rotationPeriod], [0, 360]);
  const phase = Math.cos((rotation * Math.PI) / 180);
  const CROSSFADE_WINDOW = 0.15;
  const orangePhaseOpacity = interpolate(phase, [-CROSSFADE_WINDOW, CROSSFADE_WINDOW], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tealPhaseOpacity = 1 - orangePhaseOpacity;
  const electronAppearAts = [0, 15, 30, 45].map((offset) => electronAppearAt + offset);

  return (
    <AbsoluteFill>
      <Magnet {...FIELD_MAGNET_LEFT} appearAt={0} />
      <Magnet {...FIELD_MAGNET_RIGHT} appearAt={0} />
      <Wire d={COIL_PATH} appearAt={coilAppearAt} drawDuration={coilDrawDuration} />

      <div style={{ position: 'absolute', inset: 0, opacity: orangePhaseOpacity, pointerEvents: 'none' }}>
        {electronAppearAts.map((appearAt, i) => (
          <Electron
            key={i}
            x1={COIL_ELECTRON_PATH.x1}
            y1={COIL_ELECTRON_PATH.y1}
            x2={COIL_ELECTRON_PATH.x2}
            y2={COIL_ELECTRON_PATH.y2}
            appearAt={appearAt}
            travelDuration={electronTravelDuration}
            loop
            color={colors.orange}
          />
        ))}
      </div>
      <div style={{ position: 'absolute', inset: 0, opacity: tealPhaseOpacity, pointerEvents: 'none' }}>
        {electronAppearAts.map((appearAt, i) => (
          <Electron
            key={i}
            x1={COIL_ELECTRON_PATH.x2}
            y1={COIL_ELECTRON_PATH.y2}
            x2={COIL_ELECTRON_PATH.x1}
            y2={COIL_ELECTRON_PATH.y1}
            appearAt={appearAt}
            travelDuration={electronTravelDuration}
            loop
            color={colors.teal}
          />
        ))}
      </div>

      <Commutator x={ROTATION_ANCHOR_POS.x} y={ROTATION_ANCHOR_POS.y} rotation={rotation} />
      <Label text="Commutator" x={LABEL_COMMUTATOR_POS.x} y={LABEL_COMMUTATOR_POS.y} variant="teal" appearAt={labelAppearAt} />
    </AbsoluteFill>
  );
};

/**
 * Caption text, one line per scene — copied verbatim from
 * scripts/narration/generators.mjs's NARRATION_SCRIPT, the real source of
 * truth for what's spoken. Not imported directly: that's a plain Node
 * .mjs outside the TypeScript/bundler pipeline (tsconfig.json has
 * allowJs: false and only includes src/) — the same script/src boundary
 * ARCHITECTURE.md's FPS=30 gotcha already documents, just crossed in the
 * other direction here. If generators.mjs's text ever changes, this
 * needs updating by hand too.
 */
const CAPTION_TEXT: Record<GeneratorsSceneId, string> = {
  intro: "You already know a motor uses electricity to make something spin. But what if we flipped that around? Can spinning something make electricity?",
  bridge: 'Inside a motor, current flowing through a coil made it spin. A generator uses the exact same parts, just in the opposite order. Spin the coil first, and something new happens.',
  spinningInField: 'Picture that same coil, sitting between two magnets. Now something else spins it: a hand crank, a bike wheel, even wind or falling water.',
  currentAppears: "As the coil spins through the magnet's field, it pushes electrons through the wire all by itself. No battery needed. That's electricity, made just from motion.",
  commutatorRole: 'A spinning switch called a commutator flips which way the current goes every half-turn, so the electricity keeps flowing steady instead of stopping and starting.',
  realWorld: "This is exactly how a bike light turns on when you pedal. It's how a hand-crank flashlight works with no batteries. And it's how huge power plants make the electricity in your home, using steam or water to spin something enormous.",
  outro: "That's the secret: understand it first, and it stops being boring.",
};

export const HowGeneratorsWork: React.FC = () => {
  const { scenes, intro, bridge, spinningInField, currentAppears, commutatorRole, realWorld, outro } = timeline.generators;

  // One caption per scene, timed to that scene's own real (audio-measured)
  // from/durationInFrames — the exact same numbers its <Sequence>/<Audio>
  // use, so captions can never drift out of sync with narration.
  const captions = (Object.keys(CAPTION_TEXT) as GeneratorsSceneId[]).map((id) => ({
    from: scenes[id].from,
    durationInFrames: scenes[id].durationInFrames,
    text: CAPTION_TEXT[id],
  }));

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* Scene 1: intro */}
      <SceneTransition from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames} hasPrev={false} hasNext>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard title="How Generators Work" appearAt={intro.titleCard.appearAt} />
      </SceneTransition>

      {/* Scene 2: bridge — the motor's setup recalled, then faded */}
      <SceneTransition from={scenes.bridge.from} durationInFrames={scenes.bridge.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.bridge.audioSrc)} />
        <BridgeScene
          wireInAppearAt={bridge.wireIn.appearAt}
          wireInDrawDuration={bridge.wireIn.drawDuration}
          wireReturnAppearAt={bridge.wireReturn.appearAt}
          wireReturnDrawDuration={bridge.wireReturn.drawDuration}
          coilAppearAt={bridge.coil.appearAt}
          coilDrawDuration={bridge.coil.drawDuration}
          arrowNearAppearAt={bridge.arrowNear.appearAt}
          arrowFarAppearAt={bridge.arrowFar.appearAt}
          groupFadeOutAt={bridge.groupFadeOutAt}
          groupFadeOutDuration={bridge.groupFadeOutDuration}
        />
      </SceneTransition>

      {/* Scene 3: spinningInField — the coil between the magnets, now spun externally, no battery */}
      <SceneTransition from={scenes.spinningInField.from} durationInFrames={scenes.spinningInField.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.spinningInField.audioSrc)} />
        <SpinningInFieldScene
          coilAppearAt={spinningInField.coil.appearAt}
          coilDrawDuration={spinningInField.coil.drawDuration}
          spinAt={spinningInField.spinAt}
          rotationPeriod={spinningInField.rotationPeriod}
        />
      </SceneTransition>

      {/* Scene 4: currentAppears — electrons fade in as the coil spins; camera push-in marks the beat */}
      <SceneTransition from={scenes.currentAppears.from} durationInFrames={scenes.currentAppears.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.currentAppears.audioSrc)} />
        <CurrentAppearsScene
          coilAppearAt={currentAppears.coil.appearAt}
          coilDrawDuration={currentAppears.coil.drawDuration}
          rotationPeriod={currentAppears.rotationPeriod}
          electronAppearAt={currentAppears.electronAppearAt}
          electronTravelDuration={currentAppears.electronTravelDuration}
          pushInDuration={currentAppears.pushInDuration}
        />
      </SceneTransition>

      {/* Scene 5: commutatorRole — Commutator reused exactly as motor's, same crossfade logic */}
      <SceneTransition from={scenes.commutatorRole.from} durationInFrames={scenes.commutatorRole.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.commutatorRole.audioSrc)} />
        <CommutatorRoleScene
          coilAppearAt={commutatorRole.coil.appearAt}
          coilDrawDuration={commutatorRole.coil.drawDuration}
          electronAppearAt={commutatorRole.electronAppearAt}
          electronTravelDuration={commutatorRole.electronTravelDuration}
          rotationPeriod={commutatorRole.rotationPeriod}
          labelAppearAt={commutatorRole.labelCommutator.appearAt}
        />
      </SceneTransition>

      {/* Scene 6: realWorld — three small icons, each paired with its existing label, still deliberately minimal */}
      <SceneTransition from={scenes.realWorld.from} durationInFrames={scenes.realWorld.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.realWorld.audioSrc)} />
        <AbsoluteFill>
          <BikeLightIcon x={REAL_WORLD_LABELS[0].x} y={REAL_WORLD_ICON_Y} appearAt={realWorld.labelBikeLight.appearAt} />
          <Label
            text={REAL_WORLD_LABELS[0].text}
            x={REAL_WORLD_LABELS[0].x}
            y={540}
            variant={REAL_WORLD_LABELS[0].variant}
            appearAt={realWorld.labelBikeLight.appearAt}
          />
          <HandCrankFlashlightIcon x={REAL_WORLD_LABELS[1].x} y={REAL_WORLD_ICON_Y} appearAt={realWorld.labelFlashlight.appearAt} />
          <Label
            text={REAL_WORLD_LABELS[1].text}
            x={REAL_WORLD_LABELS[1].x}
            y={540}
            variant={REAL_WORLD_LABELS[1].variant}
            appearAt={realWorld.labelFlashlight.appearAt}
          />
          <PowerPlantIcon x={REAL_WORLD_LABELS[2].x} y={REAL_WORLD_ICON_Y} appearAt={realWorld.labelPowerPlant.appearAt} />
          <Label
            text={REAL_WORLD_LABELS[2].text}
            x={REAL_WORLD_LABELS[2].x}
            y={540}
            variant={REAL_WORLD_LABELS[2].variant}
            appearAt={realWorld.labelPowerPlant.appearAt}
          />
        </AbsoluteFill>
      </SceneTransition>

      {/* Scene 7: outro */}
      <SceneTransition from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames} hasPrev hasNext={false}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        {/*
          subtitle is "Learn it. Build it. Prove it." — same fixed
          on-screen brand tagline electricity/magnets/motor all use,
          independent of whatever each video's outro actually says out
          loud (their narration lines differ; the on-screen line hasn't).
          The new standard closer line lives in the *narration* (see
          scripts/narration/generators.mjs's outro text), not here.
        */}
        <TitleCard title="Sciensmith" subtitle="Learn it. Build it. Prove it." variant="dark" appearAt={outro.titleCard.appearAt} />
      </SceneTransition>

      {/*
        Burned-in captions — a flat overlay layer rendered after (i.e. on
        top of) every scene above, so a scene's own effects (SceneTransition
        crossfades, currentAppears' push-in scale) never touch caption
        legibility or position. See CaptionOverlay.tsx.
      */}
      <CaptionOverlay captions={captions} />
    </AbsoluteFill>
  );
};
