import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';
import { AccuracyMeter, CountUp } from './primitives';

/**
 * SCENE-LOCAL pattern for aiLearn's `adjustLoop` beat (dur 281f, LOCAL
 * frames below — real Josh narration, out/ailearn-phrases/WORDS.txt).
 *
 * A three-node cycle — GUESS → CHECK → TWEAK → (round again) — with a
 * glowing token running clockwise around it. Every time the token reaches
 * CHECK it flashes a small ✗ and fires a "clue" spark across to TWEAK:
 * the wrong guess isn't wasted, it's what the next tweak is made from. A
 * TRIES tally spins up (1 → 100 → 10,000) and a "how often it's right"
 * meter nudges up a sliver each lap — still low by the end (~25%): this
 * beat is "a little better", not "usually right" yet (that's the next
 * scene, FeedbackRing).
 *
 *   f0–24    loop scaffold fades in
 *   f30      token starts running (48f per lap)
 *   f25   "…wrong guess…"      — first lap
 *   f85   "it's a clue."       — clue spark emphasised
 *   f131  "tweaks itself"      — TWEAK node pulses
 *   f178  "a tiny bit"         — meter's biggest single nudge
 *   f258  "a little better."   — a small green ▲ ticks onto the meter
 */

export type AdjustLoopProps = {
  x: number;
  y: number;
  scaffoldAt: number;
  tokenStartAt: number;
  lapFrames: number;
  triesSteps: [number, number][];
  accuracySteps: [number, number][];
  betterTickAt: number;
  tweakPulseAt: number;
};

export const DEFAULT_ADJUSTLOOP: Omit<AdjustLoopProps, 'x' | 'y'> = {
  scaffoldAt: 0,
  tokenStartAt: 30,
  lapFrames: 48,
  triesSteps: [
    [30, 1],
    [110, 100],
    [205, 10000],
    [281, 10000],
  ],
  accuracySteps: [
    [30, 8],
    [90, 12],
    [140, 16],
    [190, 20],
    [250, 25],
    [281, 25],
  ],
  betterTickAt: 258,
  tweakPulseAt: 131,
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;

const R = 205;
const NODE_ANG = { GUESS: -90, CHECK: 30, TWEAK: 150 } as const;

const polar = (angDeg: number, r = R) => {
  const a = (angDeg * Math.PI) / 180;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
};

const Node: React.FC<{ label: string; ang: number; build: number; pulse: number; accent: string }> = ({
  label,
  ang,
  build,
  pulse,
  accent,
}) => {
  const { x, y } = polar(ang);
  const w = 208;
  const h = 90;
  const s = interpolate(build, [0, 1], [0.6, 1]) * (1 + pulse * 0.06);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={build}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={16}
        fill={colors.white}
        stroke={pulse > 0.05 ? accent : colors.ink}
        strokeWidth={pulse > 0.05 ? 8 : 5}
      />
      <text textAnchor="middle" y={12} fontFamily={fonts.display} fontSize={37} fontWeight={700} fill={colors.ink}>
        {label}
      </text>
    </g>
  );
};

// three direction chevrons sitting on the track, midway between nodes
const CHEVRON_ANG = [-30, 90, 210];

