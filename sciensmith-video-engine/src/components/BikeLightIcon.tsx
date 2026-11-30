import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing } from '../theme';

export type BikeLightIconProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  size?: number;
  appearAt: number;
};

/**
 * Small brand-style line-art icon: a bike light — a lamp housing with a
 * beam fanning out to one side. Same entrance pattern as Battery/Bulb
 * (scale + fade in from appearAt), same "outline in the accent color,
 * glow in orange" convention Bulb itself uses for anything lit.
 */
export const BikeLightIcon: React.FC<BikeLightIconProps> = ({ x, y, size = 120, appearAt }) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [appearAt, appearAt + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const scale = interpolate(progress, [0, 1], [0.6, 1]);
  const opacity = progress;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: 'center',
        overflow: 'visible',
      }}
    >
      {/* mounting stem */}
      <line x1={45} y1={86} x2={33} y2={107} stroke={colors.inkSoft} strokeWidth={6} strokeLinecap="round" />
      {/* lamp housing */}
      <circle cx={45} cy={60} r={26} fill={colors.white} stroke={colors.teal} strokeWidth={6} />
      <circle cx={45} cy={60} r={11} fill={colors.orange} />
      {/* beam, fanning right */}
      <line x1={70} y1={48} x2={98} y2={36} stroke={colors.orange} strokeWidth={5} strokeLinecap="round" />
      <line x1={73} y1={60} x2={104} y2={60} stroke={colors.orange} strokeWidth={5} strokeLinecap="round" />
      <line x1={70} y1={72} x2={98} y2={84} stroke={colors.orange} strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
};
