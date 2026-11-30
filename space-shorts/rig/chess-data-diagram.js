/*
 * "POSITIONS CHECKED PER SECOND" data-viz card — the chess Short's mandatory
 * data beat. Same overlay contract/visual language as
 * rig/atp-comparison-diagram.js (a near-opaque panel, deterministic
 * update(t), no timers, hand-drawn SVG, no chart library) — that module is
 * NOT modified; this is a sibling, kept separate because this beat needs
 * two things the generic comparison chart doesn't support:
 *   - a per-item TEXT label instead of a formatted number (the human bar
 *     reads "A FEW", never a numeral)
 *   - a callout arrow pointing at the human bar's sliver (it's only a
 *     few px tall on a linear scale next to 200,000,000 — without the
 *     arrow it could read as "no data" rather than "deliberately tiny")
 *
 * opts:
 *   start, end, fade?(0.4)   standard overlay envelope
 *   title?('POSITIONS CHECKED PER SECOND')
 *   items: [{ key, label, color, value, valueLabel? }]
 *     `value` drives the bar height (linear scale, maxValue = the larger
 *     item's value). `valueLabel`, if present, is drawn INSTEAD of the
 *     numeric value (comma-grouped) under that bar.
 *   growKey            key of the item whose bar animates 0 -> value
 *                       across `growDuration` seconds since `start`
 *                       (the other item's bar is present from frame 1 —
 *                       a sliver has no meaningful "grow").
 *   growDuration?(1.4)
 *   annotation: { key, text, at }   small arrow + label pointing at that
 *     item's bar, fading in `at` seconds since `start`.
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function smoothstep(x) { const t = clamp01(x); return t * t * (3 - 2 * t); }
  function commaFmt(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  class ChessDataDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.4, title: 'POSITIONS CHECKED PER SECOND', growDuration: 1.4, items: [] }, opts);
      const o = this.opts;
      const items = o.items;
      this.maxValue = Math.max(...items.map((it) => it.value)) * 1.08;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: '9%',
        display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = 1080, CX = 450;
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

      // title wraps onto two lines if it's long — same idiom as the source
      // chart, just split manually since this card's title is longer.
      const words = o.title.split(' ');
      const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
      const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
      text(CX, 62, line1, 32, '#fff', 'middle', 900);
      if (line2) text(CX, 100, line2, 32, '#fff', 'middle', 900);

      const trackTop = 160, trackBottom = 760, trackH = trackBottom - trackTop;
      this.trackTop = trackTop;
      this.trackH = trackH;
      const n = items.length;
      const barW = Math.min(220, (W - 80) / n - 40);
      const gap = (W - n * barW) / (n + 1);

      this.bars = items.map((it, i) => {
        const x = gap + i * (barW + gap);
        svg.appendChild(el('rect', { x, y: trackTop, width: barW, height: trackH, rx: 8, fill: 'rgba(255,255,255,0.06)' }));
        const bar = el('rect', { x, y: trackBottom, width: barW, height: 0, rx: 8, fill: it.color });
        svg.appendChild(bar);
        return { node: bar, x, w: barW, key: it.key };
      });
      this.valLabels = items.map((it, i) => {
        const x = gap + i * (barW + gap) + barW / 2;
        return text(x, trackBottom + 48, '0', 30, '#fff', 'middle', 900);
      });
      items.forEach((it, i) => {
        const x = gap + i * (barW + gap) + barW / 2;
        text(x, trackBottom + 88, it.label, 24, 'rgba(255,255,255,0.82)', 'middle', 700);
      });

      // annotation arrow + label (e.g. pointing at the human sliver)
      this.annoEl = null;
      this.annoArrow = null;
      if (o.annotation) {
        const idx = items.findIndex((it) => it.key === o.annotation.key);
        if (idx >= 0) {
          const bx = gap + idx * (barW + gap) + barW / 2;
          const tipY = trackBottom - 6;
          const labelY = trackBottom - 90;
          this.annoArrow = el('path', {
            d: `M ${bx} ${labelY + 14} L ${bx} ${tipY}`,
            stroke: '#ffd24a', 'stroke-width': 3, 'marker-end': 'url(#chessArrowHead)',
            fill: 'none', opacity: 0,
          });
          const defs = el('defs', {});
          const marker = el('marker', { id: 'chessArrowHead', markerWidth: 8, markerHeight: 8, refX: 4, refY: 4, orient: 'auto' });
          marker.appendChild(el('path', { d: 'M0,0 L8,4 L0,8 Z', fill: '#ffd24a' }));
          defs.appendChild(marker);
          svg.insertBefore(defs, svg.firstChild);
          svg.appendChild(this.annoArrow);
          this.annoEl = text(bx, labelY, o.annotation.text, 24, '#ffd24a', 'middle', 800);
          this.annoEl.style.opacity = '0';
        }
      }

      this.svg = svg;
      this.update(0);
    }

    update(t) {
      const { start, end, fade, items, growKey, growDuration, annotation } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      const p = Math.max(0, t - start);
      items.forEach((it, i) => {
        const growing = it.key === growKey;
        const v = growing ? it.value * smoothstep(clamp01(p / growDuration)) : it.value;
        const h = Math.max(0, Math.min(1, v / this.maxValue)) * this.trackH;
        const bar = this.bars[i];
        bar.node.setAttribute('height', Math.max(h, it.value > 0 ? 2 : 0).toFixed(1));
        bar.node.setAttribute('y', (this.trackTop + this.trackH - Math.max(h, it.value > 0 ? 2 : 0)).toFixed(1));
        this.valLabels[i].textContent = it.valueLabel || commaFmt(v);
      });

      if (this.annoEl && annotation) {
        const a = clamp01((t - (start + annotation.at)) / 0.4);
        this.annoEl.style.opacity = String(a);
        this.annoArrow.setAttribute('opacity', String(a));
      }
    }
  }

  global.SR.ChessDataDiagram = ChessDataDiagram;
})(window);
