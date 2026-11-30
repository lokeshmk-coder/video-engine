/*
 * Deep-time timeline (Leftovers #2): the view sweeps BACK along a timeline
 * from "YOU" (now, right) past "FURRY ANCESTORS" to an early furry mammal at
 * the far left end, where the series callout lands ("150,000,000+ YEARS").
 * No dates on the intermediate marker (only the scripted 150M+ figure is
 * shown, by the callout component). Silhouettes are simple and stylised.
 *
 * overlay: { type: 'deepTimeLine', series, start, end, fadeIn, fadeOut,
 *            markers: [{ id: 'you'|'ancestor'|'mammal', at }],
 *            pan: [[t, worldX], ...] }   worldX = timeline x brought to frame centre
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const backOut = (x) => { x = clamp01(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const LINE_Y = 900;
  const POS = { you: 2600, ancestor: 1500, mammal: 300, primate: 300 };   // world x along the line (right = now)

  class DeepTimeLine {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.P = P;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      this.world = mk('g', {}, svg);
      const W = this.world;

      // the line + ticks + "TIME" arrow pointing back (left)
      mk('line', { x1: -200, y1: LINE_Y, x2: 3000, y2: LINE_Y, stroke: P.dim, 'stroke-width': 5 }, W);
      for (let x = -200; x <= 3000; x += 100) mk('line', { x1: x, y1: LINE_Y - 12, x2: x, y2: LINE_Y + 12, stroke: P.dim, 'stroke-width': 3, opacity: 0.6 }, W);
      const arrow = mk('text', { x: 2560, y: LINE_Y - 30, fill: P.dim, 'font-family': 'Arial, sans-serif', 'font-weight': 700, 'font-size': 30, 'text-anchor': 'end' }, W);
      arrow.textContent = '◀ further back in time';

      const fill = '#ece4d6';
      this.marks = {};
      const markerLabel = (txt, x, color) => {
        const e = mk('text', { x, y: LINE_Y - 330, fill: color || P.white, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 44, 'text-anchor': 'middle' }, W);
        e.textContent = txt; return e;
      };
      // YOU — a standing human silhouette
      {
        const g = mk('g', { opacity: 0 }, W);
        const x = POS.you;
        mk('circle', { cx: x, cy: LINE_Y - 250, r: 34, fill }, g);
        mk('rect', { x: x - 34, y: LINE_Y - 210, width: 68, height: 120, rx: 26, fill }, g);
        mk('rect', { x: x - 30, y: LINE_Y - 100, width: 24, height: 100, rx: 10, fill }, g);
        mk('rect', { x: x + 6, y: LINE_Y - 100, width: 24, height: 100, rx: 10, fill }, g);
        g.appendChild(markerLabel('YOU', x));
        this.marks.you = g;
      }
      // FURRY ANCESTORS — a stooped, fur-outlined primate silhouette
      {
        const g = mk('g', { opacity: 0 }, W);
        const x = POS.ancestor;
        const body = mk('g', { stroke: fill, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
        mk('ellipse', { cx: x, cy: LINE_Y - 150, rx: 70, ry: 85, fill, transform: `rotate(-18 ${x} ${LINE_Y - 150})` }, g);
        mk('circle', { cx: x - 50, cy: LINE_Y - 250, r: 36, fill }, g);
        mk('rect', { x: x - 40, y: LINE_Y - 90, width: 24, height: 90, rx: 10, fill }, g);
        mk('rect', { x: x + 18, y: LINE_Y - 90, width: 24, height: 90, rx: 10, fill }, g);
        mk('path', { d: `M ${x - 60} ${LINE_Y - 170} Q ${x - 110} ${LINE_Y - 90} ${x - 96} ${LINE_Y - 20}`, stroke: fill, 'stroke-width': 22, fill: 'none', 'stroke-linecap': 'round' }, g);
        for (let i = 0; i < 26; i++) {               // fur fringe
          const a = Math.PI * 1.05 + (i / 25) * Math.PI * 1.1;
          const cx = x + Math.cos(a) * 74, cy = LINE_Y - 150 + Math.sin(a) * 88;
          mk('line', { x1: cx, y1: cy, x2: cx + Math.cos(a) * 16, y2: cy + Math.sin(a) * 16 }, body);
        }
        const l = markerLabel('FURRY', x); g.appendChild(l);
        l.setAttribute('y', LINE_Y - 380); const l2 = markerLabel('ANCESTORS', x); l2.setAttribute('y', LINE_Y - 330); g.appendChild(l2);
        this.marks.ancestor = g;
      }
      // EARLY FURRY MAMMAL — small shrew-like silhouette with fur fringe
      {
        const g = mk('g', { opacity: 0 }, W);
        const x = POS.mammal;
        const sx = 1.6;
        const tr = (px, py) => `${x + px * sx} ${LINE_Y - 24 + py * sx}`;
        mk('ellipse', { cx: x, cy: LINE_Y - 70, rx: 80 * sx, ry: 40 * sx, fill }, g);
        mk('path', { d: `M ${tr(-70, -10)} L ${tr(-125, 6)} L ${tr(-70, 22)} Z`, fill }, g);
        mk('path', { d: `M ${tr(70, 0)} Q ${tr(140, -10)} ${tr(170, 20)}`, stroke: fill, 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round' }, g);
        mk('circle', { cx: x - 70 * sx, cy: LINE_Y - 98, r: 9, fill }, g);
        [[-45, 1], [-20, 1], [30, 1], [55, 1]].forEach(([px]) => mk('rect', { x: x + px * sx - 7, y: LINE_Y - 40, width: 14, height: 40, rx: 5, fill }, g));
        const fr = mk('g', { stroke: fill, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
        for (let i = 0; i < 30; i++) {
          const a = Math.PI + (i / 29) * Math.PI;
          const cx = x + Math.cos(a) * 80 * sx, cy = LINE_Y - 70 + Math.sin(a) * 40 * sx;
          mk('line', { x1: cx, y1: cy, x2: cx + Math.cos(a) * 14, y2: cy + Math.sin(a) * 14 }, fr);
        }
        mk('circle', { cx: x - 96, cy: LINE_Y - 84, r: 5, fill: P.night }, g);
        const l = markerLabel('FURRY MAMMALS', x, P.accent); l.setAttribute('y', LINE_Y - 190); g.appendChild(l);
        this.marks.mammal = g;
      }
      // ---- OPTIONAL ADDITIONS (built only when a config asks for them, so
      // configs that don't — e.g. Ep02 — render exactly as before) ----
      // EARLY PRIMATE on a branch with fruit (Ep03). Label via o.labels.primate.
      if ((o.markers || []).some((m) => m.id === 'primate')) {
        const g = mk('g', { opacity: 0 }, W);
        const x = POS.primate;
        mk('path', { d: `M ${x - 220} ${LINE_Y - 40} Q ${x} ${LINE_Y - 70} ${x + 200} ${LINE_Y - 120}`, stroke: '#7a5a3c', 'stroke-width': 18, fill: 'none', 'stroke-linecap': 'round' }, g);
        [[x - 150, LINE_Y - 82], [x + 130, LINE_Y - 150]].forEach(([lx, ly]) => mk('ellipse', { cx: lx, cy: ly, rx: 38, ry: 16, fill: '#3f7a4c', transform: `rotate(-25 ${lx} ${ly})` }, g));
        [[x - 110, LINE_Y - 30], [x + 150, LINE_Y - 92]].forEach(([fx, fy]) => mk('circle', { cx: fx, cy: fy, r: 22, fill: '#f29a2e' }, g));   // fruit
        mk('ellipse', { cx: x, cy: LINE_Y - 130, rx: 36, ry: 46, fill }, g);          // body
        mk('circle', { cx: x - 8, cy: LINE_Y - 192, r: 28, fill }, g);                // head
        mk('circle', { cx: x - 22, cy: LINE_Y - 198, r: 9, fill: P.night }, g);       // big eye
        mk('path', { d: `M ${x + 30} ${LINE_Y - 110} Q ${x + 110} ${LINE_Y - 90} ${x + 92} ${LINE_Y - 20}`, stroke: fill, 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round' }, g);  // tail
        mk('path', { d: `M ${x - 20} ${LINE_Y - 100} L ${x - 30} ${LINE_Y - 62}`, stroke: fill, 'stroke-width': 12, 'stroke-linecap': 'round' }, g);
        mk('path', { d: `M ${x + 18} ${LINE_Y - 100} L ${x + 26} ${LINE_Y - 70}`, stroke: fill, 'stroke-width': 12, 'stroke-linecap': 'round' }, g);
        const lbl = (o.labels && o.labels.primate) || ['FRUIT-EATING', 'ANCESTORS'];
        lbl.forEach((txt, i) => { const e = markerLabel(txt, x, i === 0 ? P.accent : P.white); e.setAttribute('y', LINE_Y - 300 + i * 50); g.appendChild(e); });
        this.marks.primate = g;
      }
      // CARRY CHIP (Ep03): an accent tag that travels along the line, e.g.
      // "broken GULO" being passed down. o.carry = { text, from, to, at, dur }
      if (o.carry) {
        const c = mk('g', { opacity: 0 }, W);
        const r = mk('rect', { x: -130, y: -34, width: 260, height: 60, rx: 30, fill: P.accent }, c);
        const tx = mk('text', { x: 0, y: 10, fill: '#ffffff', 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 30, 'text-anchor': 'middle' }, c);
        tx.textContent = o.carry.text;
        this.carry = c;
      }
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      // pan: piecewise smoothstep between keys
      const K = o.pan;
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const [t0, x0] = K[i], [t1, x1] = K[Math.min(i + 1, K.length - 1)];
      const wx = x0 + (x1 - x0) * (t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 1);
      const zoom = 1 + 0.04 * clamp01((t - o.start) / (o.end - o.start));
      this.world.setAttribute('transform', `translate(540 ${LINE_Y}) scale(${zoom.toFixed(4)}) translate(${(-wx).toFixed(2)} ${-LINE_Y})`);
      for (const m of o.markers) {
        const g = this.marks[m.id];
        const k = backOut((t - m.at) / 0.35);
        g.setAttribute('opacity', clamp01((t - m.at) / 0.2).toFixed(3));
        const x = POS[m.id];
        g.setAttribute('transform', `translate(${x} ${LINE_Y}) scale(${Math.max(0.001, k).toFixed(4)}) translate(${-x} ${-LINE_Y})`);
      }
      if (this.carry) {
        const C = o.carry;
        const u = smooth((t - C.at) / (C.dur || 2.5));
        this.carry.setAttribute('opacity', (clamp01((t - C.at + 0.3) / 0.3)).toFixed(3));
        const cx = C.from + (C.to - C.from) * u;
        this.carry.setAttribute('transform', `translate(${cx.toFixed(2)} ${LINE_Y + 70})`);
      }
    }
  }

  SR.DeepTimeLine = DeepTimeLine;
})(window);
