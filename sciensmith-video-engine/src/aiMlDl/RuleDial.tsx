import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl v2's `ai` beat.
 *
 * A physical control panel for the "AI requires no learning" idea: a rigid
 * bezel with toggle switches that snap ON in a fixed, pre-programmed
 * sequence, a MODE dial mechanically locked to "RULES" (it twitches toward
 * LEARN / ADAPT when the narration mentions them and snaps straight back),
 * a capped DATA port that never accepts anything, and a verdict readout
 * that lights "= AI". No input wire, no data stream, no feedback path —
 * nothing on this panel can move itself except on its hardcoded schedule.
 * Deliberately the opposite of SortingGate (`ml`) and LensStack (`dl`),
 * which will visibly adjust.
 *
 * Nothing shared with the archived v1 `RuleFlow` — no flowchart boxes, no
 * if/then text cascade. This is a device, drawn as one `<svg>` of sharp
 * shapes; only equipment-silkscreen-style short labels, no sentences.
 * Deterministic (`useCurrentFrame()` only).
 *
 * TIMING (all LOCAL frames; `ai` beat runs 0–733, real Brian narration —
 * see out/aimldl-v2-phrases/TABLE.txt). Values live in DEFAULT_RULEDIAL:
 *   f0–~14      panel snaps in
 *   f136        "That's the entire requirement." — fully visible, idle
 *   f191        "It doesn't have to learn."   — MODE dial twitches at LEARN, snaps back
 *   f239        "It doesn't have to improve." — twitches at ADAPT, snaps back
 *   f295        "A chess program from the 1970s..." — nameplate swaps
 *               "RULE ENGINE" → "CHESS — 1970s"
 *   f462        "'if the opponent moves here,'"    — switch 1 (OPP. MOVE) snaps ON
 *   f510        "respond like this' —"             — switch 2 (REPLY) snaps ON
 *   f559        "that's AI."                       — switch 3 (EXECUTE) snaps ON + readout lights "= AI"
 *   f591        "No data."     — DATA port flickers, stays dark
 *   f646        "No learning." — MODE dial twitches at LEARN again, snaps back
 *   f678        "Just rules, followed well enough..." — readout intensifies + "RULES ONLY"
 *   f678–733    final state holds, fully static (trailing-gap rule)
 */

export type RuleSwitch = {
  /** Short silkscreen label, e.g. "OPP. MOVE". */
  label: string;
  /** LOCAL frame this switch snaps ON. */
  activateAt: number;
};

export type RuleDialProps = {
  /** Panel center, composition px. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  /** Panel snap-in frame. */
  appearAt?: number;
  /** Nameplate text before the chess example, and from `chessFramingAt` on. */
  idleName: string;
  chessName: string;
  chessFramingAt: number;
  /** Rule switches in activation order (component lays out up to 4). */
  switches: RuleSwitch[];
  /** Frame the bottom readout lights "= AI". */
  verdictAt: number;
  /** Frame the readout intensifies and the "RULES ONLY" sub-label appears. */
  verdictHoldAt: number;
  /** Frames the MODE dial twitches toward LEARN / ADAPT (never leaves RULES). */
  dialTwitchLearnAt: number[];
  dialTwitchAdaptAt: number[];
  /** Frames the DATA port flickers (never accepts anything). */
  dataFlickerAt: number[];
};

export const DEFAULT_RULEDIAL = {
  appearAt: 0,
  idleName: 'RULE ENGINE',
  chessName: 'CHESS · 1970s',
  chessFramingAt: 295,
  switches: [
    { label: 'OPP. MOVE', activateAt: 462 },
    { label: 'REPLY', activateAt: 510 },
    { label: 'EXECUTE', activateAt: 559 },
  ] as RuleSwitch[],
  verdictAt: 559,
  verdictHoldAt: 678,
  dialTwitchLearnAt: [191, 646],
  dialTwitchAdaptAt: [239],
  dataFlickerAt: [591],
} satisfies Omit<RuleDialProps, 'x' | 'y'>;

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
// Mechanical snap — a small back-overshoot, nothing organic.
const SNAP = { ...CLAMP, easing: Easing.bezier(0.34, 1.5, 0.64, 1) } as const;

/** A short outward-then-back deflection, summed over a list of trigger frames. */
const twitch = (frame: number, at: number[], amount: number) =>
  at.reduce((sum, p) => {
    const out = interpolate(frame, [p, p + 4], [0, amount], CLAMP);
    const back = interpolate(frame, [p + 4, p + 12], [0, amount], CLAMP);
    return sum + (out - back);
  }, 0);

