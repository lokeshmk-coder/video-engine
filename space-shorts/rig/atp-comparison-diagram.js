/*
 * Animated value-comparison overlay — GENERIC, reusable across any segment
 * that needs to show a small set of absolute magnitudes side by side (not
 * specific to ATP or any one scene). Debuted comparing anaerobic vs aerobic
 * ATP yield per glucose, but the opts schema carries no ATP-specific
 * fields — same overlay contract as rig/atmosphere-composition-diagram.js
 * (a near-opaque panel, deterministic `update(t)`, no timers, hand-drawn
 * SVG, no chart library) with one key difference: the atmosphere diagram
 * normalizes shares of a whole (always sums to 100%); this one plots RAW
 * magnitudes against a common scale, because the whole point of a
 * magnitude comparison (2 vs 36) is that the two bars are wildly different
 * heights, not that they share a pie.
 *
 * opts:
 *   start, end, fade?(0.4)   standard overlay envelope
 *   title?('COMPARISON')
 *   style?('bar'|'pie')      default 'bar'
 *   unit?('')                suffix on value labels, e.g. 'ATP'
 *   decimals?(0)             value label rounding
 *   items: [{ key, label, color }]              order = draw/legend order
 *   keyframes: [{ at, values: { key: value, ... } }]
 *     `at` is SECONDS SINCE `start`. `values` are RAW magnitudes (NOT
 *     normalized — unlike the atmosphere diagram's shares-of-a-whole).
 *     Before the first keyframe / after the last, the nearest keyframe's
 *     values hold. Between two keyframes, each item's value is linearly
 *     interpolated. Bar height = value / maxValue; pie slices show each
 *     item's share of the sum at that instant (for a "how much of the
 *     total energy budget" read), value labels stay the raw magnitude.
 *   maxValue?                bar-mode scale ceiling; default = the largest
 *                             value across all keyframes, *1.15 headroom.
 *   callout?: { text, at }   optional single highlighted line (e.g. an
 *                             "18x" readout) that fades in `at` seconds
 *                             since `start`, below the chart.
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };

  function lerp(a, b, x) { return a + (b - a) * x; }

  // interpolate opts.keyframes at local progress `p` (seconds since start)
  // -> RAW per-item magnitudes (no normalization)
  function sampleRaw(items, keyframes, p) {
    if (!keyframes.length) return items.map(() => 0);
    const raw = (values) => items.map((it) => Math.max(0, values[it.key] || 0));
    if (p <= keyframes[0].at) return raw(keyframes[0].values);
    const last = keyframes[keyframes.length - 1];
    if (p >= last.at) return raw(last.values);
    let i = 0;
    while (i < keyframes.length - 1 && keyframes[i + 1].at < p) i++;
    const a = keyframes[i], b = keyframes[i + 1];
    const span = Math.max(0.0001, b.at - a.at);
    const x = (p - a.at) / span;
    const av = raw(a.values), bv = raw(b.values);
    return av.map((v, k) => lerp(v, bv[k], x));
  }

  function fmt(v, decimals) {
    return decimals > 0 ? v.toFixed(decimals) : String(Math.round(v));
  }

  class AtpComparisonDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign(
        { fade: 0.4, title: 'COMPARISON', style: 'bar', unit: '', decimals: 0, items: [], keyframes: [] },
        opts
      );
      const o = this.opts;

      this.maxValue = o.maxValue != null
        ? o.maxValue
        : Math.max(0.0001, ...o.keyframes.flatMap((k) => o.items.map((it) => k.values[it.key] || 0))) * 1.15;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: '7%',
        display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = 1180, CX = 450;
      const svg = el('svg', { width: '92%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);
      svg.appendChild(el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(5,8,18,0.95)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2,
      }));

      const text = (x, y, value, size, fill, anchor, weight) => {
        const n = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': size, 'font-weight': weight || 800, fill: fill || '#fff', 'letter-spacing': 1,
        });
        n.textContent = value;
        svg.appendChild(n);
        return n;
      };

      text(CX, 68, o.title, 34, '#fff', 'middle', 900);

      const items = o.items;
      this.bars = null;
      this.valLabels = null;
      this.pieSlices = null;
      this.pieLabels = null;
      this.calloutEl = null;

      if (o.style === 'pie') {
        const pc = { x: CX, y: 440, r: 250 };
        this.pie = pc;
        this.pieSlices = items.map((it) => {
          const p = el('path', { fill: it.color, stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 1.5 });
          svg.appendChild(p);
          return p;
        });
        this.pieLabels = items.map(() => text(0, 0, '', 22, '#0a0a12', 'middle', 900));

        items.forEach((it, i) => {
          const ly = 760 + i * 54;
          svg.appendChild(el('rect', { x: 180, y: ly - 24, width: 30, height: 30, rx: 6, fill: it.color }));
          text(226, ly - 1, it.label, 26, 'rgba(255,255,255,0.9)', 'start', 700);
        });
        this.legendVal = items.map((it, i) => text(720, 760 + i * 54 - 1, '', 26, '#fff', 'end', 900));
      } else {
        // bar chart: one vertical bar per item, height = value / maxValue
        const trackTop = 190, trackBottom = 740, trackH = trackBottom - trackTop;
        const n = items.length;
        const barW = Math.min(180, (W - 80) / n - 40);
        const gap = (W - n * barW) / (n + 1);
        this.trackTop = trackTop;
        this.trackH = trackH;
        this.bars = items.map((it, i) => {
          const x = gap + i * (barW + gap);
          svg.appendChild(el('rect', { x, y: trackTop, width: barW, height: trackH, rx: 8, fill: 'rgba(255,255,255,0.06)' }));
          const bar = el('rect', { x, y: trackBottom, width: barW, height: 0, rx: 8, fill: it.color });
          svg.appendChild(bar);
          return { node: bar, x, w: barW };
        });
        this.valLabels = items.map((it, i) => {
          const x = gap + i * (barW + gap) + barW / 2;
          return text(x, trackBottom + 40, '0', 30, '#fff', 'middle', 900);
        });
        items.forEach((it, i) => {
          const x = gap + i * (barW + gap) + barW / 2;
          text(x, trackBottom + 76, it.label, 22, 'rgba(255,255,255,0.78)', 'middle', 700);
        });
      }

      if (o.callout && o.callout.text) {
        this.calloutEl = text(CX, H - 60, o.callout.text, 44, '#ffd24a', 'middle', 900);
        this.calloutEl.style.opacity = '0';
      }

      this.svg = svg;
      this.update(0);
    }

    update(t) {
      const { start, end, fade, items, keyframes, style, unit, decimals, callout } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      const p = Math.max(0, t - start);
      const values = sampleRaw(items, keyframes, p);

      if (style === 'pie') {
        const total = values.reduce((a, b) => a + b, 0) || 1;
        const { x: cx, y: cy, r } = this.pie;
        let a0 = -Math.PI / 2;
        values.forEach((v, i) => {
          const s = v / total;
          const a1 = a0 + s * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
          const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
          const d = s <= 0.0005
            ? ''
            : `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
          this.pieSlices[i].setAttribute('d', d);
          const mid = (a0 + a1) / 2;
          const lr = r * 0.62;
          const lx = cx + lr * Math.cos(mid), ly = cy + lr * Math.sin(mid);
          this.pieLabels[i].setAttribute('x', lx.toFixed(1));
          this.pieLabels[i].setAttribute('y', (ly + 8).toFixed(1));
          this.pieLabels[i].textContent = s >= 0.06 ? Math.round(s * 100) + '%' : '';
          this.legendVal[i].textContent = fmt(v, decimals) + (unit ? ' ' + unit : '');
          a0 = a1;
        });
      } else {
        values.forEach((v, i) => {
          const bar = this.bars[i];
          const h = Math.max(0, Math.min(1, v / this.maxValue)) * this.trackH;
          bar.node.setAttribute('height', h.toFixed(1));
          bar.node.setAttribute('y', (this.trackTop + this.trackH - h).toFixed(1));
          this.valLabels[i].textContent = fmt(v, decimals) + (unit ? ' ' + unit : '');
        });
      }

      if (this.calloutEl && callout) {
        this.calloutEl.style.opacity = String(Math.max(0, Math.min(1, (t - (start + callout.at)) / 0.4)));
      }
    }
  }

  global.SR.AtpComparisonDiagram = AtpComparisonDiagram;
})(window);
