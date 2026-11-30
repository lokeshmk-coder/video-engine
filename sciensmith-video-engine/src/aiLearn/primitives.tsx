import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';

/**
 * Small visuals shared by more than one aiLearn scene (guessAndCheck /
 * adjustLoop / feedbackIsTheEngine / whyItMatters). Deliberately kept
 * here as VIDEO-local helpers, not promoted to src/components/ — they're
 * specific to this "trial and correction" explainer's look, the same
 * scoping call GROWTH.md describes for scene-local patterns. Theme
 * colors/fonts only; every animation is a clamped interpolate() off
 * useCurrentFrame().
 */

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
const POP = { ...CLAMP, easing: Easing.bezier(0.34, 1.56, 0.64, 1) } as const;

/**
 * A stamped verdict mark — a ✓ (right) or ✗ (wrong) inside a ring, with a
 * quick over-shoot "stamp" on appear. Used wherever a guess gets graded.
 */
export const Verdict: React.FC<{
  kind: 'right' | 'wrong';
  x: number;
  y: number;
  appearAt: number;
  r?: number;
}> = ({ kind, x, y, appearAt, r = 70 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [appearAt, appearAt + 12], [0, 1], POP);
  if (p <= 0) return null;
  const right = kind === 'right';
  const tint = right ? colors.green : colors.orange;
  const deep = right ? colors.greenDark : colors.orangeDark;
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`} opacity={Math.min(1, p * 1.4)}>
      <circle r={r} fill={right ? colors.greenTint : colors.orangeTint} stroke={tint} strokeWidth={8} />
      {right ? (
        <path
          d={`M ${-r * 0.42} 0 L ${-r * 0.1} ${r * 0.34} L ${r * 0.46} ${-r * 0.34}`}
          fill="none"
          stroke={deep}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <g stroke={deep} strokeWidth={12} strokeLinecap="round">
          <line x1={-r * 0.4} y1={-r * 0.4} x2={r * 0.4} y2={r * 0.4} />
          <line x1={-r * 0.4} y1={r * 0.4} x2={r * 0.4} y2={-r * 0.4} />
        </g>
      )}
    </g>
  );
};

/**
 * A whole-number readout that counts UP toward a series of target values
 * as the scene plays. `steps` is [localFrame, value] pairs; between two
 * steps the shown number eases from the earlier value to the later one,
 * so it reads as a fast-climbing tally rather than snapping. Rendered in
 * the mono face, right-aligned feel via textAnchor.
 */
export const CountUp: React.FC<{
  steps: [number, number][];
  x: number;
  y: number;
  fontSize?: number;
  color?: string;
  label?: string;
}> = ({ steps, x, y, fontSize = 64, color = colors.ink, label }) => {
  const frame = useCurrentFrame();
  let value = steps[0][1];
  for (let i = 0; i < steps.length - 1; i++) {
    const [f0, v0] = steps[i];
    const [f1, v1] = steps[i + 1];
    if (frame >= f1) {
      value = v1;
    } else if (frame > f0) {
      const t = interpolate(frame, [f0, f1], [0, 1], STD);
      // ease the exponent so big jumps (100 → 10,000) feel like a spin-up
      value = Math.round(interpolate(t, [0, 1], [v0, v1]));
      break;
    }
  }
  const shown = Math.round(value).toLocaleString('en-US');
  return (
    <g transform={`translate(${x} ${y})`}>
      {label && (
        <text
          textAnchor="middle"
          y={-fontSize * 0.9}
          fontFamily={fonts.mono}
          fontSize={fontSize * 0.34}
          fontWeight={700}
          letterSpacing={4}
          fill={colors.inkFaint}
        >
          {label}
        </text>
      )}
      <text textAnchor="middle" fontFamily={fonts.mono} fontSize={fontSize} fontWeight={700} fill={color}>
        {shown}
      </text>
    </g>
  );
};

/**
 * A horizontal 0–100% meter. `steps` is [localFrame, percent] pairs, eased
 * between points the same way CountUp works. The fill is teal below the
 * `goodAt` mark and green at/above it, so "it's getting there" and "it's
 * usually right now" read as visually distinct without a second element.
 */
export const AccuracyMeter: React.FC<{
  steps: [number, number][];
  x: number;
  y: number;
  w?: number;
  h?: number;
  goodAt?: number;
  caption?: string;
}> = ({ steps, x, y, w = 520, h = 34, goodAt = 80, caption = 'HOW OFTEN IT’S RIGHT' }) => {
  const frame = useCurrentFrame();
  let pct = steps[0][1];
  for (let i = 0; i < steps.length - 1; i++) {
    const [f0, v0] = steps[i];
    const [f1, v1] = steps[i + 1];
    if (frame >= f1) pct = v1;
    else if (frame > f0) {
      pct = interpolate(frame, [f0, f1], [v0, v1], STD);
      break;
    }
  }
  const clamped = Math.max(0, Math.min(100, pct));
  const fill = clamped >= goodAt ? colors.green : colors.teal;
  return (
    <g transform={`translate(${x} ${y})`}>
      <text
        x={0}
        y={-18}
        fontFamily={fonts.mono}
        fontSize={15}
        fontWeight={700}
        letterSpacing={3}
        fill={colors.inkFaint}
      >
        {caption}
      </text>
      <rect x={0} y={0} width={w} height={h} rx={h / 2} fill={colors.paperLine} />
      <rect x={0} y={0} width={Math.max(h, (w * clamped) / 100)} height={h} rx={h / 2} fill={fill} />
      <text
        x={w + 18}
        y={h - 6}
        fontFamily={fonts.mono}
        fontSize={h * 0.9}
        fontWeight={700}
        fill={fill}
      >
        {Math.round(clamped)}%
      </text>
    </g>
  );
};

export const primitiveEasings = { CLAMP, STD, POP };
