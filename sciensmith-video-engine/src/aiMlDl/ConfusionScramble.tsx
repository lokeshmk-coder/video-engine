import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl v2's `hook` scene.
 *
 * The three terms — "AI" / "Machine Learning" / "Deep Learning" — fly into
 * a single overlapping cluster and jitter chaotically (position wobble,
 * rotation wobble, scale pulse) while the narration rattles them off as if
 * they were interchangeable. Then, as the hook turns ("...like they mean
 * the same thing. They don't."), the cluster resolves: jitter damps to
 * zero, the three slide apart into a clean, evenly-spaced vertical stack —
 * three visibly distinct things — an accent rule draws under each, and it
 * holds there for the rest of the scene.
 *
 * Nothing shared with the archived v1 build. Pure inline text + transforms;
 * no SVG, no external component. All motion is deterministic
 * (`useCurrentFrame()` + seeded sines), so renders are reproducible.
 *
 * TIMING (all LOCAL frames; `hook` scene runs 0–366, from the real Brian
 * narration — see out/aimldl-v2-phrases/TABLE.txt):
 *   term "AI"               enters f0    ("AI.")
 *   term "Machine Learning" enters f29   ("Machine learning.")
 *   term "Deep Learning"    enters f71   ("Deep learning.")  ← peak scramble
 *     is ~f75–110: the moment all three are in and still fully chaotic.
 *   resolveFrom .. resolveTo  f75 .. f155  — the cluster separates while
 *     "People use these words like they mean the same thing." is spoken
 *     (f111), fully settled before "They don't." lands (f187).
 *   settled hold             f155 .. 366  — static three-row stack + accent
 *     rules hold through the final lines ("...once you see it, you'll never
 *     mix them up again.", last phrase f317, audio ends ~f355), so nothing
 *     looks finished while the sentence is still going.
 * Defaults below encode those values; the scene passes them from
 * Timeline.ts.
 */

export type ScrambleTerm = {
  text: string;
  /** LOCAL frame this term flies into the cluster — its spoken moment. */
  appearAt: number;
  /** Deterministic jitter seed, so the three never move in lockstep. */
  seed: number;
  /**
   * Per-term font multiplier. "AI" is two glyphs against two long
   * phrases; without this it reads as the small one. Default 1.
   */
  fontScale?: number;
};

export type ConfusionScrambleProps = {
  /** Center of the settled three-row stack, composition px. */
  x: number;
  y: number;
  /** Vertical gap between settled rows. */
  rowGap?: number;
  fontSize?: number;
  /** Frame the cluster starts resolving (chaos amount begins 1→0). */
  resolveFrom: number;
  /** Frame the cluster is fully settled (chaos amount reaches 0). */
  resolveTo: number;
  terms: [ScrambleTerm, ScrambleTerm, ScrambleTerm];
};

export const DEFAULT_SCRAMBLE_TERMS: [ScrambleTerm, ScrambleTerm, ScrambleTerm] = [
  { text: 'AI', appearAt: 0, seed: 1, fontScale: 1.32 },
  { text: 'Machine Learning', appearAt: 29, seed: 2 },
  { text: 'Deep Learning', appearAt: 71, seed: 3 },
];

const STD = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(...easing.standard) } as const;

/**
 * Seeded pseudo-chaotic offset for one term at a given frame. Three
 * out-of-phase sines per channel — visually irregular, fully deterministic.
 * Returned amounts are at FULL chaos; the caller scales them by the
 * current chaos amount.
 */
const jitter = (frame: number, seed: number) => {
  const t = frame;
  const dx =
    Math.sin(t * 0.55 + seed * 2.1) * 38 +
    Math.sin(t * 1.23 + seed * 4.7) * 21 +
    Math.sin(t * 2.03 + seed * 1.3) * 11;
  const dy =
    Math.cos(t * 0.61 + seed * 3.3) * 32 +
    Math.cos(t * 1.09 + seed * 5.1) * 17 +
    Math.cos(t * 1.87 + seed * 2.9) * 9;
  const rot =
    Math.sin(t * 0.5 + seed * 1.7) * 13 +
    Math.sin(t * 1.4 + seed * 3.1) * 7; // degrees
  const scalePulse =
    Math.sin(t * 0.8 + seed * 2.5) * 0.06 +
    Math.sin(t * 1.63 + seed * 1.1) * 0.035;
  return { dx, dy, rot, scalePulse };
};

const ScrambleWord: React.FC<{
  term: ScrambleTerm;
  row: number; // -1 / 0 / +1
  cx: number;
  cy: number;
  rowGap: number;
  fontSize: number;
  resolveFrom: number;
  resolveTo: number;
}> = ({ term, row, cx, cy, rowGap, fontSize, resolveFrom, resolveTo }) => {
  const frame = useCurrentFrame();

  // 1 while scrambling, 0 once fully settled.
  const chaos = 1 - interpolate(frame, [resolveFrom, resolveTo], [0, 1], STD);

  // Entrance: fade + fly-in from a per-seed direction, decaying over 12f.
  const entered = interpolate(frame, [term.appearAt, term.appearAt + 12], [0, 1], STD);
  const flyDist = (1 - entered) * 150;
  const flyAngle = term.seed * 2.4;
  const flyX = Math.cos(flyAngle) * flyDist;
  const flyY = Math.sin(flyAngle) * flyDist;
  const enterScale = interpolate(entered, [0, 1], [0.62, 1]);

  // Settled position (spread stack) vs cluster position (near-collapsed,
  // tiny per-row offset so they overlap but aren't pixel-identical).
  const settledY = cy + row * rowGap;
  const clusterY = cy + row * 8;
  const baseX = cx;
  const baseY = settledY + (clusterY - settledY) * chaos;

  const j = jitter(frame, term.seed);
  const posX = baseX + flyX + j.dx * chaos;
  const posY = baseY + flyY + j.dy * chaos;
  const rot = j.rot * chaos;
  const scale = enterScale * (1 + j.scalePulse * chaos);

  // Accent rule under the settled term — draws L→R just as it settles,
  // then holds. Gated to only show once the scramble is essentially over.
  const ruleDraw = interpolate(frame, [resolveTo - 8, resolveTo + 14], [0, 1], STD);
  const ruleOpacity = interpolate(frame, [resolveTo - 10, resolveTo + 4], [0, 1], STD);

  return (
    <div
      style={{
        position: 'absolute',
        left: posX,
        top: posY,
        transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`,
        opacity: entered,
        fontFamily: fonts.display,
        fontSize: fontSize * (term.fontScale ?? 1),
        fontWeight: 700,
        letterSpacing: -1,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: colors.ink,
      }}
    >
      <span style={{ position: 'relative', display: 'inline-block' }}>
        {term.text}
        <span
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: -18,
            height: 5,
            borderRadius: 3,
            backgroundColor: colors.aiAccent,
            opacity: ruleOpacity,
            transform: `scaleX(${ruleDraw})`,
            transformOrigin: 'left center',
          }}
        />
      </span>
    </div>
  );
};

export const ConfusionScramble: React.FC<ConfusionScrambleProps> = ({
  x,
  y,
  rowGap = 165,
  fontSize = 80,
  resolveFrom,
  resolveTo,
  terms,
}) => {
  return (
    <>
      {terms.map((term, i) => (
        <ScrambleWord
          key={term.text}
          term={term}
          row={i - 1}
          cx={x}
          cy={y}
          rowGap={rowGap}
          fontSize={fontSize}
          resolveFrom={resolveFrom}
          resolveTo={resolveTo}
        />
      ))}
    </>
  );
};
