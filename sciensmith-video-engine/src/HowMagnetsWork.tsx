import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Battery } from './components/Battery';
import { Bulb } from './components/Bulb';
import { FieldLines } from './components/FieldLines';
import { ForceArrow } from './components/ForceArrow';
import { Label } from './components/Label';
import { Magnet } from './components/Magnet';
import { TitleCard } from './components/TitleCard';
import { Wire } from './components/Wire';
import { timeline } from './Timeline';
import { colors, easing } from './theme';

// -----------------------------------------------------------------------
// Geometry — where things are and what they look like. Not timing; that
// all lives in Timeline.ts. Shared across this file the same way
// HowElectricityFlows.tsx keeps its CIRCUIT constants at module scope.
// -----------------------------------------------------------------------

// "domains" — 18 iron-atom compass needles in a scattered grid, each
// starting at its own angle and snapping to a common direction together.
const DOMAIN_COLS_X = [660, 780, 900, 1020, 1140, 1260];
const DOMAIN_ROWS_Y = [380, 540, 700];
const DOMAIN_POSITIONS = DOMAIN_ROWS_Y.flatMap((y) => DOMAIN_COLS_X.map((x) => ({ x, y })));
// Golden-angle spacing gives a deterministic but even-looking scatter of
// starting directions — no Math.random(), so it renders identically on
// every frame/process (Remotion needs that).
const DOMAIN_START_ANGLES = DOMAIN_POSITIONS.map((_, i) => (i * 137.508) % 360);
const DOMAIN_TARGET_ANGLE = 0;

// "field" — one magnet, field lines looping from its N pole around to S.
const FIELD_MAGNET = { x: 960, y: 540, width: 320, height: 110 };
const FIELD_N = { x: FIELD_MAGNET.x - FIELD_MAGNET.width / 2, y: FIELD_MAGNET.y };
const FIELD_S = { x: FIELD_MAGNET.x + FIELD_MAGNET.width / 2, y: FIELD_MAGNET.y };
const FIELD_PATHS = [460, 380, 300, 620, 700, 780].map(
  (peakY) => `M ${FIELD_N.x} ${FIELD_N.y} Q ${FIELD_MAGNET.x} ${peakY} ${FIELD_S.x} ${FIELD_S.y}`,
);

// "poles" — one magnet pair. The left magnet is fixed at rotation=180 (N
// faces right, toward the gap). The right magnet's rotation is animated
// in PolesScene below, from 0° (N faces left — N-N, repel) to 180° (S
// faces left — N-S, attract).
//
// The gap needs to comfortably fit ForceArrow's default 70px arm length
// with room to spare — too tight (e.g. magnets almost touching) and the
// arrows render mostly *under* the magnet bodies rather than in open
// space, which on the N (orange) half is then invisible against the
// identically-colored fill. 320px of open space gives the 140px-wide
// arrow pair ~90px of clearance on each side.
const MAGNET_HALF_WIDTH = 140; // default Magnet width (280) / 2
const POLES_LEFT = { x: 660, y: 540, rotation: 180 };
const POLES_RIGHT = { x: 1260, y: 540 };
const POLES_REPEL_ROTATION = 0;
const POLES_ATTRACT_ROTATION = 180;
const POLES_GAP = {
  x1: POLES_LEFT.x + MAGNET_HALF_WIDTH,
  y1: POLES_LEFT.y,
  x2: POLES_RIGHT.x - MAGNET_HALF_WIDTH,
  y2: POLES_RIGHT.y,
};
const POLES_LABEL_POS = { x: 960, y: 350 };
// "North Pole" / "South Pole" callouts sit just below each magnet, near
// its facing (gap-side) end — magnet spans y 490-590 at POLES_LEFT.y=540.
const POLES_POLE_LABEL_Y = 630;

