/**
 * OFFPAGE WEEKLY chart geometry: pure functions, no DOM, no drawing. The scene module (w1.ts) draws
 * exactly what these return, and scripts/weekly/test-geom.mjs checks the numbers against the verified
 * figures (verification.md), so a chart can never drift from its data.
 *
 * The four WEEKLY chart types:
 *   bar     — proportional segments of one total (₹3,500 cr + ₹11,500 cr; 2 + 5 + 1 scheme years)
 *   gauge   — a share of a full requirement, animating between two verified values (99% → 90%)
 *   grid    — n units, k of them filled (24 of 27 member states)
 *   ledger  — stacked status cards whose height follows their text (no numbers; layout only)
 */

export type Seg = { key: string; value: number; x: number; w: number; share: number };

/** Proportional bar: each segment's width is value / total of the bar width. Throws on bad input. */
export function bar(segments: { key: string; value: number }[], x: number, width: number): Seg[] {
  if (!segments.length) throw new Error('bar: no segments');
  for (const s of segments) if (!(s.value > 0) || !Number.isFinite(s.value)) throw new Error(`bar: segment "${s.key}" has a non-positive value`);
  if (!(width > 0)) throw new Error('bar: width must be positive');
  const total = segments.reduce((a, s) => a + s.value, 0);
  let cx = x;
  return segments.map((s, i) => {
    // the last segment ends exactly at x + width (no rounding gap)
    const w = i === segments.length - 1 ? x + width - cx : width * s.value / total;
    const seg = { key: s.key, value: s.value, x: cx, w, share: s.value / total };
    cx += w;
    return seg;
  });
}

/** A whole-number percentage label for a share; the labels of a bar always sum to 100. */
export function percentLabels(segs: Seg[]): string[] {
  const raw = segs.map((s) => s.share * 100), floor = raw.map(Math.floor);
  let rest = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) { if (rest <= 0) break; floor[i]++; rest--; }
  return floor.map((n) => `${n}%`);
}

/** Gauge: the filled width for a percentage of the full requirement (0–100), interpolated from → to by u. */
export function gauge(fromPct: number, toPct: number, u: number, x: number, width: number) {
  for (const p of [fromPct, toPct]) if (!(p >= 0 && p <= 100)) throw new Error(`gauge: ${p}% is outside 0–100`);
  const k = Math.max(0, Math.min(1, u)), pct = fromPct + (toPct - fromPct) * k;
  return { pct, fillW: width * pct / 100, x, width, full: x + width };
}

/** Grid: n cells in rows of `cols`; the first k are filled. Returns cell rectangles. */
export function grid(n: number, k: number, cols: number, x: number, y: number, cell: number, gap: number) {
  if (!(Number.isInteger(n) && Number.isInteger(k) && n > 0 && k >= 0 && k <= n)) throw new Error(`grid: need integers 0 ≤ k (${k}) ≤ n (${n})`);
  return Array.from({ length: n }, (_, i) => ({ i, filled: i < k, x: x + (i % cols) * (cell + gap), y: y + Math.floor(i / cols) * (cell + gap), size: cell }));
}

/** Ledger: card tops and heights from the number of text lines in each card. */
export function ledger(lineCounts: number[], y: number, o: { pad: number; tagH: number; lh: number; gap: number }) {
  let cy = y;
  return lineCounts.map((n) => {
    if (!(n >= 1)) throw new Error('ledger: a card needs at least one line');
    const h = o.pad + o.tagH + 14 + n * o.lh + o.pad * 0.6, card = { y: cy, h };
    cy += h + o.gap;
    return card;
  });
}
