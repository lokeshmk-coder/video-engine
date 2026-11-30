import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';
import { Photo, type PhotoSpec } from './photoFrame';
import { Verdict } from './primitives';

/**
 * SCENE-LOCAL pattern for aiLearn's `guessAndCheck` beat (dur 197f, LOCAL
 * frames — real Josh narration, out/ailearn-phrases/WORDS.txt).
 *
 * One real photo on the left, a plain "machine" box on the right with a
 * speech bubble. Early on the guess in the bubble flickers between random
 * options ("guesses are almost random"); it settles on one; then someone
 * grades it — a stamped ✗ ("tells it if it was right or wrong"). Wrong on
 * purpose: it sets up the next beat, "every wrong guess is a clue".
 *
 *   f0–18   photo + machine box in
 *   f40     bubble appears, guess flickering        ("its guesses…")
 *   f71     "…almost random,"                       — still flickering
 *   f108    guess settles on "dog?"                 ("every time it guesses,")
 *   f150    ✗ stamp                                 ("tells it if it was right", "right" @162)
 *
 * The photo is a cat and the settled guess is "dog?" — so the ✗ is
 * coherent (wrong, early-training) and the correction caption "nope —
 * that's a cat" makes sense. Sets up the next beat ("every wrong guess
 * is a clue").
 */

export type GuessCardProps = {
  spec: PhotoSpec;
  flicker: string[];
  finalGuess: string;
  bubbleAt: number;
  settleAt: number;
  verdictAt: number;
  verdictKind: 'right' | 'wrong';
};

export const DEFAULT_GUESSCARD: Omit<GuessCardProps, 'spec'> = {
  flicker: ['sofa?', 'car?', 'cat?', 'chair?', 'bird?', 'box?'],
  finalGuess: 'dog?',
  bubbleAt: 40,
  settleAt: 108,
  verdictAt: 150,
  verdictKind: 'wrong',
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;

const PHOTO = 560;
const MX = 470; // machine box half-x offset from centre
const CX = video.width / 2;
const CY = video.height / 2 + 20;

export const GuessCard: React.FC<GuessCardProps> = ({
  spec,
  flicker,
  finalGuess,
  bubbleAt,
  settleAt,
  verdictAt,
  verdictKind,
}) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [0, 18], [0, 1], STD);

  const bubbleP = interpolate(frame, [bubbleAt, bubbleAt + 12], [0, 1], STD);
  const settled = frame >= settleAt;
  const guessText = settled ? finalGuess : flicker[Math.floor(frame / 6) % flicker.length];

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* photo */}
      <div
        style={{
          position: 'absolute',
          left: CX - MX - PHOTO / 2,
          top: CY - PHOTO / 2,
          width: PHOTO,
          height: PHOTO,
          opacity: inP,
          transform: `scale(${interpolate(inP, [0, 1], [0.9, 1])})`,
        }}
      >
        <Photo spec={spec} width="100%" height="100%" radius={20} />
      </div>

      {/* arrow */}
      <svg width={video.width} height={video.height} style={{ position: 'absolute', inset: 0 }}>
        <g opacity={inP} stroke={colors.inkSoft} strokeWidth={8} fill={colors.inkSoft} strokeLinecap="round">
          <line x1={CX - MX + PHOTO / 2 + 20} y1={CY} x2={CX + MX - 250} y2={CY} />
          <path d={`M ${CX + MX - 250} ${CY - 18} L ${CX + MX - 214} ${CY} L ${CX + MX - 250} ${CY + 18} Z`} />
        </g>

        {/* machine box */}
        <g opacity={inP} transform={`translate(${CX + MX} ${CY})`}>
          <rect x={-190} y={-150} width={380} height={300} rx={22} fill={colors.white} stroke={colors.ink} strokeWidth={6} />
          <text textAnchor="middle" y={-96} fontFamily={fonts.mono} fontSize={22} fontWeight={700} letterSpacing={4} fill={colors.inkFaint}>
            THE MACHINE
          </text>
          {/* three inert "dials" — this is not a neural net, just a box */}
          {[-90, 0, 90].map((dx) => (
            <circle key={dx} cx={dx} cy={10} r={34} fill={colors.paper} stroke={colors.inkSoft} strokeWidth={5} />
          ))}
          {[-90, 0, 90].map((dx, i) => {
            const a = (i * 40 - 30) * (Math.PI / 180);
            return <line key={dx} x1={dx} y1={10} x2={dx + Math.cos(a) * 22} y2={10 + Math.sin(a) * 22} stroke={colors.ink} strokeWidth={5} strokeLinecap="round" />;
          })}
        </g>

        {/* speech bubble */}
        {bubbleP > 0 && (
          <g opacity={bubbleP} transform={`translate(${CX + MX} ${CY - 250})`}>
            <rect x={-150} y={-60} width={300} height={110} rx={20} fill={colors.tealTint} stroke={colors.teal} strokeWidth={5} />
            <path d={`M -24 48 L 8 92 L 30 48 Z`} fill={colors.tealTint} stroke={colors.teal} strokeWidth={5} />
            <text textAnchor="middle" y={12} fontFamily={fonts.display} fontSize={52} fontWeight={700} fill={colors.tealDark}>
              {guessText}
            </text>
          </g>
        )}

        {/* verdict stamp over the bubble */}
        <g transform={`translate(${CX + MX + 150} ${CY - 250})`}>
          <Verdict kind={verdictKind} x={0} y={0} appearAt={verdictAt} r={64} />
        </g>
      </svg>

      {/* verdict caption */}
      {frame >= verdictAt + 8 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: CY + 330,
            textAlign: 'center',
            fontFamily: fonts.display,
            fontSize: 40,
            fontWeight: 700,
            color: verdictKind === 'wrong' ? colors.orangeDark : colors.greenDark,
            opacity: interpolate(frame, [verdictAt + 8, verdictAt + 20], [0, 1], STD),
          }}
        >
          {verdictKind === 'wrong' ? '“nope — that’s a cat”' : '“yes — that’s a cat”'}
        </div>
      )}
    </AbsoluteFill>
  );
};