// "realWorld" — a callback to the electricity circuit: Battery, Wire,
// Bulb, with a coiled segment in the top wire standing in for a solenoid
// wrapped around a nail.
const RW = { left: 320, right: 1600, top: 340, bottom: 780, coilStart: 700, coilEnd: 1300 };
const RW_BATTERY_POS = { x: RW.left, y: (RW.top + RW.bottom) / 2 };
const RW_BULB_POS = { x: RW.right, y: (RW.top + RW.bottom) / 2 };

/** A wire path with a spring-like coil in the middle — Wire just draws whatever `d` it's given. */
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

const RW_PATHS = {
  left: `M ${RW.left} ${RW.top} L ${RW.left} ${RW.bottom}`,
  top: coiledWireD(RW.left, RW.top, RW.right, RW.coilStart, RW.coilEnd, 6, 70),
  right: `M ${RW.right} ${RW.top} L ${RW.right} ${RW.bottom}`,
  bottom: `M ${RW.left} ${RW.bottom} L ${RW.right} ${RW.bottom}`,
};

// -----------------------------------------------------------------------
// AtomArrow — a small compass-needle shape for the "domains" scene.
// Doesn't warrant a named, reusable component: it's a one-scene visual
// (rotate from a scattered starting angle to a shared aligned angle),
// not a general-purpose primitive like Wire or Electron.
// -----------------------------------------------------------------------

const ATOM_LENGTH = 46;

