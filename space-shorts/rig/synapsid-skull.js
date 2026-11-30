/*
 * Early-mammal-relative skull, side view (Leftovers #4, Shots 4-5).
 * A GENERIC synapsid / cynodont-like skull — single temporal opening behind
 * the eye, differentiated teeth with a canine. Not a lizard, no species name.
 *
 * MODE 'migrate' (Shot 4):
 *   oldJointAt   the OLD jaw joint at the back of the jaw lights up: its two
 *                small bones (upper: quadrate, lower: articular) in accent
 *   earAt        the ear region (with the STIRRUP, neutral) is pointed out —
 *                the stirrup is already an ear bone and NEVER moves
 *   newJointAt   a NEW jaw joint forms further forward (dentary meets skull)
 *   migrateAt..migrateEnd
 *                the two accent bones shrink and slide back/up into the ear,
 *                ending beside the stirrup as hammer + anvil + stirrup —
 *                the same left-to-right order as the Shot 2 cutaway
 * MODE 'fossil' (Shot 5): the same skull as a stone fossil with BOTH jaw
 *   joints highlighted at once; label on `labelAt`.
 *
 * camera: [[t, cx, cy, scale], ...] — skull point (cx, cy) is brought to
 * frame (540, 900) at that scale (smoothstep between keys). Labels live in
 * frame space with leaders to their LIVE (camera-mapped) anchors.
 * Pure function of t. Below mid-height everything stays left of x = 883.
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const smoother = (x) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // skull geometry (skull space, facing left)
  const OLD_Q = [862, 838], OLD_A = [850, 878];            // quadrate (upper) / articular (lower)
  const OLD_J = [856, 858];                                // old joint
  const NEW_J = [792, 836];                                // new joint (further forward)
  const STIRRUP = [914, 768];                              // already in the ear — static
  const HAMMER_T = [872, 772], ANVIL_T = [892, 758];       // final ear positions

  const SKULL = 'M 140 760 C 160 700, 250 650, 360 630 C 470 610, 560 585, 680 590 C 790 595, 880 620, 925 690 C 945 730, 940 790, 905 815 L 875 830 C 760 842, 600 822, 470 816 C 330 812, 220 800, 140 760 Z';
  const JAW = 'M 160 790 C 260 840, 420 866, 600 872 C 700 875, 790 882, 838 888 L 842 866 C 812 856, 780 850, 752 846 L 738 762 L 704 782 L 694 838 C 560 836, 380 832, 260 820 C 210 812, 176 802, 160 790 Z';

  class SynapsidSkull {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.P = P;
      const fossil = o.mode === 'fossil';
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      const defs = mk('defs', {}, svg);
      const uid = 'sk' + Math.round((o.start || 0) * 1000);
      if (fossil) {
        const f = mk('filter', { id: `${uid}Stone`, x: '0', y: '0', width: '100%', height: '100%' }, defs);
        mk('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: '4', seed: '7', result: 'n' }, f);
        mk('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0.42  0 0 0 0 0.38  0 0 0 0 0.33  0 0 0 0.55 0', result: 'c' }, f);
        mk('feComposite', { in: 'c', in2: 'SourceGraphic', operator: 'in' }, f);
      }

      this.cam = mk('g', {}, svg);
      const C = this.cam;
      const boneFill = fossil ? '#b9ab90' : '#e6dcc8';
      const edge = fossil ? '#6e6352' : '#a89c86';
      if (fossil) {
        // the rock slab the fossil sits in
        mk('rect', { x: -900, y: -900, width: 2900, height: 3600, fill: '#5d5547' }, C);
        mk('rect', { x: -900, y: -900, width: 2900, height: 3600, fill: '#ffffff', filter: `url(#${uid}Stone)` }, C);
      }
      // cranium + openings + teeth
      mk('path', { d: SKULL, fill: boneFill, stroke: edge, 'stroke-width': 4 }, C);
      mk('circle', { cx: 470, cy: 700, r: 46, fill: fossil ? '#4a4338' : P.night }, C);
      mk('ellipse', { cx: 690, cy: 716, rx: 102, ry: 60, fill: fossil ? '#4a4338' : P.night }, C);
      const teeth = mk('g', { fill: boneFill, stroke: edge, 'stroke-width': 2 }, C);
      for (let x = 180; x <= 560; x += 34) {
        const big = x === 248;          // canine
        mk('path', { d: `M ${x} 812 L ${x + 9} ${big ? 868 : 838} L ${x + 18} 812 Z` }, teeth);
      }
      // lower jaw
      mk('path', { d: JAW, fill: boneFill, stroke: edge, 'stroke-width': 4 }, C);
      for (let x = 196; x <= 560; x += 34) mk('path', { d: `M ${x} 830 L ${x + 8} ${x === 230 ? 790 : 812} L ${x + 16} 830 Z`, fill: boneFill, stroke: edge, 'stroke-width': 2 }, C);

      // ear region: stirrup (static, neutral) + inner-ear hint
      this.earG = mk('g', {}, C);
      mk('circle', { cx: STIRRUP[0] + 14, cy: STIRRUP[1] - 4, r: 13, fill: fossil ? '#8a7f6b' : '#dcb7c4', opacity: 0.9 }, this.earG);
      mk('path', { d: `M ${STIRRUP[0] - 12} ${STIRRUP[1] + 2} Q ${STIRRUP[0] - 2} ${STIRRUP[1] - 14} ${STIRRUP[0] + 6} ${STIRRUP[1] - 2} Q ${STIRRUP[0] - 2} ${STIRRUP[1] + 12} ${STIRRUP[0] - 12} ${STIRRUP[1] + 2}`, fill: 'none', stroke: boneFill === '#e6dcc8' ? '#cfc2a8' : '#8a7f6b', 'stroke-width': 4 }, this.earG);
      mk('rect', { x: STIRRUP[0] + 4, y: STIRRUP[1] - 10, width: 5, height: 18, rx: 2, fill: '#cfc2a8' }, this.earG);

      // new jaw joint: a condyle that grows up from the jaw + a highlight ring
      this.newKnob = mk('circle', { cx: NEW_J[0], cy: NEW_J[1] + 6, r: 0, fill: boneFill, stroke: edge, 'stroke-width': 3 }, C);
      this.newRing = mk('circle', { cx: NEW_J[0], cy: NEW_J[1], r: 26, fill: 'none', stroke: P.accent, 'stroke-width': 5, opacity: 0 }, C);
      this.oldRing = mk('circle', { cx: OLD_J[0], cy: OLD_J[1], r: 34, fill: 'none', stroke: P.accent, 'stroke-width': 5, opacity: 0 }, C);

      // the two old-joint bones (accent) -> become hammer + anvil
      const accentBone = (cx, cy, w, h) => {
        const g = mk('g', {}, C);
        const blob = mk('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: Math.min(w, h) / 2.4, fill: P.accent, stroke: '#a8401a', 'stroke-width': 3 }, g);
        return { g, blob, from: [cx, cy] };
      };
      this.quad = accentBone(OLD_Q[0], OLD_Q[1], 30, 24);    // -> anvil
      this.art = accentBone(OLD_A[0], OLD_A[1], 36, 20);     // -> hammer
      // final small glyphs (hammer / anvil shapes) cross-fade in at arrival
      this.hammerGlyph = mk('g', { opacity: 0 }, C);
      mk('path', { d: `M ${HAMMER_T[0] - 2} ${HAMMER_T[1] + 16} L ${HAMMER_T[0] + 2} ${HAMMER_T[1] - 2}`, stroke: P.accent, 'stroke-width': 5, 'stroke-linecap': 'round' }, this.hammerGlyph);
      mk('circle', { cx: HAMMER_T[0] + 3, cy: HAMMER_T[1] - 6, r: 7, fill: P.accent }, this.hammerGlyph);
      this.anvilGlyph = mk('g', { opacity: 0 }, C);
      mk('ellipse', { cx: ANVIL_T[0], cy: ANVIL_T[1], rx: 8, ry: 7, fill: P.accent }, this.anvilGlyph);
      mk('path', { d: `M ${ANVIL_T[0] + 3} ${ANVIL_T[1] + 5} L ${ANVIL_T[0] + 8} ${ANVIL_T[1] + 16}`, stroke: P.accent, 'stroke-width': 4, 'stroke-linecap': 'round' }, this.anvilGlyph);

      // labels (frame space)
      this.labelG = mk('g', {}, svg);
      this.labels = (o.labels || []).map((L) => {
        const g = mk('g', { opacity: 0 }, this.labelG);
        const line = mk('line', { stroke: L.color || P.white, 'stroke-width': 3 }, g);
        const dot = mk('circle', { r: 6, fill: L.color || P.white }, g);
        const tx = mk('text', { x: L.x, y: L.y, fill: L.color || P.white, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': L.size || 40, 'text-anchor': L.anchor || 'start', 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6, 'letter-spacing': 1 }, g);
        tx.textContent = L.text;
        return { L, g, line, dot };
      });
      this.anchors = { old: OLD_J, new: NEW_J, ear: [STIRRUP[0], STIRRUP[1] - 14], quad: OLD_Q, art: OLD_A };
    }

    map(p, cx, cy, s) { return [540 + (p[0] - cx) * s, 900 + (p[1] - cy) * s]; }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.35)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      // camera
      const K = o.camera;
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const [t0, x0, y0, s0] = K[i], [t1, x1, y1, s1] = K[Math.min(i + 1, K.length - 1)];
      const k = t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 1;
      const cx = lerp(x0, x1, k), cy = lerp(y0, y1, k), s = lerp(s0, s1, k);
      this.cam.setAttribute('transform', `translate(540 900) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);

      const fossil = o.mode === 'fossil';
      // joint highlights
      const oldOn = fossil ? smooth((t - o.labelAt + 0.2) / 0.4) : smooth((t - o.oldJointAt) / 0.4) * (1 - smooth((t - o.migrateAt - 0.6) / 0.6));
      this.oldRing.setAttribute('opacity', oldOn.toFixed(3));
      this.oldRing.setAttribute('r', (34 + 3 * Math.sin(t * 5)).toFixed(2));
      const nj = fossil ? 1 : smooth((t - o.newJointAt) / (o.newJointDur || 1.3));
      this.newKnob.setAttribute('r', (16 * nj).toFixed(2));
      const newOn = fossil ? smooth((t - o.labelAt + 0.2) / 0.4) : nj;
      this.newRing.setAttribute('opacity', newOn.toFixed(3));
      this.newRing.setAttribute('r', (26 + 3 * Math.sin(t * 5 + 1)).toFixed(2));

      // the two accent bones: in place (fossil / before migrateAt), then shrink + slide into the ear
      const m = fossil ? 0 : smoother((t - o.migrateAt) / (o.migrateEnd - o.migrateAt));
      const place = (b, to, arcUp) => {
        const x = lerp(b.from[0], to[0], m), y = lerp(b.from[1], to[1], m) - arcUp * Math.sin(Math.PI * m);
        const sc = lerp(1, 0.42, m);
        b.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${sc.toFixed(4)})`);
        b.g.setAttribute('opacity', (1 - smooth((m - 0.9) / 0.1)).toFixed(3));
      };
      place(this.art, HAMMER_T, 16);
      place(this.quad, ANVIL_T, 10);
      const arrive = fossil ? 0 : smooth((m - 0.88) / 0.12);
      this.hammerGlyph.setAttribute('opacity', arrive.toFixed(3));
      this.anvilGlyph.setAttribute('opacity', arrive.toFixed(3));

      // labels
      for (const l of this.labels) {
        const L = l.L;
        const a = clamp01((t - L.at) / 0.3) * clamp01(((L.end != null ? L.end : o.end) - t) / 0.3);
        l.g.setAttribute('opacity', a.toFixed(3));
        if (a <= 0) continue;
        const [fx, fy] = this.map(this.anchors[L.to], cx, cy, s);
        l.line.setAttribute('x1', L.lx != null ? L.lx : L.x); l.line.setAttribute('y1', L.ly != null ? L.ly : L.y + 12);
        l.line.setAttribute('x2', fx.toFixed(1)); l.line.setAttribute('y2', fy.toFixed(1));
        l.dot.setAttribute('cx', fx.toFixed(1)); l.dot.setAttribute('cy', fy.toFixed(1));
      }
    }
  }

  SR.SynapsidSkull = SynapsidSkull;
})(window);
