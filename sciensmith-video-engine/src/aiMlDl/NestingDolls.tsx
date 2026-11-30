import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl v2's `nesting` beat.
 *
 * Three matryoshka (nesting) dolls drawn nested — a big AI doll, a
 * Machine Learning doll inside it, a Deep Learning doll inside that, all
 * on one baseline, same centre. Each doll starts as a SOLID painted
 * silhouette; on its spoken line it "opens" — a crack appears at the
 * crown and the body fades from solid to a clean outline, so the doll
 * inside becomes visible. The end picture is three doll OUTLINES, one
 * inside the next, with a stacked-layers core at the centre.
 *
 * Because the dolls stay nested (not pulled apart), there is a clear band
 * of space between the AI outline and the ML outline. The chess-program
 * exception (f818+) drops a small chess rook into exactly that band —
 * inside AI, outside ML — making "AI, but never machine learning"
 * physical, not just spoken. Each doll's label sits in its own shell
 * band, teaching which region is which.
 *
 * NOT v1's `ConceptNest`: matryoshka silhouettes with faces and a crown
 * split, not concentric rings. Deterministic; theme colors/fonts.
 *
 * TIMING (LOCAL frames; `nesting` beat runs 0–976, real Brian narration —
 * out/aimldl-v2-phrases/TABLE.txt). Every value keyed to a spoken line;
 * short lines are BRIDGED by holding the open state (v1 NestingCallout
 * lesson) — no beat finishes then sits idle:
 *   f0–f65  closed dolls sit ("So here's the actual shape of it.")
 *   f65   "AI is the whole category —"                 AI doll opens
 *   f137  "any machine that acts smart…"               (bridge: ML solid, visible inside AI)
 *   f219  "Machine learning sits inside that —"         ML doll opens
 *   f292  "the part that learns from data…"             (bridge: DL solid, visible inside ML)
 *   f395  "And deep learning sits inside machine learning —"  DL doll opens
 *   f486  "the part that learns using stacked layers."  (bridge: DL core = stacked lines)
 *   f570  "Every deep learning system counts as ML."    DL + ML outlines pulse (no re-open)
 *   f669  "Every machine learning system counts as AI." ML + AI outlines pulse
 *   f758  "But it doesn't work in reverse —"            blocked inward arrow, brief
 *   f818  "that old chess program was AI, full stop."   chess rook drops into the AI∖ML band
 *   f923  "It was never machine learning."              ML edge marked; chess sits outside it
 *   f923–976  hold: all open, chess parked inside-AI / outside-ML, gentle bob
 */

export type DollStage = {
  label: string;
  /** LOCAL frame this doll opens. */
  openAt: number;
};

export type NestingDollsProps = {
  /** Baseline centre, composition px. */
  x: number;
  y: number;
  /** Outer (AI) doll height, px. */
  height?: number;
  dolls: [DollStage, DollStage, DollStage];
  /** [DL+ML pulse frame, ML+AI pulse frame]. */
  reinforceAt: [number, number];
  reverseAt: number;
  chessAt: number;
  chessRejectAt: number;
  chessLabel: string;
};

export const DEFAULT_NESTINGDOLLS = {
  height: 720,
  dolls: [
    { label: 'AI', openAt: 65 },
    { label: 'MACHINE LEARNING', openAt: 219 },
    { label: 'DEEP LEARNING', openAt: 395 },
  ] as [DollStage, DollStage, DollStage],
  reinforceAt: [570, 669] as [number, number],
  reverseAt: 758,
  chessAt: 818,
  chessRejectAt: 923,
  chessLabel: 'CHESS PROGRAM',
} satisfies Omit<NestingDollsProps, 'x' | 'y'>;

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
const SC = 0.56; // each doll's size relative to its parent

