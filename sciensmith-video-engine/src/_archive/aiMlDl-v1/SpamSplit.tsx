import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Arrow } from '../components/Arrow';
import { colors, easing, fonts, video } from '../theme';

/**
 * SCENE-LOCAL pattern for aiMlDl's `machineLearning` scene — a
 * split-screen contrast between hand-written rules (left, brittle) and
 * learning from labelled examples (right).
 *
 * Not promoted to `src/components/` (same call as `AtomArrow` /
 * `RuleFlow`): one-scene furniture. Lives in `src/aiMlDl/` only until
 * that scene file is built.
 *
 * **Left side reuses RuleFlow's box look on purpose** — sharp corners,
 * `fonts.mono`, violet border + left bar, ordinal tag. A viewer saw that
 * exact box mean "hand-written rule" one scene earlier (`aiOuter`), so
 * repeating it makes "hand-written rules again, and they keep failing"
 * read at a glance. It's re-implemented here (~12 lines) rather than
 * importing RuleFlow's internal box view: RuleFlow is a sequential
 * cascade, this is independent appear-then-strike beats — different
 * timing model, not worth coupling two scene-local files.
 *
 * **Shape language carries the contrast:** left = sharp rectangles
 * (brittle, hand-coded), right = a rounded node (the learned model),
 * matching `ConceptNest` / `LayerStack`'s rounded "learned system"
 * vocabulary. Plus an explicit centre divider + "VS" badge so the split
 * is legible even as a single still.
 *
 * `Arrow` is reused for the right side's example → model connectors.
 * `Label` is not used anywhere here: its rounded single-line pill fits
 * neither the sharp multi-line rule boxes, the compact email chips, nor
 * the node — same reasoning as RuleFlow.
 *
 * Props-driven; all example text lives in `DEFAULT_SPAMSPLIT_CONTENT`
 * (no timing — the caller merges in `appearAt` / `dodgeAt` / etc., same
 * split as `DEFAULT_CONCEPT_RINGS` and friends).
 */

export type SpamRule = {
  tag: string;
  lines: string[];
  /** Local frame the rule is written (fades in). */
  appearAt: number;
  /** Local frame it gets struck through + stamped "dodged". */
  dodgeAt: number;
};

export type EmailChip = {
  label: string;
  /** true → filled violet chip (spam); false → outlined chip (not spam). */
  spam: boolean;
  /** Local frame this example arrives. */
  appearAt: number;
};

export type SpamSplitProps = {
  /** Top-left anchor + overall width, composition px. Height is derived from content. */
  x: number;
  y: number;
  width: number;
  leftHeading: string;
  rightHeading: string;
  rules: SpamRule[];
  leftCaption?: string;
  emails: EmailChip[];
  modelLabel: string;
  /** Local frame the model "learns" — node fills in and its pattern glyph appears. */
  modelLearnAt: number;
  rightCaption?: string;
  /**
   * Local frame the split scaffold — the two headings, the centre
   * divider + "VS" badge, and the still-empty model box — fades in.
   * Defaults to 0 (scaffold present from the start, the standalone
   * behaviour). Set it a beat before the first rule so the empty model
   * box isn't left sitting alone on screen.
   */
  scaffoldAppearAt?: number;
};

/** Example content for aiMlDl's `machineLearning` scene. Timing omitted — the scene adds it. */
export const DEFAULT_SPAMSPLIT_CONTENT = {
  leftHeading: 'Hand-written rules',
  rightHeading: 'Learns from examples',
  rules: [
    { tag: 'Rule', lines: ['IF subject ~ "free money"', 'THEN flag as spam'] },
    { tag: 'Rule', lines: ['IF body ~ "free $$$ now"', 'THEN flag as spam'] },
  ] as Omit<SpamRule, 'appearAt' | 'dodgeAt'>[],
  leftCaption: 'reworded — and it slips through',
  emails: [
    { label: 'SPAM', spam: true },
    { label: 'NOT SPAM', spam: false },
    { label: 'SPAM', spam: true },
    { label: 'NOT SPAM', spam: false },
  ] as Omit<EmailChip, 'appearAt'>[],
  modelLabel: 'Model',
  rightCaption: 'finds the pattern itself',
};

const ease = (frame: number, from: number, dur: number) =>
  interpolate(frame, [from, from + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });

