/*
 * Scurvy voyage (Leftovers #3, stakes beat) — stylised, NON-GRAPHIC: a
 * sailing-ship silhouette rocking on a dark animated sea, and a months bar
 * that fills on "a couple of months", then the label
 * "~1–3 months without vitamin C → scurvy". No bodies, no symptoms, no
 * death-toll numbers.
 *
 * overlay: { type: 'scurvyVoyage', series, start, end, fadeIn, fadeOut,
 *            fillAt, fillDur, fillTo (months, 0..3), labelAt }
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const SEA_Y = 1000;
  const BAR = { x: 130, y: 470, w: 760, h: 34 };   // months bar: 0..3 months

  class ScurvyVoyage {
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
      const sea = mk('linearGradient', { id: 'svSea', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      mk('stop', { offset: 0, 'stop-color': '#18304a' }, sea);
      mk('stop', { offset: 1, 'stop-color': '#070b12' }, sea);
      const sky = mk('linearGradient', { id: 'svSky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      mk('stop', { offset: 0, 'stop-color': '#0B0F14' }, sky);
      mk('stop', { offset: 1, 'stop-color': '#1a2740' }, sky);

      mk('rect', { x: 0, y: 0, width: 1080, height: SEA_Y, fill: 'url(#svSky)' }, svg);
      mk('circle', { cx: 820, cy: 700, r: 46, fill: '#e9e3d4', opacity: 0.85 }, svg);   // moon
      this.seaBack = mk('path', { fill: '#122438' }, svg);
      // ship
      this.ship = mk('g', {}, svg);
      const S = this.ship, fill = '#ece4d6';
      mk('path', { d: 'M -170 0 L 170 0 L 130 52 L -130 52 Z', fill }, S);               // hull
      mk('rect', { x: -96, y: -250, width: 8, height: 250, fill }, S);
      mk('rect', { x: -4, y: -300, width: 8, height: 300, fill }, S);
      mk('rect', { x: 88, y: -220, width: 8, height: 220, fill }, S);
      [[-92, -236, 90, 170], [0, -286, 106, 200], [92, -206, 80, 150]].forEach(([x, y, w, h]) =>
        mk('path', { d: `M ${x - w / 2} ${y} Q ${x} ${y + h * 0.15} ${x + w / 2} ${y} L ${x + w / 2 - 6} ${y + h} Q ${x} ${y + h * 0.88} ${x - w / 2 + 6} ${y + h} Z`, fill, opacity: 0.92 }, S));
      mk('path', { d: 'M 0 -300 L 0 -340 L 34 -326 L 0 -314', fill: P.accent }, S);    // pennant
      this.seaFront = mk('path', { fill: 'url(#svSea)' }, svg);

      // months bar (top, above mid-height)
      const lab = (txt, x, y, size, color, anchor) => { const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': anchor || 'start' }, svg); e.textContent = txt; return e; };
      this.barG = mk('g', { opacity: 0 }, svg);
      const t0 = lab('WITHOUT VITAMIN C', BAR.x, BAR.y - 24, 34, P.white); this.barG.appendChild(t0);
      this.barG.appendChild(mk('rect', { x: BAR.x, y: BAR.y, width: BAR.w, height: BAR.h, rx: 10, fill: 'rgba(255,255,255,0.12)' }));
      this.fill = mk('rect', { x: BAR.x, y: BAR.y, width: 0, height: BAR.h, rx: 10, fill: P.accent }, this.barG);
      [1, 2, 3].forEach((m) => {
        const x = BAR.x + BAR.w * m / 3;
        this.barG.appendChild(mk('line', { x1: x, y1: BAR.y - 6, x2: x, y2: BAR.y + BAR.h + 6, stroke: P.dim, 'stroke-width': 3 }));
        const l = lab(`${m} mo`, x, BAR.y + BAR.h + 40, 26, P.dim, 'middle'); this.barG.appendChild(l);
      });
      this.label = mk('g', { opacity: 0 }, svg);
      const l1 = lab('~1–3 months without', 540, 330, 44, P.white, 'middle'); this.label.appendChild(l1);
      const l2 = lab('vitamin C → scurvy', 540, 384, 44, P.accent, 'middle'); this.label.appendChild(l2);
    }

    wave(t, base, amp, k, speed, phase) {
      let d = `M -40 ${base}`;
      for (let x = -40; x <= 1120; x += 20) d += ` L ${x} ${(base + amp * Math.sin(x * k + t * speed + phase)).toFixed(2)}`;
      return `${d} L 1120 1920 L -40 1920 Z`;
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const lt = t - o.start;
      this.seaBack.setAttribute('d', this.wave(lt, SEA_Y - 30, 10, 0.012, 1.6, 0));
      this.seaFront.setAttribute('d', this.wave(lt, SEA_Y + 10, 14, 0.009, -2.1, 1.3));
      // ship drifts left and rocks
      const sx = 600 - 70 * clamp01(lt / (o.end - o.start)), sy = SEA_Y - 40 + 8 * Math.sin(lt * 1.9);
      const rot = 3.2 * Math.sin(lt * 1.5);
      this.ship.setAttribute('transform', `translate(${sx.toFixed(2)} ${sy.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(0.95)`);
      this.barG.setAttribute('opacity', clamp01((t - o.fillAt + 0.4) / 0.3).toFixed(3));
      const f = smooth((t - o.fillAt) / (o.fillDur || 1.1)) * (o.fillTo || 2) / 3;
      this.fill.setAttribute('width', (BAR.w * f).toFixed(1));
      this.label.setAttribute('opacity', clamp01((t - o.labelAt) / 0.3).toFixed(3));
    }
  }

  SR.ScurvyVoyage = ScurvyVoyage;
})(window);
