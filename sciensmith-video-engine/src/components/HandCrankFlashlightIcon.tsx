import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing } from '../theme';

export type HandCrankFlashlightIconProps = {
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  size?: number;
  appearAt: number;
};

/**
 * Small brand-style line-art icon: a hand-crank flashlight — a cylindrical
 * body with a lit lens at the front and a crank handle at the back. Same
 * entrance pattern as Battery/Bulb (scale + fade in from appearAt).
 */
export const HandCrankFlashlightIcon: React.FC<HandCrankFlashlightIconProps> = ({ x, y, size = 120, appearAt }) => {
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
      {/* crank handle, at the back */}
      <line x1={15} y1={61} x2={4} y2={44} stroke={colors.inkSoft} strokeWidth={5} strokeLinecap="round" />
      <circle cx={4} cy={44} r={6} fill={colors.inkSoft} />
      <circle cx={15} cy={61} r={9} fill={colors.white} stroke={colors.inkSoft} strokeWidth={5} />
      {/* body */}
      <rect x={20} y={48} width={68} height={26} rx={13} fill={colors.white} stroke={colors.orange} strokeWidth={6} />
      {/* lit lens, at the front */}
      <circle cx={92} cy={61} r={15} fill={colors.orange} />
    </svg>
  );
};
