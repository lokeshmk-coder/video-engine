import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { accent, AccentVariant, easing, fonts } from '../theme';

export type LabelProps = {
  text: string;
  /** Center point, in composition pixel coordinates. */
  x: number;
  y: number;
  variant: AccentVariant;
  appearAt: number;
};

/**
 * Small pill-shaped text annotation with a colored tint background.
 * A one-time arrival, so it fades + slides in on the standard easing curve.
 */
export const Label: React.FC<LabelProps> = ({ text, x, y, variant, appearAt }) => {
  const frame = useCurrentFrame();
  const { base, tint } = accent(variant);

  const progress = interpolate(frame, [appearAt, appearAt + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const opacity = progress;
  const translateY = interpolate(progress, [0, 1], [14, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) translateY(${translateY}px)`,
        opacity,
        display: 'inline-flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
        padding: '12px 26px',
        borderRadius: 999,
        backgroundColor: tint,
        border: `2px solid ${base}`,
      }}
    >
      <span
        style={{
          fontFamily: fonts.display,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: 1,
          textTransform: 'uppercase',
          color: base,
        }}
      >
        {text}
      </span>
    </div>
  );
};