const AtomArrow: React.FC<{
  x: number;
  y: number;
  startAngle: number;
  targetAngle: number;
  appearAt: number;
  alignAt: number;
  alignDuration: number;
}> = ({ x, y, startAngle, targetAngle, appearAt, alignAt, alignDuration }) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [appearAt, appearAt + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const alignProgress = interpolate(frame, [alignAt, alignAt + alignDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const angle = interpolate(alignProgress, [0, 1], [startAngle, targetAngle]);
  const scale = interpolate(appear, [0, 1], [0.4, 1]);

  return (
    <g
      style={{
        opacity: appear,
        transform: `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale})`,
        // No transformOrigin override: SVG's default is 0 0 (unlike HTML's
        // 50% 50%), which is exactly this shape's own local center since
        // it's authored symmetric around (0,0) — the needle rotates in
        // place around its own point, then translate moves it to (x, y).
        // Explicitly setting 'center' here previously pivoted rotation
        // around the wrong point (probably the SVG viewport's center,
        // since a <g> has no intrinsic geometry box), which visibly
        // displaced every atom by an amount that grew with its rotation
        // angle — scattered mid-scene, only correcting once every atom's
        // angle converged to the same aligned value.
      }}
    >
      <line x1={-ATOM_LENGTH / 2} y1={0} x2={ATOM_LENGTH / 2} y2={0} stroke={colors.inkSoft} strokeWidth={5} strokeLinecap="round" />
      <polygon points={`${ATOM_LENGTH / 2},0 ${ATOM_LENGTH / 2 - 12},-7 ${ATOM_LENGTH / 2 - 12},7`} fill={colors.orange} />
      <circle cx={0} cy={0} r={6} fill={colors.ink} />
    </g>
  );
};

/**
 * The "poles" scene's whole animation: one magnet pair, the right one
 * physically rotating from its repel orientation to its attract
 * orientation partway through. Needs its own component (rather than
 * inline JSX in HowMagnetsWork) purely so useCurrentFrame() resolves to
 * this Sequence's local frame — the rotation math lives here, not in
 * Magnet.tsx, which just receives the resulting number as its normal
 * `rotation` prop like any other caller.
 */
const PolesScene: React.FC<{
  leftAppearAt: number;
  rightAppearAt: number;
  flipAt: number;
  flipDuration: number;
  repelArrowAppearAt: number;
  attractArrowAppearAt: number;
  labelRepelAppearAt: number;
  labelAttractAppearAt: number;
  labelPoleNorthAppearAt: number;
}> = ({
  leftAppearAt,
  rightAppearAt,
  flipAt,
  flipDuration,
  repelArrowAppearAt,
  attractArrowAppearAt,
  labelRepelAppearAt,
  labelAttractAppearAt,
  labelPoleNorthAppearAt,
}) => {
  const frame = useCurrentFrame();

  const flipProgress = interpolate(frame, [flipAt, flipAt + flipDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const rightRotation = interpolate(flipProgress, [0, 1], [POLES_REPEL_ROTATION, POLES_ATTRACT_ROTATION]);

  // Hard swap right as the flip finishes — attention is on the rotating
  // magnet at that moment, not the label, so this doesn't read as an
  // abrupt cut.
  const isAttracting = frame >= flipAt + flipDuration;

  return (
    <>
      <Magnet x={POLES_LEFT.x} y={POLES_LEFT.y} rotation={POLES_LEFT.rotation} appearAt={leftAppearAt} />
      <Magnet x={POLES_RIGHT.x} y={POLES_RIGHT.y} rotation={rightRotation} appearAt={rightAppearAt} />

      {/*
        Pole-identity callouts, distinct from the REPEL/ATTRACT outcome
        pill above — these name what's actually facing the gap. The left
        magnet's facing end is always North (its rotation never changes),
        so its label just appears once and stays. The right one's facing
        end really is North during repel too (that's *why* it repels),
        then becomes South once the flip completes — same hard-swap beat
        as the REPEL/ATTRACT pill.
      */}
      <Label text="North Pole" x={POLES_GAP.x1} y={POLES_POLE_LABEL_Y} variant="orange" appearAt={labelPoleNorthAppearAt} />
      {isAttracting ? (
        <Label text="South Pole" x={POLES_GAP.x2} y={POLES_POLE_LABEL_Y} variant="teal" appearAt={attractArrowAppearAt} />
      ) : (
        <Label text="North Pole" x={POLES_GAP.x2} y={POLES_POLE_LABEL_Y} variant="orange" appearAt={labelPoleNorthAppearAt} />
      )}

      {isAttracting ? (
        <>
          <ForceArrow {...POLES_GAP} mode="attract" appearAt={attractArrowAppearAt} />
          <Label text="Attract" x={POLES_LABEL_POS.x} y={POLES_LABEL_POS.y} variant="green" appearAt={labelAttractAppearAt} />
        </>
      ) : (
        <>
          <ForceArrow {...POLES_GAP} mode="repel" appearAt={repelArrowAppearAt} />
          <Label text="Repel" x={POLES_LABEL_POS.x} y={POLES_LABEL_POS.y} variant="orange" appearAt={labelRepelAppearAt} />
        </>
      )}
    </>
  );
};

/**
 * "How Magnets Work" — the second video, proving the engine generalizes:
 * same Timeline/manifest-driven scene structure as HowElectricityFlows,
 * reusing TitleCard/Label/Battery/Bulb/Wire directly and building only
 * the three magnet-specific components (Magnet/FieldLines/ForceArrow)
 * this topic actually needed.
 */
export const HowMagnetsWork: React.FC = () => {
  const { scenes, intro, domains, field, poles, realWorld, outro } = timeline.magnets;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* Scene 1: intro */}
      <Sequence from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames}>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard title="How Magnets Work" appearAt={intro.titleCard.appearAt} />
      </Sequence>

      {/* Scene 2: domains — unaligned atoms snap into alignment */}
      <Sequence from={scenes.domains.from} durationInFrames={scenes.domains.durationInFrames}>
        <Audio src={staticFile(scenes.domains.audioSrc)} />
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <svg width="100%" height="100%" viewBox="0 0 1920 1080" style={{ position: 'absolute', top: 0, left: 0 }}>
            {DOMAIN_POSITIONS.map((pos, i) => (
              <AtomArrow
                key={i}
                x={pos.x}
                y={pos.y}
                startAngle={DOMAIN_START_ANGLES[i]}
                targetAngle={DOMAIN_TARGET_ANGLE}
                appearAt={domains.atoms[i].appearAt}
                alignAt={domains.alignAt}
                alignDuration={domains.alignDuration}
              />
            ))}
          </svg>
        </AbsoluteFill>
        <Label
          text="Atoms Align: Magnetized"
          x={960}
          y={880}
          variant="teal"
          appearAt={domains.labelAligned.appearAt}
        />
      </Sequence>

      {/* Scene 3: field — one magnet, its field looping N to S */}
      <Sequence from={scenes.field.from} durationInFrames={scenes.field.durationInFrames}>
        <Audio src={staticFile(scenes.field.audioSrc)} />
        <AbsoluteFill>
          <FieldLines paths={FIELD_PATHS} appearAt={field.fieldLines.appearAt} drawDuration={field.fieldLines.drawDuration} stagger={field.fieldLines.stagger} />
          <Magnet x={FIELD_MAGNET.x} y={FIELD_MAGNET.y} width={FIELD_MAGNET.width} height={FIELD_MAGNET.height} appearAt={field.magnet.appearAt} />
          <Label text="Magnetic Field" x={960} y={870} variant="teal" appearAt={field.labelField.appearAt} />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 4: poles — one pair, repelling then flipping to attract */}
      <Sequence from={scenes.poles.from} durationInFrames={scenes.poles.durationInFrames}>
        <Audio src={staticFile(scenes.poles.audioSrc)} />
        <AbsoluteFill>
          <PolesScene
            leftAppearAt={poles.magnetLeft.appearAt}
            rightAppearAt={poles.magnetRight.appearAt}
            flipAt={poles.flipAt}
            flipDuration={poles.flipDuration}
            repelArrowAppearAt={poles.repelArrow.appearAt}
            attractArrowAppearAt={poles.attractArrow.appearAt}
            labelRepelAppearAt={poles.labelRepel.appearAt}
            labelAttractAppearAt={poles.labelAttract.appearAt}
            labelPoleNorthAppearAt={poles.labelPoleNorth.appearAt}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 5: realWorld — the electricity circuit, briefly, as a bridge to the next video */}
      <Sequence from={scenes.realWorld.from} durationInFrames={scenes.realWorld.durationInFrames}>
        <Audio src={staticFile(scenes.realWorld.audioSrc)} />
        <AbsoluteFill>
          <Wire d={RW_PATHS.left} {...realWorld.wireLeft} />
          <Wire d={RW_PATHS.top} {...realWorld.wireTop} />
          <Wire d={RW_PATHS.right} {...realWorld.wireRight} />
          <Wire d={RW_PATHS.bottom} {...realWorld.wireBottom} />

          <Battery x={RW_BATTERY_POS.x} y={RW_BATTERY_POS.y} rotation={90} appearAt={realWorld.battery.appearAt} />
          <Bulb x={RW_BULB_POS.x} y={RW_BULB_POS.y} appearAt={realWorld.bulb.appearAt} litAt={realWorld.bulb.litAt} />

          <Label text="Battery" x={RW_BATTERY_POS.x} y={430} variant="teal" appearAt={realWorld.labelBattery.appearAt} />
          <Label text="Coil" x={(RW.coilStart + RW.coilEnd) / 2} y={200} variant="orange" appearAt={realWorld.labelCoil.appearAt} />
          <Label text="Bulb" x={RW_BULB_POS.x} y={430} variant="green" appearAt={realWorld.labelBulb.appearAt} />
          <Label text="Electromagnet" x={960} y={950} variant="teal" appearAt={realWorld.labelElectromagnet.appearAt} />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 6: outro */}
      <Sequence from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard
          title="Sciensmith"
          subtitle="Learn it. Build it. Prove it."
          variant="dark"
          appearAt={outro.titleCard.appearAt}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
