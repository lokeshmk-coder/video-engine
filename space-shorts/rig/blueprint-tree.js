/*
 * Shared-blueprint tree (Leftovers #6, Shot 5) — a BRANCHING tree, not a
 * ladder: a small generic early-vertebrate silhouette at the root (a common
 * ancestor), one branch to a fish ("FISH"), one to a person ("YOU").
 * Fish are cousins here, never ancestors: no fish turns into a human.
 *
 *   growAt..growEnd   trunk then both branches draw up from the root
 *   tipsAt            FISH / YOU tips pop in
 *   rootLabelAt       "common ancestor" under the root
 *   camera: [[t, cx, cy, scale], ...] — root first, then out to both tips
 * Pure function of t.
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const backOut = (x) => { x = clamp01(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const FILL = '#ece4d6';
  const ROOT = [540, 1160], FORK = [540, 900], FISH = [290, 660], YOU = [790, 660];

  class BlueprintTree {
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
      const br = (d) => mk('path', { d, stroke: P.accent, 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round' }, C);
      this.trunk = br(`M ${ROOT[0]} ${ROOT[1] - 40} L ${FORK[0]} ${FORK[1]}`);
      this.bFish = br(`M ${FORK[0]} ${FORK[1]} C 480 820, ${FISH[0] + 60} 790, ${FISH[0]} ${FISH[1] + 70}`);
      this.bYou = br(`M ${FORK[0]} ${FORK[1]} C 600 820, ${YOU[0] - 60} 790, ${YOU[0]} ${YOU[1] + 70}`);
      mk('circle', { cx: FORK[0], cy: FORK[1], r: 12, fill: P.accent }, C);
      // root: small generic early vertebrate (simple eel-like, no fins detail)
      this.rootG = mk('g', {}, C);
      mk('path', { d: `M ${ROOT[0] - 90} ${ROOT[1]} C ${ROOT[0] - 60} ${ROOT[1] - 26}, ${ROOT[0] + 40} ${ROOT[1] - 24}, ${ROOT[0] + 90} ${ROOT[1] - 4} C ${ROOT[0] + 40} ${ROOT[1] + 18}, ${ROOT[0] - 60} ${ROOT[1] + 22}, ${ROOT[0] - 90} ${ROOT[1]} Z`, fill: FILL }, this.rootG);
      mk('path', { d: `M ${ROOT[0] + 84} ${ROOT[1] - 4} L ${ROOT[0] + 116} ${ROOT[1] - 22} L ${ROOT[0] + 110} ${ROOT[1] + 12} Z`, fill: FILL }, this.rootG);
      mk('circle', { cx: ROOT[0] - 70, cy: ROOT[1] - 4, r: 5, fill: P.night }, this.rootG);
      // fish tip
      this.fishG = mk('g', { opacity: 0 }, C);
      mk('path', { d: `M ${FISH[0] - 110} ${FISH[1]} C ${FISH[0] - 60} ${FISH[1] - 60}, ${FISH[0] + 60} ${FISH[1] - 56}, ${FISH[0] + 90} ${FISH[1]} C ${FISH[0] + 60} ${FISH[1] + 52}, ${FISH[0] - 60} ${FISH[1] + 56}, ${FISH[0] - 110} ${FISH[1]} Z`, fill: FILL }, this.fishG);
      mk('path', { d: `M ${FISH[0] + 86} ${FISH[1]} L ${FISH[0] + 140} ${FISH[1] - 44} L ${FISH[0] + 134} ${FISH[1] + 44} Z`, fill: FILL }, this.fishG);
      mk('circle', { cx: FISH[0] - 70, cy: FISH[1] - 10, r: 7, fill: P.night }, this.fishG);
      for (let k = 0; k < 3; k++) mk('path', { d: `M ${FISH[0] - 40 + k * 14} ${FISH[1] - 24} Q ${FISH[0] - 50 + k * 14} ${FISH[1]} ${FISH[0] - 40 + k * 14} ${FISH[1] + 24}`, stroke: '#c9b8a8', 'stroke-width': 4, fill: 'none' }, this.fishG);
      // you tip
      this.youG = mk('g', { opacity: 0 }, C);
      mk('circle', { cx: YOU[0], cy: YOU[1] - 60, r: 30, fill: FILL }, this.youG);
      mk('rect', { x: YOU[0] - 30, y: YOU[1] - 26, width: 60, height: 90, rx: 22, fill: FILL }, this.youG);
      mk('rect', { x: YOU[0] - 26, y: YOU[1] + 56, width: 20, height: 70, rx: 8, fill: FILL }, this.youG);
      mk('rect', { x: YOU[0] + 6, y: YOU[1] + 56, width: 20, height: 70, rx: 8, fill: FILL }, this.youG);
      const text = (txt, x, y, size, color) => { const e = mk('text', { x, y, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': 'middle', 'letter-spacing': 1 }, C); e.textContent = txt; return e; };
      this.fishLabel = text('FISH', FISH[0] - 40, FISH[1] + 110, 46, P.white); this.fishLabel.setAttribute('text-anchor', 'end'); this.fishLabel.setAttribute('opacity', 0);
      this.youLabel = text('YOU', YOU[0] + 50, YOU[1] + 20, 46, P.white); this.youLabel.setAttribute('text-anchor', 'start'); this.youLabel.setAttribute('opacity', 0);
      this.rootLabel = text('common ancestor', ROOT[0], ROOT[1] + 70, 32, '#d6dbe3'); this.rootLabel.setAttribute('opacity', 0);
      this.lens = null;
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.35)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const K = o.camera;
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const [t0, x0, y0, s0] = K[i], [t1, x1, y1, s1] = K[Math.min(i + 1, K.length - 1)];
      const k = t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 1;
      const cx = lerp(x0, x1, k), cy = lerp(y0, y1, k), s = lerp(s0, s1, k);
      this.cam.setAttribute('transform', `translate(540 860) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);
      if (!this.lens) this.lens = [this.trunk, this.bFish, this.bYou].map((p) => p.getTotalLength() || 1);
      const span = o.growEnd - o.growAt;
      const tr = smooth((t - o.growAt) / (span * 0.4)), bb = smooth((t - o.growAt - span * 0.4) / (span * 0.6));
      [[this.trunk, tr], [this.bFish, bb], [this.bYou, bb]].forEach(([p, f], j) => {
        const L = this.lens[j];
        p.setAttribute('stroke-dasharray', `${L} ${L}`);
        p.setAttribute('stroke-dashoffset', (L * (1 - f)).toFixed(2));
      });
      const tip = Math.max(0, backOut((t - o.tipsAt) / 0.4));
      [[this.fishG, FISH], [this.youG, YOU]].forEach(([g, c]) => {
        g.setAttribute('opacity', clamp01((t - o.tipsAt) / 0.2).toFixed(3));
        g.setAttribute('transform', `translate(${c[0]} ${c[1]}) scale(${Math.max(0.001, tip).toFixed(4)}) translate(${-c[0]} ${-c[1]})`);
      });
      this.fishLabel.setAttribute('opacity', clamp01((t - o.tipsAt - 0.2) / 0.3).toFixed(3));
      this.youLabel.setAttribute('opacity', clamp01((t - o.tipsAt - 0.2) / 0.3).toFixed(3));
      this.rootLabel.setAttribute('opacity', clamp01((t - o.rootLabelAt) / 0.3).toFixed(3));
      // root swims gently
      this.rootG.setAttribute('transform', `translate(0 ${(4 * Math.sin(t * 2)).toFixed(2)})`);
    }
  }

  SR.BlueprintTree = BlueprintTree;
})(window);