const RuleCard: React.FC<{ rule: SpamRule; x: number; y: number; w: number; h: number }> = ({ rule, x, y, w, h }) => {
  const frame = useCurrentFrame();
  const appear = ease(frame, rule.appearAt, 14);
  const dodge = ease(frame, rule.dodgeAt, 10);
  const strike = interpolate(frame, [rule.dodgeAt, rule.dodgeAt + 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <g opacity={appear}>
      <g opacity={1 - 0.5 * dodge}>
        <rect x={x} y={y} width={w} height={h} fill={colors.white} stroke={colors.aiAccent} strokeWidth={3} />
        <rect x={x} y={y} width={6} height={h} fill={colors.aiAccent} />
        <text
          x={x + 20}
          y={y + 26}
          fontFamily={fonts.mono}
          fontSize={14}
          fontWeight={700}
          letterSpacing={2}
          fill={colors.aiAccent}
        >
          {rule.tag.toUpperCase()}
        </text>
        {rule.lines.map((line, i) => (
          <text key={i} x={x + 20} y={y + 58 + i * 30} fontFamily={fonts.mono} fontSize={19} fontWeight={500} fill={colors.ink}>
            {line}
          </text>
        ))}
      </g>

      {/* Strike-through: fast left-to-right wipe over the first rule line, via the pathLength={1} technique. */}
      <path
        d={`M ${x + 14} ${y + 52} L ${x + w - 14} ${y + 52}`}
        pathLength={1}
        fill="none"
        stroke={colors.inkSoft}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray={1}
        strokeDashoffset={1 - strike}
      />
      {/* Status tag, top-right — same row as the "RULE" tag, no rotation (that clipped the box edge). */}
      <text
        x={x + w - 18}
        y={y + 26}
        textAnchor="end"
        fontFamily={fonts.mono}
        fontSize={14}
        fontWeight={700}
        letterSpacing={2}
        fill={colors.inkSoft}
        opacity={strike}
      >
        ✕ DODGED
      </text>
    </g>
  );
};

const EmailRow: React.FC<{ email: EmailChip; x: number; y: number; w: number; h: number }> = ({ email, x, y, w, h }) => {
  const frame = useCurrentFrame();
  const appear = ease(frame, email.appearAt, 12);
  const dx = interpolate(appear, [0, 1], [-24, 0]);

  return (
    <g opacity={appear} transform={`translate(${dx} 0)`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={email.spam ? colors.aiAccent : colors.white}
        stroke={colors.aiAccent}
        strokeWidth={2}
      />
      {/* envelope glyph */}
      <rect
        x={x + 14}
        y={y + h / 2 - 9}
        width={26}
        height={18}
        rx={2}
        fill="none"
        stroke={email.spam ? colors.white : colors.aiAccent}
        strokeWidth={2}
      />
      <path
        d={`M ${x + 14} ${y + h / 2 - 9} L ${x + 27} ${y + h / 2 + 1} L ${x + 40} ${y + h / 2 - 9}`}
        fill="none"
        stroke={email.spam ? colors.white : colors.aiAccent}
        strokeWidth={2}
      />
      <text
        x={x + w - 16}
        y={y + h / 2 + 6}
        textAnchor="end"
        fontFamily={fonts.mono}
        fontSize={15}
        fontWeight={700}
        letterSpacing={1.5}
        fill={email.spam ? colors.white : colors.aiAccent}
      >
        {email.label.toUpperCase()}
      </text>
    </g>
  );
};

const ModelNode: React.FC<{ label: string; x: number; y: number; w: number; h: number; appearAt: number; learnAt: number }> = ({
  label,
  x,
  y,
  w,
  h,
  appearAt,
  learnAt,
}) => {
  const frame = useCurrentFrame();
  const appear = ease(frame, appearAt, 16);
  const learned = ease(frame, learnAt, 16);
  const cxN = x + w / 2;
  const gy = y + h * 0.62;

  return (
    <g opacity={appear}>
      <rect x={x} y={y} width={w} height={h} rx={24} fill={colors.white} stroke={colors.aiAccent} strokeWidth={3} />
      <rect x={x} y={y} width={w} height={h} rx={24} fill={colors.aiAccent} opacity={0.12 * learned} />
      <text
        x={cxN}
        y={y + 34}
        textAnchor="middle"
        fontFamily={fonts.mono}
        fontSize={16}
        fontWeight={700}
        letterSpacing={2}
        fill={colors.aiAccent}
      >
        {label.toUpperCase()}
      </text>

      {/* Learned-pattern glyph: three nodes joined — appears on "learn". */}
      <g opacity={learned}>
        <line x1={cxN - 34} y1={gy + 18} x2={cxN} y2={gy - 16} stroke={colors.aiAccent} strokeWidth={2.5} />
        <line x1={cxN + 34} y1={gy + 18} x2={cxN} y2={gy - 16} stroke={colors.aiAccent} strokeWidth={2.5} />
        <line x1={cxN - 34} y1={gy + 18} x2={cxN + 34} y2={gy + 18} stroke={colors.aiAccent} strokeWidth={2.5} />
        {[
          [cxN, gy - 16],
          [cxN - 34, gy + 18],
          [cxN + 34, gy + 18],
        ].map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r={7} fill={colors.aiAccent} />
        ))}
      </g>
    </g>
  );
};

