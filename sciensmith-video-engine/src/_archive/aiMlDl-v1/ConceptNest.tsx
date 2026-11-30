import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Label } from './Label';
import { Wire } from './Wire';
import { AccentVariant, colors, easing, video } from '../theme';

/**
 * A nested-set diagram: concentric rings standing for progressively
 * narrower categories — built for "AI vs. Machine Learning vs. Deep
 * Learning" (videoId `aiMlDl`), where AI ⊃ Machine Learning ⊃ Deep
 * Learning. The nesting it draws is purely radius order; it has no
 * opinion on what the containment *means* (same way `components/Timeline.tsx`
 * has no opinion on what a rise or a dip means) — the composition using
 * it decides that.
 *
 * **Persistent element, like `components/Timeline.tsx`'s graph.** This is
 * mounted once, outside every per-scene `<Sequence>` (see the aiMlDl
 * scene file once it exists — same placement as `TimelineGraph` in
 * AIOrigin.tsx), so its own `useCurrentFrame()` reads whole-composition
 * frames. Every `drawFrom` below is therefore an **absolute** composition
 * frame, not a scene-local one. That's what lets one ring draw in during
 * scene 2, the next during scene 3, the next during scene 4, and the
 * whole thing hold static through scene 5 with no re-mounting.
 *
 * **Draw-in reuses `Wire`, not a fresh stroke-dashoffset implementation.**
 * Each ring's stroke is a `<Wire>` whose `d` is a full-circle arc path;
 * `Wire` already owns the `pathLength={1}` normalization (see Wire.tsx
 * for why that beats a measured `getTotalLength()`), the `easing.standard`
 * draw curve, and the dash math. The circle path starts at 12 o'clock and
 * sweeps clockwise, so a ring visibly draws from the top around — nothing
 * here recomputes any of that.
 *
 * **Fills vs. strokes vs. labels, in that z-order.** The faint tint fills
 * render first (outer → inner, so each inner tint layers cleanly over the
 * one outside it), then the `<Wire>` ring strokes on top of the fills,
 * then the `<Label>` pills on top of everything. Each fill fades in over
 * its own ring's draw window; after the last ring is in, every value is
 * clamped at its end state and simply holds — the "settled payoff" is
 * just that clamped rest state, no separate animation.
 *
 * **Labels use the existing `Label` component** — it already takes an
 * arbitrary `(x, y)` center in composition pixels and positions itself
 * absolutely, which is all this needs. Each label pill is centred on its
 * ring's top point (`y = cy - radius`), straddling the stroke — the
 * pill's opaque tint background interrupts the ring cleanly, the way a
 * fieldset legend interrupts its border. This was chosen over seating
 * labels *inside* each ring's band after a still showed `Label`'s fixed
 * 54px-tall pill leaving too little clearance in a ~120px band — the
 * middle ring visibly grazed the "MACHINE LEARNING" pill. Straddling
 * removes the band-thickness constraint entirely and reads as
 * intentional. If a future use needs the rings left uncut, pass narrower
 * labels or fork this to inline SVG text at a smaller size.
 *
 * Built reusable from the start: every number is a prop, nothing about
 * AI/ML/DL specifically is hardcoded in the component. The AI/ML/DL setup
 * lives in `DEFAULT_CONCEPT_RINGS` below for the composition to import and
 * attach timing to.
 */

export type ConceptRing = {
  /** Text shown for this ring — e.g. "AI", "Machine Learning". */
  label: string;
  /** Outer-edge radius in px. Rings are passed outer → inner (largest radius first). */
  radius: number;
  /** Absolute composition frame this ring begins drawing itself in. */
  drawFrom: number;
  /** How many frames the ring's draw-in (and its fill fade-in) takes. */
  drawDuration: number;
  /** Ring stroke colour — pass a `theme.ts` colour, never a raw hex. */
  stroke: string;
  /** Faint fill behind the ring — pass a `theme.ts` tint. */
  fill: string;
  /** Accent variant for this ring's `Label` pill. */
  labelVariant: AccentVariant;
  /**
   * Frame the label appears. Defaults to the frame the ring finishes
   * drawing (`drawFrom + drawDuration`), so a label never sits on a
   * still-incomplete ring.
   */
  labelAppearAt?: number;
};

export type ConceptNestProps = {
  /** Centre of the whole nest, in composition pixels. */
  cx: number;
  cy: number;
  /** Rings, outer → inner (largest radius first). Any count; three is what this was built for. */
  rings: ConceptRing[];
  /** Ring stroke width. Defaults to 6 — matches `components/Timeline.tsx`. */
  strokeWidth?: number;
};

/**
 * The AI ⊃ Machine Learning ⊃ Deep Learning nesting this component was
 * built for — labels, radii, and colours fixed; `drawFrom` deliberately
 * omitted because timing is the composition's to set against measured
 * narration (spread each entry with its own `drawFrom` when passing to
 * `<ConceptNest rings={...} />`).
 *
 * Colours: the outer "AI" ring carries the violet `aiAccent` — the
 * "AI Fundamentals" subject-line colour (see theme.ts) — so the largest,
 * first-drawn, umbrella ring is the one that reads as "this is an AI
 * video". The inner two use teal then green as plain differentiators;
 * the overall read is violet-led, not another teal/orange/green physics
 * diagram.
 */
export const DEFAULT_CONCEPT_RINGS: Omit<ConceptRing, 'drawFrom'>[] = [
  { label: 'AI', radius: 380, drawDuration: 48, stroke: colors.aiAccent, fill: colors.aiAccentTint, labelVariant: 'ai' },
  { label: 'Machine Learning', radius: 260, drawDuration: 44, stroke: colors.teal, fill: colors.tealTint, labelVariant: 'teal' },
  { label: 'Deep Learning', radius: 150, drawDuration: 40, stroke: colors.green, fill: colors.greenTint, labelVariant: 'green' },
];

/** Full-circle path, starting at 12 o'clock, sweeping clockwise — fed to `Wire` as its `d`. */
const ringPath = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;

const RingFill: React.FC<{ cx: number; cy: number; r: number; color: string; drawFrom: number; drawDuration: number }> = ({
  cx,
  cy,
  r,
  color,
  drawFrom,
  drawDuration,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [drawFrom, drawFrom + drawDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });
  return <circle cx={cx} cy={cy} r={r} fill={color} opacity={opacity} />;
};

export const ConceptNest: React.FC<ConceptNestProps> = ({ cx, cy, rings, strokeWidth = 6 }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Fills, outer → inner: each inner tint layers over the one outside it. */}
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {rings.map((ring, i) => (
          <RingFill
            key={i}
            cx={cx}
            cy={cy}
            r={ring.radius}
            color={ring.fill}
            drawFrom={ring.drawFrom}
            drawDuration={ring.drawDuration}
          />
        ))}
      </svg>

      {/* Ring strokes — each a Wire drawing a full-circle path from the top. */}
      {rings.map((ring, i) => (
        <Wire
          key={i}
          d={ringPath(cx, cy, ring.radius)}
          appearAt={ring.drawFrom}
          drawDuration={ring.drawDuration}
          strokeWidth={strokeWidth}
          color={ring.stroke}
        />
      ))}

      {/* Labels — each pill centred on its ring's top point, straddling the stroke. */}
      {rings.map((ring, i) => (
        <Label
          key={i}
          text={ring.label}
          x={cx}
          y={cy - ring.radius}
          variant={ring.labelVariant}
          appearAt={ring.labelAppearAt ?? ring.drawFrom + ring.drawDuration}
        />
      ))}
    </AbsoluteFill>
  );
};
