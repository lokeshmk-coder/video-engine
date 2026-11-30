import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing } from '../theme';

export type PowerPlantIconProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  size?: number;
  appearAt: number;
};

/**
 * Small brand-style line-art icon: a power plant cooling tower — the
 * classic concave-sided, wide-based silhouette, with steam rising above
 * it. Deliberately a different silhouette from BikeLightIcon/
 * HandCrankFlashlightIcon (wide base vs. small compact shapes) so all
 * three read apart at a glance, even muted. Same entrance pattern as
 * Battery/Bulb (scale + fade in from appearAt).
 */
export const PowerPlantIcon: React.FC<PowerPlantIconProps> = ({ x, y, size = 120, appearAt }) => {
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
      {/* ground */}
      <line x1={10} y1={104} x2={110} y2={104} stroke={colors.inkSoft} strokeWidth={4} strokeLinecap="round" />
      {/* cooling tower — concave sides, wide base */}
      <path
        d="M 28 104 C 24 70, 30 46, 42 32 Q 60 20 78 32 C 90 46, 96 70, 92 104 Z"
        fill={colors.white}
        stroke={colors.green}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      {/* steam */}
      <circle cx={48} cy={16} r={7} fill={colors.inkFaint} opacity={0.7} />
      <circle cx={62} cy={8} r={9} fill={colors.inkFaint} opacity={0.7} />
      <circle cx={76} cy={17} r={6} fill={colors.inkFaint} opacity={0.7} />
    </svg>
  );
};
