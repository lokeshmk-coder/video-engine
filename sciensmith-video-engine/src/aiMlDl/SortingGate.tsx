import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl v2's `ml` beat.
 *
 * A conveyor belt of envelopes. Each envelope carries a little upright
 * FLAG whose height stands for how spam-like it is (a blatant "FREE
 * MONEY" flag is tall; ordinary mail barely has one). At the gate a
 * horizontal THRESHOLD BAR sits at some height: any envelope whose flag
 * reaches the bar is knocked UP the chute to the SPAM bin; the rest pass
 * straight through to the INBOX.
 *
 *  - "The old way" — the bar is bolted high, set by one hand-written rule
 *    (RULE: "FREE MONEY"). Only the blatant literal case reaches it;
 *    reworded spam ("FR33 M0N3Y") has a shorter flag, slips under the
 *    bar, and lands in the INBOX. Every miss gets a loud orange ✕ and a
 *    dashed ring. The bar does not move.
 *  - "The machine learning way" — the rule plate drops, the post goes
 *    live, labeled example envelopes (SPAM / OK) stream in and are
 *    measured; a ghost marker creeps down the post toward where the real
 *    cutoff is. Then, on "It finds the actual pattern", the BAR DROPS to
 *    that height and locks — now the reworded spam is caught too, and the
 *    old misses clear.
 *
 * The bar drop is the learning moment and the loudest beat here. Opposite
 * of RuleDial on purpose: that panel never structurally changes; this
 * bar's whole point is that it moves to the right place.
 *
 * Nothing shared with the archived v1 `SpamSplit` — no split-screen, no
 * crossed-out rule boxes, no "VS". One continuous belt/bar machine.
 * Deterministic; theme colors/fonts only.
 *
 * TIMING (LOCAL frames; `ml` beat runs 0–1266, real Brian narration —
 * see out/aimldl-v2-phrases/TABLE.txt). In DEFAULT_SORTINGGATE:
 *   f297  "Take a spam filter."                 — belt + gate build in
 *   f441  "someone writes a rule —"             — RULE plate slots onto the post
 *   f525  "block it.'"                          — first reworded item mis-sorts
 *   f628  "and the rule's useless."             — misses piled, bar still fixed
 *   f665  "The machine learning way:"           — plate drops, post goes live
 *   f762  "thousands of real emails, labeled…"  — labeled examples stream + measured
 *   f899  "It finds the actual pattern —"       — the BAR DROPS to the right height
 *   f964  "one no human thought to write down." — corrected; belt keeps sorting right
 *   f964–1266  bar holds; belt keeps running (living hold, mechanism static)
 */

export type GateItemKind = 'plain' | 'spamLiteral' | 'trick' | 'exampleSpam' | 'exampleOk';

export type GateItem = {
  /** LOCAL frame the envelope slides onto the belt. */
  spawnAt: number;
  kind: GateItemKind;
  /** Message text shown on the envelope. */
  label: string;
};

export type SortingGateProps = {
  /** Belt-left anchor at the belt surface, composition px. */
  x: number;
  y: number;
  setupAt: number;
  ruleInAt: number;
  pivotAt: number;
  examplesFrom: number;
  correctionAt: number;
  items: GateItem[];
};

export const DEFAULT_SORTINGGATE: Omit<SortingGateProps, 'x' | 'y'> = {
  // Belt/gate assemble near the top of the `ml` scene. Standalone this was
  // 297 ("Take a spam filter"), but in the full composition that left the
  // scene blank for ~10s under the machine-learning intro lines. It now
  // builds at f40 and runs empty (belt tread scrolls, MAIL IN stack
  // visible — reads as "a mail sorter, running") until the first item at
  // f300. NO content beat moved: ruleInAt / the mis-sorts / pivot /
  // examples / correction are all unchanged, and the bin fill is exactly
  // what it was standalone.
  setupAt: 40,
  ruleInAt: 441,
  pivotAt: 665,
  examplesFrom: 762,
  correctionAt: 899,
  items: [
    { spawnAt: 300, kind: 'plain', label: 'good morning' },
    { spawnAt: 372, kind: 'spamLiteral', label: 'FREE MONEY' }, // → SPAM (rule works)
    { spawnAt: 430, kind: 'trick', label: 'FR33 M0N3Y' }, // ~f525 → INBOX miss
    { spawnAt: 486, kind: 'plain', label: 're: invoice' },
    { spawnAt: 524, kind: 'trick', label: 'F R E E $$$' }, // ~f620 → INBOX miss
    { spawnAt: 568, kind: 'trick', label: 'C4$H N0W' }, // ~f664 → INBOX miss
    // labeled training stream, measured + absorbed at the post
    { spawnAt: 636, kind: 'exampleSpam', label: 'win a prize' },
    { spawnAt: 658, kind: 'exampleOk', label: 'lunch?' },
    { spawnAt: 680, kind: 'exampleSpam', label: 'act now!!!' },
    { spawnAt: 702, kind: 'exampleOk', label: 'q3 numbers' },
    { spawnAt: 724, kind: 'exampleSpam', label: 'you won' },
    { spawnAt: 746, kind: 'exampleOk', label: 're: notes' },
    { spawnAt: 768, kind: 'exampleSpam', label: 'claim cash' },
    { spawnAt: 790, kind: 'exampleOk', label: 'standup 10a' },
    { spawnAt: 812, kind: 'exampleSpam', label: 'hot deal$' },
    { spawnAt: 834, kind: 'exampleOk', label: 'thx!' },
    // after the correction: reworded spam now caught
    { spawnAt: 806, kind: 'trick', label: 'FR€€ M0N3Y' }, // ~f901 → SPAM
    { spawnAt: 884, kind: 'plain', label: 'dinner sat?' },
    { spawnAt: 952, kind: 'trick', label: 'W1N B1G N0W' },
    { spawnAt: 1020, kind: 'spamLiteral', label: 'FREE MONEY' },
    { spawnAt: 1088, kind: 'plain', label: 'moved to 3pm' },
    { spawnAt: 1150, kind: 'trick', label: 'cl4im pr1ze' },
  ],
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
const DROP = { ...CLAMP, easing: Easing.bezier(0.4, 1.5, 0.5, 1) } as const;

// geometry, panel-local (origin = belt-left at belt surface; y grows down)
const SPAWN_X = -60;
const GATE_X = 900;
const SPEED = 9;
const TRAVEL = (GATE_X - SPAWN_X) / SPEED;
const BELT_RIGHT = 1720;
const SLAB_TOP = -10;
const SLAB_H = 62;
const ENV_H = 58;
const ENV_W = 96;
const ENV_TOP = SLAB_TOP - ENV_H; // -68
// threshold bar heights (y is negative = up). WRONG sits too high: only
// the blatant literal flag reaches it, reworded spam falls ~32px short.
// RIGHT drops 54px so reworded spam clears it while normal mail stays short.
const BAR_WRONG_Y = ENV_TOP - 152; // reworded-spam flag falls ~42px short
const BAR_RIGHT_Y = ENV_TOP - 88; // drops 64px: reworded spam now clears by ~22
const SPAM_BIN = { x: GATE_X + 300, y: -246, w: 430, h: 214 };
const INBOX_BIN = { x: GATE_X + 300, y: 208, w: 430, h: 214 };

// flag height by kind → how spam-like. Chosen against BAR_WRONG/RIGHT so
// the reach / fall-short is unambiguous at the gate.
const FLAG: Record<GateItemKind, number> = {
  plain: 22,
  exampleOk: 32,
  trick: 110,
  exampleSpam: 132,
  spamLiteral: 178,
};

const isSpammy = (k: GateItemKind) => k === 'spamLiteral' || k === 'trick' || k === 'exampleSpam';

type Routed = 'up' | 'down' | 'consumed';
const routeOf = (item: GateItem, correctionAt: number): Routed => {
  if (item.kind === 'exampleSpam' || item.kind === 'exampleOk') return 'consumed';
  if (item.kind === 'plain') return 'down';
  if (item.kind === 'spamLiteral') return 'up';
  return item.spawnAt + TRAVEL < correctionAt ? 'down' : 'up';
};

const Envelope: React.FC<{ item: GateItem; route: Routed; pileIndex: number; correctionAt: number }> = ({
  item,
  route,
  pileIndex,
  correctionAt,
}) => {
  const frame = useCurrentFrame();
  const t = frame - item.spawnAt;
  if (t < 0) return null;

  const crossFrame = item.spawnAt + TRAVEL;
  const missorted = item.kind === 'trick' && route === 'down';
  // Mis-sorts pile up as visible evidence, then clear when the fix lands.
  // Everything sorted CORRECTLY stays in its bin — the bins fill over the
  // scene instead of sitting empty.
  const parkEnd = missorted ? correctionAt + 2 : 100000;
  const fadeLen = missorted ? 26 : 18;
  if (frame > parkEnd + fadeLen) return null;

  const restY = SLAB_TOP - ENV_H / 2; // envelope center resting on the belt

  let cx: number;
  let cy: number;
  let opacity = interpolate(t, [0, 8], [0, 1], CLAMP);
  let scale = 1;

  if (frame <= crossFrame) {
    cx = SPAWN_X + t * SPEED;
    cy = restY;
  } else if (route === 'consumed') {
    const c = frame - crossFrame;
    cx = GATE_X;
    cy = restY;
    scale = interpolate(c, [0, 12], [1, 0], CLAMP);
    opacity = interpolate(c, [0, 12], [1, 0], CLAMP);
  } else {
    const c = frame - crossFrame;
    const bin = route === 'up' ? SPAM_BIN : INBOX_BIN;
    let px: number;
    let py: number;
    if (missorted) {
      // Mis-sorts get their OWN transient row low in the INBOX (3 across),
      // separate from the survivors' 2×2 grid above — so when they fade at
      // the correction they don't leave gaps that push a later survivor
      // out past the bin's bottom edge (the "moved to 3pm" bug).
      px = bin.x + (pileIndex - 1) * 134;
      py = bin.y - bin.h / 2 + 52 + 2 * 56;
    } else {
      const col = pileIndex % 2;
      const row = Math.floor(pileIndex / 2);
      px = bin.x + (col - 0.5) * 150;
      py = bin.y - bin.h / 2 + 52 + row * 56;
    }
    const p = interpolate(c, [0, 30], [0, 1], STD);
    cx = interpolate(p, [0, 1], [GATE_X, px]);
    cy = interpolate(p, [0, 1], [restY, py]);
    scale = interpolate(p, [0, 1], [1, 0.82]);
    if (frame > parkEnd) opacity = interpolate(frame, [parkEnd, parkEnd + fadeLen], [1, 0], CLAMP);
  }

  const spammy = isSpammy(item.kind);
  const face = spammy ? colors.orangeTint : colors.white;
  const edge = spammy ? colors.orange : colors.inkSoft;
  const tag = item.kind === 'exampleSpam' ? 'SPAM' : item.kind === 'exampleOk' ? 'OK' : null;
  const onBelt = frame <= crossFrame;
  const flagH = FLAG[item.kind];

  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`} opacity={opacity}>
      {/* spam-likeness flag (only while riding the belt) */}
      {onBelt && flagH > 6 && (
        <g>
          <line x1={0} y1={-ENV_H / 2} x2={0} y2={-ENV_H / 2 - flagH} stroke={spammy ? colors.orange : colors.inkFaint} strokeWidth={4} />
          <circle cx={0} cy={-ENV_H / 2 - flagH} r={7} fill={spammy ? colors.orange : colors.inkFaint} />
        </g>
      )}
      {missorted && !onBelt && (
        <>
          <rect x={-ENV_W / 2 - 7} y={-ENV_H / 2 - 7} width={ENV_W + 14} height={ENV_H + 14} rx={6} fill="none" stroke={colors.orange} strokeWidth={3} strokeDasharray="7 6" />
          <text x={ENV_W / 2 + 15} y={7} fontFamily={fonts.mono} fontSize={26} fontWeight={700} fill={colors.orangeDark}>
            ✕
          </text>
        </>
      )}
      <rect x={-ENV_W / 2} y={-ENV_H / 2} width={ENV_W} height={ENV_H} rx={6} fill={face} stroke={edge} strokeWidth={3} />
      <path d={`M ${-ENV_W / 2} ${-ENV_H / 2} L 0 2 L ${ENV_W / 2} ${-ENV_H / 2}`} fill="none" stroke={edge} strokeWidth={2} />
      <text x={0} y={ENV_H / 2 - 8} textAnchor="middle" fontFamily={fonts.body} fontSize={13} fontWeight={500} fill={colors.ink}>
        {item.label}
      </text>
      {tag && onBelt && (
        <g transform={`translate(${ENV_W / 2 + 26} 0)`}>
          <rect x={-24} y={-11} width={48} height={22} rx={4} fill={tag === 'SPAM' ? colors.orange : colors.green} />
          <text x={0} y={5} textAnchor="middle" fontFamily={fonts.mono} fontSize={12} fontWeight={700} fill={colors.white}>
            {tag}
          </text>
        </g>
      )}
    </g>
  );
};

export const SortingGate: React.FC<SortingGateProps> = ({
  x,
  y,
  setupAt,
  ruleInAt,
  pivotAt,
  examplesFrom,
  correctionAt,
  items,
}) => {
  const frame = useCurrentFrame();

  const build = interpolate(frame, [setupAt, setupAt + 20], [0, 1], STD);
  const ruleIn = interpolate(frame, [ruleInAt, ruleInAt + 12], [0, 1], STD);
  const plateDrop = interpolate(frame, [pivotAt, pivotAt + 18], [0, 1], STD);
  const live = interpolate(frame, [pivotAt, pivotAt + 24], [0, 1], STD);
  const learn = interpolate(frame, [examplesFrom, correctionAt - 20], [0, 1], STD); // ghost marker creeps down
  const corrected = interpolate(frame, [correctionAt, correctionAt + 18], [0, 1], DROP);

  const barY = interpolate(corrected, [0, 1], [BAR_WRONG_Y, BAR_RIGHT_Y]);
  const ghostY = interpolate(learn, [0, 1], [BAR_WRONG_Y, BAR_RIGHT_Y]);

  const treadGap = 56;
  // Belt surface scrolls LEFT→RIGHT, the same way items ride it (spawn → gate).
  // Same offset domain as a plain `-(… % treadGap)` (stays in [-treadGap, 0)),
  // only the direction of travel is flipped — purely cosmetic.
  const treadShift = ((frame * SPEED) % treadGap) - treadGap;

  const withRoute = items.map((it) => ({ it, route: routeOf(it, correctionAt) }));
  const wasMissort = (w: { it: GateItem; route: Routed }) => w.it.kind === 'trick' && w.route === 'down';

  // Three INDEPENDENT stacking sequences so a vanishing group never leaves
  // a gap another group's items have to route around: SPAM ('up'), INBOX
  // survivors ('down', kept for good), and INBOX mis-sorts ('down' tricks —
  // a transient bottom row that clears at the correction). Each ranks its
  // own members by spawn order.
  const pileIndex = new Map<GateItem, number>();
  const rankGroup = (pred: (w: { it: GateItem; route: Routed }) => boolean) =>
    withRoute
      .filter(pred)
      .sort((a, b) => a.it.spawnAt - b.it.spawnAt)
      .forEach((w, i) => pileIndex.set(w.it, i));
  rankGroup((w) => w.route === 'up');
  rankGroup((w) => w.route === 'down' && !wasMissort(w));
  rankGroup(wasMissort);

  const missCount = withRoute.filter(
    (w) => w.it.kind === 'trick' && w.route === 'down' && frame >= w.it.spawnAt + TRAVEL,
  ).length;
  const missLabelOpacity = (missCount > 0 ? 1 : 0) * (1 - corrected);
  const barColor = corrected > 0.5 ? colors.aiAccent : colors.ink;

  return (
    <svg width={video.width} height={video.height} viewBox={`0 0 ${video.width} ${video.height}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(${x} ${y})`} opacity={build}>
        {/* ---- bins ---- */}
        <rect x={SPAM_BIN.x - SPAM_BIN.w / 2} y={SPAM_BIN.y - SPAM_BIN.h / 2} width={SPAM_BIN.w} height={SPAM_BIN.h} rx={8} fill={colors.orangeTint} stroke={colors.orange} strokeWidth={4} />
        <text x={SPAM_BIN.x} y={SPAM_BIN.y - SPAM_BIN.h / 2 - 16} textAnchor="middle" fontFamily={fonts.mono} fontSize={24} fontWeight={700} letterSpacing={5} fill={colors.orangeDark}>
          SPAM
        </text>
        <rect x={INBOX_BIN.x - INBOX_BIN.w / 2} y={INBOX_BIN.y - INBOX_BIN.h / 2} width={INBOX_BIN.w} height={INBOX_BIN.h} rx={8} fill={colors.paper} stroke={colors.inkSoft} strokeWidth={4} />
        <text x={INBOX_BIN.x} y={INBOX_BIN.y + INBOX_BIN.h / 2 + 32} textAnchor="middle" fontFamily={fonts.mono} fontSize={24} fontWeight={700} letterSpacing={5} fill={colors.inkSoft}>
          INBOX
        </text>
        <text x={INBOX_BIN.x} y={INBOX_BIN.y + INBOX_BIN.h / 2 + 56} textAnchor="middle" fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={3} fill={colors.orangeDark} opacity={missLabelOpacity}>
          ✕ MIS-SORTED
        </text>

        {/* ---- belt slab ---- */}
        <rect x={0} y={SLAB_TOP} width={BELT_RIGHT} height={SLAB_H} rx={4} fill={colors.ink} />
        {Array.from({ length: Math.ceil(BELT_RIGHT / treadGap) + 1 }).map((_, i) => {
          const tx = i * treadGap + treadShift;
          return <line key={i} x1={tx} y1={SLAB_TOP + 6} x2={tx - 10} y2={SLAB_TOP + SLAB_H - 6} stroke={colors.inkSoft} strokeWidth={3} />;
        })}
        <circle cx={2} cy={SLAB_TOP + SLAB_H / 2} r={30} fill={colors.inkSoft} />
        <circle cx={BELT_RIGHT - 2} cy={SLAB_TOP + SLAB_H / 2} r={30} fill={colors.inkSoft} />
        <text x={0} y={SLAB_TOP + SLAB_H + 36} fontFamily={fonts.mono} fontSize={18} fontWeight={700} letterSpacing={4} fill={colors.inkSoft}>
          SPAM FILTER
        </text>

        {/* incoming-mail queue — a static stack feeding the belt, so the
            left of the frame reads as "mail coming in", not dead space */}
        <g opacity={0.5}>
          <text x={-250} y={ENV_TOP - 24} fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={3} fill={colors.inkFaint}>
            MAIL IN
          </text>
          {[0, 1, 2, 3, 4].map((k) => (
            <rect
              key={k}
              x={-300 + k * 12}
              y={SLAB_TOP - ENV_H - k * 10}
              width={ENV_W}
              height={ENV_H}
              rx={6}
              fill={colors.white}
              stroke={colors.inkFaint}
              strokeWidth={2}
            />
          ))}
        </g>

        {/* ---- chutes past the gate ---- */}
        <g stroke={colors.paperLine} strokeWidth={3} fill="none">
          <line x1={GATE_X} y1={ENV_TOP} x2={SPAM_BIN.x - SPAM_BIN.w / 2} y2={SPAM_BIN.y + 30} />
          <line x1={GATE_X} y1={SLAB_TOP} x2={INBOX_BIN.x - INBOX_BIN.w / 2} y2={INBOX_BIN.y - 6} />
        </g>

        {/* ---- envelopes ---- */}
        {withRoute.map(({ it, route }, i) => (
          <Envelope key={i} item={it} route={route} pileIndex={pileIndex.get(it) ?? 0} correctionAt={correctionAt} />
        ))}

        {/* ---- the gate: post + threshold bar (always visible) ---- */}
        <g>
          {/* post rising above the tallest flag */}
          <line x1={GATE_X} y1={SLAB_TOP + SLAB_H} x2={GATE_X} y2={ENV_TOP - 214} stroke={colors.ink} strokeWidth={8} />
          <rect x={GATE_X - 20} y={SLAB_TOP + SLAB_H} width={40} height={16} fill={colors.ink} />
          {/* mode readout near the top of the post */}
          <text x={GATE_X + 22} y={ENV_TOP - 200} fontFamily={fonts.mono} fontSize={16} fontWeight={700} letterSpacing={3} fill={live > 0.3 ? colors.aiAccent : colors.inkSoft}>
            {live > 0.3 ? 'LEARNING' : 'RULE'}
          </text>

          {/* ghost "LEARNED CUTOFF" line — where the examples say the real cutoff is */}
          {live > 0.08 && corrected < 0.6 && (
            <g opacity={live * (1 - corrected)}>
              <line x1={GATE_X - 190} y1={ghostY} x2={GATE_X + 150} y2={ghostY} stroke={colors.aiAccent} strokeWidth={3} strokeDasharray="7 9" opacity={0.8} />
              <text x={GATE_X + 158} y={ghostY + 5} fontFamily={fonts.mono} fontSize={14} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
                LEARNED CUTOFF
              </text>
            </g>
          )}

          {/* drop-travel band — flashes the wrong→right move at the correction */}
          {corrected > 0.02 && corrected < 0.98 && (
            <rect x={GATE_X - 620} y={BAR_WRONG_Y} width={760} height={barY - BAR_WRONG_Y} fill={colors.aiAccentTint} opacity={0.55} />
          )}

          {/* the threshold bar — spans the lane so items visibly approach it */}
          <text x={GATE_X - 612} y={barY - 22} fontFamily={fonts.mono} fontSize={15} fontWeight={700} letterSpacing={4} fill={barColor}>
            CUTOFF
          </text>
          <rect x={GATE_X - 620} y={barY - 11} width={760} height={22} rx={5} fill={barColor} />
          {corrected > 0.3 && <rect x={GATE_X - 628} y={barY - 21} width={776} height={42} rx={10} fill="none" stroke={colors.aiAccent} strokeWidth={4} opacity={corrected * 0.6} />}
          <circle cx={GATE_X} cy={barY} r={live > 0.3 ? 15 : 10} fill={live > 0.3 ? colors.aiAccentTint : colors.inkSoft} stroke={barColor} strokeWidth={4} />

          {/* RULE plate — hangs off the bar, left of the post; drops at pivot */}
          {ruleIn > 0.01 && plateDrop < 0.99 && (
            <g transform={`translate(${GATE_X - 360} ${BAR_WRONG_Y + 74 + plateDrop * 680}) rotate(${plateDrop * 40})`} opacity={ruleIn * (1 - plateDrop)}>
              <line x1={0} y1={-74} x2={0} y2={-30} stroke={colors.ink} strokeWidth={3} />
              <rect x={-96} y={-28} width={192} height={56} rx={4} fill={colors.paper} stroke={colors.ink} strokeWidth={3} />
              <text x={0} y={-5} textAnchor="middle" fontFamily={fonts.mono} fontSize={12} fontWeight={700} letterSpacing={1} fill={colors.inkSoft}>
                RULE
              </text>
              <text x={0} y={17} textAnchor="middle" fontFamily={fonts.mono} fontSize={16} fontWeight={700} fill={colors.ink}>
                "FREE MONEY"
              </text>
            </g>
          )}

          {/* pattern-found badge — above the bar, near the post */}
          {corrected > 0.02 && (
            <g transform={`translate(${GATE_X - 30} ${BAR_RIGHT_Y - 66})`} opacity={corrected}>
              <rect x={-124} y={-25} width={248} height={48} rx={24} fill={colors.aiAccent} />
              <text x={0} y={7} textAnchor="middle" fontFamily={fonts.mono} fontSize={16} fontWeight={700} letterSpacing={2} fill={colors.white}>
                ✓ PATTERN FOUND
              </text>
            </g>
          )}
        </g>
      </g>
    </svg>
  );
};
