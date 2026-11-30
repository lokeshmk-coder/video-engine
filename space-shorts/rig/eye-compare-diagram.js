/*
 * Eye comparison — YOU vs OCTOPUS, two schematic eye cross-sections side by
 * side, light coming in from the top, retina at the back (bottom).
 *
 *   YOU      nerve fibres run on the INSIDE of the sensor layer (light
 *            crosses them first), converge to one point and leave through a
 *            gap in the sensors -> hole, highlighted.
 *   OCTOPUS  sensors face the light, fibres run BEHIND them and leave out
 *            the back -> continuous sensor layer, check + "no blind spot".
 * Claim scope: wiring order and the blind spot only — no "better eye".
 *
 * Retina thickness is exaggerated for readability (schematic). Placement
 * keeps everything below mid-height left of x = 918 (Shorts right rail).
 *
 * overlay: { type: 'eyeCompareDiagram', series, start, end, enterDur,
 *            checkAt, fadeOut, drift: [12, -12] }
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const D2R = Math.PI / 180;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const pol = (c, r, deg) => [c[0] + r * Math.cos(deg * D2R), c[1] + r * Math.sin(deg * D2R)];
  const arc = (c, r, a0, a1) => {
    const [x0, y0] = pol(c, r, a0), [x1, y1] = pol(c, r, a1);
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };

  const RAD = 172;
  const A0 = 22, A1 = 158;         // retina span (SVG degrees, 90 = bottom/back)
  const DISC = 104;                // YOU: optic disc, just left of the back pole

  function drawEye(svg, P, c, kind) {
    const g = mk('g', {}, svg);
    // globe + vitreous
    mk('circle', { cx: c[0], cy: c[1], r: RAD, fill: '#121a26', stroke: '#d9d2c8', 'stroke-width': 7 }, g);
    // lens + pupil gap at the top
    mk('ellipse', { cx: c[0], cy: c[1] - RAD + 46, rx: 54, ry: 26, fill: 'rgba(207,227,240,0.45)' }, g);
    mk('line', { x1: c[0] - 90, y1: c[1] - RAD + 16, x2: c[0] - 40, y2: c[1] - RAD + 16, stroke: '#7a5232', 'stroke-width': 12, 'stroke-linecap': 'round' }, g);
    mk('line', { x1: c[0] + 40, y1: c[1] - RAD + 16, x2: c[0] + 90, y2: c[1] - RAD + 16, stroke: '#7a5232', 'stroke-width': 12, 'stroke-linecap': 'round' }, g);

    const you = kind === 'you';
    const sensR = you ? [148, 166] : [126, 144];   // sensor band radii
    const fibR = you ? 132 : 156;                  // fibre path radius
    // sensors: radial ticks
    for (let a = A0; a <= A1; a += 2.6) {
      if (you && Math.abs(a - DISC) < 6) continue;
      const [x0, y0] = pol(c, sensR[0], a), [x1, y1] = pol(c, sensR[1], a);
      mk('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: '#a996f2', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, g);
    }
    // fibres
    const fib = mk('g', { stroke: '#e6f6ff', 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round', opacity: 0.95 }, g);
    if (you) {
      // run along the inside, converge at the disc, exit through the gap
      [[A0, 0], [A0 + 22, 4], [A0 + 44, 8], [A1, 0], [A1 - 22, -4]].forEach(([a, off]) => {
        mk('path', { d: arc(c, fibR - Math.abs(off) * 0.4, Math.min(a, DISC), Math.max(a, DISC)) }, fib);
      });
      const [x0, y0] = pol(c, fibR, DISC), [x1, y1] = pol(c, RAD + 8, DISC), [x2, y2] = pol(c, RAD + 110, DISC + 4);
      mk('path', { d: `M ${x0} ${y0} L ${x1} ${y1} L ${x2} ${y2}`, 'stroke-width': 10 }, fib);
    } else {
      // behind the sensors, short exits out the back that gather below
      mk('path', { d: arc(c, fibR, A0 + 6, A1 - 6) }, fib);
      const gather = [c[0] + 4, c[1] + RAD + 112];
      [50, 72, 90, 108, 130].forEach((a) => {
        const [x0, y0] = pol(c, fibR, a), [x1, y1] = pol(c, RAD + 14, a);
        mk('path', { d: `M ${x0} ${y0} L ${x1} ${y1} Q ${x1} ${(y1 + gather[1]) / 2} ${gather[0]} ${gather[1]}` }, fib);
      });
    }
    // light rays (accent): through the pupil to the retina at ~70°
    const hitR = you ? 157 : 135;
    const [hx, hy] = pol(c, hitR, 70);
    const rays = mk('g', { stroke: P.accent, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, g);
    [-26, 0, 26].forEach((dx) => {
      mk('path', { d: `M ${c[0] + dx} ${c[1] - RAD - 64} L ${c[0] + dx * 0.9} ${c[1] - RAD + 46} L ${hx} ${hy}` }, rays);
    });
    mk('circle', { cx: hx, cy: hy, r: 9, fill: P.accent }, g);
    return g;
  }

  class EyeCompareDiagram {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0' });
      this.layer.appendChild(this.root);
      this.inner = document.createElement('div');
      Object.assign(this.inner.style, { position: 'absolute', inset: '0' });
      this.root.appendChild(this.inner);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.inner.appendChild(svg);

      const YOU = [272, 700], OCTO = [780, 700];
      this.you = drawEye(svg, P, YOU, 'you');
      this.octo = drawEye(svg, P, OCTO, 'octopus');

      // YOU: hole highlight
      const [gx, gy] = pol(YOU, 157, DISC);
      this.hole = mk('circle', { cx: gx, cy: gy, r: 30, fill: 'none', stroke: P.accent, 'stroke-width': 6 }, svg);

      const label = (txt, x, y, size, color, anchor) => {
        const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': anchor || 'middle', 'letter-spacing': 1 }, svg);
        e.textContent = txt; return e;
      };
      label('YOU', YOU[0], 430, 60, P.white);
      label('OCTOPUS', OCTO[0], 430, 60, P.white);
      label('wiring in front', YOU[0], 1060, 32, P.dim);
      this.youTag = label('BLIND SPOT', YOU[0], 1106, 38, P.accent);
      label('wiring behind', 740, 1060, 32, P.dim);
      // check + "no blind spot" (pops on checkAt)
      this.check = mk('g', {}, svg);
      mk('path', { d: 'M -18 0 L -4 14 L 22 -16', stroke: P.accent, 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.check);
      this.checkText = label('NO BLIND SPOT', 762, 1106, 34, P.white);
      this.checkPos = [584, 1094];
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      const enter = easeOut((t - o.start) / (o.enterDur || 0.35));
      const out = clamp01((o.end - t) / (o.fadeOut || 0.3));
      this.root.style.opacity = String(Math.min(enter, out));
      const d = o.drift || [12, -12];
      const p = clamp01((t - o.start) / (o.end - o.start));
      this.inner.style.transform = `translate(${(d[0] + (d[1] - d[0]) * p).toFixed(2)}px, ${(30 * (1 - enter)).toFixed(2)}px)`;
      this.hole.setAttribute('stroke-opacity', String(0.75 + 0.25 * Math.sin((t - o.start) * 5)));
      const c = easeOut((t - o.checkAt) / 0.3);
      this.check.setAttribute('transform', `translate(${this.checkPos[0]} ${this.checkPos[1]}) scale(${Math.max(0.001, c).toFixed(3)})`);
      this.check.style.opacity = t >= o.checkAt ? '1' : '0';
      this.checkText.style.opacity = String(c);
    }
  }

  SR.EyeCompareDiagram = EyeCompareDiagram;
})(window);
