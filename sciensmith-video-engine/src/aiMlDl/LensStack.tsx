import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl v2's `dl` beat.
 *
 * One continuous light beam, left to right, through THREE lenses in a
 * row. The beam can't get past a lens until that lens is working, so it
 * propagates through the stack one stage at a time — and what it carries
 * resolves a little further at each lens:
 *
 *   source ──▶ ( raw blur ) ──▶ [L1] ──▶ ( edges ) ──▶ [L2] ──▶
 *                                       ( shapes ) ──▶ [L3] ──▶ ( FACE )
 *
 * The beam also narrows at each lens (it focuses), so "each layer builds
 * on the last" reads both as the content resolving and the beam tightening.
 *
 * NOT v1's `LayerStack`: no discrete stacked / offset cards. These are
 * optical elements a single beam passes through, on one axis.
 * Deterministic; theme colors/fonts only.
 *
 * TIMING (LOCAL frames; `dl` beat runs 0–961, real Brian narration —
 * see out/aimldl-v2-phrases/TABLE.txt). In DEFAULT_LENSSTACK:
 *   f0–~f278  the bench assembles (source + 3 idle lenses + screen)
 *   f278  "Feed it a photo."                 — beam switches on, raw blur enters
 *   f318  "One layer picks out edges."       — L1 lights, beam reaches L2, EDGES resolve
 *   f375  "The next combines edges into shapes." — L2 lights, beam reaches L3, SHAPES resolve
 *   f449  "The next turns shapes into 'this is a face.'" — L3 lights, beam hits the screen, FACE resolves
 *   f707  "faces, handwriting, spoken words." — the screen output cycles
 *          face → handwriting → soundwave (same 3 lenses, no 4th, no new mechanic)
 *   f707–961  living hold: beam keeps flowing through all three lenses,
 *             output keeps cycling, steady state through
 *             "That's deep learning: many layers…"
 */

export type LensStage = {
  /** Caption under this lens's output segment. */
  caption: string;
  /** LOCAL frame this lens lights and its segment resolves. */
  activateAt: number;
};

export type LensStackProps = {
  /** Beam-axis midpoint, composition px. */
  x: number;
  y: number;
  /** Source-to-screen span, px. */
  width?: number;
  /** Frame the raw input appears and the beam switches on. */
  feedAt: number;
  /** Frame the screen output starts cycling through the icon set. */
  generalizeAt: number;
  stages: [LensStage, LensStage, LensStage];
};

