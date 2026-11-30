import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing } from '../theme';

type ElectronCommonProps = {
  /** Frame this electron begins animating. */
  appearAt: number;
  radius?: number;
  /**
   * Frame after which this electron stops moving and fades out — e.g.
   * the instant a circuit it's part of breaks. Position freezes at
   * wherever it was at this frame, then fades over ~15 frames.
   */
  stopAt?: number;
  /**
   * Dot + glow color. Defaults to theme orange — every existing caller
   * (How Electricity Flows, How Magnets Work) relies on that default and
   * passes nothing here, so this prop is purely additive with zero
   * behavior change for them. Added so a scene can color-code multiple
   * simultaneous electron sets (e.g. a commutator's orange/teal current
   * directions) without touching this file per topic.
   */
  color?: string;
};

export type ElectronFlowProps = ElectronCommonProps & {
  /** Travels a straight line at constant speed. This is the default mode. */
  mode?: 'flow';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Frames it takes to travel from the start point to the end point. */
  travelDuration: number;
  /** Loop the trip indefinitely, restarting at the start point. */
  loop?: boolean;
};

export type ElectronJiggleProps = ElectronCommonProps & {
  /** Sits at a fixed point, jittering in place — not yet flowing directionally. */
  mode: 'jiggle';
  x: number;
  y: number;
  /** Max pixel offset from (x, y) while jiggling. */
  jiggleRadius?: number;
  /** Distinguishes multiple jiggling electrons so they don't move in lockstep. */
  seed?: number;
};

export type ElectronProps = ElectronFlowProps | ElectronJiggleProps;

// Fraction of each flow loop spent fading in / out around its start and
// end, so a restart reads as a soft pulse rather than a visible jump-cut.
const FADE_FRACTION = 0.12;
const JIGGLE_FADE_FRAMES = 16;
const STOP_FADE_FRAMES = 15;

/**
 * A small glowing dot — either flowing at constant speed along a straight
 * line (continuous motion, so its fade transitions use the smooth easing
 * curve), or jiggling in place at a fixed point (electrons in a wire with
 * no current yet, before they start flowing directionally).
 */
export const Electron: React.FC<ElectronProps> = (props) => {
  const { appearAt, radius = 10, stopAt, color = colors.orange } = props;
  const frame = useCurrentFrame();
  const elapsed = frame - appearAt;

  if (elapsed < 0) {
    return null;
  }

  // Freeze motion at stopAt (if given) instead of continuing past it —
  // the electron holds position while the separate stop-fade below takes
  // it off screen.
  const motionFrame = stopAt !== undefined ? Math.min(frame, stopAt) : frame;
  const motionElapsed = motionFrame - appearAt;

  let cx: number;
  let cy: number;
  let fade: number;

  if (props.mode === 'jiggle') {
    const seed = props.seed ?? 0;
    const jiggleRadius = props.jiggleRadius ?? 6;
    // Two out-of-phase sine waves per axis, offset by `seed`, for an
    // organic jitter rather than every electron moving in lockstep.
    const jx =
      Math.sin((motionFrame + seed * 13) * 0.15) * jiggleRadius * 0.6 +
      Math.sin((motionFrame + seed * 7) * 0.37) * jiggleRadius * 0.4;
    const jy =
      Math.cos((motionFrame + seed * 11) * 0.13) * jiggleRadius * 0.5 +
      Math.sin((motionFrame + seed * 5) * 0.29) * jiggleRadius * 0.5;
    cx = props.x + jx;
    cy = props.y + jy;
    fade = interpolate(motionElapsed, [0, JIGGLE_FADE_FRAMES], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(...easing.standard),
    });
  } else {
    const { x1, y1, x2, y2, travelDuration, loop = true } = props;
    const rawT = loop
      ? (motionElapsed % travelDuration) / travelDuration
      : Math.min(motionElapsed / travelDuration, 1);

    fade = interpolate(
      rawT,
      [0, FADE_FRACTION, 1 - FADE_FRACTION, 1],
      [0, 1, 1, loop ? 0 : 1],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.bezier(...easing.smooth),
      },
    );

    // Constant-speed travel along the line — physically the correct feel
    // for current flow.
    cx = interpolate(rawT, [0, 1], [x1, x2]);
    cy = interpolate(rawT, [0, 1], [y1, y2]);
  }

  if (stopAt !== undefined && frame > stopAt) {
    const stopFade = interpolate(frame, [stopAt, stopAt + STOP_FADE_FRAMES], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(...easing.standard),
    });
    fade *= stopFade;
  }

  return (
    <svg
      width={radius * 6}
      height={radius * 6}
      viewBox={`0 0 ${radius * 6} ${radius * 6}`}
      style={{
        position: 'absolute',
        left: cx - radius * 3,
        top: cy - radius * 3,
        opacity: fade,
        overflow: 'visible',
      }}
    >
      <circle
        cx={radius * 3}
        cy={radius * 3}
        r={radius}
        fill={color}
        style={{ filter: `drop-shadow(0 0 ${radius * 1.4}px ${color})` }}
      />
    </svg>
  );
};
