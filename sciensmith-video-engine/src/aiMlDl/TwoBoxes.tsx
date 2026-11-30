import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl v2's `whyItMatters` beat — the video's
 * closing statement.
 *
 * Two identical closed crates, both stamped "AI". They open side by side
 * to reveal completely different mechanisms: the left a miniature echo of
 * this video's `RuleDial` (a couple of switches + a locked dial — a
 * hand-written rulebook, 1985), the right a miniature echo of `LensStack`
 * (three tiny lenses + a beam — a deep-learning model). Then their shared
 * "AI" plates pulse together ("same word"), a hard divider drops between
 * them, and each gets a one-line verdict ("completely different machine").
 * Both stay open and distinct for the rest of the scene as the final
 * image.
 *
 * This is the ONE component that deliberately references the video's own
 * earlier beats — that's the whole point of a synthesis shot. The crates
 * themselves are a fresh container (swing-door crates, not RuleDial's
 * panel / SortingGate's bins / LensStack's bench); only the little
 * interiors rhyme with the established language. Deterministic; theme
 * colors/fonts.
 *
 * TIMING (LOCAL frames; `whyItMatters` beat runs 0–582, real Brian
 * narration — out/aimldl-v2-phrases/TABLE.txt). In DEFAULT_TWOBOXES:
 *   f0–f123  two identical closed crates ("...tells you almost nothing.")
 *   f123  "It could mean a rulebook from 1985."          LEFT crate opens → mini RuleDial
 *   f201  "...a deep learning model trained on a billion examples."  RIGHT crate opens → mini LensStack
 *   f306  "Same word,"               both "AI" plates pulse together (NestingDolls' convention)
 *   f336  "completely different machine."   divider drops + a verdict under each crate
 *   f336–582  hold: both open, divided, distinct — the closing image, only the
 *             right interior's beam keeps gently flowing
 */

export type BoxContent = 'ruleDial' | 'lensStack';

export type BoxSpec = {
  /** Stamped on the crate — "AI" on both. */
  label: string;
  /** Era / kind caption inside, e.g. "RULEBOOK · 1985". */
  caption: string;
  /** One-line verdict that appears at the contrast beat. */
  verdict: string;
  content: BoxContent;
  /** LOCAL frame this crate opens. */
  openAt: number;
};

export type TwoBoxesProps = {
  /** Midpoint between the two crates, composition px. */
  x: number;
  y: number;
  boxW?: number;
  boxH?: number;
  gap?: number;
  left: BoxSpec;
  right: BoxSpec;
  /** "Same word" — shared "AI"-plate pulse. */
  sharedPulseAt: number;
  /** "completely different machine" — divider + verdicts. */
  contrastAt: number;
};

export const DEFAULT_TWOBOXES = {
  boxW: 620,
  boxH: 500,
  gap: 150,
  left: { label: 'AI', caption: 'RULEBOOK · 1985', verdict: 'FOLLOWS RULES', content: 'ruleDial' as const, openAt: 123 },
  right: { label: 'AI', caption: 'DEEP LEARNING', verdict: 'LEARNS PATTERNS', content: 'lensStack' as const, openAt: 201 },
  sharedPulseAt: 306,
  contrastAt: 336,
} satisfies Omit<TwoBoxesProps, 'x' | 'y'>;

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;

const pulse = (frame: number, at: number) => {
  if (frame < at || frame > at + 66) return 0;
  const t = (frame - at) / 66;
  return Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin((frame - at) * 0.5));
};

/** Miniature RuleDial echo — nameplate, two switches, a locked dial. */
const MiniRuleDial: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const sx = -w / 2 + 30;
  const rowY = 12;
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={28} fill={colors.ink} />
      <text x={0} y={-h / 2 + 19} textAnchor="middle" fontFamily={fonts.mono} fontSize={14} fontWeight={700} letterSpacing={4} fill={colors.white}>
        RULE ENGINE
      </text>
      {/* two switches, vertically centred */}
      {[0, 1].map((i) => {
        const cy = rowY - 40 + i * 66;
        return (
          <g key={i}>
            <rect x={sx} y={cy - 18} width={92} height={36} rx={6} fill={colors.paper} stroke={colors.inkSoft} strokeWidth={3} />
            <rect x={sx + 92 - 40} y={cy - 13} width={35} height={26} rx={3} fill={colors.aiAccent} />
            <circle cx={sx + 118} cy={cy} r={8} fill={colors.aiAccent} />
            <text x={sx + 138} y={cy + 6} fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={2} fill={colors.inkSoft}>
              {i === 0 ? 'IF' : 'THEN'}
            </text>
          </g>
        );
      })}
      {/* locked dial, to the right, same band */}
      <g transform={`translate(${w / 2 - 74} ${rowY - 4})`}>
        <circle cx={0} cy={0} r={48} fill={colors.paper} stroke={colors.inkSoft} strokeWidth={3} />
        <line x1={0} y1={0} x2={0} y2={-36} stroke={colors.ink} strokeWidth={6} strokeLinecap="round" />
        <circle cx={0} cy={0} r={8} fill={colors.ink} />
        {[-40, 0, 40].map((d) => {
          const r = ((d - 90) * Math.PI) / 180;
          return <line key={d} x1={Math.cos(r) * 40} y1={Math.sin(r) * 40} x2={Math.cos(r) * 46} y2={Math.sin(r) * 46} stroke={colors.inkFaint} strokeWidth={3} />;
        })}
        <text x={0} y={-58} textAnchor="middle" fontFamily={fonts.mono} fontSize={12} fontWeight={700} letterSpacing={2} fill={colors.inkSoft}>
          RULES
        </text>
      </g>
    </g>
  );
};

