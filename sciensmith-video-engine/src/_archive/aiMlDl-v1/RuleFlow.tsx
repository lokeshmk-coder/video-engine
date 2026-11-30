import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Arrow } from '../components/Arrow';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl's `aiOuter` scene — a mechanical if/then
 * flowchart standing in for rule-based AI (the 1970s hand-written chess
 * program). Deliberately boxy: sharp-cornered rectangles, straight
 * connectors, monospace text, no glow, no curves — so it reads as
 * "a programmer typed thousands of rules" and visually contrasts with the
 * organic `LayerStack` eye and the soft `ConceptNest` rings that appear
 * later in the same video.
 *
 * Not promoted to `src/components/` on purpose (same call as `AtomArrow`
 * / `RotationCue` in the physics videos): it's one-scene furniture, not a
 * reusable primitive. It lives in `src/aiMlDl/` only because that scene
 * file isn't built yet — it'll be imported from here when it is.
 *
 * **The whole chart is present from frame 0 in a faint "unevaluated"
 * state; boxes and connectors then activate (turn violet) in sequence**,
 * as if a fixed rulebook is being stepped through rule by rule. That's a
 * better fit for a static 1970s program than boxes appearing one at a
 * time — the rules were all always there.
 *
 * Reuses `Arrow` for every connector (a faint always-on Arrow plus a
 * violet Arrow that grows in on activation, so the signal reads as
 * travelling down the chart). `Label` is NOT used for the box text:
 * `Label` is a rounded 999px pill with a single uppercase line and a
 * tinted fill — the exact opposite of the sharp-cornered, multi-line,
 * mechanical box this needs. Inline SVG `<text>` instead, matching the
 * `components/Timeline.tsx` marker precedent.
 *
 * Props-driven; the chess-rule content lives in `DEFAULT_RULEFLOW_BOXES`,
 * with per-box `activateAt` supplied by the caller (same split as
 * `DEFAULT_CONCEPT_RINGS` / `DEFAULT_STACK_LAYERS`).
 */

export type RuleBox = {
  /** Small ordinal tag, e.g. "Rule 1", "Move". */
  tag: string;
  /** One or two text lines — e.g. ["IF  opponent plays Ng5", "THEN  defend f7"]. */
  lines: string[];
  /** Local frame this box lights up (turns violet). */
  activateAt: number;
  /** The decided-move box: shorter, and its fill flips to solid violet with white text when active. */
  terminal?: boolean;
};

export type RuleFlowProps = {
  /** Top-left of the box column, composition px. */
  x: number;
  y: number;
  boxes: RuleBox[];
  boxWidth?: number;
  boxHeight?: number;
  /** Height of a `terminal` box (single line). */
  terminalHeight?: number;
  /** Vertical gap between boxes — where the connector arrows sit. */
  gap?: number;
  /** Frames after a box activates that its outgoing connector lights. */
  connectorActivateOffset?: number;
};

/**
 * The chess-rule cascade for aiMlDl's `aiOuter` scene. `activateAt`
 * omitted on purpose — the scene sets it against measured narration.
 */
export const DEFAULT_RULEFLOW_BOXES: Omit<RuleBox, 'activateAt'>[] = [
  { tag: 'Rule 1', lines: ['IF   opponent plays Ng5', 'THEN   defend f7'] },
  { tag: 'Rule 2', lines: ['IF   f7 still attacked', 'THEN   castle kingside'] },
  { tag: 'Rule 3', lines: ['IF   king is safe', 'THEN   develop bishop'] },
  { tag: 'Move', lines: ['play   O-O'], terminal: true },
];

const ease = (frame: number, from: number, dur: number) =>
  interpolate(frame, [from, from + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

const RuleBoxView: React.FC<{ box: RuleBox; x: number; y: number; w: number; h: number }> = ({ box, x, y, w, h }) => {
  const frame = useCurrentFrame();
  const on = ease(frame, box.activateAt, 12);

  const terminalActiveFill = box.terminal ? on : 0;

  return (
    <g>
      {/* Base: white box, faint square border — always present. */}
      <rect x={x} y={y} width={w} height={h} fill={colors.white} stroke={colors.inkFaint} strokeWidth={2} />

      {/* Terminal box: solid violet wash fades in on activation, behind the text. */}
      {box.terminal && <rect x={x} y={y} width={w} height={h} fill={colors.aiAccent} opacity={terminalActiveFill} />}

      {/* Active overlay: violet border + left edge bar, opacity ramped on activation. */}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={colors.aiAccent} strokeWidth={3} opacity={on} />
      <rect x={x} y={y} width={6} height={h} fill={colors.aiAccent} opacity={on} />

      {/* Ordinal tag. */}
      <text
        x={x + 20}
        y={y + 28}
        fontFamily={fonts.mono}
        fontSize={15}
        fontWeight={700}
        letterSpacing={2}
        fill={box.terminal ? (terminalActiveFill > 0.5 ? colors.white : colors.aiAccent) : colors.aiAccent}
        style={{ textTransform: 'uppercase' }}
      >
        {box.tag.toUpperCase()}
      </text>

      {/* Content line(s). */}
      {box.lines.map((line, i) =>
        box.terminal ? (
          <text
            key={i}
            x={x + w / 2}
            y={y + h / 2 + 14}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={30}
            fontWeight={700}
            fill={terminalActiveFill > 0.5 ? colors.white : colors.ink}
          >
            {line}
          </text>
        ) : (
          <text
            key={i}
            x={x + 20}
            y={y + 62 + i * 34}
            fontFamily={fonts.mono}
            fontSize={21}
            fontWeight={500}
            fill={colors.ink}
          >
            {line}
          </text>
        ),
      )}
    </g>
  );
};

export const RuleFlow: React.FC<RuleFlowProps> = ({
  x,
  y,
  boxes,
  boxWidth = 380,
  boxHeight = 128,
  terminalHeight = 84,
  gap = 66,
  connectorActivateOffset = 22,
}) => {
  const cx = x + boxWidth / 2;

  // Cumulative top-edge y for each box.
  const tops: number[] = [];
  let cursor = y;
  for (const box of boxes) {
    tops.push(cursor);
    cursor += (box.terminal ? terminalHeight : boxHeight) + gap;
  }
  const heightOf = (i: number) => (boxes[i].terminal ? terminalHeight : boxHeight);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {boxes.map((box, i) => (
          <RuleBoxView key={i} box={box} x={x} y={tops[i]} w={boxWidth} h={heightOf(i)} />
        ))}
      </svg>

      {/* Faint connectors — always present. */}
      {boxes.slice(0, -1).map((_, i) => (
        <Arrow
          key={`faint-${i}`}
          x1={cx}
          y1={tops[i] + heightOf(i)}
          x2={cx}
          y2={tops[i + 1]}
          appearAt={0}
          color={colors.inkFaint}
          strokeWidth={4}
        />
      ))}

      {/* Violet connectors — grow in as the sequence reaches each gap. */}
      {boxes.slice(0, -1).map((box, i) => (
        <Arrow
          key={`live-${i}`}
          x1={cx}
          y1={tops[i] + heightOf(i)}
          x2={cx}
          y2={tops[i + 1]}
          appearAt={box.activateAt + connectorActivateOffset}
          color={colors.aiAccent}
          strokeWidth={5}
        />
      ))}
    </AbsoluteFill>
  );
};
