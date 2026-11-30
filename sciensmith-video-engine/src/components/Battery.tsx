import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';

export type BatteryProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  /** Rotate the symbol (e.g. 90 to stand it up vertically in a circuit). */
  rotation?: number;
  appearAt: number;
};

/**
 * SVG battery symbol — rounded body, a protruding terminal cap on the
 * right, and +/- markers. Scales in from its center on appear.
 */
export const Battery: React.FC<BatteryProps> = ({
  x,
  y,
  width = 220,
  height = 110,
  rotation = 0,
  appearAt,
}) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [appearAt, appearAt + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const scale = interpolate(progress, [0, 1], [0.55, 1]);
  const opacity = progress;

  const capWidth = width * 0.06;
  const capHeight = height * 0.5;

  return (
    <svg
      width={width + capWidth}
      height={height}
      viewBox={`0 0 ${width + capWidth} ${height}`}
      style={{
        position: 'absolute',
        left: x - (width + capWidth) / 2,
        top: y - height / 2,
        opacity,
        transform: `scale(${scale}) rotate(${rotation}deg)`,
        transformOrigin: 'center',
        overflow: 'visible',
      }}
    >
      {/* body */}
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={14}
        fill={colors.white}
        stroke={colors.teal}
        strokeWidth={7}
      />
      {/* cell divider lines, purely decorative */}
      {[0.32, 0.5, 0.68].map((t) => (
        <line
          key={t}
          x1={width * t}
          y1={height * 0.2}
          x2={width * t}
          y2={height * 0.8}
          stroke={colors.tealTint}
          strokeWidth={6}
        />
      ))}
      {/* terminal cap, right side (+) */}
      <rect
        x={width}
        y={(height - capHeight) / 2}
        width={capWidth}
        height={capHeight}
        rx={4}
        fill={colors.tealDark}
      />
      {/* + marker */}
      <text
        x={width - 26}
        y={height / 2 + 12}
        fontFamily={fonts.mono}
        fontSize={44}
        fontWeight={700}
        fill={colors.tealDark}
        textAnchor="middle"
      >
        +
      </text>
      {/* - marker */}
      <text
        x={26}
        y={height / 2 + 10}
        fontFamily={fonts.mono}
        fontSize={44}
        fontWeight={700}
        fill={colors.inkSoft}
        textAnchor="middle"
      >
        −
      </text>
    </svg>
  );
};
