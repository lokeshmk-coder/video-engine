import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts, video } from '../theme';

/**
 * A physically-stacked "layers" diagram — deep learning's defining shape:
 * many layers, each building on what the one below it found. Built for
 * "AI vs. Machine Learning vs. Deep Learning" (videoId `aiMlDl`)'s
 * deepLearning beat, and deliberately reusable for a planned future video
 * that opens this up and "builds one layer by layer" in real depth — so
 * nothing about the edge/shape/eye example is baked into the component
 * (see `DEFAULT_STACK_LAYERS` for that content).
 *
 * **Persistent-element-capable, like `ConceptNest` / `components/Timeline.tsx`.**
 * Every `drawFrom` is an absolute composition frame, and every value is
 * `interpolate`d with `extrapolateRight: 'clamp'`, so once the last layer
 * is in, the whole stack simply holds — the settled payoff is that
 * clamped rest state, no separate animation.
 *
 * **Draw-in uses the `pathLength={1}` normalization, via a local
 * `StackPath`.** This is the same technique `Wire.tsx` documents (declare
 * the path length as exactly 1 so a 0-1 progress maps straight onto
 * `strokeDashoffset` with zero DOM measurement — no `getTotalLength()`
 * race). It's applied through a small internal component rather than by
 * rendering `<Wire>` directly for the same reason `FieldLines.tsx` has its
 * own internal `FieldArc`: the linework here is authored in **layer-local
 * coordinates** (origin at each panel's top-left) and rendered inside a
 * `<g transform="translate(...)">`, which keeps `DEFAULT_STACK_LAYERS`'
 * path strings small and readable and lets the entire stack be positioned
 * by one `cx`/`cy`. `Wire` takes only absolute 1920x1080 `d` strings, so
 * it can't be dropped in here without per-path coordinate rewriting.
 *
 * **Card treatment is monochrome violet on white, offset-stacked** —
 * chosen to stay visually distinct from `ConceptNest`'s tri-colour
 * translucent concentric rings, since the two can appear near each other
 * in the same scene. Opaque white fills mean a front card cleanly
 * occludes the one behind it; `stepY` is sized so each occluded card
 * still shows a full content band (header + linework), never clipped into
 * illegibility.
 *
 * **Captions are inline SVG `<text>`, not the `Label` component.** `Label`
 * is a fixed ~26px pill with generous padding; three of them across three
 * partially-occluded cards would eat the visible content band and fight
 * the linework. Inline text at ~22px matches the `components/Timeline.tsx`
 * marker precedent and keeps the cards clean. (`ConceptNest` uses `Label`
 * because it has three labels with the whole frame's worth of space
 * around them — different situation.)
 */

export type StackLayer = {
  /**
   * The thing this layer resolves to — e.g. "an edge", "a shape",
   * "“this is an eye”". Shown top-right on the card; the topmost
   * layer's is rendered larger, as the stack's recognition payoff.
   */
  label: string;
  /**
   * Linework revealed for this layer, as SVG path `d` strings in
   * **layer-local** coordinates — origin (0,0) at this card's top-left,
   * so numbers stay small. Drawn in with the `pathLength={1}` technique.
   */
  paths: string[];
  /** Absolute composition frame this layer's card enters and its linework starts drawing. */
  drawFrom: number;
  /** Frames each path's draw-in takes. */
  drawDuration: number;
  /** Frame gap between successive paths within this layer. Default 0 (all together). */
  stagger?: number;
};

export type LayerStackProps = {
  /** Centre of the whole stack's bounding box, composition px. */
  cx: number;
  cy: number;
  /** Layers front → back: index 0 is the lowest, frontmost card; the last entry is the topmost, rearmost. */
  layers: StackLayer[];
  panelWidth?: number;
  panelHeight?: number;
  /** Rightward shift per card going back. */
  stepX?: number;
  /** Upward shift per card going back — also the height of each occluded card's still-visible band. */
  stepY?: number;
  /** Linework stroke width. Card outline is always 2. */
  strokeWidth?: number;
};