/** Miniature LensStack echo — source + three lenses + a narrowing beam. */
const MiniLensStack: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const frame = useCurrentFrame();
  const x0 = -w / 2 + 20;
  const x1 = w / 2 - 30;
  const lensX = [x0 + (x1 - x0) * 0.3, x0 + (x1 - x0) * 0.56, x0 + (x1 - x0) * 0.82];
  const wid = [46, 32, 22, 12];
  const pts: string[] = [];
  const halfw = [wid[0], wid[0], wid[1], wid[1], wid[2], wid[2], wid[3]];
  const xs = [x0, lensX[0], lensX[0], lensX[1], lensX[1], lensX[2], x1];
  xs.forEach((xx, i) => pts.push(`${xx} ${-halfw[i]}`));
  for (let i = xs.length - 1; i >= 0; i--) pts.push(`${xs[i]} ${halfw[i]}`);
  const beam = `M ${pts.join(' L ')} Z`;
  const lensH = h * 0.34;
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={26} fill={colors.aiAccent} />
      <text x={0} y={-h / 2 + 18} textAnchor="middle" fontFamily={fonts.mono} fontSize={13} fontWeight={700} letterSpacing={3} fill={colors.white}>
        LAYERS
      </text>
      <g transform={`translate(0 ${14})`}>
        <path d={beam} fill={colors.aiAccentTint} opacity={0.85} />
        <line x1={x0} y1={0} x2={x1} y2={0} stroke={colors.aiAccent} strokeWidth={2.5} opacity={0.9} />
        {Array.from({ length: 4 }).map((_, i) => {
          const span = x1 - x0;
          const px = x0 + ((frame * 4 + (i * span) / 4) % span);
          return <circle key={i} cx={px} cy={0} r={4} fill={colors.aiAccent} />;
        })}
        <rect x={x0 - 12} y={-14} width={12} height={28} rx={2} fill={colors.ink} />
        {lensX.map((lx, i) => (
          <path
            key={i}
            d={`M ${lx} ${-lensH / 2} Q ${lx + 16} 0 ${lx} ${lensH / 2} Q ${lx - 16} 0 ${lx} ${-lensH / 2} Z`}
            fill={colors.white}
            fillOpacity={0.4}
            stroke={colors.aiAccent}
            strokeWidth={3}
          />
        ))}
        <circle cx={x1 + 6} cy={0} r={12} fill={colors.white} stroke={colors.aiAccent} strokeWidth={3} />
      </g>
    </g>
  );
};

