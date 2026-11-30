import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing } from '../theme';

export type BulbProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  size?: number;
  /** Frame the bulb scales in. */
  appearAt?: number;
  /** Frame it lights up. Leave undefined to keep it unlit for the whole scene. */
  litAt?: number;
  /** Frame it goes back dark (e.g. the circuit breaks). Only meaningful if litAt is set. */
  darkAt?: number;
};

/**
 * SVG lightbulb with a zig-zag filament. Scales in unlit on appear (a
 * one-time arrival — standard easing), then transitions to a lit glow
 * state at `litAt` via a drop-shadow filter.
 */
export const Bulb: React.FC<BulbProps> = ({ x, y, size = 220, appearAt = 0, litAt, darkAt }) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [appearAt, appearAt + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const litProgress =
    litAt === undefined
      ? 0
      : interpolate(frame, [litAt, litAt + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(...easing.standard),
        });

  // Fades back out faster than it lit up — a circuit breaking reads as a
  // snap-off, not a slow dim.
  const darkProgress =
    darkAt === undefined
      ? 0
      : interpolate(frame, [darkAt, darkAt + 12], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(...easing.standard),
        });

  const lit = Math.max(0, litProgress - darkProgress);

  const scale = interpolate(appear, [0, 1], [0.6, 1]);
  const opacity = appear;

  const glassStroke = lit > 0.02 ? colors.orange : colors.inkFaint;
  const filamentColor = lit > 0.02 ? colors.orange : colors.inkFaint;
  const glowRadius = interpolate(lit, [0, 1], [0, size * 0.35]);

  const bulbR = size * 0.32;
  const bulbCx = size / 2;
  const bulbCy = size * 0.4;
  const baseWidth = size * 0.28;
  const baseHeight = size * 0.22;

  return (
    <svg
      width={size}
      height={size * 1.35}
      viewBox={`0 0 ${size} ${size * 1.35}`}
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - (size * 1.35) / 2,
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: 'center',
        overflow: 'visible',
      }}
    >
      <g style={{ filter: lit > 0.02 ? `drop-shadow(0 0 ${glowRadius}px ${colors.orange})` : 'none' }}>
        {/* glass envelope */}
        <circle
          cx={bulbCx}
          cy={bulbCy}
          r={bulbR}
          fill={lit > 0.02 ? colors.orangeTint : colors.white}
          stroke={glassStroke}
          strokeWidth={7}
        />
        {/* screw base */}
        <rect
          x={bulbCx - baseWidth / 2}
          y={bulbCy + bulbR - 6}
          width={baseWidth}
          height={baseHeight}
          rx={6}
          fill={colors.inkSoft}
        />
        {[0.28, 0.48, 0.68].map((t) => (
          <line
            key={t}
            x1={bulbCx - baseWidth / 2}
            y1={bulbCy + bulbR - 6 + baseHeight * t}
            x2={bulbCx + baseWidth / 2}
            y2={bulbCy + bulbR - 6 + baseHeight * t}
            stroke={colors.paper}
            strokeWidth={3}
          />
        ))}
        {/* filament, zig-zag */}
        <path
          d={`M ${bulbCx - bulbR * 0.45} ${bulbCy + bulbR * 0.35}
              L ${bulbCx - bulbR * 0.2} ${bulbCy - bulbR * 0.35}
              L ${bulbCx} ${bulbCy + bulbR * 0.25}
              L ${bulbCx + bulbR * 0.2} ${bulbCy - bulbR * 0.35}
              L ${bulbCx + bulbR * 0.45} ${bulbCy + bulbR * 0.35}`}
          fill="none"
          stroke={filamentColor}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* leads into the base */}
        <line
          x1={bulbCx - bulbR * 0.45}
          y1={bulbCy + bulbR * 0.35}
          x2={bulbCx - bulbR * 0.3}
          y2={bulbCy + bulbR * 0.9}
          stroke={filamentColor}
          strokeWidth={5}
        />
        <line
          x1={bulbCx + bulbR * 0.45}
          y1={bulbCy + bulbR * 0.35}
          x2={bulbCx + bulbR * 0.3}
          y2={bulbCy + bulbR * 0.9}
          stroke={filamentColor}
          strokeWidth={5}
        />
      </g>
    </svg>
  );
};