/** Matryoshka silhouette: width W, height H, base at y=0, top at y=-H. Rounded head. */
const dollPath = (W: number, H: number) =>
  [
    `M ${-0.36 * W} 0`,
    `C ${-0.47 * W} 0 ${-0.5 * W} ${-0.13 * H} ${-0.5 * W} ${-0.33 * H}`,
    `C ${-0.5 * W} ${-0.49 * H} ${-0.38 * W} ${-0.55 * H} ${-0.33 * W} ${-0.62 * H}`,
    `C ${-0.3 * W} ${-0.67 * H} ${-0.3 * W} ${-0.73 * H} ${-0.28 * W} ${-0.78 * H}`,
    `C ${-0.25 * W} ${-0.9 * H} ${-0.16 * W} ${-0.97 * H} 0 ${-0.97 * H}`,
    `C ${0.16 * W} ${-0.97 * H} ${0.25 * W} ${-0.9 * H} ${0.28 * W} ${-0.78 * H}`,
    `C ${0.3 * W} ${-0.73 * H} ${0.3 * W} ${-0.67 * H} ${0.33 * W} ${-0.62 * H}`,
    `C ${0.38 * W} ${-0.55 * H} ${0.5 * W} ${-0.49 * H} ${0.5 * W} ${-0.33 * H}`,
    `C ${0.5 * W} ${-0.13 * H} ${0.47 * W} 0 ${0.36 * W} 0`,
    `Q 0 ${0.04 * H} ${-0.36 * W} 0 Z`,
  ].join(' ');

type Palette = { fill: string; stroke: string; detail: string };
const AI_PAL: Palette = { fill: colors.aiAccentTint, stroke: colors.aiAccent, detail: colors.aiAccent };
const ML_PAL: Palette = { fill: colors.white, stroke: colors.aiAccent, detail: colors.inkSoft };
const DL_PAL: Palette = { fill: colors.aiAccent, stroke: colors.aiAccent, detail: colors.white };

/** One nested doll: solid → outline, with a crown crack. */
const Doll: React.FC<{
  W: number;
  H: number;
  pal: Palette;
  openP: number;
  glow: number;
  core?: boolean;
}> = ({ W, H, pal, openP, glow, core }) => {
  const path = dollPath(W, H);
  const fillOp = interpolate(openP, [0, 1], [1, 0.05], CLAMP);
  const faceOp = interpolate(openP, [0, 0.7], [1, 0.18], CLAMP);
  const strokeW = Math.max(H * 0.009, 4.5);
  const crack = openP; // 0 closed seam, 1 open gap

  return (
    <g>
      {glow > 0.01 && <path d={path} fill="none" stroke={colors.aiAccent} strokeWidth={strokeW + 20} opacity={glow * 0.4} />}
      <path d={path} fill={pal.fill} fillOpacity={fillOp} stroke={pal.stroke} strokeWidth={strokeW} />

      {/* crown split — dashed seam while closed; once opened, a small gap
          in the crown outline (lid off) + the lifted lid arc above it */}
      {crack < 0.08 ? (
        <line x1={0} y1={-0.955 * H} x2={0} y2={-0.72 * H} stroke={pal.stroke} strokeWidth={2} strokeDasharray="5 6" opacity={0.45} />
      ) : (
        <g>
          <rect x={-(0.055 * W * crack + 3)} y={-1.02 * H} width={0.11 * W * crack + 6} height={0.1 * H} fill={colors.paper} />
          <path
            d={`M ${-(0.055 * W * crack + 4)} ${-0.985 * H} Q 0 ${-0.985 * H - 14 * crack} ${0.055 * W * crack + 4} ${-0.985 * H}`}
            fill="none"
            stroke={pal.stroke}
            strokeWidth={strokeW * 0.8}
            opacity={0.85}
          />
        </g>
      )}

      {/* face */}
      <g opacity={faceOp}>
        <path d={`M ${-0.24 * W} ${-0.64 * H} Q 0 ${-0.71 * H} ${0.24 * W} ${-0.64 * H}`} fill="none" stroke={pal.detail} strokeWidth={Math.max(H * 0.006, 3)} />
        <circle cx={-0.085 * W} cy={-0.8 * H} r={Math.max(W * 0.022, 4)} fill={pal.detail} />
        <circle cx={0.085 * W} cy={-0.8 * H} r={Math.max(W * 0.022, 4)} fill={pal.detail} />
        <path d={`M ${-0.05 * W} ${-0.75 * H} Q 0 ${-0.72 * H} ${0.05 * W} ${-0.75 * H}`} fill="none" stroke={pal.detail} strokeWidth={Math.max(H * 0.005, 2.5)} strokeLinecap="round" />
      </g>

      {/* DL core — stacked layers, only on the innermost */}
      {core && (
        <g stroke={pal.detail} strokeWidth={Math.max(H * 0.02, 6)} strokeLinecap="round" opacity={interpolate(openP, [0.15, 0.6], [0, 1], CLAMP)}>
          <line x1={-0.16 * W} y1={-0.42 * H} x2={0.16 * W} y2={-0.42 * H} />
          <line x1={-0.16 * W} y1={-0.33 * H} x2={0.16 * W} y2={-0.33 * H} />
          <line x1={-0.16 * W} y1={-0.24 * H} x2={0.16 * W} y2={-0.24 * H} />
        </g>
      )}
    </g>
  );
};

