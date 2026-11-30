import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, video } from '../theme';

export type WireProps = {
  /** SVG path `d` string, in absolute 1920x1080 composition coordinates. */
  d: string;
  /** Frame the wire begins drawing itself in. */
  appearAt: number;
  /** How many frames the draw-in takes. */
  drawDuration: number;
  strokeWidth?: number;
  color?: string;
  /** Frame a gap begins opening in this wire — e.g. a switch opening. Leave undefined to never break. */
  breakAt?: number;
  /** How many frames the gap takes to fully open. */
  breakDuration?: number;
  /** 0-1 fraction along the path where the gap is centered. */
  breakPosition?: number;
  /**
   * Final gap size, once fully open, as a 0-1 fraction of the path's
   * length (matching breakPosition's convention) — not a pixel value.
   * Since pathLength={1} normalizes the whole path, there's no measured
   * pixel length to express a fixed-pixel gap against; a longer wire
   * with the same fraction gets a proportionally wider gap. If a specific
   * pixel size matters for a given wire, compute the fraction at the
   * call site (gapPx / the path's known length) rather than guessing.
   */
  breakSize?: number;
};

/**
 * A wire that "draws itself in" using stroke-dashoffset, revealed from
 * its start point to its end point. A one-time arrival, so it uses the
 * standard easing curve.
 *
 * Uses SVG's `pathLength` attribute to declare the path's length as
 * exactly 1 for stroke-dasharray/dashoffset purposes, so progress (0-1)
 * maps straight onto the dash values with no DOM measurement at all —
 * no ref, no effect, no state, and no dependency on an effect having
 * fired before the frame is captured. (Previously this measured the
 * path via getTotalLength() in a useEffect; that had a real, if
 * unobserved, race against Remotion's frame capture — same class of bug
 * FieldArc had and was fixed the same way.)
 *
 * Optionally, a gap can open partway through the wire at `breakAt` — the
 * same dash mechanism used for drawing it in, repurposed to erase a
 * short segment in its middle.
 */
export const Wire: React.FC<WireProps> = ({
  d,
  appearAt,
  drawDuration,
  strokeWidth = 8,
  color = colors.ink,
  breakAt,
  breakDuration = 16,
  breakPosition = 0.5,
  breakSize = 0.06,
}) => {
  const frame = useCurrentFrame();

  const drawProgress = interpolate(frame, [appearAt, appearAt + drawDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const breakProgress =
    breakAt === undefined
      ? 0
      : interpolate(frame, [breakAt, breakAt + breakDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(...easing.standard),
        });

  let dasharray = '1';
  let dashoffset = interpolate(drawProgress, [0, 1], [1, 0]);

  if (breakProgress > 0) {
    // The wire is fully drawn by the time it can break (breakAt is
    // authored to land after drawDuration), so offset resets to 0 and
    // the dash pattern switches to "solid, gap, solid" instead — all in
    // 0-1 units, since pathLength={1} normalizes the whole path to 1.
    const gapLen = breakProgress * breakSize;
    const gapCenter = breakPosition;
    const preLen = Math.max(gapCenter - gapLen / 2, 0);
    const postLen = Math.max(1 - preLen - gapLen, 0) + 1;
    dasharray = `${preLen} ${gapLen} ${postLen}`;
    dashoffset = 0;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <path
          d={d}
          pathLength={1}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dasharray}
          strokeDashoffset={dashoffset}
        />
      </svg>
    </AbsoluteFill>
  );
};
