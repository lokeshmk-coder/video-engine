import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';
import { Photo, type PhotoSpec } from './photoFrame';

/**
 * SCENE-LOCAL pattern for aiLearn's `whyItMatters` beat (dur 620f, LOCAL
 * frames — real Josh narration, out/ailearn-phrases/WORDS.txt).
 *
 * Two panels, side by side, both fed real photos. LEFT "GOOD EXAMPLES":
 * varied cats — the machine learns "cat". RIGHT "BAD / UNFAIR EXAMPLES":
 * near-identical orange cats — the machine learns "orange fur = cat",
 * and (the payoff) reports the exact same confidence. "It learns those
 * too — just as confidently."
 *
 * At the tail, on "we'll open up what's actually happening inside the
 * machine", both panels dim and a soft, out-of-focus node-and-edge shape
 * rises behind them — the video-4 tease. It is never labelled or
 * explained here; deliberately blurred so it reads as "something we
 * haven't opened yet", not a diagram.
 *
 *   f48   title line "…only learns from what you show it"
 *   f150  LEFT panel builds        ("Show it good examples", "good" @172)
 *   f236  LEFT result chip          ("it learns well.")
 *   f260  RIGHT panel builds        ("bad or unfair examples")
 *   f405  RIGHT result chip         ("just as confidently.", @408)
 *   f430  "same confidence — one is wrong" note
 *   f500  panels dim, blurred graph rises  ("inside the machine" @539–562)
 */

export type GoodBadPanelProps = {
  goodTiles: PhotoSpec[];
  badTiles: PhotoSpec[];
  titleAt: number;
  leftBuildAt: number;
  leftChipAt: number;
  rightBuildAt: number;
  rightChipAt: number;
  noteAt: number;
  teaseAt: number;
};

