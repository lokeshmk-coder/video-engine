/*
 * Moon-count diagram — "your blind spot is about ten full moons wide".
 *
 * A fixation cross, faint field-of-view arcs and the blind spot as an
 * outlined oval off to the RIGHT of fixation (right eye: the blind spot is
 * temporal, ~15° out). The oval is drawn TO SCALE against the moons:
 * 5.5° wide x 7.5° tall, full moon = 0.5° -> 10 moons across the oval's
 * width (the distance from fixation is compressed and labelled "≈ 15°").
 * Moons cascade in one by one with a counter ticking 1 -> 10; then the
 * "≈ 10 full moons wide" label. Gentle push-in for the whole shot.
 *
 * overlay: { type: 'moonCountDiagram', series, start, end, fade,
 *            moonsAt, moonStep, moonPop, labelAt, push: [1, 1.05] }
 * Pure function of t.
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const backOut = (x) => { x = clamp01(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // geometry (frame px): 109 px per degree inside the oval
  const FIX = [110, 800];
  const OV = { cx: 600, cy: 800, rx: 300, ry: 409 };   // 5.5° x 7.5°
  const MOON_D = 54.5;                                   // 0.5°

  class MoonCountDiagram {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: `${OV.cx}px ${OV.cy}px` });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);

      // faint field-of-view arcs around fixation (right half)
      [260, 520, 780, 1040].forEach((r) => {
        mk('path', { d: `M ${FIX[0]} ${FIX[1] - r} A ${r} ${r} 0 0 1 ${FIX[0]} ${FIX[1] + r}`, fill: 'none', stroke: 'rgba(138,148,163,0.22)', 'stroke-width': 2 }, svg);
      });
      // fixation -> oval dashed guide + label
      mk('line', { x1: FIX[0] + 46, y1: FIX[1], x2: OV.cx - OV.rx - 14, y2: OV.cy, stroke: P.dim, 'stroke-width': 3, 'stroke-dasharray': '10 10' }, svg);
      const deg = mk('text', { x: (FIX[0] + OV.cx - OV.rx) / 2 + 18, y: FIX[1] - 22, fill: P.dim, 'font-family': 'Arial, sans-serif', 'font-weight': 700, 'font-size': 30, 'text-anchor': 'middle' }, svg);
      deg.textContent = '≈15°';
      // fixation cross
      mk('rect', { x: FIX[0] - 30, y: FIX[1] - 6, width: 60, height: 12, fill: P.white }, svg);
      mk('rect', { x: FIX[0] - 6, y: FIX[1] - 30, width: 12, height: 60, fill: P.white }, svg);
      const look = mk('text', { x: FIX[0] - 40, y: FIX[1] + 74, fill: P.dim, 'font-family': 'Arial, sans-serif', 'font-weight': 700, 'font-size': 28 }, svg);
      look.textContent = 'you look here';

      // the blind spot
      mk('ellipse', { cx: OV.cx, cy: OV.cy, rx: OV.rx, ry: OV.ry, fill: P.accent, 'fill-opacity': 0.08, stroke: P.accent, 'stroke-width': 5 }, svg);
      const bs = mk('text', { x: OV.cx, y: OV.cy - OV.ry + 70, fill: P.accent, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 38, 'text-anchor': 'middle', 'letter-spacing': 1 }, svg);
      bs.textContent = 'BLIND SPOT';

      // moons, left -> right across the oval's width
      this.moons = [];
      for (let i = 0; i < 10; i++) {
        const cx = OV.cx - 5 * MOON_D + MOON_D / 2 + i * MOON_D;
        const g = mk('g', {}, svg);
        mk('circle', { cx: 0, cy: 0, r: MOON_D / 2 - 1.5, fill: '#ECE7DA' }, g);
        mk('circle', { cx: -7, cy: -6, r: 6, fill: '#D6CFBE' }, g);
        mk('circle', { cx: 8, cy: 7, r: 4.5, fill: '#D6CFBE' }, g);
        mk('circle', { cx: 5, cy: -11, r: 3, fill: '#D6CFBE' }, g);
        this.moons.push({ g, cx, cy: OV.cy });
      }

      // counter (top)
      this.counter = document.createElement('div');
      Object.assign(this.counter.style, {
        position: 'absolute', left: '0', right: '0', top: '232px', textAlign: 'center',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', color: P.white, lineHeight: '1',
      });
      this.num = document.createElement('span');
      Object.assign(this.num.style, { fontSize: '120px', color: P.accent });
      const unit = document.createElement('span');
      unit.textContent = ' MOONS';
      Object.assign(unit.style, { fontSize: '54px' });
      this.counter.appendChild(this.num); this.counter.appendChild(unit);
      this.root.appendChild(this.counter);

      // final label (below the oval, above the caption band)
      this.label = document.createElement('div');
      this.label.textContent = '≈ 10 full moons wide';
      Object.assign(this.label.style, {
        position: 'absolute', left: '0', right: '0', top: (OV.cy + OV.ry + 34) + 'px', textAlign: 'center',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '50px', color: P.white,
        opacity: '0',
      });
      this.root.appendChild(this.label);
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      const f = o.fade || 0.3;
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / f), clamp01((o.end - t) / f)));
      const push = o.push || [1, 1.05];
      const p = clamp01((t - o.start) / (o.end - o.start));
      this.root.style.transform = `scale(${(push[0] + (push[1] - push[0]) * p).toFixed(5)})`;

      let n = 0;
      this.moons.forEach((m, i) => {
        const at = o.moonsAt + i * o.moonStep;
        const k = t < at ? 0 : backOut((t - at) / o.moonPop);
        if (t >= at) n = i + 1;
        m.g.setAttribute('transform', `translate(${m.cx} ${m.cy}) scale(${Math.max(0, k).toFixed(4)})`);
        m.g.style.opacity = t < at ? '0' : '1';
      });
      this.num.textContent = String(n);
      this.counter.style.opacity = n > 0 ? '1' : '0';
      this.label.style.opacity = String(clamp01((t - o.labelAt) / 0.2));
    }
  }

  SR.MoonCountDiagram = MoonCountDiagram;
})(window);
