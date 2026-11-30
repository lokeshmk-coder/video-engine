/*
 * YOU vs CHIMP skin patches (Leftovers #2, data beat).
 *
 * Claim shown: follicle DENSITY is about the same; the HAIRS differ. Both
 * patches use the SAME seeded follicle layout, and the dots appear in sync
 * on both. Then chimp follicles sprout long thick hairs, yours tiny fine
 * ones. Two relative bar pairs underneath ("FOLLICLES: ≈ same", "HAIR: very
 * different") — lengths are qualitative, no numbers anywhere.
 *
 * overlay: { type: 'follicleCompare', series, start, end, fadeIn, fadeOut,
 *            dotsAt, dotsDur, chimpHairAt, youHairAt, bars1At, bars2At,
 *            push: [1, 1.05] }
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const PATCH = 380;
  const YOU_C = [280, 660], CHIMP_C = [790, 660];

  class FollicleCompare {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      const rng = SR.makeRng(o.seed || 5);
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: '540px 760px' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);

      // one shared follicle layout (patch-local coords), used by both patches
      const layout = [];
      const n = 7;
      for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
        layout.push({
          x: (gx + 0.5) / n * PATCH + rng.range(-14, 14), y: (gy + 0.5) / n * PATCH + rng.range(-14, 14),
          d: rng.next(), a: rng.range(-0.5, 0.5), l: rng.range(0.8, 1.2),
        });
      }
      this.layout = layout;

      const label = (txt, x, y, size, color, anchor) => {
        const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': anchor || 'middle', 'letter-spacing': 1 }, svg);
        e.textContent = txt; return e;
      };
      label('YOU', YOU_C[0], 420, 60, P.white);
      label('CHIMP', CHIMP_C[0], 420, 60, P.white);

      this.patches = [['you', YOU_C, '#e2a585'], ['chimp', CHIMP_C, '#b98263']].map(([kind, c, skin]) => {
        const g = mk('g', { transform: `translate(${c[0] - PATCH / 2} ${c[1] - PATCH / 2})` }, svg);
        mk('rect', { x: 0, y: 0, width: PATCH, height: PATCH, rx: 34, fill: skin }, g);
        const clip = mk('clipPath', { id: `fcClip-${kind}` }, g);
        mk('rect', { x: 0, y: 0, width: PATCH, height: PATCH, rx: 34 }, clip);
        const hairs = mk('g', { 'stroke-linecap': 'round', fill: 'none', 'clip-path': `url(#fcClip-${kind})` }, g);
        const dots = mk('g', {}, g);
        const items = layout.map((f) => ({
          f,
          dot: mk('circle', { cx: f.x, cy: f.y, r: 0, fill: '#6b3b28' }, dots),
          hair: mk('path', { stroke: kind === 'chimp' ? '#2a1a10' : '#fff1e6', 'stroke-width': kind === 'chimp' ? 7 : 2.6, opacity: 0 }, hairs),
        }));
        return { kind, items };
      });

      // bars: two rows, qualitative lengths
      const BX = 270, BW = 520;   // max right edge 790 -> <= ~845 at full push + drift (rail rule x <= 883)
      const rowHead = (txt, y) => label(txt, 110, y, 34, P.white, 'start');
      const bar = (y, color) => mk('rect', { x: BX, y, height: 30, width: 0, rx: 8, fill: color }, svg);
      const tag = (txt, y) => label(txt, BX - 16, y + 24, 26, P.dim, 'end');
      this.row1 = mk('g', { opacity: 0 }, svg);
      this.row2 = mk('g', { opacity: 0 }, svg);
      const r1 = rowHead('FOLLICLES: ≈ same', 1000); this.row1.appendChild(r1);
      const r2 = rowHead('HAIR: very different', 1140); this.row2.appendChild(r2);
      this.b1 = [bar(1018, '#e2a585'), bar(1058, '#b98263')];
      this.b2 = [bar(1158, '#e2a585'), bar(1198, '#b98263')];
      [tag('you', 1018), tag('chimp', 1058)].forEach((e) => this.row1.appendChild(e));
      [tag('you', 1158), tag('chimp', 1198)].forEach((e) => this.row2.appendChild(e));
      this.b1.forEach((e) => this.row1.appendChild(e));
      this.b2.forEach((e) => this.row2.appendChild(e));
      // relative lengths only (no scale, no numbers)
      this.lens = { b1: [0.93, 1.0], b2: [0.08, 1.0] };
      this.BW = BW;
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const push = o.push || [1, 1.05];
      const p = clamp01((t - o.start) / (o.end - o.start));
      const dx = 24 - 48 * p;    // slow lateral drift alongside the push
      this.root.style.transform = `translate(${dx.toFixed(2)}px, 0) scale(${(push[0] + (push[1] - push[0]) * p).toFixed(5)})`;

      for (const pa of this.patches) {
        const hairAt = pa.kind === 'chimp' ? o.chimpHairAt : o.youHairAt;
        for (const it of pa.items) {
          const f = it.f;
          const dk = easeOut((t - o.dotsAt - f.d * o.dotsDur * 0.8) / 0.18);   // same timing on both patches
          it.dot.setAttribute('r', (6 * dk).toFixed(2));
          const hk = easeOut((t - hairAt - f.d * 0.5) / 0.5);
          if (hk <= 0) { it.hair.setAttribute('opacity', 0); continue; }
          const L = (pa.kind === 'chimp' ? 120 : 22) * f.l * hk;
          const a = -Math.PI / 2 + 0.9 + f.a;       // hairs lie down-right, like fur
          const ex = f.x + Math.cos(a) * L, ey = f.y + Math.sin(a) * L * -1;
          const c = pa.kind === 'chimp' ? 22 : 3;
          it.hair.setAttribute('d', `M ${f.x} ${f.y} Q ${(f.x + ex) / 2 + c} ${(f.y + ey) / 2 + c} ${ex} ${ey}`);
          it.hair.setAttribute('opacity', '1');
        }
      }
      const r1 = easeOut((t - o.bars1At) / 0.5), r2 = easeOut((t - o.bars2At) / 0.5);
      this.row1.setAttribute('opacity', clamp01((t - o.bars1At) / 0.2).toFixed(3));
      this.row2.setAttribute('opacity', clamp01((t - o.bars2At) / 0.2).toFixed(3));
      this.b1.forEach((b, i) => b.setAttribute('width', (this.BW * this.lens.b1[i] * r1).toFixed(1)));
      this.b2.forEach((b, i) => b.setAttribute('width', (this.BW * this.lens.b2[i] * r2).toFixed(1)));
    }
  }

  SR.FollicleCompare = FollicleCompare;
})(window);
