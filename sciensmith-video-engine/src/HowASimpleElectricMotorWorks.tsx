import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Arrow } from './components/Arrow';
import { Battery } from './components/Battery';
import { Commutator } from './components/Commutator';
import { Electron } from './components/Electron';
import { FieldLines } from './components/FieldLines';
import { Label } from './components/Label';
import { Magnet } from './components/Magnet';
import { TitleCard } from './components/TitleCard';
import { Wire } from './components/Wire';
import { timeline } from './Timeline';
import { colors } from './theme';

/**
 * "How a Simple Electric Motor Works" — third video. All 6 scenes
 * (intro / magneticField / currentInCoil / forceOnWire / keepsSpinning /
 * outro) are built, matching HowElectricityFlows.tsx / HowMagnetsWork.tsx's
 * structure: one <Sequence> per scene, each with its own <Audio>, reading
 * its per-element timing from `timeline.motor.*` — now wired to the real
 * measured narration audio in public/audio/motor/ (see
 * scene-plans/how-a-simple-electric-motor-works/ for the approved plan
 * this was drafted from). No more placeholder durations or appearAts.
 */

// -----------------------------------------------------------------------
// Geometry — where things are, matching scene-plan.json's setup. Shared
// across every scene that shows the magnets/coil, same as
// HowElectricityFlows.tsx's CIRCUIT constants.
// -----------------------------------------------------------------------
const FIELD_MAGNET_LEFT = { x: 620, y: 540, rotation: 180 }; // N faces right, into the gap
const FIELD_MAGNET_RIGHT = { x: 1300, y: 540, rotation: 180 }; // S faces left, into the gap — see the magneticField rotation fix
const MAGNET_HALF_WIDTH = 140; // default Magnet width (280) / 2

// Coil sits in the gap between the two magnets (760 to 1160 — comfortably
// inside the 400px gap between the magnets' facing edges).
const COIL_Y = FIELD_MAGNET_LEFT.y;
const COIL = { left: FIELD_MAGNET_LEFT.x + MAGNET_HALF_WIDTH, right: FIELD_MAGNET_RIGHT.x - MAGNET_HALF_WIDTH, coilStart: 800, coilEnd: 1120 };

