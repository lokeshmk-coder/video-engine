/*
 * Nerve detour, schematic (Leftovers #5, Shot 2) — side view from the LEFT
 * (head facing left): semi-transparent head-neck-chest silhouette, brainstem,
 * VOICE BOX (larynx), HEART, aortic arch. Non-graphic, stylised shapes only.
 *
 *   shortAt   a dashed neutral "SHORT ROUTE" line brainstem -> voice box
 *   draw      the LEFT recurrent laryngeal nerve draws itself in accent:
 *             down the neck -> into the chest -> UNDER the aortic arch ->
 *             back up to the voice box. `draw: [[t, frac], ...]` maps time to
 *             the drawn fraction of the path (piecewise smoothstep), so the
 *             hook under the arch and the climb land on the VO words.
 *   nameAt    "recurrent laryngeal nerve" label once the loop completes
 * camera: [[t, cx, cy, scale], ...] — schematic point (cx, cy) brought to
 *   frame (540, 860); labels stay frame-space with live leaders.
 * Pure function of t. Content kept above the caption band and left of
 * x = 883 below mid-height.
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

  // schematic geometry (side view, facing left)
  const BRAINSTEM = [612, 500];
  const LARYNX = [505, 668];
  const HEART = [505, 1085];
  const NERVE = 'M 612 500 C 616 560, 604 640, 596 720 C 588 800, 582 870, 584 930 C 586 985, 604 1030, 626 1056 C 646 1078, 668 1064, 666 1036 C 662 1004, 640 984, 618 978 C 590 970, 572 900, 560 830 C 548 760, 530 700, 512 676';
  const ARCH = 'M 498 1040 C 500 990, 540 940, 590 942 C 640 944, 668 980, 672 1030 L 676 1220';

  class NerveDetour {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      this.cam = mk('g', {}, svg);
      const C = this.cam;
      // silhouette (semi-transparent, stylised)
      const sil = 'M 470 300 C 540 250, 680 270, 720 360 C 750 430, 730 520, 690 560 L 670 640 C 668 700, 700 760, 760 800 C 840 850, 880 960, 880 1120 L 880 1320 L 330 1320 L 330 1120 C 330 960, 370 850, 440 800 C 470 780, 470 720, 470 690 C 430 690, 400 660, 410 630 C 380 610, 370 580, 388 560 C 368 540, 380 500, 398 490 C 380 470, 400 420, 420 400 C 420 350, 440 320, 470 300 Z';
      mk('path', { d: sil, fill: 'rgba(214,219,227,0.10)', stroke: 'rgba(214,219,227,0.45)', 'stroke-width': 4 }, C);
      // brain + brainstem
      mk('ellipse', { cx: 590, cy: 410, rx: 110, ry: 80, fill: 'rgba(200,190,230,0.22)', stroke: 'rgba(200,190,230,0.5)', 'stroke-width': 3 }, C);
      mk('path', { d: 'M 600 470 C 606 490, 612 500, 614 520', stroke: '#c9bfe6', 'stroke-width': 18, 'stroke-linecap': 'round', fill: 'none' }, C);
      // airway + voice box
      mk('path', { d: 'M 500 690 L 498 980', stroke: 'rgba(214,219,227,0.35)', 'stroke-width': 22, fill: 'none' }, C);
      mk('rect', { x: LARYNX[0] - 24, y: LARYNX[1] - 30, width: 48, height: 60, rx: 14, fill: '#9fc3d8' }, C);
      // heart + aortic arch
      mk('path', { d: ARCH, stroke: '#c24a4a', 'stroke-width': 26, fill: 'none', 'stroke-linecap': 'round' }, C);
      mk('path', { d: 'M 505 1040 C 450 1040, 430 1100, 470 1140 L 520 1190 L 570 1140 C 610 1100, 590 1040, 545 1045 Z', fill: '#b13c3c' }, C);
      // short route (dashed, neutral)
      this.shortG = mk('g', { opacity: 0 }, C);
      this.shortLine = mk('line', { x1: BRAINSTEM[0], y1: BRAINSTEM[1] + 10, x2: LARYNX[0] + 22, y2: LARYNX[1] - 20, stroke: '#d6dbe3', 'stroke-width': 6, 'stroke-dasharray': '14 12', 'stroke-linecap': 'round' }, this.shortG);
      // the nerve (accent), drawn progressively
      this.nerve = mk('path', { d: NERVE, stroke: P.accent, 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round' }, C);
      this.nerveLen = 0;
      this.tip = mk('circle', { r: 13, fill: '#ffd2bd', opacity: 0 }, C);

      // labels (frame space)
      this.labelG = mk('g', {}, svg);
      this.labels = (o.labels || []).map((L) => {
        const g = mk('g', { opacity: 0 }, this.labelG);
        const line = mk('line', { stroke: L.color || P.white, 'stroke-width': 3 }, g);
        const dot = mk('circle', { r: 5, fill: L.color || P.white }, g);
        const tx = mk('text', { x: L.x, y: L.y, fill: L.color || P.white, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': L.size || 40, 'text-anchor': L.anchor || 'start', 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6, 'letter-spacing': 1 }, g);
        tx.textContent = L.text;
        return { L, g, line, dot };
      });
      this.anchors = { brainstem: BRAINSTEM, larynx: LARYNX, heart: HEART, arch: [592, 942], short: [(BRAINSTEM[0] + LARYNX[0]) / 2 + 12, (BRAINSTEM[1] + LARYNX[1]) / 2], loop: [664, 1050], nerve: [584, 880] };
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      if (!this.nerveLen) this.nerveLen = this.nerve.getTotalLength() || 1;
      // camera
      const K = o.camera;
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const [t0, x0, y0, s0] = K[i], [t1, x1, y1, s1] = K[Math.min(i + 1, K.length - 1)];
      const k = t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 1;
      const cx = lerp(x0, x1, k), cy = lerp(y0, y1, k), s = lerp(s0, s1, k);
      this.cam.setAttribute('transform', `translate(540 860) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);
      // short route
      this.shortG.setAttribute('opacity', (smooth((t - o.shortAt) / 0.4) * (0.55 + 0.45 * (1 - smooth((t - o.nameAt) / 0.6)))).toFixed(3));
      // nerve draw: piecewise between [t, frac] keys
      const D = o.draw;
      let f = 0;
      if (t >= D[D.length - 1][0]) f = D[D.length - 1][1];
      else for (let j = 0; j < D.length - 1; j++) {
        if (t >= D[j][0] && t < D[j + 1][0]) { f = lerp(D[j][1], D[j + 1][1], smooth((t - D[j][0]) / (D[j + 1][0] - D[j][0]))); break; }
      }
      const L = this.nerveLen;
      this.nerve.setAttribute('stroke-dasharray', `${L} ${L}`);
      this.nerve.setAttribute('stroke-dashoffset', (L * (1 - f)).toFixed(2));
      this.nerve.setAttribute('opacity', f > 0 ? '1' : '0');
      const drawing = f > 0.001 && f < 0.999;
      this.tip.setAttribute('opacity', drawing ? '1' : '0');
      if (drawing) { const p = this.nerve.getPointAtLength(L * f); this.tip.setAttribute('cx', p.x.toFixed(1)); this.tip.setAttribute('cy', p.y.toFixed(1)); }
      // labels
      for (const l of this.labels) {
        const LL = l.L;
        const a = clamp01((t - LL.at) / 0.3) * clamp01(((LL.end != null ? LL.end : o.end) - t) / 0.3);
        l.g.setAttribute('opacity', a.toFixed(3));
        if (a <= 0) continue;
        const an = this.anchors[LL.to];
        const fx = 540 + (an[0] - cx) * s, fy = 860 + (an[1] - cy) * s;
        l.line.setAttribute('x1', LL.lx != null ? LL.lx : LL.x); l.line.setAttribute('y1', LL.ly != null ? LL.ly : LL.y + 10);
        l.line.setAttribute('x2', fx.toFixed(1)); l.line.setAttribute('y2', fy.toFixed(1));
        l.dot.setAttribute('cx', fx.toFixed(1)); l.dot.setAttribute('cy', fy.toFixed(1));
      }
    }
  }

  SR.NerveDetour = NerveDetour;
})(window);
