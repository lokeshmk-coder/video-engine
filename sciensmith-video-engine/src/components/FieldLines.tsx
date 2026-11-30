import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, video } from '../theme';

export type FieldLinesProps = {
  /** One arc's `d` per loop, N pole around to S pole — multiple gives the classic parallel-loop field diagram. */
  paths: string[];
  /** Frame the first arc begins drawing in. */
  appearAt: number;
  /** How many frames each arc's draw-in takes. */
  drawDuration: number;
  /** Frames between each arc's draw-in start — 0 draws them all at once. */
  stagger?: number;
  strokeWidth?: number;
  color?: string;
};

/**
 * One self-drawing arc. Uses SVG's `pathLength` attribute to declare the
 * path's length as exactly 1 for stroke-dasharray/dashoffset purposes,
 * so `progress` (0-1) maps straight onto the dash values with no DOM
 * measurement at all — no ref, no effect, no state, and no dependency on
 * an effect having fired before the frame is captured.
 */
const FieldArc: React.FC<{
  d: string;
  appearAt: number;
  drawDuration: number;
  strokeWidth: number;
  color: string;
}> = ({ d, appearAt, drawDuration, strokeWidth, color }) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [appearAt, appearAt + drawDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const dashOffset = interpolate(progress, [0, 1], [1, 0]);

  return (
    <path
      d={d}
      pathLength={1}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeDasharray={1}
      strokeDashoffset={dashOffset}
    />
  );
};

/**
 * Curved magnetic field lines looping from a magnet's N pole around to
 * its S pole — multiple parallel arcs, each drawing itself in via
 * stroke-dasharray/dashoffset (the same visual technique Wire uses, but
 * normalized via `pathLength` rather than a measured getTotalLength(),
 * so there's no DOM-measurement step to race — see FieldArc), staggered
 * so they sweep in one after another rather than all at once.
 */
export const FieldLines: React.FC<FieldLinesProps> = ({
  paths,
  appearAt,
  drawDuration,
  stagger = 6,
  strokeWidth = 4,
  color = colors.inkSoft,
}) => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {paths.map((d, i) => (
          <FieldArc
            key={i}
            d={d}
            appearAt={appearAt + i * stagger}
            drawDuration={drawDuration}
            strokeWidth={strokeWidth}
            color={color}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
