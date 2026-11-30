import React from 'react';
import { Img, staticFile } from 'remotion';
import { colors, fonts } from '../theme';

/**
 * One consistent frame for every real photo in aiLearn — same border,
 * corner radius, shadow, and `objectFit: cover` crop, regardless of the
 * source photo's own aspect ratio (same approach as AIOrigin's
 * ArchivePhoto). If `src` is empty the frame renders a labelled
 * placeholder instead of failing — so the composition renders and every
 * non-photo beat stays verifiable while real images are still being
 * sourced. `alt`/label doubles as the placeholder caption.
 */
export type PhotoSpec = {
  /** Path under public/, e.g. "images/aiLearn/cat-1.jpg". Empty ⇒ placeholder. */
  src: string;
  /** object-position for the cover crop. */
  pos?: string;
  /** short human label — placeholder text + attribution anchor in CREDITS.md. */
  label?: string;
};

export const Photo: React.FC<{
  spec: PhotoSpec;
  width: number | string;
  height: number | string;
  radius?: number;
  border?: string;
  grayscale?: number;
  style?: React.CSSProperties;
}> = ({ spec, width, height, radius = 18, border, grayscale = 0, style }) => {
  const common: React.CSSProperties = {
    width,
    height,
    borderRadius: radius,
    overflow: 'hidden',
    border: border ?? `5px solid ${colors.aiAccent}`,
    boxShadow: '0 8px 24px rgba(30, 41, 59, 0.18)',
    boxSizing: 'border-box',
    ...style,
  };
  if (!spec.src) {
    return (
      <div
        style={{
          ...common,
          background: `repeating-linear-gradient(45deg, ${colors.aiAccentTint}, ${colors.aiAccentTint} 14px, ${colors.white} 14px, ${colors.white} 28px)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span
          style={{
            fontFamily: fonts.mono,
            fontSize: 22,
            fontWeight: 700,
            color: colors.inkSoft,
            letterSpacing: 2,
            textAlign: 'center',
            padding: 12,
          }}
        >
          {spec.label ?? 'PHOTO'}
        </span>
      </div>
    );
  }
  return (
    <div style={common}>
      <Img
        src={staticFile(spec.src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: spec.pos ?? 'center',
          display: 'block',
          filter: grayscale ? `grayscale(${grayscale})` : undefined,
        }}
      />
    </div>
  );
};