const ToggleSwitch: React.FC<{
  cx: number;
  cy: number;
  label: string;
  activateAt: number;
}> = ({ cx, cy, label, activateAt }) => {
  const frame = useCurrentFrame();
  const on = interpolate(frame, [activateAt, activateAt + 6], [0, 1], SNAP);
  const led = interpolate(frame, [activateAt, activateAt + 5], [0, 1], CLAMP);
  const isOn = on > 0.5;

  const trackW = 132;
  const trackH = 56;
  const knobW = 56;
  const pad = 5;
  const offX = cx - trackW / 2 + pad;
  const onX = cx + trackW / 2 - knobW - pad;
  const knobX = interpolate(on, [0, 1], [offX, onX]);
  const ledCx = cx + trackW / 2 + 46;

  return (
    <g>
      <rect
        x={cx - trackW / 2}
        y={cy - trackH / 2}
        width={trackW}
        height={trackH}
        rx={6}
        fill={colors.paper}
        stroke={colors.inkSoft}
        strokeWidth={3}
      />
      <rect x={knobX} y={cy - trackH / 2 + pad} width={knobW} height={trackH - pad * 2} rx={4} fill={isOn ? colors.aiAccent : colors.inkFaint} />
      {led > 0.01 && <circle cx={ledCx} cy={cy} r={21} fill={colors.aiAccentTint} opacity={led * 0.9} />}
      <circle cx={ledCx} cy={cy} r={11} fill={led > 0.02 ? colors.aiAccent : 'none'} fillOpacity={led} stroke={colors.inkFaint} strokeWidth={2} />
      <text x={ledCx + 30} y={cy + 7} fontFamily={fonts.mono} fontSize={21} fontWeight={700} letterSpacing={2} fill={isOn ? colors.ink : colors.inkSoft}>
        {label}
      </text>
    </g>
  );
};

const RotaryDial: React.FC<{
  cx: number;
  cy: number;
  r: number;
  twitchLearnAt: number[];
  twitchAdaptAt: number[];
}> = ({ cx, cy, r, twitchLearnAt, twitchAdaptAt }) => {
  const frame = useCurrentFrame();

  const LEARN_DEG = -52;
  const ADAPT_DEG = 52;
  const angle =
    twitch(frame, twitchLearnAt, LEARN_DEG * 0.5) + twitch(frame, twitchAdaptAt, ADAPT_DEG * 0.5);

  const at = (deg: number, len: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * len, y: cy + Math.sin(rad) * len };
  };
  const tip = at(angle, r - 22);
  const label = (deg: number, text: string, active: boolean) => {
    const p = at(deg, r + 28);
    return (
      <text x={p.x} y={p.y + 5} textAnchor="middle" fontFamily={fonts.mono} fontSize={16} fontWeight={700} letterSpacing={2} fill={active ? colors.ink : colors.inkFaint}>
        {text}
      </text>
    );
  };
  const tick = (deg: number) => {
    const a = at(deg, r - 6);
    const b = at(deg, r - 18);
    return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.inkFaint} strokeWidth={3} />;
  };

  return (
    <g>
      <text x={cx} y={cy - r - 58} textAnchor="middle" fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={4} fill={colors.inkSoft}>
        MODE
      </text>
      <circle cx={cx} cy={cy} r={r} fill={colors.paper} stroke={colors.inkSoft} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={r - 12} fill="none" stroke={colors.paperLine} strokeWidth={2} />
      {tick(LEARN_DEG)}
      {tick(0)}
      {tick(ADAPT_DEG)}
      {label(LEARN_DEG, 'LEARN', false)}
      {label(0, 'RULES', true)}
      {label(ADAPT_DEG, 'ADAPT', false)}
      <line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke={colors.ink} strokeWidth={7} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={13} fill={colors.ink} />
    </g>
  );
};

const DataPort: React.FC<{ cx: number; cy: number; flickerAt: number[] }> = ({ cx, cy, flickerAt }) => {
  const frame = useCurrentFrame();
  const flick = twitch(frame, flickerAt, 1);
  const w = 74;
  const h = 46;
  return (
    <g>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={3} fill={colors.paper} stroke={colors.inkFaint} strokeWidth={3} />
      {[-18, 0, 18].map((dx) => (
        <rect key={dx} x={cx + dx - 4} y={cy - 12} width={8} height={24} fill={colors.inkFaint} opacity={0.35 + flick * 0.5} />
      ))}
      <rect x={cx - w / 2 - 6} y={cy - 5} width={w + 12} height={10} fill={colors.inkFaint} opacity={0.55} />
      <text x={cx} y={cy + h / 2 + 24} textAnchor="middle" fontFamily={fonts.mono} fontSize={16} fontWeight={700} letterSpacing={3} fill={colors.inkFaint}>
        DATA
      </text>
    </g>
  );
};

