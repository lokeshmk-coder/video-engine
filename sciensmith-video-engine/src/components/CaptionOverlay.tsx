import React from 'react';
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { captionStyle } from '../theme';

export type CaptionEntry = {
  /** Absolute composition frame the caption becomes visible — the same `from` its scene's own Sequence uses. */
  from: number;
  /** How long it stays visible — the same `durationInFrames` its scene uses. */
  durationInFrames: number;
  /** The caption text — the same narration line that scene's audio speaks. */
  text: string;
};

export type CaptionOverlayProps = {
  captions: CaptionEntry[];
  /** Frames the fade in/out takes at each caption's own edges. */
  fadeFrames?: number;
};

/**
 * Burned-in (hard) captions — text drawn directly into the video frames,
 * not just a separate file uploaded alongside it. One caption per scene,
 * shown for that scene's exact `[from, from + durationInFrames)` window —
 * the same numbers Timeline.ts already computes from real narration
 * audio, so this needs no new timing data and can never drift out of
 * sync with a scene's own `<Audio>`.
 *
 * Render this once, as a flat layer *after* every scene's own Sequence in
 * the composition (later in the JSX tree = on top, in standard DOM
 * stacking) — deliberately not embedded inside each scene's own content.
 * That keeps a scene's own effects (a `SceneTransition` crossfade,
 * `currentAppears`' push-in scale) from ever touching the caption's
 * legibility or position — captions stay flat, stable, and bottom-anchored
 * no matter what a scene is doing visually underneath.
 */
export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({ captions, fadeFrames = 15 }) => {
  return (
    <>
      {captions.map((caption, i) => (
        <Sequence key={i} from={caption.from} durationInFrames={caption.durationInFrames}>
          <Caption text={caption.text} durationInFrames={caption.durationInFrames} fadeFrames={fadeFrames} />
        </Sequence>
      ))}
    </>
  );
};

const Caption: React.FC<{ text: string; durationInFrames: number; fadeFrames: number }> = ({
  text,
  durationInFrames,
  fadeFrames,
}) => {
  const frame = useCurrentFrame();
  const inOpacity = interpolate(frame, [0, fadeFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const outOpacity = interpolate(frame, [durationInFrames - fadeFrames, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(inOpacity, outOpacity);

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', pointerEvents: 'none' }}>
      <div
        style={{
          opacity,
          marginBottom: captionStyle.bottomMargin,
          maxWidth: captionStyle.maxWidth,
          padding: `${captionStyle.paddingY}px ${captionStyle.paddingX}px`,
          borderRadius: captionStyle.borderRadius,
          backgroundColor: captionStyle.backgroundColor,
          fontFamily: captionStyle.fontFamily,
          fontSize: captionStyle.fontSize,
          fontWeight: captionStyle.fontWeight,
          lineHeight: captionStyle.lineHeight,
          color: captionStyle.color,
          textAlign: 'center',
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
