import React, { useId } from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';

export type MagnetProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  /** Rotate the bar (e.g. 90 to stand it up vertically, or 180 to flip which end is N/S). */
  rotation?: number;
  appearAt: number;
};

/**
 * SVG bar magnet — an N end (orange) and an S end (teal), split down the
 * middle and each labeled. Scales in from its center on appear, same
 * prop pattern and entrance animation as Battery.
 */
export const Magnet: React.FC<MagnetProps> = ({
  x,
  y,
  width = 280,
  height = 100,
  rotation = 0,
  appearAt,
}) => {
  const frame = useCurrentFrame();
  const clipId = useId();

  const progress = interpolate(frame, [appearAt, appearAt + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const scale = interpolate(progress, [0, 1], [0.55, 1]);
  const opacity = progress;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y - height / 2,
        opacity,
        transform: `scale(${scale}) rotate(${rotation}deg)`,
        transformOrigin: 'center',
        overflow: 'visible',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={width} height={height} rx={14} />
        </clipPath>
      </defs>
      {/* N/S halves, clipped to the bar's rounded outline */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={0} width={width / 2} height={height} fill={colors.orange} />
        <rect x={width / 2} y={0} width={width / 2} height={height} fill={colors.teal} />
      </g>
      <rect x={0} y={0} width={width} height={height} rx={14} fill="none" stroke={colors.ink} strokeWidth={5} />
      {/*
        Labels counter-rotate around their own anchor point so they stay
        upright no matter how the magnet itself is rotated — the bar and
        its N/S coloring rotate with `rotation` (applied on the outer
        <svg>), but "N" and "S" as glyphs should never render upside-down.
        This uses the SVG `transform` *attribute* (rotate(angle cx cy)),
        not the CSS `transform` property — the attribute form takes its
        pivot point as an explicit argument, so there's no
        transform-origin ambiguity to worry about here (unlike the bug
        found in AtomArrow's CSS-transform rotation).

        Vertical centering uses dominantBaseline="central" against
        y={height / 2} exactly, rather than a hand-tuned y-offset
        approximating the font's cap-height/baseline — verified correct
        by rendering, not assumed.
      */}
      <text
        x={width * 0.25}
        y={height / 2}
        dominantBaseline="central"
        transform={rotation !== 0 ? `rotate(${-rotation} ${width * 0.25} ${height / 2})` : undefined}
        fontFamily={fonts.display}
        fontSize={44}
        fontWeight={700}
        fill={colors.white}
        textAnchor="middle"
      >
        N
      </text>
      <text
        x={width * 0.75}
        y={height / 2}
        dominantBaseline="central"
        transform={rotation !== 0 ? `rotate(${-rotation} ${width * 0.75} ${height / 2})` : undefined}
        fontFamily={fonts.display}
        fontSize={44}
        fontWeight={700}
        fill={colors.white}
        textAnchor="middle"
      >
        S
      </text>
    </svg>
  );
};