export const AdjustLoop: React.FC<AdjustLoopProps> = ({
  x,
  y,
  scaffoldAt,
  tokenStartAt,
  lapFrames,
  triesSteps,
  accuracySteps,
  betterTickAt,
  tweakPulseAt,
}) => {
  const frame = useCurrentFrame();
  const build = interpolate(frame, [scaffoldAt, scaffoldAt + 24], [0, 1], STD);

  const running = frame - tokenStartAt;
  const lap = running / lapFrames;
  const tokenAng = -90 + lap * 360; // clockwise from GUESS (top)
  const tok = polar(tokenAng);

  // angular distance to CHECK (at 30°), wrapped to [0,360)
  const toCheck = (((tokenAng - 30) % 360) + 360) % 360;
  const atCheck = frame > tokenStartAt + 6 && (toCheck < 14 || toCheck > 346);

  const check = polar(NODE_ANG.CHECK);
  const tweak = polar(NODE_ANG.TWEAK);
  // clue spark: 0..1 over 16f starting each time the token clears CHECK
  const sparkPhase = running > 8 ? ((running - 2) % lapFrames) / 16 : 99;
  const sparkOn = sparkPhase <= 1;
  const spark = {
    x: interpolate(sparkPhase, [0, 1], [check.x, tweak.x], CLAMP),
    y: interpolate(sparkPhase, [0, 1], [check.y, tweak.y], CLAMP),
  };

  const tweakPulse = interpolate(frame, [tweakPulseAt, tweakPulseAt + 14, tweakPulseAt + 44], [0, 1, 0], CLAMP);
  const betterTick = interpolate(frame, [betterTickAt, betterTickAt + 14], [0, 1], STD);

  return (
    <svg
      width={video.width}
      height={video.height}
      viewBox={`0 0 ${video.width} ${video.height}`}
      style={{ position: 'absolute', inset: 0 }}
    >
      <text
        x={x}
        y={y - R - 140}
        textAnchor="middle"
        fontFamily={fonts.mono}
        fontSize={20}
        fontWeight={700}
        letterSpacing={6}
        fill={colors.inkFaint}
        opacity={build}
      >
        ONE ROUND, OVER AND OVER
      </text>

      <g transform={`translate(${x} ${y})`}>
        {/* track */}
        <circle r={R} fill="none" stroke={colors.paperLine} strokeWidth={10} opacity={build} />

        {/* direction chevrons */}
        {CHEVRON_ANG.map((ca) => {
          const p = polar(ca);
          return (
            <g key={ca} transform={`translate(${p.x} ${p.y}) rotate(${ca + 90})`} opacity={build}>
              <path d="M -12 -9 L 6 0 L -12 9" fill="none" stroke={colors.inkFaint} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}

        {/* clue spark CHECK -> TWEAK */}
        {sparkOn && (
          <g opacity={interpolate(sparkPhase, [0, 0.15, 0.8, 1], [0, 1, 1, 0], CLAMP)}>
            <line x1={check.x} y1={check.y} x2={spark.x} y2={spark.y} stroke={colors.orange} strokeWidth={4} strokeDasharray="4 6" />
            <circle cx={spark.x} cy={spark.y} r={10} fill={colors.orange} />
            <text x={spark.x} y={spark.y - 18} textAnchor="middle" fontFamily={fonts.mono} fontSize={16} fontWeight={700} fill={colors.orangeDark}>
              clue
            </text>
          </g>
        )}

        <Node label="GUESS" ang={NODE_ANG.GUESS} build={build} pulse={0} accent={colors.teal} />
        <Node label="CHECK" ang={NODE_ANG.CHECK} build={build} pulse={atCheck ? 1 : 0} accent={colors.orange} />
        <Node label="TWEAK" ang={NODE_ANG.TWEAK} build={build} pulse={tweakPulse} accent={colors.teal} />

        {atCheck && (
          <text
            x={check.x}
            y={check.y - 74}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={42}
            fontWeight={700}
            fill={colors.orangeDark}
          >
            ✗
          </text>
        )}

        {frame >= tokenStartAt && (
          <g>
            <circle cx={tok.x} cy={tok.y} r={22} fill={colors.orange} opacity={0.22} />
            <circle cx={tok.x} cy={tok.y} r={13} fill={colors.orange} stroke={colors.white} strokeWidth={4} />
          </g>
        )}
      </g>

      {/* readouts */}
      <g opacity={build}>
        <CountUp steps={triesSteps} x={x - 340} y={y + R + 140} label="TRIES" color={colors.ink} fontSize={58} />
        <g transform={`translate(${x + 10} ${y + R + 108})`}>
          <AccuracyMeter steps={accuracySteps} x={0} y={0} w={460} goodAt={80} />
          {betterTick > 0 && (
            <g opacity={betterTick} transform="translate(474 -4)">
              <path d="M 0 20 L 13 -3 L 26 20 Z" fill={colors.green} />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
};