export const DEFAULT_LENSSTACK: Omit<LensStackProps, 'x' | 'y'> = {
  feedAt: 278,
  generalizeAt: 707,
  stages: [
    { caption: 'EDGES', activateAt: 318 },
    { caption: 'SHAPES', activateAt: 375 },
    { caption: 'FACE', activateAt: 449 },
  ],
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;

// screen output cycle (generalize phase): face → handwriting → speech
const OUT_PERIOD = 46;
const OUT_LABELS = ['FACE', 'HANDWRITING', 'SPEECH'];
const activeOutSlot = (frame: number, generalizeAt: number) =>
  frame < generalizeAt ? 0 : Math.floor(((frame - generalizeAt) % (OUT_PERIOD * 3)) / OUT_PERIOD);

// bench layout, panel-local (origin = beam-axis midpoint; +x → right)
const SRC_X = -0.5; // × width
const LENS_X = [-0.24, 0.0, 0.24]; // × width
const SCREEN_X = 0.46; // × width
const SEG_X = [-0.37, -0.12, 0.12]; // raw / edges / shapes segment centers, × width
const LENS_HALF_H = 156;
// beam half-widths (px): the "pinch" AT each lens and the "belly" between
// lenses both shrink as the beam focuses through the stack.
const BEAM_MOUTH = 110; // at the source
const BEAM_PINCH = [30, 22, 14]; // at L1 / L2 / L3 when active
const BEAM_PINCH_IDLE = 92; // gentle cone toward L1 before anything fires
const BEAM_BELLY = [102, 60, 40, 14]; // source→L1, L1→L2, L2→L3, L3→screen

const LensGlass: React.FC<{ cx: number; act: number }> = ({ cx, act }) => {
  const stroke = act > 0.05 ? colors.aiAccent : colors.inkFaint;
  const sw = interpolate(act, [0, 1], [4, 8], CLAMP);
  const h = LENS_HALF_H;
  const bulge = interpolate(act, [0, 1], [46, 68], CLAMP);
  // a vertical biconvex lens: two mirrored quadratic arcs
  const d = `M 0 ${-h} Q ${bulge} 0 0 ${h} Q ${-bulge} 0 0 ${-h} Z`;
  return (
    <g transform={`translate(${cx} 0)`}>
      {act > 0.05 && <path d={d} fill={colors.aiAccentTint} opacity={act * 0.5} transform="scale(1.5 1.06)" />}
      <path d={d} fill={colors.white} fillOpacity={0.35} stroke={stroke} strokeWidth={sw} />
      <line x1={0} y1={-h - 18} x2={0} y2={-h - 4} stroke={stroke} strokeWidth={3} />
      <line x1={0} y1={h + 4} x2={0} y2={h + 18} stroke={stroke} strokeWidth={3} />
    </g>
  );
};

/** raw unfocused input — a "photo" that hasn't resolved into anything */
const RawBlur: React.FC<{ cx: number; on: number }> = ({ cx, on }) => {
  const frame = useCurrentFrame();
  const wob = Math.sin(frame * 0.12) * 3;
  return (
    <g transform={`translate(${cx} 0)`} opacity={on}>
      <rect x={-70} y={-70} width={140} height={140} rx={12} fill="none" stroke={colors.inkFaint} strokeWidth={3} strokeDasharray="3 9" />
      {[62, 48, 36, 24, 14].map((r, i) => (
        <circle key={r} cx={wob * (i % 2 ? 1 : -1)} cy={wob} r={r} fill={colors.inkFaint} opacity={0.09 + i * 0.05} />
      ))}
    </g>
  );
};

/** edge-detector output — scattered short strokes */
const Edges: React.FC<{ cx: number; on: number }> = ({ cx, on }) => {
  const segs = [
    [-40, -30, 8, -46],
    [8, -46, 44, -18],
    [44, -18, 30, 24],
    [30, 24, -12, 40],
    [-12, 40, -44, 6],
    [-44, 6, -40, -30],
    [-6, -8, 22, 2],
    [-18, 16, 6, 22],
  ];
  return (
    <g transform={`translate(${cx} 0)`} opacity={on}>
      {segs.map((s, i) => {
        const p = interpolate(on, [0, 1], [0, 1]);
        return (
          <line
            key={i}
            x1={s[0]}
            y1={s[1]}
            x2={interpolate(p, [0, 1], [s[0], s[2]])}
            y2={interpolate(p, [0, 1], [s[1], s[3]])}
            stroke={colors.ink}
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

/** mid-level features — a few clean geometric primitives, NOT yet a face */
const Shapes: React.FC<{ cx: number; on: number }> = ({ cx, on }) => (
  <g transform={`translate(${cx} 0)`} opacity={on} fill="none" stroke={colors.inkSoft} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round">
    <circle cx={-22} cy={-18} r={20} />
    <path d={`M 6 -40 L 40 20 L -28 20 Z`} />
    <path d={`M -44 34 q 20 -22 40 0 t 40 0`} />
    <rect x={4} y={-26} width={26} height={26} transform="rotate(16 17 -13)" />
  </g>
);

/** the resolved output on a small circular screen; cycles when generalizing */
const Screen: React.FC<{ cx: number; on: number; cycle: number; generalizeAt: number }> = ({ cx, on, cycle, generalizeAt }) => {
  const frame = useCurrentFrame();
  const R = 96;
  // three output slots: 0 face, 1 handwriting, 2 soundwave
  const slotOpacity = (slot: number) => {
    if (frame < generalizeAt) return slot === 0 ? 1 : 0;
    const t = (frame - generalizeAt) % (OUT_PERIOD * 3);
    const active = Math.floor(t / OUT_PERIOD);
    const local = t % OUT_PERIOD;
    const fade = Math.min(interpolate(local, [0, 10], [0, 1], CLAMP), interpolate(local, [OUT_PERIOD - 10, OUT_PERIOD], [1, 0], CLAMP));
    return active === slot ? fade : 0;
  };

  return (
    <g transform={`translate(${cx} 0)`} opacity={on}>
      <circle cx={0} cy={0} r={R + 16} fill={colors.aiAccentTint} opacity={0.5 * on} />
      <circle cx={0} cy={0} r={R} fill={colors.white} stroke={colors.aiAccent} strokeWidth={5} />
      <clipPath id="lens-screen-clip">
        <circle cx={0} cy={0} r={R - 6} />
      </clipPath>
      <g clipPath="url(#lens-screen-clip)">
        {/* face */}
        <g opacity={slotOpacity(0)}>
          <circle cx={0} cy={0} r={58} fill="none" stroke={colors.ink} strokeWidth={4} />
          <circle cx={-20} cy={-14} r={7} fill={colors.ink} />
          <circle cx={20} cy={-14} r={7} fill={colors.ink} />
          <line x1={0} y1={-4} x2={0} y2={14} stroke={colors.ink} strokeWidth={4} strokeLinecap="round" />
          <path d={`M -22 28 Q 0 44 22 28`} fill="none" stroke={colors.ink} strokeWidth={4} strokeLinecap="round" />
        </g>
        {/* handwriting */}
        <g opacity={slotOpacity(1)} stroke={colors.ink} strokeWidth={4} fill="none" strokeLinecap="round">
          <path d={`M -60 -28 q 14 -18 28 0 t 28 0 t 28 0`} />
          <path d={`M -60 2 q 16 -20 30 0 t 30 0 t 26 0`} />
          <path d={`M -60 32 q 12 -16 26 0 t 26 0`} />
        </g>
        {/* soundwave */}
        <g opacity={slotOpacity(2)}>
          {Array.from({ length: 11 }).map((_, i) => {
            const dx = (i - 5) * 15;
            const env = 1 - Math.abs(i - 5) / 6;
            const hh = 8 + env * 44 * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7 + frame * 0.15)));
            return <rect key={i} x={dx - 4} y={-hh} width={8} height={hh * 2} rx={4} fill={colors.ink} />;
          })}
        </g>
      </g>
    </g>
  );
};

export const LensStack: React.FC<LensStackProps> = ({ x, y, width = 1560, feedAt, generalizeAt, stages }) => {
  const frame = useCurrentFrame();

  // Bench + source + title fade in early so the `dl` scene isn't just
  // three floating lens outlines under its intro lines — with feedAt 278
  // this lands the "STACKED LAYERS…" title by ~f150, in time for "it
  // stacks layers, each one building on the last". Beam still at feedAt.
  const assemble = interpolate(frame, [feedAt - 258, feedAt - 128], [0, 1], STD);
  const beamOn = interpolate(frame, [feedAt, feedAt + 12], [0, 1], STD);
  const act = stages.map((s) => interpolate(frame, [s.activateAt, s.activateAt + 14], [0, 1], STD));

  const srcX = SRC_X * width;
  const lensX = LENS_X.map((f) => f * width);
  const screenX = SCREEN_X * width;
  const segX = SEG_X.map((f) => f * width);

  // how far the beam has propagated along the axis
  const reach =
    frame < feedAt
      ? srcX
      : interpolate(
          [beamOn, act[0], act[1], act[2]].reduce((a, b) => a + b, 0),
          [0, 1, 2, 3, 4],
          [srcX, lensX[0], lensX[1], lensX[2], screenX],
          CLAMP,
        );

  // Beam envelope control points (x, half-width). Each lens is a "pinch";
  // between lenses is a "belly". Pinch + belly both shrink as lenses light,
  // so the beam visibly tightens through the stack.
  const belly1 = interpolate(act[0], [0, 1], [BEAM_BELLY[0], BEAM_BELLY[1]], CLAMP);
  const belly2 = interpolate(act[1], [0, 1], [belly1, BEAM_BELLY[2]], CLAMP);
  const belly3 = interpolate(act[2], [0, 1], [belly2, BEAM_BELLY[3]], CLAMP);
  const pinch1 = interpolate(act[0], [0, 1], [BEAM_PINCH_IDLE, BEAM_PINCH[0]], CLAMP);
  const pinch2 = interpolate(act[1], [0, 1], [belly1, BEAM_PINCH[1]], CLAMP);
  const pinch3 = interpolate(act[2], [0, 1], [belly2, BEAM_PINCH[2]], CLAMP);

  const ctrl: Array<[number, number]> = [
    [srcX, BEAM_MOUTH],
    [(srcX + lensX[0]) / 2, (BEAM_MOUTH + belly1) / 2],
    [lensX[0], pinch1],
    [(lensX[0] + lensX[1]) / 2, belly1],
    [lensX[1], pinch2],
    [(lensX[1] + lensX[2]) / 2, belly2],
    [lensX[2], pinch3],
    [(lensX[2] + screenX) / 2, belly3],
    [screenX, Math.max(belly3 * 0.6, 8)],
  ];
  // clip the control chain to how far the beam has propagated
  const shown: Array<[number, number]> = [];
  for (let i = 0; i < ctrl.length; i++) {
    const [px, w] = ctrl[i];
    if (px <= reach) {
      shown.push([px, w]);
    } else {
      const [ppx, pw] = ctrl[i - 1] ?? ctrl[0];
      const f = (reach - ppx) / Math.max(px - ppx, 1);
      shown.push([reach, pw + (w - pw) * f]);
      break;
    }
  }
  const topEdge = shown.map(([px, w]) => `${px} ${-w}`).join(' L ');
  const botEdge = [...shown].reverse().map(([px, w]) => `${px} ${w}`).join(' L ');
  const beamPath = `M ${topEdge} L ${botEdge} Z`;

  // travelling light packets
  const PKT = 7;
  const speed = 9;
  const pathLen = screenX - srcX;

  return (
    <svg width={video.width} height={video.height} viewBox={`0 0 ${video.width} ${video.height}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(${x} ${y})`}>
        {/* title — fills the space above the bench, names the idea */}
        <text
          x={(srcX + screenX) / 2}
          y={-LENS_HALF_H - 118}
          textAnchor="middle"
          fontFamily={fonts.mono}
          fontSize={19}
          fontWeight={700}
          letterSpacing={7}
          fill={colors.inkFaint}
          opacity={assemble}
        >
          STACKED LAYERS — EACH BUILDS ON THE LAST
        </text>

        {/* optical bench baseline */}
        <g opacity={assemble}>
          <line x1={srcX - 40} y1={LENS_HALF_H + 78} x2={screenX + 120} y2={LENS_HALF_H + 78} stroke={colors.paperLine} strokeWidth={4} />
          {[srcX, ...lensX, screenX].map((px, i) => (
            <line key={i} x1={px} y1={LENS_HALF_H + 40} x2={px} y2={LENS_HALF_H + 78} stroke={colors.paperLine} strokeWidth={4} />
          ))}
        </g>

        {/* beam: soft glow, body, bright core, travelling packets */}
        {beamOn > 0.01 && (
          <g opacity={beamOn}>
            <path d={beamPath} fill="none" stroke={colors.aiAccent} strokeWidth={26} strokeLinejoin="round" opacity={0.1} />
            <path d={beamPath} fill={colors.aiAccentTint} opacity={0.85} />
            <path d={beamPath} fill="none" stroke={colors.aiAccent} strokeWidth={2} opacity={0.2} />
            <line x1={srcX} y1={0} x2={reach} y2={0} stroke={colors.aiAccent} strokeWidth={4} opacity={0.95} />
            {Array.from({ length: PKT }).map((_, i) => {
              const raw = ((frame * speed + (i * pathLen) / PKT) % pathLen) + srcX;
              const px = Math.min(raw, reach);
              const stuck = raw > reach;
              return <circle key={i} cx={px} cy={0} r={stuck ? 4 : 7} fill={colors.aiAccent} opacity={stuck ? 0.35 : 1} />;
            })}
          </g>
        )}

        {/* stage representations */}
        <RawBlur cx={segX[0]} on={beamOn} />
        <Edges cx={segX[1]} on={act[0]} />
        <Shapes cx={segX[2]} on={act[1]} />
        <Screen cx={screenX} on={act[2]} cycle={0} generalizeAt={generalizeAt} />

        {/* lenses */}
        {lensX.map((cx, i) => (
          <LensGlass key={i} cx={cx} act={act[i]} />
        ))}

        {/* source emitter */}
        <g transform={`translate(${srcX} 0)`} opacity={assemble}>
          <rect x={-46} y={-46} width={54} height={92} rx={6} fill={colors.ink} />
          <circle cx={8} cy={0} r={13} fill={beamOn > 0.2 ? colors.aiAccent : colors.inkSoft} />
          <text x={-46} y={-60} fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={3} fill={colors.inkSoft}>
            PHOTO IN
          </text>
        </g>

        {/* labels: LAYER n above each lens; the stage caption under the
            segment that lens produces (edges / shapes segment, or the screen) */}
        {lensX.map((cx, i) => (
          <text
            key={i}
            x={cx}
            y={-LENS_HALF_H - 30}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={15}
            fontWeight={700}
            letterSpacing={3}
            fill={act[i] > 0.3 ? colors.aiAccent : colors.inkFaint}
          >
            {`LAYER ${i + 1}`}
          </text>
        ))}
        {[
          { cx: segX[1], cap: stages[0].caption, a: act[0] },
          { cx: segX[2], cap: stages[1].caption, a: act[1] },
          {
            cx: screenX,
            cap: frame < generalizeAt ? stages[2].caption : OUT_LABELS[activeOutSlot(frame, generalizeAt)],
            a: act[2],
          },
        ].map((s, i) => (
          <text
            key={i}
            x={s.cx}
            y={LENS_HALF_H + 40}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={16}
            fontWeight={700}
            letterSpacing={4}
            fill={colors.inkSoft}
            opacity={s.a}
          >
            {s.cap}
          </text>
        ))}
      </g>
    </svg>
  );
};