export const DEFAULT_GOODBADPANEL: Omit<GoodBadPanelProps, 'goodTiles' | 'badTiles'> = {
  titleAt: 48,
  leftBuildAt: 150,
  leftChipAt: 236,
  rightBuildAt: 260,
  rightChipAt: 405,
  noteAt: 430,
  teaseAt: 500,
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
const POP = { ...CLAMP, easing: Easing.bezier(0.34, 1.56, 0.64, 1) } as const;

const TILE = 244;
const GAP = 20;

// deterministic blurred node-graph for the video-4 tease (never labelled).
// Four loose columns — reads as "layers" only once it's in focus, which
// is exactly video 4's job; here it's just an out-of-focus shape rising.
const TEASE_NODES = [
  { x: -540, y: -150 }, { x: -540, y: 20 }, { x: -540, y: 190 },
  { x: -180, y: -230 }, { x: -180, y: -70 }, { x: -180, y: 90 }, { x: -180, y: 250 },
  { x: 180, y: -230 }, { x: 180, y: -70 }, { x: 180, y: 90 }, { x: 180, y: 250 },
  { x: 540, y: -110 }, { x: 540, y: 70 },
];
const TEASE_EDGES: [number, number][] = [
  [0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 6],
  [3, 7], [3, 8], [4, 8], [4, 9], [5, 9], [5, 10], [6, 10],
  [7, 11], [8, 11], [8, 12], [9, 12], [10, 12],
];

const Panel: React.FC<{
  heading: string;
  tone: 'good' | 'bad';
  tiles: PhotoSpec[];
  buildAt: number;
  chipAt: number;
  chipText: string;
}> = ({ heading, tone, tiles, buildAt, chipAt, chipText }) => {
  const frame = useCurrentFrame();
  const headP = interpolate(frame, [buildAt - 20, buildAt], [0, 1], STD);
  const accent = tone === 'good' ? colors.green : colors.orange;
  const accentDeep = tone === 'good' ? colors.greenDark : colors.orangeDark;
  const gridW = 2 * TILE + GAP;
  const chipP = interpolate(frame, [chipAt, chipAt + 16], [0, 1], POP);
  // confidence fills to the SAME 99 on both sides
  const conf = interpolate(frame, [chipAt + 6, chipAt + 30], [0, 99], STD);

  return (
    <div style={{ width: gridW, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div
        style={{
          opacity: headP,
          fontFamily: fonts.mono,
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 4,
          color: accentDeep,
          marginBottom: 18,
          textAlign: 'center',
        }}
      >
        {heading}
      </div>
      <div style={{ position: 'relative', width: gridW, height: gridW }}>
        {tiles.slice(0, 4).map((spec, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const p = interpolate(frame, [buildAt + i * 10, buildAt + i * 10 + 16], [0, 1], STD);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: col * (TILE + GAP),
                top: row * (TILE + GAP),
                width: TILE,
                height: TILE,
                opacity: p,
                transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})`,
              }}
            >
              <Photo spec={spec} width="100%" height="100%" radius={14} border={`4px solid ${accent}`} />
            </div>
          );
        })}
      </div>

      {/* result chip */}
      <div
        style={{
          marginTop: 22,
          opacity: chipP,
          transform: `scale(${chipP})`,
          width: gridW,
          backgroundColor: tone === 'good' ? colors.greenTint : colors.orangeTint,
          border: `3px solid ${accent}`,
          borderRadius: 16,
          padding: '16px 20px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ fontFamily: fonts.body, fontSize: 22, color: colors.inkSoft, fontWeight: 600 }}>it learns:</div>
        <div style={{ fontFamily: fonts.display, fontSize: 32, fontWeight: 700, color: accentDeep, margin: '2px 0 12px' }}>
          {chipText}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, height: 20, borderRadius: 10, backgroundColor: colors.white, overflow: 'hidden', border: `2px solid ${accent}` }}>
            <div style={{ width: `${conf}%`, height: '100%', backgroundColor: accent }} />
          </div>
          <span style={{ fontFamily: fonts.mono, fontSize: 22, fontWeight: 700, color: accentDeep }}>
            {Math.round(conf)}% sure
          </span>
        </div>
      </div>
    </div>
  );
};

export const GoodBadPanel: React.FC<GoodBadPanelProps> = ({
  goodTiles,
  badTiles,
  titleAt,
  leftBuildAt,
  leftChipAt,
  rightBuildAt,
  rightChipAt,
  noteAt,
  teaseAt,
}) => {
  const frame = useCurrentFrame();
  const titleP = interpolate(frame, [titleAt, titleAt + 18], [0, 1], STD);
  const noteP = interpolate(frame, [noteAt, noteAt + 16], [0, 1], POP);
  const tease = interpolate(frame, [teaseAt, teaseAt + 105], [0, 1], STD);
  const panelsDim = interpolate(tease, [0, 1], [1, 0.16]);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>

      <div
        style={{
          position: 'absolute',
          top: 70,
          left: 0,
          right: 0,
          textAlign: 'center',
          opacity: titleP * panelsDim,
          fontFamily: fonts.display,
          fontSize: 46,
          fontWeight: 700,
          color: colors.ink,
        }}
      >
        A machine only learns from what you show it
      </div>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 120,
          opacity: panelsDim,
          paddingTop: 40,
        }}
      >
        <Panel
          heading="GOOD EXAMPLES"
          tone="good"
          tiles={goodTiles}
          buildAt={leftBuildAt}
          chipAt={leftChipAt}
          chipText="“cat”"
        />
        <Panel
          heading="BAD / UNFAIR EXAMPLES"
          tone="bad"
          tiles={badTiles}
          buildAt={rightBuildAt}
          chipAt={rightChipAt}
          chipText="“orange fur = cat”"
        />
      </div>

      {/* the payoff note */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 54,
          textAlign: 'center',
          opacity: noteP * panelsDim,
          transform: `scale(${noteP})`,
        }}
      >
        <span
          style={{
            fontFamily: fonts.display,
            fontSize: 34,
            fontWeight: 700,
            color: colors.ink,
            backgroundColor: colors.white,
            border: `3px solid ${colors.ink}`,
            borderRadius: 999,
            padding: '12px 34px',
          }}
        >
          same confidence — one of them is wrong
        </span>
      </div>

      {/* video-4 tease: an out-of-focus node-and-edge shape rising in
          front as the panels recede. Never labelled or explained here —
          deliberately blurred so it reads as "something we haven't opened
          yet", not a diagram. */}
      {tease > 0.001 && (
        <svg
          width={1920}
          height={1080}
          style={{ position: 'absolute', inset: 0, filter: 'blur(9px)', opacity: tease * 0.55 }}
        >
          <g transform="translate(960 560)" stroke={colors.aiAccent} strokeWidth={6} fill={colors.aiAccent}>
            {TEASE_EDGES.map(([a, b], i) => (
              <line
                key={i}
                x1={TEASE_NODES[a].x}
                y1={TEASE_NODES[a].y}
                x2={TEASE_NODES[b].x}
                y2={TEASE_NODES[b].y}
                opacity={0.6}
              />
            ))}
            {TEASE_NODES.map((n, i) => (
              <circle key={i} cx={n.x} cy={n.y} r={30} />
            ))}
          </g>
        </svg>
      )}
    </AbsoluteFill>
  );
};
