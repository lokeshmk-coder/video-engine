/*
 * Pharyngeal-arch embryos (Leftovers #6, Shots 2-3) — stylised line art,
 * softly shaded, textbook-diagram style. NO photos, NO realistic rendering,
 * no ages or sizes on screen.
 *
 *   YOU  — a curled early human embryo (large head, row of ridges under it)
 *   FISH — an early fish embryo on its yolk (row of ridges behind the eye)
 *
 *   archAt    the ridges on BOTH light up in accent, in sync
 *             ("PHARYNGEAL ARCHES" label)
 *   gillAt    ONLY the fish's ridges grow simple gill filaments ("GILLS")
 *   focusAt   camera moves onto YOU; the fish slides out
 *   noGillAt  "✕ no working gills" on YOU
 *   rebuildAt the YOU arches shimmer and reshape (accent glow)
 * Shared structures that develop differently — nothing here says humans had
 * gills. camera: [[t, cx, cy, scale], ...] -> point brought to (540, 860).
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const YOU_C = [300, 780], FISH_C = [790, 800];

  class ArchEmbryos {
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
      const defs = mk('defs', {}, svg);
      const grad = mk('radialGradient', { id: 'aeSkin', cx: '40%', cy: '35%', r: '70%' }, defs);
      mk('stop', { offset: '0', 'stop-color': '#efd9cb' }, grad);
      mk('stop', { offset: '1', 'stop-color': '#c9a594' }, grad);
      const line = '#7d5f55';
      this.cam = mk('g', {}, svg);
      const C = this.cam;

      // ---- YOU: curled embryo (C shape), large head, ridges under it ----
      this.youG = mk('g', { transform: `translate(${YOU_C[0]} ${YOU_C[1]})` }, C);
      const Y = this.youG;
      mk('path', { d: 'M -10 -190 C 90 -200, 150 -110, 140 -20 C 132 60, 100 130, 40 170 C -10 200, -70 200, -100 170 C -120 150, -110 120, -80 120 C -40 122, -10 100, 0 60 C 10 20, -10 0, -40 -10 C -90 -26, -130 -70, -126 -120 C -120 -170, -70 -186, -10 -190 Z', fill: 'url(#aeSkin)', stroke: line, 'stroke-width': 4 }, Y);
      mk('circle', { cx: -70, cy: -120, r: 10, fill: line }, Y);                  // eye spot
      mk('ellipse', { cx: 24, cy: 40, rx: 34, ry: 26, fill: '#d8aa9a', stroke: line, 'stroke-width': 3 }, Y); // heart bulge
      mk('ellipse', { cx: 96, cy: 30, rx: 16, ry: 26, fill: '#d8b9a8', stroke: line, 'stroke-width': 3 }, Y); // limb bud
      this.youArches = [];
      [[-44, -64], [-34, -40], [-26, -18], [-16, 2]].forEach(([x, y], i) => {
        const a = mk('path', { d: `M ${x - 34} ${y} Q ${x - 10} ${y - 13} ${x + 16} ${y}`, fill: 'none', stroke: '#b98a7c', 'stroke-width': 11, 'stroke-linecap': 'round' }, Y);
        this.youArches.push(a);
      });
      // ---- FISH: elongated embryo on a yolk, ridges behind the eye ----
      this.fishG = mk('g', { transform: `translate(${FISH_C[0]} ${FISH_C[1]})` }, C);
      const F = this.fishG;
      mk('ellipse', { cx: 10, cy: 60, rx: 120, ry: 70, fill: '#e8d27e', opacity: 0.55, stroke: '#b59c4e', 'stroke-width': 3 }, F); // yolk
      mk('path', { d: 'M -150 -20 C -150 -70, -90 -80, -40 -60 C 40 -40, 120 -40, 170 -60 C 190 -30, 160 -10, 120 -8 C 40 0, -40 6, -100 14 C -140 20, -150 6, -150 -20 Z', fill: 'url(#aeSkin)', stroke: line, 'stroke-width': 4 }, F);
      mk('circle', { cx: -118, cy: -36, r: 13, fill: line }, F);
      this.fishArches = []; this.gills = [];
      [-74, -54, -34, -14].forEach((x) => {
        this.fishArches.push(mk('path', { d: `M ${x} -54 Q ${x - 10} -26 ${x} 2`, fill: 'none', stroke: '#b98a7c', 'stroke-width': 10, 'stroke-linecap': 'round' }, F));
        const g = mk('g', { opacity: 0 }, F);
        for (let k = 0; k < 5; k++) mk('line', { x1: x - 2, y1: -44 + k * 10, x2: x - 22, y2: -40 + k * 10, stroke: P.accent, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
        this.gills.push(g);
      });

      // labels (frame space)
      const text = (txt, x, y, size, color, anchor) => { const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': anchor || 'middle', 'letter-spacing': 1, 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6 }, svg); e.textContent = txt; return e; };
      this.youLabel = text('YOU', YOU_C[0], 500, 56, P.white);
      this.fishLabel = text('FISH', FISH_C[0], 500, 56, P.white);
      this.archLabel = mk('g', { opacity: 0 }, svg);
      this.archText = text('PHARYNGEAL ARCHES', 540, 1130, 42, P.accent); this.archLabel.appendChild(this.archText);
      this.archLines = [mk('line', { stroke: P.accent, 'stroke-width': 3 }, this.archLabel), mk('line', { stroke: P.accent, 'stroke-width': 3 }, this.archLabel)];
      this.gillLabel = text('GILLS', 760, 1010, 40, P.accent);
      this.gillLabel.setAttribute('opacity', 0);
      this.noGill = mk('g', { opacity: 0 }, svg);
      mk('circle', { cx: 0, cy: 0, r: 26, fill: P.accent }, this.noGill);
      mk('path', { d: 'M -10 -10 L 10 10 M 10 -10 L -10 10', stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round' }, this.noGill);
      const ng = mk('text', { x: 40, y: 12, fill: P.white, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 40, 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6 }, this.noGill);
      ng.textContent = 'no working gills';
    }

    map(p, cx, cy, s) { return [540 + (p[0] - cx) * s, 860 + (p[1] - cy) * s]; }

    update(t) {
      const o = this.o, P = this.P;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.4)), clamp01((o.end - t) / (o.fadeOut || 0.35))));
      const K = o.camera;
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const [t0, x0, y0, s0] = K[i], [t1, x1, y1, s1] = K[Math.min(i + 1, K.length - 1)];
      const k = t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 1;
      const cx = lerp(x0, x1, k), cy = lerp(y0, y1, k), s = lerp(s0, s1, k);
      this.cam.setAttribute('transform', `translate(540 860) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);
      // gentle breathing drift of the two embryos (keeps the frame alive)
      const bob = 5 * Math.sin(t * 1.3);
      this.youG.setAttribute('transform', `translate(${YOU_C[0]} ${YOU_C[1] + bob})`);
      this.fishG.setAttribute('transform', `translate(${FISH_C[0]} ${FISH_C[1] - bob})`);

      // arches light up together; shimmer on "rebuilt"
      const lit = smooth((t - o.archAt) / 0.35);
      const shim = t > o.rebuildAt ? 0.5 + 0.5 * Math.sin((t - o.rebuildAt) * 9) : 0;
      const reb = smooth((t - o.rebuildAt) / 1.2);
      this.youArches.forEach((a, j) => {
        a.setAttribute('stroke', lit > 0.5 ? P.accent : '#b98a7c');
        a.setAttribute('opacity', (0.7 + 0.3 * lit).toFixed(3));
        const w = 11 + 3 * lit + 5 * shim * (1 - reb * 0.5);
        a.setAttribute('stroke-width', w.toFixed(2));
        a.setAttribute('transform', `translate(${(6 * reb * Math.sin(j * 1.7)).toFixed(2)} ${(4 * reb * Math.cos(j * 2.1)).toFixed(2)})`);
        a.setAttribute('filter', '');
      });
      this.fishArches.forEach((a) => { a.setAttribute('stroke', lit > 0.5 ? P.accent : '#b98a7c'); a.setAttribute('stroke-width', (10 + 3 * lit).toFixed(2)); });
      const g = smooth((t - o.gillAt) / 0.8);
      this.gills.forEach((gg, j) => { gg.setAttribute('opacity', smooth((t - o.gillAt - j * 0.1) / 0.6).toFixed(3)); });

      // focus on YOU: fish slides out, labels follow
      const focus = smooth((t - o.focusAt) / 1.0);
      const lab = o.labelsAt != null ? smooth((t - o.labelsAt) / 0.3) : 1;   // wait for the hook title to clear
      this.fishG.setAttribute('opacity', (1 - focus).toFixed(3));
      this.fishLabel.setAttribute('opacity', (lab * (1 - focus)).toFixed(3));
      this.youLabel.setAttribute('opacity', lab.toFixed(3));
      const yl = this.map([YOU_C[0], 560], cx, cy, s);
      this.youLabel.setAttribute('x', yl[0].toFixed(1)); this.youLabel.setAttribute('y', Math.max(330, yl[1]).toFixed(1));
      const fl = this.map([FISH_C[0], 560], cx, cy, s);
      this.fishLabel.setAttribute('x', fl[0].toFixed(1));
      // arch label + leaders to both arch rows
      const al = clamp01((t - o.archAt - 0.2) / 0.3) * (1 - smooth((t - o.focusAt) / 0.6));
      this.archLabel.setAttribute('opacity', al.toFixed(3));
      const ya = this.map([YOU_C[0] - 34, YOU_C[1] - 30], cx, cy, s), fa = this.map([FISH_C[0] - 44, FISH_C[1] - 26], cx, cy, s);
      [[ya, 400], [fa, 680]].forEach(([p, lx], j) => {
        this.archLines[j].setAttribute('x1', lx); this.archLines[j].setAttribute('y1', 1095);
        this.archLines[j].setAttribute('x2', p[0].toFixed(1)); this.archLines[j].setAttribute('y2', p[1].toFixed(1));
      });
      this.gillLabel.setAttribute('opacity', (g * (1 - focus)).toFixed(3));
      // "no working gills" on YOU
      const ngA = smooth((t - o.noGillAt) / 0.3) * (1 - smooth((t - o.rebuildAt - 0.6) / 0.5));
      this.noGill.setAttribute('opacity', ngA.toFixed(3));
      const np = this.map([YOU_C[0] - 130, YOU_C[1] + 150], cx, cy, s);
      this.noGill.setAttribute('transform', `translate(${Math.max(90, Math.min(480, np[0])).toFixed(1)} ${Math.min(1240, np[1]).toFixed(1)})`);
    }
  }

  SR.ArchEmbryos = ArchEmbryos;
})(window);