export const RuleDial: React.FC<RuleDialProps> = ({
  x,
  y,
  width = 980,
  height = 560,
  appearAt = 0,
  idleName,
  chessName,
  chessFramingAt,
  switches,
  verdictAt,
  verdictHoldAt,
  dialTwitchLearnAt,
  dialTwitchAdaptAt,
  dataFlickerAt,
}) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [appearAt, appearAt + 14], [0, 1], STD);
  const scale = interpolate(enter, [0, 1], [0.92, 1]);

  const chess = interpolate(frame, [chessFramingAt, chessFramingAt + 16], [0, 1], STD);
  const verdict = interpolate(frame, [verdictAt, verdictAt + 8], [0, 1], STD);
  const hold = interpolate(frame, [verdictHoldAt, verdictHoldAt + 14], [0, 1], STD);

  const W = width;
  const H = height;
  const ox = x - W / 2;
  const oy = y - H / 2;

  const namePlateH = 70;
  const rows = switches.slice(0, 4);
  const firstRowY = 156;
  const rowGap = 106;

  const dividerY = H - 142;
  const readoutW = 430;
  const readoutH = 84;
  const readoutY = 432; // box top — sits in the status band, clear of the dial
  const readoutX = 360;

  const screw = (sx: number, sy: number) => <circle cx={sx} cy={sy} r={6} fill={colors.inkFaint} />;

  return (
    <svg width={video.width} height={video.height} viewBox={`0 0 ${video.width} ${video.height}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`} opacity={enter}>
        <g transform={`translate(${ox} ${oy})`}>
          {/* bezel + recessed face */}
          <rect x={0} y={0} width={W} height={H} fill={colors.white} stroke={colors.ink} strokeWidth={5} />
          <rect x={16} y={namePlateH + 12} width={W - 32} height={H - namePlateH - 28} fill={colors.paper} stroke={colors.paperLine} strokeWidth={2} />
          {screw(30, namePlateH + 28)}
          {screw(W - 30, namePlateH + 28)}
          {screw(30, H - 28)}
          {screw(W - 30, H - 28)}

          {/* nameplate */}
          <rect x={0} y={0} width={W} height={namePlateH} fill={colors.ink} />
          <text x={30} y={namePlateH / 2 + 9} fontFamily={fonts.mono} fontSize={26} fontWeight={700} letterSpacing={6} fill={colors.white} opacity={1 - chess}>
            {idleName}
          </text>
          <text x={30} y={namePlateH / 2 + 9} fontFamily={fonts.mono} fontSize={26} fontWeight={700} letterSpacing={6} fill={colors.white} opacity={chess}>
            {chessName}
          </text>
          <text x={W - 132} y={namePlateH / 2 + 6} fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={3} fill={colors.aiAccentTint}>
            ON
          </text>
          <circle cx={W - 40} cy={namePlateH / 2} r={9} fill={colors.aiAccent} />

          {/* section header */}
          <text x={54} y={namePlateH + 40} fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={4} fill={colors.inkSoft}>
            RULE CHAIN
          </text>

          {/* rule switches */}
          {rows.map((s, i) => (
            <ToggleSwitch key={s.label} cx={148} cy={firstRowY + i * rowGap} label={s.label} activateAt={s.activateAt} />
          ))}

          {/* MODE dial — locked on RULES */}
          <RotaryDial cx={W - 186} cy={262} r={104} twitchLearnAt={dialTwitchLearnAt} twitchAdaptAt={dialTwitchAdaptAt} />

          {/* divider between the rule zone and the status band */}
          <line x1={40} y1={dividerY} x2={W - 40} y2={dividerY} stroke={colors.paperLine} strokeWidth={2} />

          {/* DATA port — capped */}
          <DataPort cx={118} cy={dividerY + 56} flickerAt={dataFlickerAt} />

          {/* verdict readout */}
          <g transform={`translate(${readoutX} ${readoutY})`}>
            {verdict > 0.01 && <rect x={-6} y={-6} width={readoutW + 12} height={readoutH + 12} rx={6} fill={colors.aiAccentTint} opacity={verdict * (0.5 + hold * 0.5)} />}
            <rect x={0} y={0} width={readoutW} height={readoutH} rx={4} fill={colors.paper} stroke={colors.inkFaint} strokeWidth={3} />
            <text x={readoutW / 2} y={readoutH / 2 + 12} textAnchor="middle" fontFamily={fonts.mono} fontSize={30} fontWeight={700} letterSpacing={8} fill={colors.inkFaint} opacity={1 - verdict}>
              — — —
            </text>
            <text x={readoutW / 2} y={46} textAnchor="middle" fontFamily={fonts.mono} fontSize={36} fontWeight={700} letterSpacing={6} fill={colors.aiAccent} opacity={verdict}>
              = AI
            </text>
            <text x={readoutW / 2} y={78} textAnchor="middle" fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={6} fill={colors.inkFaint} opacity={hold}>
              RULES ONLY
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
};