const Crate: React.FC<{
  spec: BoxSpec;
  cx: number;
  cy: number;
  w: number;
  h: number;
  openP: number;
  platePulse: number;
  verdictP: number;
}> = ({ spec, cx, cy, w, h, openP, platePulse, verdictP }) => {
  const doorSlide = interpolate(openP, [0, 1], [0, w * 0.5], CLAMP);
  const doorFade = interpolate(openP, [0.1, 0.7], [1, 0], CLAMP);
  const innerReveal = interpolate(openP, [0.15, 0.6], [0, 1], CLAMP);
  const clipId = `tb-${spec.content}-inner`;
  const corner = (dx: number, dy: number) => (
    <path
      d={`M ${dx * (w / 2 - 6)} ${dy * (h / 2 - 6) - dy * 34} L ${dx * (w / 2 - 6)} ${dy * (h / 2 - 6)} L ${dx * (w / 2 - 6) - dx * 34} ${dy * (h / 2 - 6)}`}
      fill="none"
      stroke={colors.ink}
      strokeWidth={5}
    />
  );

  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* crate body */}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill={colors.white} stroke={colors.ink} strokeWidth={5} />

      {/* recessed interior + mini mechanism */}
      <g opacity={innerReveal}>
        <defs>
          <clipPath id={clipId}>
            <rect x={-w / 2 + 18} y={-h / 2 + 18} width={w - 36} height={h - 36} />
          </clipPath>
        </defs>
        <rect
          x={-w / 2 + 18}
          y={-h / 2 + 18}
          width={w - 36}
          height={h - 36}
          rx={3}
          fill={spec.content === 'lensStack' ? colors.aiAccentTint : colors.paper}
          fillOpacity={spec.content === 'lensStack' ? 0.4 : 1}
          stroke={colors.paperLine}
          strokeWidth={2}
        />
        <g clipPath={`url(#${clipId})`}>
          <g transform={`translate(0 -6)`}>
            {spec.content === 'ruleDial' ? <MiniRuleDial w={w - 96} h={h - 168} /> : <MiniLensStack w={w - 96} h={h - 168} />}
          </g>
        </g>
        <text x={0} y={h / 2 - 30} textAnchor="middle" fontFamily={fonts.mono} fontSize={17} fontWeight={700} letterSpacing={3} fill={colors.inkSoft}>
          {spec.caption}
        </text>
      </g>

      {/* front panel — splits and slides apart, then fades away */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * doorSlide} 0)`} opacity={doorFade}>
          <rect x={side < 0 ? -w / 2 : 0} y={-h / 2} width={w / 2} height={h} fill={colors.white} stroke={colors.ink} strokeWidth={4} />
          <circle cx={side < 0 ? -22 : 22} cy={0} r={8} fill="none" stroke={colors.inkSoft} strokeWidth={3} />
        </g>
      ))}

      {corner(-1, -1)}
      {corner(1, -1)}
      {corner(-1, 1)}
      {corner(1, 1)}

      {/* "AI" plate riveted to the crate top — persists, pulses at "same word" */}
      <g transform={`translate(0 ${-h / 2 - 34})`}>
        {platePulse > 0.01 && <rect x={-78} y={-32} width={156} height={64} rx={10} fill={colors.aiAccent} opacity={platePulse * 0.55} />}
        <rect x={-66} y={-27} width={132} height={54} rx={6} fill={colors.white} stroke={colors.aiAccent} strokeWidth={4} />
        <circle cx={-52} cy={0} r={3} fill={colors.aiAccent} />
        <circle cx={52} cy={0} r={3} fill={colors.aiAccent} />
        <text x={0} y={13} textAnchor="middle" fontFamily={fonts.display} fontSize={34} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
          {spec.label}
        </text>
      </g>

      {/* verdict under the crate — contrast beat */}
      {verdictP > 0.01 && (
        <text
          x={0}
          y={h / 2 + 54}
          textAnchor="middle"
          fontFamily={fonts.mono}
          fontSize={22}
          fontWeight={700}
          letterSpacing={3}
          fill={colors.ink}
          opacity={verdictP}
        >
          {spec.verdict}
        </text>
      )}
    </g>
  );
};

export const TwoBoxes: React.FC<TwoBoxesProps> = ({
  x,
  y,
  boxW = 620,
  boxH = 500,
  gap = 150,
  left,
  right,
  sharedPulseAt,
  contrastAt,
}) => {
  const frame = useCurrentFrame();

  const openL = interpolate(frame, [left.openAt, left.openAt + 46], [0, 1], STD);
  const openR = interpolate(frame, [right.openAt, right.openAt + 46], [0, 1], STD);
  const plateGlow = pulse(frame, sharedPulseAt);
  const contrastP = interpolate(frame, [contrastAt, contrastAt + 18], [0, 1], STD);
  const verdictP = interpolate(frame, [contrastAt + 8, contrastAt + 30], [0, 1], STD);

  const leftCx = x - gap / 2 - boxW / 2;
  const rightCx = x + gap / 2 + boxW / 2;

  return (
    <svg width={video.width} height={video.height} viewBox={`0 0 ${video.width} ${video.height}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(0 ${y})`}>
        {/* contrast divider — drops between the crates, with a "≠" node */}
        {contrastP > 0.01 && (
          <g>
            <line
              x1={x}
              y1={-boxH / 2 - 70}
              x2={x}
              y2={interpolate(contrastP, [0, 1], [-boxH / 2 - 70, boxH / 2 + 90])}
              stroke={colors.ink}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <g opacity={interpolate(contrastP, [0.6, 1], [0, 1], CLAMP)}>
              <circle cx={x} cy={0} r={30} fill={colors.paper} stroke={colors.ink} strokeWidth={5} />
              <text x={x} y={13} textAnchor="middle" fontFamily={fonts.display} fontSize={38} fontWeight={700} fill={colors.ink}>
                ≠
              </text>
            </g>
          </g>
        )}

        <Crate spec={left} cx={leftCx} cy={0} w={boxW} h={boxH} openP={openL} platePulse={plateGlow} verdictP={verdictP} />
        <Crate spec={right} cx={rightCx} cy={0} w={boxW} h={boxH} openP={openR} platePulse={plateGlow} verdictP={verdictP} />

        {/* "SAME WORD" tie at the pulse beat */}
        {plateGlow > 0.01 && (
          <text
            x={x}
            y={-boxH / 2 - 96}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={16}
            fontWeight={700}
            letterSpacing={5}
            fill={colors.aiAccent}
            opacity={plateGlow}
          >
            SAME WORD
          </text>
        )}
      </g>
    </svg>
  );
};
