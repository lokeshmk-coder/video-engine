import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * NOTE: this is `components/Timeline.tsx` — a visual component (a
 * self-drawing horizontal timeline with rising/dipping year markers) —
 * NOT `src/Timeline.ts` (the per-video scene-timing module every
 * composition imports as `timeline`). Same name, different things,
 * different directories. Don't confuse the two, and don't let an import
 * of one silently resolve to the other.
 */

export type TimelinePoint = {
  /** Label shown at this point — typically a year (e.g. "1950"). */
  year: string;
  /**
   * A short (2-4 word) description of what happened — e.g. "Turing
   * Test", "First AI Winter". Required, not optional: a bare year with
   * no event description is exactly what this component is meant to
   * never show — see this component's own doc comment for why.
   */
  event: string;
  /**
   * Vertical rise/dip at this point, in pixels, relative to the line's
   * baseline. Negative rises (up — e.g. a breakthrough), positive dips
   * (down — e.g. a winter/setback), 0 stays flat on the baseline. Purely
   * geometric — this component has no opinion on what a rise or dip
   * *means*; that's for the topic/composition using it to decide.
   */
  offset: number;
  /**
   * Frame the line segment *ending* at this point begins drawing in —
   * see this component's doc comment on why this exists as its own
   * explicit field rather than something inferred. Typically this
   * point's own scene's `from`, EXCEPT for a second point that lands in
   * the same scene as the one before it (Timeline has no notion of
   * "scenes" itself — it only knows frames) — there, use the previous
   * point's own `appearAt` instead, so the two segments chain smoothly
   * within one scene rather than both starting from that scene's `from`
   * and overlapping each other.
   */
  drawFrom: number;
  /** Frame this point's segment finishes drawing AND its marker dot + label fade in — the same frame serves both, so the label never appears on a still-incomplete line. */
  appearAt: number;
  /** Override this point's marker/label color — defaults to the line's own `color`. */
  color?: string;
};

export type TimelineProps = {
  x1: number;
  x2: number;
  /** The line's baseline y — points deviate from this via their own `offset`. */
  y: number;
  /**
   * The markers along the line, in left-to-right order. Spaced evenly
   * across [x1, x2] by array position — pass however many a topic needs;
   * nothing here is hardcoded to any particular video's markers.
   */
  points: TimelinePoint[];
  strokeWidth?: number;
  /** Defaults to `colors.aiAccent` — this component was built for the AI Fundamentals subject line. Override for a non-AI use. */
  color?: string;
};

/**
 * A horizontal timeline that draws itself in left-to-right — the same
 * stroke-dasharray + `pathLength={1}` technique as Wire/FieldLines (see
 * Wire.tsx for why `pathLength={1}` rather than a measured
 * `getTotalLength()`) — rising or dipping through each point in `points`
 * so it reads as a simple annotated graph (e.g. AI "winters" and
 * breakthroughs), not a flat line with labels stuck on top of it.
 *
 * **Segment-by-segment sync (fixed 2026-08-27 — read before changing the
 * draw logic again):** this component is mounted *once* and persists
 * across every scene of a video (see AIOrigin.tsx — it's rendered
 * outside any one scene's own Sequence). An earlier version drew the
 * *entire* path with one `appearAt`/`drawDuration` pair and a single
 * "arrival" easing curve — which front-loads most of its progress early
 * (that's what `easing.standard` is *for*), so by the time the narration
 * was still on an early scene, the line had already visually drawn past
 * markers whose events hadn't been mentioned yet. A single dashoffset
 * animation fundamentally can't fix this: path arc-length isn't
 * proportional to narration time, and there's no way to make it "pause"
 * through a scene with no marker of its own (like `reboot`) using one
 * continuous ramp.
 *
 * Instead, each point owns its own segment's timing directly —
 * `drawFrom` (when that segment starts) and `appearAt` (when it
 * finishes, and its marker fades in) — and this component sums each
 * segment's independent, *linear* (no easing — see below), clamped
 * progress, weighted by that segment's actual share of the path's total
 * length, into one overall reveal fraction. Segments whose window hasn't
 * started yet contribute 0; segments already finished contribute their
 * full length-share and just sit there — which is exactly how the line
 * "holds" through a scene with no marker of its own, with no special
 * casing needed for that: there's simply no segment whose window
 * overlaps that scene.
 *
 * Each segment draws at constant speed (plain `interpolate`, no easing)
 * rather than an "arrival" curve — the same reasoning motor/generators
 * already apply to continuous motion (rotation, electron flow): this is
 * meant to read as steady drawing, not something arriving and settling,
 * and an eased curve on a segment as short as ~40-50 frames would
 * reintroduce a smaller version of the exact front-loading bug this fix
 * removes.
 *
 * Each point's marker dot + year/event label fade in (their own short
 * "arrival" fade, unrelated to the line's draw speed) at that same
 * `appearAt`, right as their segment finishes.
 *
 * Built reusable from the start (see the AI Fundamentals scene-plan this
 * was built for): every number here is a prop, nothing about a specific
 * video's markers is hardcoded.
 *
 * **Standing rule (2026-08-26):** every marker shows what happened, not
 * just when — `year` and `event` are both required, and `event` must
 * describe something the scene's own narration actually says. A marker
 * for a year the narration never states is exactly the bug this rule
 * exists to prevent (see AIOrigin.tsx's `winterScene` fix, and
 * ARCHITECTURE.md's per-video conventions section).
 *
 * The line's trailing end (past the last point, out to `x2`) holds flat
 * at the last point's own height rather than sloping back down to the
 * baseline — see the `lastY` comment below. Choose each point's `offset`
 * with this in mind: two consecutive points meant to read as "things kept
 * improving" need the *later* one at an equal-or-more-negative offset
 * than the earlier one, not a smaller rise (which reads as decline). The
 * trailing segment reuses the last point's own `drawFrom`/`appearAt`
 * window — it carries no narration of its own, so it draws alongside
 * the last real segment rather than needing separate timing.
 */
