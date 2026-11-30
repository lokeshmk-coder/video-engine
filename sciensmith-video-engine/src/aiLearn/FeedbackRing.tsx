import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';
import { AccuracyMeter, CountUp } from './primitives';

/**
 * SCENE-LOCAL pattern for aiLearn's `feedbackIsTheEngine` beat (dur 444f,
 * LOCAL frames below — real Josh narration, out/ailearn-phrases/WORDS.txt).
 *
 * The three-node loop of the previous scene collapses into ONE spinning
 * ring — a single circular arrow turning steadily. A TIMES tally races
 * from ten thousand into the tens of millions; the "how often it's right"
 * meter climbs off adjustLoop's ~25% up past 90% and turns green
 * ("usually right"). On "That loop — try, check, adjust" the three words
 * drop onto the ring at 120° spacing, each on its own spoken word.
 *
 *   f0–20   ring appears, already turning; meter picks up at ~26%
 *   f70   "millions of times"   — tally into the millions
 *   f194  "usually right."      — meter crosses into green
 *   f270  "try,"                — TRY lands on the ring
 *   f300  "check,"              — CHECK lands
 *   f326  "adjust,"             — ADJUST lands
 *   f380  "the whole secret"    — caption under the ring firms up
 */

export type FeedbackRingProps = {
  x: number;
  y: number;
  ringInAt: number;
  degPerFrame: number;
  timesSteps: [number, number][];
  accuracySteps: [number, number][];
  wordAppearAt: { TRY: number; CHECK: number; ADJUST: number };
  secretAt: number;
};

export const DEFAULT_FEEDBACKRING: Omit<FeedbackRingProps, 'x' | 'y'> = {
  ringInAt: 0,
  degPerFrame: 2.4,
  timesSteps: [
    [10, 10000],
    [80, 300000],
    [165, 5000000],
    [300, 24000000],
    [444, 24000000],
  ],
  accuracySteps: [
    [10, 26],
    [120, 55],
    [200, 88],
    [240, 92],
    [444, 92],
  ],
  wordAppearAt: { TRY: 270, CHECK: 300, ADJUST: 326 },
  secretAt: 380,
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
const POP = { ...CLAMP, easing: Easing.bezier(0.34, 1.56, 0.64, 1) } as const;

const R = 190;

// arc path from startDeg to endDeg (clockwise) at radius r
const arcPath = (startDeg: number, endDeg: number, r: number) => {
  const p = (d: number) => {
    const a = (d * Math.PI) / 180;
    return `${Math.cos(a) * r} ${Math.sin(a) * r}`;
  };
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${p(startDeg)} A ${r} ${r} 0 ${large} 1 ${p(endDeg)}`;
};

const RingWord: React.FC<{ label: string; ang: number; appearAt: number }> = ({ label, ang, appearAt }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [appearAt, appearAt + 14], [0, 1], POP);
  if (p <= 0) return null;
  const a = (ang * Math.PI) / 180;
  const rr = R + 4;
  const x = Math.cos(a) * rr;
  const y = Math.sin(a) * rr;
  const w = label.length * 20 + 44;
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`} opacity={Math.min(1, p * 1.3)}>
      <rect x={-w / 2} y={-27} width={w} height={54} rx={27} fill={colors.aiAccent} />
      <text textAnchor="middle" y={9} fontFamily={fonts.mono} fontSize={26} fontWeight={700} letterSpacing={3} fill={colors.white}>
        {label}
      </text>
    </g>
  );
};

export const FeedbackRing: React.FC<FeedbackRingProps> = ({
  x,
  y,
  ringInAt,
  degPerFrame,
  timesSteps,
  accuracySteps,
  wordAppearAt,
  secretAt,
}) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [ringInAt, ringInAt + 20], [0, 1], STD);
  const rot = frame * degPerFrame;
  const secret = interpolate(frame, [secretAt, secretAt + 18], [0, 1], STD);

  return (
    <svg
      width={video.width}
      height={video.height}
      viewBox={`0 0 ${video.width} ${video.height}`}
      style={{ position: 'absolute', inset: 0 }}
    >
      <text
        x={x}
        y={y - R - 150}
        textAnchor="middle"
        fontFamily={fonts.mono}
        fontSize={20}
        fontWeight={700}
        letterSpacing={6}
        fill={colors.inkFaint}
        opacity={inP}
      >
        THE WHOLE THING, ONE LOOP
      </text>

      <g transform={`translate(${x} ${y})`} opacity={inP}>
        {/* soft halo that firms up on "the whole secret" */}
        <circle r={R + 26} fill={colors.aiAccentTint} opacity={0.25 + secret * 0.5} />

        {/* the spinning circular arrow */}
        <g transform={`rotate(${rot}) scale(${interpolate(inP, [0, 1], [0.7, 1])})`}>
          <path d={arcPath(-90, 205, R)} fill="none" stroke={colors.aiAccent} strokeWidth={20} strokeLinecap="round" />
          {/* arrowhead at the leading end (205°) */}
          <g
            transform={(() => {
              const a = (205 * Math.PI) / 180;
              return `translate(${Math.cos(a) * R} ${Math.sin(a) * R}) rotate(${205 + 90})`;
            })()}
          >
            <path d="M -22 -18 L 20 0 L -22 18 Z" fill={colors.aiAccent} />
          </g>
        </g>

        {/* fixed labels dropping onto the ring on their spoken words */}
        <RingWord label="TRY" ang={-90} appearAt={wordAppearAt.TRY} />
        <RingWord label="CHECK" ang={30} appearAt={wordAppearAt.CHECK} />
        <RingWord label="ADJUST" ang={150} appearAt={wordAppearAt.ADJUST} />

        <text
          textAnchor="middle"
          y={10}
          fontFamily={fonts.display}
          fontSize={34}
          fontWeight={700}
          fill={colors.ink}
          opacity={secret}
        >
          the whole secret
        </text>
      </g>

      <g opacity={inP}>
        <CountUp steps={timesSteps} x={x - 340} y={y + R + 170} label="TIMES" color={colors.ink} fontSize={58} />
        <AccuracyMeter steps={accuracySteps} x={x + 10} y={y + R + 138} w={460} goodAt={80} />
      </g>
    </svg>
  );
};