/**
 * The edge → shape → "an eye" progression this component was built for.
 * `drawFrom` omitted on purpose — timing is the composition's to set
 * against measured narration (spread each entry with its own `drawFrom`).
 * Paths are layer-local (panel is `panelWidth` x `panelHeight`, default
 * 560 x 250); content sits below the caption divider (local y ~64+) and
 * inside the visible band of an occluded card.
 */
export const DEFAULT_STACK_LAYERS: Omit<StackLayer, 'drawFrom'>[] = [
  {
    label: 'an edge',
    drawDuration: 34,
    paths: ['M 90 155 L 330 72'],
  },
  {
    label: 'a shape',
    drawDuration: 38,
    stagger: 10,
    paths: ['M 110 112 Q 230 66 350 112', 'M 110 112 Q 230 158 350 112'],
  },
  {
    label: '“this is an eye”',
    drawDuration: 40,
    stagger: 9,
    paths: [
      'M 110 112 Q 230 66 350 112',
      'M 110 112 Q 230 158 350 112',
      'M 202 112 A 28 28 0 1 1 258 112 A 28 28 0 1 1 202 112',
      'M 219 112 A 11 11 0 1 1 241 112 A 11 11 0 1 1 219 112',
    ],
  },
];

const StackPath: React.FC<{ d: string; appearAt: number; drawDuration: number; strokeWidth: number }> = ({
  d,
  appearAt,
  drawDuration,
  strokeWidth,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [appearAt, appearAt + drawDuration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });
  return (
    <path
      d={d}
      pathLength={1}
      fill="none"
      stroke={colors.aiAccent}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={1}
      strokeDashoffset={interpolate(progress, [0, 1], [1, 0])}
    />
  );
};

const LayerPanel: React.FC<{
  ox: number;
  oy: number;
  w: number;
  h: number;
  index: number;
  layer: StackLayer;
  strokeWidth: number;
  emphasis: boolean;
}> = ({ ox, oy, w, h, index, layer, strokeWidth, emphasis }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [layer.drawFrom, layer.drawFrom + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });
  const ty = interpolate(enter, [0, 1], [16, 0]);

  return (
    <g transform={`translate(${ox} ${oy + ty})`} opacity={enter}>
      <rect x={0} y={0} width={w} height={h} rx={18} fill={colors.white} stroke={colors.aiAccent} strokeWidth={2} />
      <text x={24} y={38} fontFamily={fonts.display} fontSize={22} fontWeight={700} letterSpacing={1.5} fill={colors.aiAccent}>
        {`LAYER ${index}`}
      </text>
      <text
        x={w - 24}
        y={emphasis ? 40 : 38}
        textAnchor="end"
        fontFamily={fonts.body}
        fontSize={emphasis ? 30 : 22}
        fontWeight={emphasis ? 600 : 500}
        fill={emphasis ? colors.ink : colors.inkSoft}
      >
        {layer.label}
      </text>
      <line x1={20} y1={56} x2={w - 20} y2={56} stroke={colors.aiAccentTint} strokeWidth={2} />
      {layer.paths.map((d, i) => (
        <StackPath
          key={i}
          d={d}
          appearAt={layer.drawFrom + 12 + i * (layer.stagger ?? 0)}
          drawDuration={layer.drawDuration}
          strokeWidth={strokeWidth}
        />
      ))}
    </g>
  );
};

export const LayerStack: React.FC<LayerStackProps> = ({
  cx,
  cy,
  layers,
  panelWidth = 560,
  panelHeight = 250,
  stepX = 56,
  stepY = 175,
  strokeWidth = 6,
}) => {
  const n = layers.length;
  const totalW = panelWidth + (n - 1) * stepX;
  const totalH = panelHeight + (n - 1) * stepY;
  const boxLeft = cx - totalW / 2;
  const boxTop = cy - totalH / 2;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Back → front, so the frontmost (index 0) card renders last and sits on top. */}
        {layers
          .map((layer, i) => ({ layer, i }))
          .reverse()
          .map(({ layer, i }) => (
            <LayerPanel
              key={i}
              ox={boxLeft + i * stepX}
              oy={boxTop + (n - 1 - i) * stepY}
              w={panelWidth}
              h={panelHeight}
              index={i + 1}
              layer={layer}
              strokeWidth={strokeWidth}
              emphasis={i === n - 1}
            />
          ))}
      </svg>
    </AbsoluteFill>
  );
};