export const Timeline: React.FC<TimelineProps> = ({ x1, x2, y, points, strokeWidth = 6, color = colors.aiAccent }) => {
  const frame = useCurrentFrame();

  const n = points.length;
  const positions = points.map((point, i) => ({
    x: x1 + ((x2 - x1) * (i + 1)) / (n + 1),
    y: y + point.offset,
  }));

  // See the trailing-tail note above.
  const lastY = positions.length > 0 ? positions[positions.length - 1].y : y;
  const nodes = [{ x: x1, y }, ...positions, { x: x2, y: lastY }];

  // Straight-line (L-segment) lengths, computed analytically from the
  // same coordinates the path itself uses — not a DOM measurement, so
  // none of Wire.tsx's getTotalLength() race condition applies here.
  const segmentLengths = nodes.slice(0, -1).map((node, i) => {
    const next = nodes[i + 1];
    return Math.hypot(next.x - node.x, next.y - node.y);
  });
  const totalLength = segmentLengths.reduce((sum, l) => sum + l, 0) || 1;

  // Sum each segment's independent, linear, clamped progress — weighted
  // by its share of the total path length — into one overall reveal
  // fraction. `nodes.length - 1 === segmentLengths.length` always (one
  // segment per pair of consecutive nodes); the very last segment (the
  // trailing tail past the final point) reuses that final point's own
  // window, per the doc comment above.
  const revealed =
    n === 0
      ? 1
      : segmentLengths.reduce((sum, length, i) => {
          const point = points[Math.min(i, n - 1)];
          const segmentProgress = interpolate(frame, [point.drawFrom, point.appearAt], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return sum + (length / totalLength) * segmentProgress;
        }, 0);
  const dashOffset = 1 - revealed;

  const d = [`M ${x1} ${y}`, ...positions.map((pos) => `L ${pos.x} ${pos.y}`), `L ${x2} ${lastY}`].join(' ');

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={video.width} height={video.height} viewBox={`0 0 ${video.width} ${video.height}`} style={{ position: 'absolute', top: 0, left: 0 }}>
        <path
          d={d}
          pathLength={1}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={1}
          strokeDashoffset={dashOffset}
        />
        {points.map((point, i) => (
          <TimelineMarker key={i} x={positions[i].x} y={positions[i].y} point={point} baseColor={color} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

const TimelineMarker: React.FC<{ x: number; y: number; point: TimelinePoint; baseColor: string }> = ({ x, y, point, baseColor }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [point.appearAt, point.appearAt + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });
  const markerColor = point.color ?? baseColor;
  // The two-line label (year, then its event below) sits on the opposite
  // side of the point from where the line deviates to — above for a rise
  // (or flat), below for a dip — so it never overlaps the line itself.
  // Year sits nearest the dot (like an axis tick), event further out.
  const yearY = point.offset <= 0 ? y - 32 : y + 46;
  const eventY = point.offset <= 0 ? yearY - 30 : yearY + 30;

  return (
    <g style={{ opacity: progress }}>
      <circle cx={x} cy={y} r={9} fill={markerColor} />
      <circle cx={x} cy={y} r={9} fill="none" stroke={colors.paper} strokeWidth={3} />
      <text
        x={x}
        y={yearY}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={fonts.mono}
        fontSize={30}
        fontWeight={700}
        fill={colors.ink}
      >
        {point.year}
      </text>
      <text
        x={x}
        y={eventY}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={fonts.display}
        fontSize={22}
        fontWeight={600}
        fill={colors.inkSoft}
      >
        {point.event}
      </text>
    </g>
  );
};