const pulse = (frame: number, at: number) => {
  if (frame < at || frame > at + 72) return 0;
  const t = (frame - at) / 72;
  return Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin((frame - at) * 0.55));
};

/** Chess rook silhouette, base at y=0, ~`s` tall. */
const ChessRook: React.FC<{ s: number }> = ({ s }) => {
  const w = s * 0.64;
  return (
    <g fill={colors.ink}>
      <rect x={-w / 2} y={-s * 0.14} width={w} height={s * 0.14} rx={3} />
      <path d={`M ${-w * 0.33} ${-s * 0.14} L ${-w * 0.25} ${-s * 0.64} L ${w * 0.25} ${-s * 0.64} L ${w * 0.33} ${-s * 0.14} Z`} />
      <rect x={-w / 2} y={-s} width={w} height={s * 0.24} />
      <rect x={-w * 0.1} y={-s} width={w * 0.2} height={s * 0.15} fill={colors.paper} />
      <rect x={-w * 0.46} y={-s} width={w * 0.12} height={s * 0.15} fill={colors.paper} />
      <rect x={w * 0.34} y={-s} width={w * 0.12} height={s * 0.15} fill={colors.paper} />
    </g>
  );
};

export const NestingDolls: React.FC<NestingDollsProps> = ({
  x,
  y,
  height = 720,
  dolls,
  reinforceAt,
  reverseAt,
  chessAt,
  chessRejectAt,
  chessLabel,
}) => {
  const frame = useCurrentFrame();

  const H = [height, height * SC, height * SC * SC];
  const W = H.map((h) => h * 0.62);

  const open = dolls.map((d, i) => interpolate(frame, [d.openAt, d.openAt + (i === 2 ? 60 : 80)], [0, 1], STD));

  const glowDL = pulse(frame, reinforceAt[0]);
  const glowML = Math.max(pulse(frame, reinforceAt[0]) * 0.85, pulse(frame, reinforceAt[1]));
  const glowAI = pulse(frame, reinforceAt[1]) * 0.85;

  const revP = interpolate(frame, [reverseAt, reverseAt + 16, reverseAt + 64, reverseAt + 82], [0, 1, 1, 0], CLAMP);
  const chessP = interpolate(frame, [chessAt, chessAt + 22], [0, 1], STD);
  const rejectP = interpolate(frame, [chessRejectAt, chessRejectAt + 24], [0, 1], STD);
  const bob = Math.sin(frame * 0.08) * 4 * chessP;

  // chess sits in the AI∖ML band, at a height where AI is wide and ML has
  // narrowed — comfortably inside the AI outline, clear of the ML outline
  const chessY = -0.24 * H[0];
  const mlEdgeX = 0.5 * W[1] + 8;
  const aiEdgeAtChess = 0.49 * W[0];
  const chessX = (mlEdgeX + 12 + aiEdgeAtChess - 40) / 2 + rejectP * 14;

  // labels: a clean right-aligned column just left of the AI doll,
  // stacked outer→inner so the nesting order reads without leaders
  const labelRight = -0.56 * W[0];
  const labels = [
    { text: dolls[0].label, ty: -0.72 * H[0], col: colors.aiAccent, size: 32 },
    { text: dolls[1].label, ty: -0.5 * H[0], col: colors.inkSoft, size: 24 },
    { text: dolls[2].label, ty: -0.28 * H[0], col: colors.aiAccent, size: 24 },
  ];

  return (
    <svg width={video.width} height={video.height} viewBox={`0 0 ${video.width} ${video.height}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(${x} ${y})`}>
        <line x1={-W[0] * 0.95} y1={0} x2={W[0] * 0.95} y2={0} stroke={colors.paperLine} strokeWidth={4} />

        <Doll W={W[0]} H={H[0]} pal={AI_PAL} openP={open[0]} glow={glowAI} />
        {open[0] > 0.12 && (
          <g opacity={interpolate(open[0], [0.12, 0.4], [0, 1], CLAMP)}>
            <Doll W={W[1]} H={H[1]} pal={ML_PAL} openP={open[1]} glow={glowML} />
          </g>
        )}
        {open[1] > 0.12 && (
          <g opacity={interpolate(open[1], [0.12, 0.4], [0, 1], CLAMP)}>
            <Doll W={W[2]} H={H[2]} pal={DL_PAL} openP={open[2]} glow={glowDL} core />
          </g>
        )}

        {/* "doesn't work in reverse" — arrow from AI edge inward, blocked */}
        {revP > 0.01 && (
          <g opacity={revP}>
            <path d={`M ${-0.54 * W[0]} ${-0.52 * H[0]} Q ${-0.32 * W[0]} ${-0.9 * H[0]} ${-0.02 * W[2]} ${-0.5 * H[2]}`} fill="none" stroke={colors.inkSoft} strokeWidth={5} strokeDasharray="11 9" />
            <text x={-0.3 * W[0]} y={-0.8 * H[0]} textAnchor="middle" fontFamily={fonts.mono} fontSize={44} fontWeight={700} fill={colors.orangeDark}>
              ✕
            </text>
          </g>
        )}

        {/* chess program — inside AI, outside ML */}
        {chessP > 0.01 && (
          <g transform={`translate(${chessX} ${chessY + bob})`} opacity={chessP}>
            <ChessRook s={110} />
            <text x={0} y={30} textAnchor="middle" fontFamily={fonts.mono} fontSize={16} fontWeight={700} letterSpacing={2} fill={colors.inkSoft}>
              {chessLabel}
            </text>
            {rejectP > 0.01 && (
              <text x={0} y={52} textAnchor="middle" fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={2} fill={colors.orangeDark} opacity={rejectP}>
                ✕ NEVER ML
              </text>
            )}
          </g>
        )}

        {/* ML edge marker at reject — chess is to the right of it (outside ML) */}
        {rejectP > 0.01 && (
          <g opacity={rejectP}>
            <line x1={mlEdgeX} y1={0} x2={mlEdgeX} y2={-0.92 * H[1]} stroke={colors.aiAccent} strokeWidth={3} strokeDasharray="9 7" />
            <text x={mlEdgeX} y={-0.92 * H[1] - 12} textAnchor="middle" fontFamily={fonts.mono} fontSize={13} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
              ML EDGE
            </text>
          </g>
        )}

        {/* labels — right-aligned column, outer → inner */}
        {labels.map((l, i) => (
          <g key={i} opacity={interpolate(open[i], [0.12, 0.5], [0, 1], CLAMP)}>
            <circle cx={labelRight + 10} cy={l.ty - l.size * 0.32} r={7} fill={l.col} />
            <text
              x={labelRight}
              y={l.ty}
              textAnchor="end"
              fontFamily={fonts.display}
              fontSize={l.size}
              fontWeight={700}
              letterSpacing={1}
              fill={l.col}
            >
              {l.text}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
};
