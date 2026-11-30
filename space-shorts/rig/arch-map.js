/*
 * Arch -> adult mapping (Leftovers #6, Shot 4). Adult head-and-neck
 * silhouette, side view, head facing left (same orientation as Ep05).
 * The embryonic arches sit as colour-coded bands at the side of the neck and
 * "flow" (animated dashed paths) to what they became, each on its VO word:
 *   jawAt     FIRST arch (accent)  -> lower jaw lights up        "JAW"
 *   earAt     FIRST arch (accent)  -> hammer + anvil in the ear  "EAR BONES"
 *             (only these two — the stirrup is NOT first-arch)
 *   larynxAt  LOWER arches (lavender) -> voice box               "VOICE BOX"
 *   nerveAt   LOWER arches -> the nerve draws down into the chest, under
 *             the aortic arch and back up to the voice box (Ep05 path style)
 *             "ITS NERVE"; nerveDraw: [[t, frac], ...]
 * No arch numbers on screen. Pure function of t.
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
  const LOWER = '#b59cff';      // lower-arch colour code (series accent = first arch)

  // starts at the BRAINSTEM (as in Ep05), down the neck into the chest, under the arch, back up to the voice box
  const NERVE = 'M 640 476 C 644 580, 632 700, 622 800 C 612 900, 604 1000, 612 1060 C 620 1100, 652 1116, 664 1092 C 676 1066, 652 1044, 628 1044 C 600 1044, 584 980, 566 920 C 548 870, 520 850, 498 846';

  class ArchMap {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.P = P;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: '540px 820px' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      const g = mk('g', {}, svg);
      this.g = g;
      // silhouette (stylised, semi-transparent) — same family as Ep05
      const sil = 'M 480 380 C 560 330, 720 350, 760 450 C 790 530, 770 620, 730 660 L 712 740 C 710 800, 740 860, 800 900 C 860 940, 890 1040, 890 1180 L 890 1300 L 340 1300 L 340 1180 C 340 1040, 380 940, 440 900 C 470 880, 476 820, 476 790 C 436 792, 404 770, 410 740 C 384 722, 374 690, 392 672 C 372 652, 380 612, 400 600 C 382 580, 400 520, 424 500 C 424 440, 444 400, 480 380 Z';
      mk('path', { d: sil, fill: 'rgba(214,219,227,0.10)', stroke: 'rgba(214,219,227,0.45)', 'stroke-width': 4 }, g);
      // brainstem (where the nerve starts), lower jaw, ear + hammer/anvil, voice box, heart + arch
      mk('ellipse', { cx: 610, cy: 450, rx: 92, ry: 58, fill: 'rgba(200,190,230,0.16)', stroke: 'rgba(200,190,230,0.45)', 'stroke-width': 3 }, g);
      mk('path', { d: 'M 624 452 C 632 462, 638 470, 640 482', stroke: '#c9bfe6', 'stroke-width': 16, 'stroke-linecap': 'round', fill: 'none' }, g);
      this.jaw = mk('path', { d: 'M 404 744 C 430 790, 520 800, 600 780 C 640 770, 650 720, 646 676', fill: 'none', stroke: 'rgba(214,219,227,0.35)', 'stroke-width': 18, 'stroke-linecap': 'round' }, g);
      mk('circle', { cx: 690, cy: 600, r: 34, fill: 'rgba(214,219,227,0.08)', stroke: 'rgba(214,219,227,0.4)', 'stroke-width': 3 }, g);   // ear region
      this.ear = mk('g', { opacity: 0.25 }, g);
      mk('path', { d: 'M 676 616 L 682 592', stroke: P.accent, 'stroke-width': 7, 'stroke-linecap': 'round' }, this.ear);   // hammer handle
      mk('circle', { cx: 684, cy: 586, r: 9, fill: P.accent }, this.ear);                                                     // hammer head
      mk('ellipse', { cx: 702, cy: 588, rx: 10, ry: 9, fill: P.accent }, this.ear);                                          // anvil body
      mk('path', { d: 'M 706 596 L 712 612', stroke: P.accent, 'stroke-width': 6, 'stroke-linecap': 'round' }, this.ear);   // anvil process
      mk('path', { d: 'M 500 860 L 498 1060', stroke: 'rgba(214,219,227,0.3)', 'stroke-width': 22 }, g);                    // airway
      this.larynx = mk('rect', { x: 476, y: 816, width: 46, height: 58, rx: 14, fill: 'rgba(181,156,255,0.25)', stroke: LOWER, 'stroke-width': 3 }, g);
      mk('path', { d: 'M 560 1070 C 562 1020, 600 990, 640 994 C 680 998, 696 1040, 698 1090 L 702 1290', stroke: '#c24a4a', 'stroke-width': 22, fill: 'none', 'stroke-linecap': 'round', opacity: 0.8 }, g);
      mk('path', { d: 'M 560 1090 C 510 1090, 494 1150, 530 1190 L 572 1234 L 614 1190 C 650 1150, 632 1090, 592 1094 Z', fill: '#b13c3c', opacity: 0.8 }, g);
      // arch bands at the side of the neck (first = accent, lower = lavender)
      this.bands = [[690, P.accent], [732, LOWER], [770, LOWER], [806, LOWER]].map(([y, c]) =>
        mk('path', { d: `M 560 ${y} Q 600 ${y - 12} 640 ${y}`, stroke: c, 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round' }, g));
      // flows (dashed) from bands to destinations
      const flow = (d, c) => mk('path', { d, stroke: c, 'stroke-width': 5, fill: 'none', 'stroke-dasharray': '10 10', opacity: 0 }, g);
      this.flowJaw = flow('M 600 684 C 580 720, 540 760, 500 784', P.accent);
      this.flowEar = flow('M 620 684 C 650 660, 670 630, 686 606', P.accent);
      this.flowLar = flow('M 590 770 C 560 790, 530 820, 512 836', LOWER);
      // the nerve (Ep05 style path; colour-coded to the lower arches)
      this.nerve = mk('path', { d: NERVE, stroke: LOWER, 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round', opacity: 0 }, g);
      this.tip = mk('circle', { r: 12, fill: '#efe6ff', opacity: 0 }, g);
      // labels
      const lab = (txt, x, y, color, tx, ty) => {
        const gg = mk('g', { opacity: 0 }, svg);
        mk('line', { x1: x + (x < 540 ? 230 : -10), y1: y - 10, x2: tx, y2: ty, stroke: color, 'stroke-width': 3 }, gg);
        mk('circle', { cx: tx, cy: ty, r: 5, fill: color }, gg);
        const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 32, 'letter-spacing': 1, 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6 }, gg);
        e.textContent = txt;
        return gg;
      };
      this.lJaw = lab('JAW', 90, 900, P.accent, 470, 792);
      this.lEar = lab('EAR BONES', 640, 450, P.accent, 694, 586);
      this.lLar = lab('VOICE BOX', 90, 980, LOWER, 478, 850);
      this.lNerve = lab('ITS NERVE', 90, 1220, LOWER, 612, 1060);
      this.lLegend = mk('g', {}, svg);
      const l1 = mk('text', { x: 90, y: 330, fill: P.accent, 'font-family': 'Arial, sans-serif', 'font-weight': 700, 'font-size': 28 }, this.lLegend); l1.textContent = '● first arch';
      const l2 = mk('text', { x: 300, y: 330, fill: LOWER, 'font-family': 'Arial, sans-serif', 'font-weight': 700, 'font-size': 28 }, this.lLegend); l2.textContent = '● lower arches';
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.4)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const p = clamp01((t - o.start) / (o.end - o.start));
      this.root.style.transform = `translate(${(12 - 24 * p).toFixed(2)}px, ${(8 - 16 * p).toFixed(2)}px) scale(${(1 + 0.06 * p).toFixed(4)})`;
      const on = (at) => smooth((t - at) / 0.45);
      const P = this.P;
      // jaw
      const j = on(o.jawAt);
      this.flowJaw.setAttribute('opacity', (j * (1 - smooth((t - o.jawAt - 1.2) / 0.5))).toFixed(3));
      this.flowJaw.setAttribute('stroke-dashoffset', (-(t * 40) % 20).toFixed(1));
      this.jaw.setAttribute('stroke', j > 0.5 ? P.accent : 'rgba(214,219,227,0.35)');
      this.jaw.setAttribute('opacity', (0.6 + 0.4 * j).toFixed(3));
      this.lJaw.setAttribute('opacity', j.toFixed(3));
      // ear bones (hammer + anvil only)
      const e = on(o.earAt);
      this.flowEar.setAttribute('opacity', (e * (1 - smooth((t - o.earAt - 1.2) / 0.5))).toFixed(3));
      this.flowEar.setAttribute('stroke-dashoffset', (-(t * 40) % 20).toFixed(1));
      this.ear.setAttribute('opacity', (0.25 + 0.75 * e).toFixed(3));
      this.lEar.setAttribute('opacity', e.toFixed(3));
      // voice box
      const l = on(o.larynxAt);
      this.flowLar.setAttribute('opacity', (l * (1 - smooth((t - o.larynxAt - 1.2) / 0.5))).toFixed(3));
      this.flowLar.setAttribute('stroke-dashoffset', (-(t * 40) % 20).toFixed(1));
      this.larynx.setAttribute('fill', `rgba(181,156,255,${(0.25 + 0.6 * l).toFixed(3)})`);
      this.lLar.setAttribute('opacity', l.toFixed(3));
      // nerve
      if (!this.len) this.len = this.nerve.getTotalLength() || 1;
      const D = o.nerveDraw;
      let f = 0;
      if (t >= D[D.length - 1][0]) f = D[D.length - 1][1];
      else for (let k = 0; k < D.length - 1; k++) if (t >= D[k][0] && t < D[k + 1][0]) { f = lerp(D[k][1], D[k + 1][1], smooth((t - D[k][0]) / (D[k + 1][0] - D[k][0]))); break; }
      this.nerve.setAttribute('stroke-dasharray', `${this.len} ${this.len}`);
      this.nerve.setAttribute('stroke-dashoffset', (this.len * (1 - f)).toFixed(2));
      this.nerve.setAttribute('opacity', f > 0 ? '1' : '0');
      const drawing = f > 0.001 && f < 0.999;
      this.tip.setAttribute('opacity', drawing ? '1' : '0');
      if (drawing) { const q = this.nerve.getPointAtLength(this.len * f); this.tip.setAttribute('cx', q.x.toFixed(1)); this.tip.setAttribute('cy', q.y.toFixed(1)); }
      this.lNerve.setAttribute('opacity', smooth((t - o.nerveLabelAt) / 0.3).toFixed(3));
      // bands pulse briefly as each flow starts
      this.bands.forEach((b, k) => {
        const at = k === 0 ? Math.min(o.jawAt, o.earAt) : o.larynxAt;
        const pulse = t > at && t < at + 0.8 ? 1 + 0.4 * Math.sin((t - at) * Math.PI / 0.8) : 1;
        b.setAttribute('stroke-width', (12 * pulse).toFixed(2));
      });
    }
  }

  SR.ArchMap = ArchMap;
})(window);
