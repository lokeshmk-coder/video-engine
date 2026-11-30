/*
 * Middle-ear bone count (Leftovers #4, data beat): "REPTILES & BIRDS" (one
 * ear bone, neutral; counter 1) vs "MAMMALS" (hammer + anvil in accent +
 * stirrup; counter 3). Living reptiles/birds are a COMPARISON, not our
 * ancestors — the panel says nothing about descent. Small labelled
 * silhouettes: LIZARD, BIRD / YOU. Counters pop on the spoken "one"/"three".
 *
 * overlay: { type: 'ossicleCompare', series, start, end, fadeIn, fadeOut,
 *            oneAt, threeAt, rightAt, push: [1, 1.06] }
 * Below mid-height everything stays left of x = 883.
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const backOut = (x) => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const FILL = '#ece4d6', BONE = '#e6dcc8';

  function lizard(g) {
    mk('path', { d: 'M -90 6 Q -60 -14 0 -10 Q 50 -8 70 0 Q 110 8 150 -4 Q 116 18 70 14 Q 30 20 -20 14 Q -70 18 -96 10 Z', fill: FILL }, g);
    mk('path', { d: 'M -96 10 Q -110 2 -100 -4 Z', fill: FILL }, g);
    [[-50, 14, -66, 34], [-20, 14, -4, 34], [30, 14, 14, 34], [56, 12, 74, 32]].forEach(([x1, y1, x2, y2]) => mk('line', { x1, y1, x2, y2, stroke: FILL, 'stroke-width': 7, 'stroke-linecap': 'round' }, g));
    mk('circle', { cx: -80, cy: -2, r: 3, fill: '#0B0F14' }, g);
  }
  function bird(g) {
    mk('ellipse', { cx: 0, cy: 0, rx: 44, ry: 28, fill: FILL }, g);
    mk('circle', { cx: -40, cy: -26, r: 18, fill: FILL }, g);
    mk('path', { d: 'M -56 -28 L -76 -22 L -56 -18 Z', fill: '#cfc4b2' }, g);
    mk('path', { d: 'M 36 -8 L 76 -18 L 44 10 Z', fill: FILL }, g);
    mk('path', { d: 'M -10 -10 Q 20 -30 40 -6 Q 14 4 -10 -10 Z', fill: '#cfc4b2' }, g);
    mk('line', { x1: -6, y1: 26, x2: -10, y2: 46, stroke: FILL, 'stroke-width': 5 }, g);
    mk('line', { x1: 10, y1: 26, x2: 12, y2: 46, stroke: FILL, 'stroke-width': 5 }, g);
    mk('circle', { cx: -44, cy: -30, r: 3, fill: '#0B0F14' }, g);
  }
  function person(g) {
    mk('circle', { cx: 0, cy: -40, r: 24, fill: FILL }, g);
    mk('path', { d: 'M -40 30 Q -40 -10 0 -12 Q 40 -10 40 30 Z', fill: FILL }, g);
  }

  class OssicleCompare {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: '520px 760px' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      const text = (txt, x, y, size, color, parent, extra) => { const e = mk('text', Object.assign({ x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': 'middle', 'letter-spacing': 1 }, extra || {}), parent || svg); e.textContent = txt; return e; };
      const L = 280, R = 760;
      mk('line', { x1: 520, y1: 330, x2: 520, y2: 1190, stroke: 'rgba(138,148,163,0.35)', 'stroke-width': 3 }, svg);

      // ---- left: reptiles & birds ----
      this.left = mk('g', {}, svg);
      text('REPTILES & BIRDS', L, 380, 40, P.white, this.left);
      const lz = mk('g', { transform: `translate(${L - 95} 480) scale(0.8)` }, this.left); lizard(lz);
      const bd = mk('g', { transform: `translate(${L + 105} 470) scale(0.9)` }, this.left); bird(bd);
      text('LIZARD', L - 95, 545, 24, '#d6dbe3', this.left); text('BIRD', L + 105, 545, 24, '#d6dbe3', this.left);
      // eardrum + ONE bone + inner ear
      mk('ellipse', { cx: L - 130, cy: 720, rx: 14, ry: 70, fill: '#f2d6c8', opacity: 0.9 }, this.left);
      mk('rect', { x: L - 116, y: 712, width: 210, height: 16, rx: 8, fill: BONE }, this.left);
      mk('rect', { x: L + 88, y: 692, width: 18, height: 56, rx: 6, fill: BONE }, this.left);
      mk('circle', { cx: L + 150, cy: 720, r: 34, fill: '#dcb7c4', opacity: 0.85 }, this.left);
      text('eardrum', L - 130, 820, 24, P.dim, this.left, { 'font-family': 'Arial, sans-serif', 'font-weight': 700 });
      this.one = text('1', L, 1020, 170, P.white);
      this.oneSub = text('EAR BONE', L, 1080, 34, '#d6dbe3');

      // ---- right: mammals ----
      this.right = mk('g', { opacity: 0 }, svg);
      text('MAMMALS', R, 380, 40, P.accent, this.right);
      const pp = mk('g', { transform: `translate(${R} 490) scale(1.1)` }, this.right); person(pp);
      text('YOU', R, 545, 24, '#d6dbe3', this.right);
      mk('ellipse', { cx: R - 150, cy: 720, rx: 14, ry: 70, fill: '#f2d6c8', opacity: 0.9 }, this.right);
      // hammer (accent)
      mk('path', { d: `M ${R - 140} 760 L ${R - 120} 690`, stroke: P.accent, 'stroke-width': 16, 'stroke-linecap': 'round' }, this.right);
      mk('circle', { cx: R - 112, cy: 676, r: 22, fill: P.accent }, this.right);
      // anvil (accent)
      mk('ellipse', { cx: R - 66, cy: 678, rx: 26, ry: 22, fill: P.accent }, this.right);
      mk('path', { d: `M ${R - 58} 696 L ${R - 44} 740`, stroke: P.accent, 'stroke-width': 13, 'stroke-linecap': 'round' }, this.right);
      // stirrup (neutral)
      mk('path', { d: `M ${R - 38} 744 Q ${R + 4} 700 ${R + 40} 722 Q ${R + 4} 760 ${R - 38} 744`, fill: 'none', stroke: BONE, 'stroke-width': 9 }, this.right);
      mk('rect', { x: R + 36, y: 700, width: 14, height: 48, rx: 5, fill: BONE }, this.right);
      mk('circle', { cx: R + 92, cy: 724, r: 34, fill: '#dcb7c4', opacity: 0.85 }, this.right);
      text('hammer', R - 150, 636, 22, P.accent, this.right, { 'font-family': 'Arial, sans-serif', 'font-weight': 700 });
      text('anvil', R - 36, 636, 22, P.accent, this.right, { 'font-family': 'Arial, sans-serif', 'font-weight': 700 });
      text('stirrup', R + 10, 800, 22, P.dim, this.right, { 'font-family': 'Arial, sans-serif', 'font-weight': 700 });
      this.three = text('3', R, 1020, 170, P.accent);
      this.threeSub = text('EAR BONES', R, 1080, 34, '#d6dbe3');

      text('living animals today — not our ancestors', 520, 1190, 26, P.dim, svg, { 'font-family': 'Arial, sans-serif', 'font-weight': 700 });
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const p = clamp01((t - o.start) / (o.end - o.start));
      const push = o.push || [1, 1.06];
      this.root.style.transform = `translate(${(16 - 32 * p).toFixed(2)}px, 0) scale(${(push[0] + (push[1] - push[0]) * p).toFixed(5)})`;
      const pop = (el, sub, at, cx) => {
        const k = backOut((t - at) / 0.35);
        el.setAttribute('opacity', clamp01((t - at) / 0.12).toFixed(3));
        el.setAttribute('transform', `translate(${cx} 980) scale(${Math.max(0.001, k).toFixed(4)}) translate(${-cx} -980)`);
        sub.setAttribute('opacity', clamp01((t - at - 0.15) / 0.2).toFixed(3));
      };
      pop(this.one, this.oneSub, o.oneAt, 280);
      pop(this.three, this.threeSub, o.threeAt, 760);
      this.right.setAttribute('opacity', clamp01((t - o.rightAt) / 0.3).toFixed(3));
    }
  }

  SR.OssicleCompare = OssicleCompare;
})(window);