/**
 * coiledWireD pattern — same helper as HowMagnetsWork.tsx's realWorld
 * scene, duplicated here rather than imported. Per the scene-plan, this is
 * a scene-local *pattern* (like AtomArrow), not a shared component — each
 * scene file that needs a coiled wire segment defines its own copy, same
 * as geometry generally stays local to the scene file it's used in.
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

// Electrons approximate "current flowing through the coil" as straight
// travel across the coil's horizontal span (Electron's flow mode only
// supports straight-line travel between two points — it can't trace the
// coil's actual wound path — same simplification the scene-plan already
// called for in currentInCoil).
const COIL_ELECTRON_PATH = { x1: COIL.coilStart, y1: COIL_Y, x2: COIL.coilEnd, y2: COIL_Y };

const COMMUTATOR_POS = { x: (COIL.left + COIL.right) / 2, y: 820 };
const LABEL_COMMUTATOR_POS = { x: COMMUTATOR_POS.x, y: 960 };

// magneticField — poles facing across the gap, field arcing between them.
const FIELD_POLES = {
  left: { x: FIELD_MAGNET_LEFT.x + MAGNET_HALF_WIDTH, y: FIELD_MAGNET_LEFT.y }, // N, facing right
  right: { x: FIELD_MAGNET_RIGHT.x - MAGNET_HALF_WIDTH, y: FIELD_MAGNET_RIGHT.y }, // S, facing left
};
const FIELD_MID_X = (FIELD_POLES.left.x + FIELD_POLES.right.x) / 2;
// Same technique as HowMagnetsWork.tsx's FIELD_PATHS: one arc per peakY,
// looping above and below the gap from N to S.
const FIELD_PATHS = [420, 340, 260, 660, 740, 820].map(
  (peakY) => `M ${FIELD_POLES.left.x} ${FIELD_POLES.left.y} Q ${FIELD_MID_X} ${peakY} ${FIELD_POLES.right.x} ${FIELD_POLES.right.y}`,
);

// currentInCoil — battery driving current into a coil, centered as a
// group on the canvas. Per scene-plan.json this scene is zoomed into just
// the battery + coil (no magnets), the way electricity's "resistance"
// scene zooms into just the bulb.
//
// This scene gets its OWN coil geometry — a shifted copy of COIL/COIL_PATH/
// COIL_ELECTRON_PATH above, not the shared ones — because those are also
// used by forceOnWire and keepsSpinning, which must not move. Battery's
// position (and everything derived from it: terminals, connecting wires,
// the label) is exclusive to this scene already, so it's shifted directly.
//
// Battery's default rendered width is 220 (body) + ~13 (terminal cap) —
// half of that is where its right ("+") and left ("-") edges actually
// sit, so connecting wires meet the symbol's edge instead of running
// under it or stopping short in open space.
const BATTERY_HALF_WIDTH = 117;

// The un-centered layout's bounding box ran from the battery's left edge
// to the coil's right edge (COIL.right, the shared constant — same
// horizontal extent this scene's own shifted coil keeps). Shifting by the
// difference between that box's midpoint and the canvas's center (960)
// moves the whole battery+wire+coil+label cluster together as one group —
// every element keeps its position relative to the others, only the
// group's overall placement changes — the same way magneticField's
// magnet pair already reads as centered.
const CURRENT_IN_COIL_UNSHIFTED_BATTERY_X = 300;
const CURRENT_IN_COIL_BOUNDS = { left: CURRENT_IN_COIL_UNSHIFTED_BATTERY_X - BATTERY_HALF_WIDTH, right: COIL.right };
const CURRENT_IN_COIL_SHIFT_X = 960 - (CURRENT_IN_COIL_BOUNDS.left + CURRENT_IN_COIL_BOUNDS.right) / 2;

const BATTERY_POS = { x: CURRENT_IN_COIL_UNSHIFTED_BATTERY_X + CURRENT_IN_COIL_SHIFT_X, y: COIL_Y };
const BATTERY_TERMINAL = { right: BATTERY_POS.x + BATTERY_HALF_WIDTH, left: BATTERY_POS.x - BATTERY_HALF_WIDTH };

const CURRENT_IN_COIL_COIL = {
  left: COIL.left + CURRENT_IN_COIL_SHIFT_X,
  right: COIL.right + CURRENT_IN_COIL_SHIFT_X,
  coilStart: COIL.coilStart + CURRENT_IN_COIL_SHIFT_X,
  coilEnd: COIL.coilEnd + CURRENT_IN_COIL_SHIFT_X,
};
const CURRENT_IN_COIL_COIL_PATH = coiledWireD(
  CURRENT_IN_COIL_COIL.left,
  COIL_Y,
  CURRENT_IN_COIL_COIL.right,
  CURRENT_IN_COIL_COIL.coilStart,
  CURRENT_IN_COIL_COIL.coilEnd,
  4,
  80,
);
const CURRENT_IN_COIL_ELECTRON_PATH = { x1: CURRENT_IN_COIL_COIL.coilStart, y1: COIL_Y, x2: CURRENT_IN_COIL_COIL.coilEnd, y2: COIL_Y };
const LABEL_COIL_POS = { x: (CURRENT_IN_COIL_COIL.coilStart + CURRENT_IN_COIL_COIL.coilEnd) / 2, y: 400 };

// How far below the battery/coil line the return path drops to route
// around without crossing the coil — same idea as HowElectricityFlows.tsx's
// CIRCUIT.bottom, reused as a round number here too.
const CIRCUIT_RETURN_Y = 780;

/**
 * Two wires closing the loop between the battery and the coil — without
 * these, the battery and coil were two disconnected objects with empty
 * space between them, even though the narration says "connected to a
 * battery." A real closed circuit (battery -> coil -> back to battery),
 * matching HowElectricityFlows.tsx's rectangular-loop convention (a
 * complete loop, never an open/simplified schematic), not just one wire
 * implying a connection.
 */
const CURRENT_IN_COIL_WIRES = {
  // Battery's "+" terminal straight to the coil's near (left) end — same
  // straight Wire d-string technique as electricity's wires.
  leadIn: `M ${BATTERY_TERMINAL.right} ${COIL_Y} L ${CURRENT_IN_COIL_COIL.left} ${COIL_Y}`,
  // From the coil's far (right) end, down, across under the battery, and
  // back up into its "-" terminal — three straight segments in one Wire,
  // the same "Wire draws whatever d it's given" technique coiledWireD
  // above already relies on.
  return: `M ${CURRENT_IN_COIL_COIL.right} ${COIL_Y} L ${CURRENT_IN_COIL_COIL.right} ${CIRCUIT_RETURN_Y} L ${BATTERY_TERMINAL.left} ${CIRCUIT_RETURN_Y} L ${BATTERY_TERMINAL.left} ${COIL_Y}`,
};

