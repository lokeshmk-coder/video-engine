/*
 * Giraffe detour (Leftovers #5, data beat): giraffe silhouette, side view
 * facing left, labelled GIRAFFE. The same nerve path in accent runs from the
 * head all the way down the neck into the chest, loops, and climbs back up
 * to the voice box near the head. Bars: "SHORT ROUTE" (tiny, no number) vs
 * "ACTUAL: 4+ m" (long) — no precise figure anywhere.
 *
 * overlay: { type: 'giraffeDetour', series, start, end, fadeIn, fadeOut,
 *            drawAt, drawDur, barsAt, push: [1, 1.06] }
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const FILL = '#d9c39a';

  // head top-left, long neck down-right into the body; legs to y ~1270
  const NERVE = 'M 268 520 C 300 560, 360 640, 430 740 C 500 840, 560 930, 612 1000 C 640 1036, 676 1052, 690 1030 C 704 1006, 680 984, 650 990 C 610 998, 560 900, 500 812 C 440 720, 370 620, 300 548';

  class GiraffeDetour {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: '520px 820px' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      const g = mk('g', {}, svg);
      // giraffe silhouette
      mk('path', { d: 'M 232 470 C 250 440, 300 440, 320 470 L 340 500 C 360 540, 340 560, 310 560 L 280 560 C 250 560, 220 520, 232 470 Z', fill: FILL, opacity: 0.85 }, g); // head
      mk('path', { d: 'M 196 500 L 236 486 L 240 506 L 200 514 Z', fill: FILL, opacity: 0.85 }, g); // muzzle
      mk('path', { d: 'M 296 440 L 300 404 M 316 444 L 324 410', stroke: FILL, 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0.85 }, g); // ossicones
      mk('path', { d: 'M 300 540 C 380 640, 480 780, 560 900 L 660 900 C 600 780, 480 620, 340 500 Z', fill: FILL, opacity: 0.55 }, g); // neck
      mk('path', { d: 'M 520 880 C 560 850, 800 850, 880 900 C 900 960, 880 1040, 840 1060 L 560 1060 C 520 1040, 500 940, 520 880 Z', fill: FILL, opacity: 0.55 }, g); // body
      [[560, 1050], [610, 1050], [800, 1050], [846, 1050]].forEach(([x, y]) => mk('rect', { x: x - 12, y, width: 24, height: 220, rx: 10, fill: FILL, opacity: 0.55 }, g));
      mk('path', { d: 'M 878 920 Q 910 980 896 1040', stroke: FILL, 'stroke-width': 8, fill: 'none', opacity: 0.55 }, g);
      // heart + arch (schematic) and voice box
      mk('path', { d: 'M 628 1010 C 630 980, 660 966, 680 980 C 700 994, 704 1020, 700 1060', stroke: '#c24a4a', 'stroke-width': 14, fill: 'none', 'stroke-linecap': 'round' }, g);
      mk('ellipse', { cx: 640, cy: 1030, rx: 26, ry: 22, fill: '#b13c3c' }, g);
      mk('rect', { x: 286, y: 534, width: 26, height: 32, rx: 8, fill: '#9fc3d8' }, g);
      // nerve
      this.nerve = mk('path', { d: NERVE, stroke: P.accent, 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, g);
      this.tip = mk('circle', { r: 11, fill: '#ffd2bd', opacity: 0 }, g);
      const text = (txt, x, y, size, color, anchor) => { const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': anchor || 'start', 'letter-spacing': 1 }, svg); e.textContent = txt; return e; };
      text('GIRAFFE', 120, 1230, 52, P.white);
      text('voice box', 150, 610, 26, '#9fc3d8');
      // bars (top band, above the giraffe's head)
      this.bars = mk('g', { opacity: 0 }, svg);
      const lab1 = text('SHORT ROUTE', 120, 280, 30, '#d6dbe3'); this.bars.appendChild(lab1);
      this.shortBar = mk('rect', { x: 400, y: 256, width: 0, height: 30, rx: 8, fill: '#d6dbe3' }, this.bars);
      const lab2 = text('ACTUAL: 4+ m', 120, 344, 30, P.accent); this.bars.appendChild(lab2);
      this.longBar = mk('rect', { x: 400, y: 320, width: 0, height: 30, rx: 8, fill: P.accent }, this.bars);
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const p = clamp01((t - o.start) / (o.end - o.start));
      const push = o.push || [1, 1.06];
      this.root.style.transform = `translate(${(14 - 28 * p).toFixed(2)}px, 0) scale(${(push[0] + (push[1] - push[0]) * p).toFixed(5)})`;
      if (!this.len) this.len = this.nerve.getTotalLength() || 1;
      const f = smooth((t - o.drawAt) / (o.drawDur || 1.6));
      this.nerve.setAttribute('stroke-dasharray', `${this.len} ${this.len}`);
      this.nerve.setAttribute('stroke-dashoffset', (this.len * (1 - f)).toFixed(2));
      this.nerve.setAttribute('opacity', f > 0 ? '1' : '0');
      const drawing = f > 0.001 && f < 0.999;
      this.tip.setAttribute('opacity', drawing ? '1' : '0');
      if (drawing) { const q = this.nerve.getPointAtLength(this.len * f); this.tip.setAttribute('cx', q.x.toFixed(1)); this.tip.setAttribute('cy', q.y.toFixed(1)); }
      this.bars.setAttribute('opacity', clamp01((t - o.barsAt + 0.3) / 0.3).toFixed(3));
      this.shortBar.setAttribute('width', (14 * easeOut((t - o.barsAt) / 0.4)).toFixed(1));
      this.longBar.setAttribute('width', (460 * easeOut((t - o.barsAt) / 1.0)).toFixed(1));
    }
  }

  SR.GiraffeDetour = GiraffeDetour;
})(window);
