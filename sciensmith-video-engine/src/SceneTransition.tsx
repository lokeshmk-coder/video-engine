import React from 'react';
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from 'remotion';

export type SceneTransitionProps = {
  /** The scene's real start frame — exactly what Timeline.ts's buildScenes() computed from measured narration audio. */
  from: number;
  /** The scene's real duration — same source. */
  durationInFrames: number;
  /** Is there a previous scene to crossfade in from? false for the first scene in a composition. */
  hasPrev: boolean;
  /** Is there a next scene to crossfade out into? false for the last scene. */
  hasNext: boolean;
  /** How many frames the crossfade lasts at a boundary this scene touches. */
  transitionFrames?: number;
  children: React.ReactNode;
};

/**
 * Wraps one scene's content (Audio + visuals) with a short opacity
 * crossfade at each boundary it shares with a neighbor, replacing a hard
 * cut.
 *
 * The scene's own internal timing is completely unaffected: `from` is
 * never shifted (unlike an earlier version of this component, which
 * nested a nested Sequence at a `fadeIn` offset — that shifted nothing
 * timing-wise, but *unmounted* the scene's content at exactly its natural
 * end, before the extended fade-out window it was supposed to fade
 * through, leaving nothing to fade and rendering blank). Instead, only
 * the *end* of this scene's own Sequence extends forward, by
 * `transitionFrames`, when there's a next scene — content and `<Audio>`
 * both stay mounted through that extra window, so there's something to
 * fade. `from` itself is untouched, so every child's useCurrentFrame()
 * still reads exactly 0 at the real audio start, same as before this
 * component existed.
 *
 * The fade-*in* for this same scene doesn't need any structural
 * extension at all: it's just an opacity ramp over this scene's own
 * first `transitionFrames`, which overlaps with the *previous* scene's
 * (separately extended) fade-out tail — the two ramps cover the exact
 * same composition-frame window from opposite directions, which is what
 * makes it read as one continuous crossfade rather than two unrelated
 * fades.
 *
 * `<Audio>` is unaffected by the extended window on the outgoing side:
 * Remotion's `<Audio>` plays its source from local frame 0 and simply
 * produces silence once the source's own (measured, exact) duration is
 * exhausted — it doesn't loop or replay — so the extra `transitionFrames`
 * at the tail of an outgoing scene's Sequence never re-triggers or
 * extends its narration, only its visuals fade through that window.
 *
 * Introduced for "How Generators Work" as a general scene-transition
 * technique — not yet retrofitted to How Electricity Flows, How Magnets
 * Work, or How a Simple Electric Motor Works, which still hard-cut
 * between scenes. See ARCHITECTURE.md's per-video conventions section
 * for that follow-up.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  from,
  durationInFrames,
  hasPrev,
  hasNext,
  transitionFrames = 15,
  children,
}) => {
  const fadeIn = hasPrev ? transitionFrames : 0;
  const fadeOut = hasNext ? transitionFrames : 0;
  // Extend forward only — never shift `from` backward. See the header
  // comment for why: content needs to stay mounted through its own
  // fade-out tail, but nothing about the real audio start should move.
  const outerDuration = durationInFrames + fadeOut;

  return (
    <Sequence from={from} durationInFrames={outerDuration}>
      <CrossfadeOpacity fadeIn={fadeIn} fadeOut={fadeOut} outerDuration={outerDuration}>
        {children}
      </CrossfadeOpacity>
    </Sequence>
  );
};

const CrossfadeOpacity: React.FC<{ fadeIn: number; fadeOut: number; outerDuration: number; children: React.ReactNode }> = ({
  fadeIn,
  fadeOut,
  outerDuration,
  children,
}) => {
  const frame = useCurrentFrame();

  // Two independent ramps, combined with Math.min, rather than one
  // multi-point interpolate() call — avoids duplicate breakpoints (e.g.
  // [0, 0, ...]) when fadeIn or fadeOut is 0 for the first/last scene in
  // a composition, which interpolate() rejects as not strictly monotonic.
  const inOpacity =
    fadeIn > 0 ? interpolate(frame, [0, fadeIn], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  const outOpacity =
    fadeOut > 0
      ? interpolate(frame, [outerDuration - fadeOut, outerDuration], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1;
  const opacity = Math.min(inOpacity, outOpacity);

  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};