// forceOnWire — two arrows either side of the coil. The approved plan
// lists only the arrows + label for this scene, but the narration ("on
// one side of the coil... on the opposite side...") needs the coil
// visibly on screen for the arrows to be pointing at anything, so it's
// redrawn here (fast, "already seen" style, same as electricity's
// currentFlow scene re-drawing its circuit quickly rather than a slow
// full redraw) — a small, flagged interpretation gap in the approved
// plan's component list, not a deviation from its intent.
const FORCE_ARROW_NEAR = { x1: COIL.coilStart, y1: COIL_Y - 20, x2: COIL.coilStart, y2: COIL_Y - 110 }; // pushed up
const FORCE_ARROW_FAR = { x1: COIL.coilEnd, y1: COIL_Y + 20, x2: COIL.coilEnd, y2: COIL_Y + 110 }; // pushed down
const LABEL_FORCE_POS = { x: 960, y: 200 };

/**
 * The "keepsSpinning" scene's whole animation: the field magnets and coil
 * from magneticField/currentInCoil, plus the commutator spinning
 * continuously (once it starts — see rotationStartAt) and two oppositely-
 * flowing Electron sets cross-fading in sync with it. Needs its own
 * component (rather than inline JSX) for the same reason
 * HowMagnetsWork.tsx's PolesScene does — so useCurrentFrame() resolves to
 * this scene's local frame, not the whole composition's.
 */
