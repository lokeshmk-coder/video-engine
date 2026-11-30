import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, video } from '../theme';

export type ArrowProps = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  appearAt: number;
  color?: string;
  strokeWidth?: number;
};

/**
 * A straight line with an arrowhead, annotating direction of flow.
 * A one-time arrival, so it fades/grows in on the standard easing curve.
 */
export const Arrow: React.FC<ArrowProps> = ({
  x1,
  y1,
  x2,
  y2,
  appearAt,
  color = colors.orange,
  strokeWidth = 7,
}) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [appearAt, appearAt + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLength = 22;

  const hx1 = x2 - headLength * Math.cos(angle - Math.PI / 7);
  const hy1 = y2 - headLength * Math.sin(angle - Math.PI / 7);
  const hx2 = x2 - headLength * Math.cos(angle + Math.PI / 7);
  const hy2 = y2 - headLength * Math.sin(angle + Math.PI / 7);

  // Grow from the tail point, anchored there, while fading in.
  const scale = interpolate(progress, [0, 1], [0.15, 1]);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          opacity: progress,
        }}
      >
        <g
          style={{
            transform: `translate(${x1}px, ${y1}px) scale(${scale}) translate(${-x1}px, ${-y1}px)`,
          }}
        >
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
          <polygon points={`${x2},${y2} ${hx1},${hy1} ${hx2},${hy2}`} fill={color} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
