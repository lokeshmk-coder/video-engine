import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Arrow } from '../components/Arrow';
import { Label } from '../components/Label';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl's `whyItMatters` scene — "two machines,
 * one word": a 1985 rule-based system and a modern deep-learning system,
 * both labelled "AI", side by side, to land the point that the same word
 * can mean wildly different machines.
 *
 * Deliberately a **callback, not a new visual language**:
 * - Left panel reuses RuleFlow's box look (sharp corners, `fonts.mono`,
 *   violet border + left bar, ordinal tag) + `Arrow` connectors, with
 *   chess-flavoured rules — tying straight back to the `aiOuter` scene.
 * - Right panel reuses LayerStack's look (rounded cards, offset stack,
 *   "LAYER n" tags, a small violet glyph per card) with edges → shapes →
 *   objects — tying back to the `deepLearning` scene.
 * - The container frames echo the same split: left sharp (`rx=0`), right
 *   rounded (`rx=28`).
 *
 * The motif styles are re-drawn compactly here rather than embedding the
 * full `RuleFlow` / `LayerStack` components: RuleFlow's terminal box +
 * cascade and LayerStack's diagonal-offset card headers don't scale
 * cleanly into two equal side-by-side panels. Same call as SpamSplit's
 * left side.
 *
 * `Label` **is** reused — for each panel's "AI" badge. Short single-word
 * tag, so the pill shape fits (same use as `ConceptNest`'s ring labels);
 * this is the "same word" made literally visible. Everything else is
 * inline SVG `<text>` (multi-line mono rule lines, captions), same
 * fit-check as the earlier patterns.
 *
 * Props-driven; example content in `DEFAULT_WHYITMATTERS_CONTENT`
 * (timing omitted — the scene supplies per-panel `appearAt`).
 */

export type MachinePanel = {
  /** The shared word — "AI" on both panels. */
  aiLabel: string;
  /** Era tag, top-right — e.g. "1985", "Today". */
  era: string;
  /** One-line description under the header. */
  caption: string;
  /** Which motif to draw in the panel body. */
  style: 'rules' | 'learned';
  /** Body items — mono rule lines (`rules`) or short card labels (`learned`). */
  items: string[];
  /** Local frame this panel starts building. */
  appearAt: number;
};

export type WhyItMattersPanelsProps = {
  /** Overall area, composition px. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Gap between the two panels. */
  gap?: number;
  topCaption?: string;
  bottomCaption?: string;
  /**
   * Local frame the top caption fades in. Defaults to the earlier of the
   * two panels' `appearAt` (its original behaviour) — pass it explicitly
   * to key the caption to its own narration line rather than the panels'.
   */
  topCaptionAt?: number;
  /** Local frame the bottom caption fades in. */
  bottomCaptionAt: number;
  panels: [MachinePanel, MachinePanel];
};

export const DEFAULT_WHYITMATTERS_CONTENT = {
  topCaption: 'this app uses AI',
  bottomCaption: 'same word — wildly different machine',
  panels: [
    {
      aiLabel: 'AI',
      era: '1985',
      caption: 'a hand-written rulebook',
      style: 'rules' as const,
      items: ['IF in check   → move king', 'IF can capture → take', 'IF endgame    → push pawn'],
    },
    {
      aiLabel: 'AI',
      era: 'Today',
      caption: 'deep learning · a billion examples',
      style: 'learned' as const,
      items: ['edges', 'shapes', 'objects'],
    },
  ],
};

const ease = (frame: number, from: number, dur: number) =>
  interpolate(frame, [from, from + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

/** A compact RuleFlow-style box. */
const MiniRuleBox: React.FC<{ index: number; text: string; x: number; y: number; w: number; h: number; appearAt: number }> = ({
  index,
  text,
  x,
  y,
  w,
  h,
  appearAt,
}) => {
  const frame = useCurrentFrame();
  const on = ease(frame, appearAt, 12);
  return (
    <g opacity={on}>
      <rect x={x} y={y} width={w} height={h} fill={colors.white} stroke={colors.aiAccent} strokeWidth={2.5} />
      <rect x={x} y={y} width={5} height={h} fill={colors.aiAccent} />
      <text x={x + 16} y={y + 24} fontFamily={fonts.mono} fontSize={12} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
        {`RULE ${index}`}
      </text>
      <text x={x + 16} y={y + 54} fontFamily={fonts.mono} fontSize={18} fontWeight={500} fill={colors.ink}>
        {text}
      </text>
    </g>
  );
};

/** A compact LayerStack-style rounded card with a small violet glyph. */
const MiniLayerCard: React.FC<{ index: number; label: string; x: number; y: number; w: number; h: number; appearAt: number }> = ({
  index,
  label,
  x,
  y,
  w,
  h,
  appearAt,
}) => {
  const frame = useCurrentFrame();
  const on = ease(frame, appearAt, 14);
  const gx = x + w - 86;
  const gy = y + h / 2;

  return (
    <g opacity={on}>
      <rect x={x} y={y} width={w} height={h} rx={14} fill={colors.white} stroke={colors.aiAccent} strokeWidth={2.5} />
      <text x={x + 18} y={y + 26} fontFamily={fonts.mono} fontSize={12} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
        {`LAYER ${index}`}
      </text>
      <text x={x + 18} y={y + 58} fontFamily={fonts.body} fontSize={20} fontWeight={500} fill={colors.ink}>
        {label}
      </text>
      {/* edge → shape → object, one per card */}
      {index === 1 && <line x1={gx} y1={gy + 20} x2={gx + 56} y2={gy - 20} stroke={colors.aiAccent} strokeWidth={3.5} strokeLinecap="round" />}
      {index === 2 && (
        <path d={`M ${gx} ${gy + 10} Q ${gx + 28} ${gy - 30} ${gx + 56} ${gy + 10}`} fill="none" stroke={colors.aiAccent} strokeWidth={3.5} strokeLinecap="round" />
      )}
      {index === 3 && (
        <>
          <circle cx={gx + 28} cy={gy - 2} r={19} fill="none" stroke={colors.aiAccent} strokeWidth={3.5} />
          <circle cx={gx + 28} cy={gy - 2} r={6} fill={colors.aiAccent} />
        </>
      )}
    </g>
  );
};

const MachinePanelView: React.FC<{ panel: MachinePanel; px: number; py: number; pw: number; ph: number }> = ({
  panel,
  px,
  py,
  pw,
  ph,
}) => {
  const frame = useCurrentFrame();
  const container = ease(frame, panel.appearAt, 16);
  const sharp = panel.style === 'rules';

  const items = panel.items.slice(0, 3);

  // Body geometry — derived from the panel box so it stays centred at any height.
  const headerH = 132;
  const bottomMargin = 38;
  const avail = ph - headerH - bottomMargin;

  const boxH = 78;
  const boxGap = 30;
  const ruleStackH = items.length * boxH + (items.length - 1) * boxGap;
  const ruleTop = (i: number) => py + headerH + Math.max((avail - ruleStackH) / 2, 0) + i * (boxH + boxGap);

  const cardH = 84;
  const cardStep = 104;
  const cardExtent = cardH + (items.length - 1) * cardStep;
  const cardFrontTop = py + headerH + Math.max((avail - cardExtent) / 2, 0) + (items.length - 1) * cardStep;
  const cardTop = (i: number) => cardFrontTop - i * cardStep;

  return (
    <>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0, opacity: container }}
      >
        <rect
          x={px}
          y={py}
          width={pw}
          height={ph}
          rx={sharp ? 0 : 28}
          fill={colors.white}
          stroke={colors.aiAccent}
          strokeWidth={3}
        />
        <text
          x={px + pw - 34}
          y={py + 52}
          textAnchor="end"
          fontFamily={fonts.mono}
          fontSize={26}
          fontWeight={700}
          letterSpacing={1}
          fill={colors.aiAccent}
        >
          {panel.era.toUpperCase()}
        </text>
        <text x={px + 40} y={py + 104} fontFamily={fonts.body} fontSize={21} fontStyle="italic" fill={colors.inkSoft}>
          {panel.caption}
        </text>

        {sharp
          ? items.map((text, i) => (
              <MiniRuleBox
                key={i}
                index={i + 1}
                text={text}
                x={px + 44}
                y={ruleTop(i)}
                w={pw - 88}
                h={boxH}
                appearAt={panel.appearAt + 20 + i * 12}
              />
            ))
          : [2, 1, 0].map((i) => (
              <MiniLayerCard
                key={i}
                index={i + 1}
                label={items[i]}
                x={px + 50 + i * 24}
                y={cardTop(i)}
                w={pw - 130}
                h={cardH}
                appearAt={panel.appearAt + 20 + i * 12}
              />
            ))}
      </svg>

      {/* Left panel: RuleFlow-style connectors between the boxes. */}
      {sharp &&
        items.slice(0, -1).map((_, i) => (
          <Arrow
            key={i}
            x1={px + pw / 2}
            y1={ruleTop(i) + boxH}
            x2={px + pw / 2}
            y2={ruleTop(i + 1)}
            appearAt={panel.appearAt + 28 + i * 12}
            color={colors.aiAccent}
            strokeWidth={4}
          />
        ))}

      {/* "AI" badge — the shared word, same on both panels. */}
      <Label text={panel.aiLabel} x={px + 74} y={py + 46} variant="ai" appearAt={panel.appearAt + 8} />
    </>
  );
};

export const WhyItMattersPanels: React.FC<WhyItMattersPanelsProps> = ({
  x,
  y,
  width,
  height,
  gap = 120,
  topCaption,
  bottomCaption,
  topCaptionAt,
  bottomCaptionAt,
  panels,
}) => {
  const frame = useCurrentFrame();
  const panelW = (width - gap) / 2;
  const leftX = x;
  const rightX = x + panelW + gap;

  const topOpacity = ease(frame, topCaptionAt ?? Math.min(panels[0].appearAt, panels[1].appearAt), 16);
  const bottomOpacity = ease(frame, bottomCaptionAt, 16);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {topCaption && (
          <text
            x={x + width / 2}
            y={y - 34}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={22}
            fontWeight={700}
            letterSpacing={3}
            fill={colors.aiAccent}
            opacity={topOpacity}
          >
            {`“${topCaption.toUpperCase()}”`}
          </text>
        )}
        {bottomCaption && (
          <text
            x={x + width / 2}
            y={y + height + 58}
            textAnchor="middle"
            fontFamily={fonts.body}
            fontSize={27}
            fontWeight={500}
            fill={colors.ink}
            opacity={bottomOpacity}
          >
            {bottomCaption}
          </text>
        )}
      </svg>

      <MachinePanelView panel={panels[0]} px={leftX} py={y} pw={panelW} ph={height} />
      <MachinePanelView panel={panels[1]} px={rightX} py={y} pw={panelW} ph={height} />
    </AbsoluteFill>
  );
};