const KeepsSpinningScene: React.FC<{
  coilAppearAt: number;
  coilDrawDuration: number;
  electronAppearAt: number;
  electronTravelDuration: number;
  rotationStartAt: number;
  rotationPeriod: number;
  labelAppearAt: number;
}> = ({ coilAppearAt, coilDrawDuration, electronAppearAt, electronTravelDuration, rotationStartAt, rotationPeriod, labelAppearAt }) => {
  const frame = useCurrentFrame();

  // The commutator sits at rest (rotation 0) until rotationStartAt, then
  // spins continuously, looping every rotationPeriod frames — constant
  // angular velocity (no easing curve) once moving, the same "arrive via
  // interpolate()" technique HowMagnetsWork.tsx's PolesScene uses for its
  // magnet flip, extended with a modulo so it keeps looping for as long
  // as the scene runs. Physically this is a motor at a steady rate, not
  // something that should ease in/out.
  const rotationElapsed = Math.max(0, frame - rotationStartAt);
  const rotation = interpolate(rotationElapsed % rotationPeriod, [0, rotationPeriod], [0, 360]);

  // A single phase value derived from that same rotation: cosine crosses
  // zero every half-turn (at 90°/270° of rotationElapsed), exactly where
  // the commutator's brushes sit on the orange/teal color seam — verified
  // visually in the Commutator.tsx review. phase > 0 matches the
  // commutator's rotation=0 baseline (orange on the left), so "orange"
  // below tracks that half, "teal" the other. Before rotationStartAt,
  // rotationElapsed is clamped to 0, so phase is a steady 1 — current
  // already flowing one direction before the commutator starts turning.
  const phase = Math.cos((rotation * Math.PI) / 180);

  // Smooth crossfade across a small window around each zero-crossing,
  // rather than a hard cut — reads as a brief, soft handoff instead of a
  // pop, and lines up with the same moment the commutator's brushes are
  // visibly straddling the seam.
  const CROSSFADE_WINDOW = 0.15;
  const orangePhaseOpacity = interpolate(phase, [-CROSSFADE_WINDOW, CROSSFADE_WINDOW], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tealPhaseOpacity = 1 - orangePhaseOpacity;

  // Each set is colored via Electron's `color` prop (orange / teal) to
  // match the commutator's own convention, so the two current directions
  // read apart by color as well as by motion direction and crossfade.
  const electronAppearAts = [0, 15, 30, 45].map((offset) => electronAppearAt + offset);

  return (
    <AbsoluteFill>
      <Magnet {...FIELD_MAGNET_LEFT} appearAt={0} />
      <Magnet {...FIELD_MAGNET_RIGHT} appearAt={0} />

      <Wire d={COIL_PATH} appearAt={coilAppearAt} drawDuration={coilDrawDuration} />

      {/*
        Orange current-direction phase: flows left-to-right through the
        coil. Colored via Electron's `color` prop to match the
        commutator's own orange/teal convention, so the two current
        directions read apart by color as well as by motion and crossfade.
      */}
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

      {/* Teal current-direction phase: same path, flowing right-to-left. */}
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

      <Commutator x={COMMUTATOR_POS.x} y={COMMUTATOR_POS.y} rotation={rotation} />
      <Label text="Commutator" x={LABEL_COMMUTATOR_POS.x} y={LABEL_COMMUTATOR_POS.y} variant="teal" appearAt={labelAppearAt} />
    </AbsoluteFill>
  );
};

export const HowASimpleElectricMotorWorks: React.FC = () => {
  const { scenes, intro, magneticField, currentInCoil, forceOnWire, keepsSpinning, outro } = timeline.motor;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* Scene 1: intro */}
      <Sequence from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames}>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard title="How a Simple Electric Motor Works" appearAt={intro.titleCard.appearAt} />
      </Sequence>

      {/* Scene 2: magneticField — two magnets, field arcing N to S across the gap */}
      <Sequence from={scenes.magneticField.from} durationInFrames={scenes.magneticField.durationInFrames}>
        <Audio src={staticFile(scenes.magneticField.audioSrc)} />
        <AbsoluteFill>
          <FieldLines
            paths={FIELD_PATHS}
            appearAt={magneticField.fieldLines.appearAt}
            drawDuration={magneticField.fieldLines.drawDuration}
            stagger={magneticField.fieldLines.stagger}
          />
          <Magnet {...FIELD_MAGNET_LEFT} appearAt={magneticField.magnetLeft.appearAt} />
          <Magnet {...FIELD_MAGNET_RIGHT} appearAt={magneticField.magnetRight.appearAt} />
          <Label text="Magnetic Field" x={960} y={870} variant="teal" appearAt={magneticField.label.appearAt} />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 3: currentInCoil — battery driving current through the coil, zoomed in (no magnets) */}
      <Sequence from={scenes.currentInCoil.from} durationInFrames={scenes.currentInCoil.durationInFrames}>
        <Audio src={staticFile(scenes.currentInCoil.audioSrc)} />
        <AbsoluteFill>
          <Wire d={CURRENT_IN_COIL_WIRES.leadIn} appearAt={currentInCoil.wireIn.appearAt} drawDuration={currentInCoil.wireIn.drawDuration} />
          <Wire d={CURRENT_IN_COIL_WIRES.return} appearAt={currentInCoil.wireReturn.appearAt} drawDuration={currentInCoil.wireReturn.drawDuration} />
          <Battery x={BATTERY_POS.x} y={BATTERY_POS.y} appearAt={currentInCoil.battery.appearAt} />
          <Wire d={CURRENT_IN_COIL_COIL_PATH} appearAt={currentInCoil.coil.appearAt} drawDuration={currentInCoil.coil.drawDuration} />
          {[0, 15, 30, 45].map((offset, i) => (
            <Electron
              key={i}
              x1={CURRENT_IN_COIL_ELECTRON_PATH.x1}
              y1={CURRENT_IN_COIL_ELECTRON_PATH.y1}
              x2={CURRENT_IN_COIL_ELECTRON_PATH.x2}
              y2={CURRENT_IN_COIL_ELECTRON_PATH.y2}
              appearAt={currentInCoil.electronAppearAt + offset}
              travelDuration={currentInCoil.electronTravelDuration}
              loop
            />
          ))}
          <Label text="Coil" x={LABEL_COIL_POS.x} y={LABEL_COIL_POS.y} variant="orange" appearAt={currentInCoil.label.appearAt} />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 4: forceOnWire — the coil redrawn for context, two arrows landing sequentially with "upward" / "downward" */}
      <Sequence from={scenes.forceOnWire.from} durationInFrames={scenes.forceOnWire.durationInFrames}>
        <Audio src={staticFile(scenes.forceOnWire.audioSrc)} />
        <AbsoluteFill>
          <Wire d={COIL_PATH} appearAt={forceOnWire.coil.appearAt} drawDuration={forceOnWire.coil.drawDuration} />
          <Arrow {...FORCE_ARROW_NEAR} appearAt={forceOnWire.arrowNear.appearAt} color={colors.orange} />
          <Arrow {...FORCE_ARROW_FAR} appearAt={forceOnWire.arrowFar.appearAt} color={colors.orange} />
          <Label text="Force From the Field" x={LABEL_FORCE_POS.x} y={LABEL_FORCE_POS.y} variant="orange" appearAt={forceOnWire.label.appearAt} />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 5: keepsSpinning — the commutator starts spinning, current direction cross-fading */}
      <Sequence from={scenes.keepsSpinning.from} durationInFrames={scenes.keepsSpinning.durationInFrames}>
        <Audio src={staticFile(scenes.keepsSpinning.audioSrc)} />
        <KeepsSpinningScene
          coilAppearAt={keepsSpinning.coil.appearAt}
          coilDrawDuration={keepsSpinning.coil.drawDuration}
          electronAppearAt={keepsSpinning.electronAppearAt}
          electronTravelDuration={keepsSpinning.electronTravelDuration}
          rotationStartAt={keepsSpinning.rotationStartAt}
          rotationPeriod={keepsSpinning.rotationPeriod}
          labelAppearAt={keepsSpinning.labelCommutator.appearAt}
        />
      </Sequence>

      {/* Scene 6: outro */}
      <Sequence from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard title="Sciensmith" subtitle="Learn it. Build it. Prove it." variant="dark" appearAt={outro.titleCard.appearAt} />
      </Sequence>
    </AbsoluteFill>
  );
};
