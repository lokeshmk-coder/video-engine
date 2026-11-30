import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';

export type TitleCardProps = {
  title: string;
  subtitle?: string;
  /** Frame this card begins fading/sliding in. */
  appearAt?: number;
  /** How long the entrance animation takes, in frames. */
  appearDuration?: number;
  /** 'light' (default): paper background, ink text. 'dark': teal background, white text — for brand/outro cards. */
  variant?: 'light' | 'dark';
};

/**
 * Full-screen title card. Fades in and slides up from below on appear —
 * a one-time "arrival", so it uses the standard easing curve.
 */
export const TitleCard: React.FC<TitleCardProps> = ({
  title,
  subtitle,
  appearAt = 0,
  appearDuration = 24,
  variant = 'light',
}) => {
  const frame = useCurrentFrame();
  const isDark = variant === 'dark';

  const progress = interpolate(frame, [appearAt, appearAt + appearDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

  const opacity = progress;
  const translateY = interpolate(progress, [0, 1], [40, 0]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isDark ? colors.teal : colors.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          textAlign: 'center',
          padding: '0 120px',
        }}
      >
        <div
          style={{
            // The dark variant is the brand wordmark (outro) — its own
            // distinctive face, not the general title/label font.
            fontFamily: isDark ? fonts.wordmark : fonts.display,
            fontSize: 96,
            fontWeight: 700,
            color: isDark ? colors.white : colors.ink,
            letterSpacing: -1,
            lineHeight: 1.1,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              marginTop: 24,
              fontFamily: fonts.body,
              fontSize: 36,
              fontWeight: 400,
              color: isDark ? colors.tealTint : colors.inkSoft,
            }}
          >
            {subtitle}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 32,
            width: 120,
            height: 6,
            borderRadius: 3,
            backgroundColor: colors.orange,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