export const SpamSplit: React.FC<SpamSplitProps> = ({
  x,
  y,
  width,
  leftHeading,
  rightHeading,
  rules,
  leftCaption,
  emails,
  modelLabel,
  modelLearnAt,
  rightCaption,
  scaffoldAppearAt = 0,
}) => {
  const frame = useCurrentFrame();
  const dividerX = x + width / 2;
  const scaffold = ease(frame, scaffoldAppearAt, 16);

  // Left column geometry.
  const ruleX = x + 16;
  const ruleW = width / 2 - 48;
  const ruleH = 104;
  const ruleTop = (i: number) => y + 88 + i * (ruleH + 46);
  const leftBottom = ruleTop(rules.length - 1) + ruleH + (leftCaption ? 52 : 8);

  // Right column geometry.
  const emailX = dividerX + 28;
  const emailW = width / 2 - 92;
  const emailH = 38;
  const emailTop = (i: number) => y + 90 + i * (emailH + 10);
  const emailsBottom = emailTop(emails.length - 1) + emailH;

  const nodeW = 200;
  const nodeH = 128;
  const nodeX = dividerX + (width / 2 - nodeW) / 2 + 6;
  const nodeY = emailsBottom + 58;
  const rightBottom = nodeY + nodeH + (rightCaption ? 40 : 8);

  // Divider spans only as far as the content actually reaches.
  const dividerTop = y + 20;
  const dividerBottom = Math.max(leftBottom, rightBottom) + 16;
  const dividerMid = (dividerTop + dividerBottom) / 2;

  const captionOpacity = ease(frame, modelLearnAt + 10, 16);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Scaffold — centre divide, VS badge, headings — held back to scaffoldAppearAt. */}
        <g opacity={scaffold}>
          <line x1={dividerX} y1={dividerTop} x2={dividerX} y2={dividerBottom} stroke={colors.inkFaint} strokeWidth={2} />
          <circle cx={dividerX} cy={dividerMid} r={27} fill={colors.white} stroke={colors.aiAccent} strokeWidth={2} />
          <text
            x={dividerX}
            y={dividerMid + 6}
            textAnchor="middle"
            fontFamily={fonts.mono}
            fontSize={16}
            fontWeight={700}
            letterSpacing={1}
            fill={colors.aiAccent}
          >
            VS
          </text>
          <text x={ruleX + 4} y={y + 44} fontFamily={fonts.mono} fontSize={17} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
            {leftHeading.toUpperCase()}
          </text>
          <text x={emailX} y={y + 44} fontFamily={fonts.mono} fontSize={17} fontWeight={700} letterSpacing={2} fill={colors.aiAccent}>
            {rightHeading.toUpperCase()}
          </text>
        </g>

        {/* Left: hand-written rules, struck through */}
        {rules.map((rule, i) => (
          <RuleCard key={i} rule={rule} x={ruleX} y={ruleTop(i)} w={ruleW} h={ruleH} />
        ))}
        {leftCaption && (
          <text
            x={ruleX + 4}
            y={ruleTop(rules.length - 1) + ruleH + 52}
            fontFamily={fonts.body}
            fontSize={20}
            fontStyle="italic"
            fill={colors.inkSoft}
            opacity={ease(frame, rules[rules.length - 1]?.dodgeAt ?? 0, 16)}
          >
            {`…${leftCaption}`}
          </text>
        )}

        {/* Right: labelled examples feeding a model */}
        {emails.map((email, i) => (
          <EmailRow key={i} email={email} x={emailX} y={emailTop(i)} w={emailW} h={emailH} />
        ))}
        <ModelNode label={modelLabel} x={nodeX} y={nodeY} w={nodeW} h={nodeH} appearAt={scaffoldAppearAt} learnAt={modelLearnAt} />
        {rightCaption && (
          <text
            x={nodeX + nodeW / 2}
            y={nodeY + nodeH + 40}
            textAnchor="middle"
            fontFamily={fonts.body}
            fontSize={20}
            fontStyle="italic"
            fill={colors.inkSoft}
            opacity={captionOpacity}
          >
            {rightCaption}
          </text>
        )}
      </svg>

      {/* Example → model connectors (reused Arrow). */}
      {[-1, 0, 1].map((slot, i) => (
        <Arrow
          key={i}
          x1={nodeX + nodeW / 2 + slot * 64}
          y1={emailsBottom + 12}
          x2={nodeX + nodeW / 2 + slot * 26}
          y2={nodeY - 6}
          appearAt={(emails[emails.length - 1]?.appearAt ?? 0) + 10 + i * 8}
          color={colors.aiAccent}
          strokeWidth={4}
        />
      ))}
    </AbsoluteFill>
  );
};
