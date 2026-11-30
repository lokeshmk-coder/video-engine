import React, { useId } from 'react';
import { colors } from '../theme';

export type CommutatorProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  /**
   * Current rotation, in degrees. Unlike Magnet/Battery, Commutator has no
   * `appearAt` and no internal animation of its own — a real motor's
   * commutator spins continuously and indefinitely, which doesn't fit the
   * "arrives once via appearAt" entrance pattern every other component
   * here uses. The composition drives `rotation` frame-by-frame with its
   * own interpolate() call (the same technique already used for the
   * "poles" scene's magnet flip in HowMagnetsWork.tsx) and this component
   * just renders whatever value it's given.
   */
  rotation: number;
};

/**
 * SVG commutator ring — a circle split into two colored halves (orange /
 * teal, the same current-direction convention Magnet uses for N/S), with
 * two small fixed brush marks touching opposite points on the ring's
 * edge. A static shape at a given rotation, same complexity class as
 * Magnet: no `appearAt`, no entrance animation, no internal state. The
 * brushes are drawn in composition space (not rotated with the ring) —
 * physically, brushes stay fixed while the ring spins past them, which is
 * the entire point of a commutator; only the ring's colored halves rotate.
 */
export const Commutator: React.FC<CommutatorProps> = ({ x, y, width = 160, height = 160, rotation }) => {
  const clipId = useId();
  const radius = Math.min(width, height) / 2;

  // Brushes sit just outside the ring, touching opposite points on its
  // edge — left and right, matching the coil's current entering one side
  // and leaving the other.
  const brushWidth = radius * 0.4;
  const brushHeight = radius * 0.36;

  return (
    <svg
      width={width + brushWidth * 2}
      height={height}
      viewBox={`0 0 ${width + brushWidth * 2} ${height}`}
      style={{
        position: 'absolute',
        left: x - (width + brushWidth * 2) / 2,
        top: y - height / 2,
        overflow: 'visible',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx={brushWidth + width / 2} cy={height / 2} r={radius} />
        </clipPath>
      </defs>

      {/*
        The ring's two colored halves — this is the only part that
        rotates. Uses the SVG `transform` *attribute* form
        (rotate(angle cx cy)), not the CSS `transform` property +
        `transform-origin` — same choice Magnet.tsx makes for its N/S
        label counter-rotation, and for the same reason: the attribute
        form takes its pivot as an explicit argument, so there's no
        transform-origin ambiguity to worry about on a <g> with no
        intrinsic geometry box (see ARCHITECTURE.md's AtomArrow gotcha).
      */}
      <g transform={`rotate(${rotation} ${brushWidth + width / 2} ${height / 2})`}>
        <g clipPath={`url(#${clipId})`}>
          <rect x={brushWidth} y={0} width={width / 2} height={height} fill={colors.orange} />
          <rect x={brushWidth + width / 2} y={0} width={width / 2} height={height} fill={colors.teal} />
        </g>
        <circle cx={brushWidth + width / 2} cy={height / 2} r={radius} fill="none" stroke={colors.ink} strokeWidth={5} />
      </g>

      {/*
        Brushes — fixed contacts, drawn outside the rotating <g> above so
        they never move regardless of `rotation`. Positioned touching the
        ring's left and right edges, same axis the coil's two leads run
        along.
      */}
      <rect
        x={0}
        y={height / 2 - brushHeight / 2}
        width={brushWidth}
        height={brushHeight}
        rx={3}
        fill={colors.inkSoft}
      />
      <rect
        x={width + brushWidth}
        y={height / 2 - brushHeight / 2}
        width={brushWidth}
        height={brushHeight}
        rx={3}
        fill={colors.inkSoft}
      />
    </svg>
  );
};
