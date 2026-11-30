/*
 * "How close is 'close'?" — a schematic overlay for segment 6
 * (`how-close-is-the-nearest-black-hole`). Top-down Milky Way with "us"
 * marked; then "zoom into our corner" to a magnified 1,600-light-year
 * ring with Gaia BH1 on it — against a galaxy ~100,000 ly across.
 *
 * Same overlay contract + layout idiom as rig/scale-comparison-diagram.js
 * (video 5): keyed by `type: 'nearestDiagram'`, a near-opaque panel that
 * TAKES OVER the frame, pure function of t (visible within [start,end]
 * with a fade envelope), NOT blended with the 3D scene. Content is STATIC
 * (no per-beat reveal — explain_1 is short and the whole schematic pairs
 * fine with the four narration lines). The panel is deliberately shorter
 * than the frame so the burned captions clear it.
 *
 * opts: { start, end, fade?(0.4), title?('THE NEAREST BLACK HOLE') }
 */
(function (global) {
  const SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  const W = 900, H = 1210, CX = 450;
  const GAL = { cx: 450, cy: 300, r: 214 };
  const DIV_Y = 612;
  const MAG = { cx: 450, cy: 872, r: 206 };

  class NearestDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.4, title: 'THE NEAREST BLACK HOLE' }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: '7%',
        display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.7))',
      });
      mountEl.appendChild(this.root);

      const svg = el('svg', { width: '93%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);

      el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(5,8,18,0.95)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2,
      }, svg);

      const text = (x, y, s, weight, fill, str, anchor, spacing) => {
        const t = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': s, 'font-weight': weight || 900, fill,
          'letter-spacing': spacing != null ? spacing : 1,
        }, svg);
        t.textContent = str;
        return t;
      };

      text(CX, 58, 34, 900, '#fff', o.title, 'middle', 2);

      // ================= the Milky Way (top-down) =================
      el('circle', { cx: GAL.cx, cy: GAL.cy, r: GAL.r, fill: 'rgba(140,170,255,0.05)' }, svg);
      el('circle', { cx: GAL.cx, cy: GAL.cy, r: GAL.r * 0.58, fill: 'rgba(160,180,255,0.06)' }, svg);
      const arm = (phase, stroke) => {
        let d = '';
        for (let i = 0; i <= 60; i++) {
          const th = (i / 60) * 3.2 * Math.PI + phase;
          const rr = 20 + (GAL.r - 16) * (i / 60);
          const x = GAL.cx + rr * Math.cos(th);
          const y = GAL.cy + rr * Math.sin(th) * 0.9;
          d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
        }
        el('path', { d, fill: 'none', stroke, 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0.5 }, svg);
        el('path', { d, fill: 'none', stroke: 'rgba(255,255,255,0.2)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, svg);
      };
      arm(0, 'rgba(120,150,235,0.7)');
      arm(Math.PI, 'rgba(230,150,110,0.55)');
      el('circle', { cx: GAL.cx, cy: GAL.cy, r: 38, fill: 'rgba(255,222,180,0.9)' }, svg);
      el('circle', { cx: GAL.cx, cy: GAL.cy, r: 66, fill: 'rgba(255,196,130,0.22)' }, svg);
      el('circle', { cx: GAL.cx, cy: GAL.cy, r: GAL.r, fill: 'none', stroke: 'rgba(160,190,255,0.26)', 'stroke-width': 2 }, svg);

      // "us" — ~62% out toward 2 o'clock
      const uang = -0.5, urad = GAL.r * 0.62;
      const ux = GAL.cx + urad * Math.cos(uang);
      const uy = GAL.cy + urad * Math.sin(uang) * 0.9;
      el('circle', { cx: ux, cy: uy, r: 6, fill: '#ffd27a' }, svg);
      el('circle', { cx: ux, cy: uy, r: 13, fill: 'none', stroke: 'rgba(94,198,255,0.9)', 'stroke-width': 2 }, svg);
      text(ux + 22, uy + 6, 18, 900, '#ffe6c0', 'US', 'start', 1);

      text(CX, GAL.cy + GAL.r + 40, 21, 900, '#8fd6ff', 'THE MILKY WAY  ·  ~100,000 LIGHT-YEARS ACROSS', 'middle', 1);

      // ================= divider =================
      text(CX, DIV_Y, 21, 900, '#8fd6ff', 'ZOOM INTO OUR CORNER', 'middle', 3);
      el('path', {
        d: `M ${CX} ${DIV_Y + 14} l 0 30 m -12 -13 l 12 13 l 12 -13`,
        stroke: '#8fd6ff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round',
      }, svg);

      // ================= magnified: our corner =================
      el('circle', { cx: MAG.cx, cy: MAG.cy, r: MAG.r, fill: 'rgba(10,14,26,0.6)', stroke: 'rgba(160,190,255,0.4)', 'stroke-width': 3 }, svg);
      // 1,600-ly ring
      const ringR = MAG.r * 0.62;
      el('circle', {
        cx: MAG.cx, cy: MAG.cy, r: ringR, fill: 'none',
        stroke: 'rgba(94,198,255,0.9)', 'stroke-width': 2.5, 'stroke-dasharray': '7 8',
      }, svg);
      text(MAG.cx, MAG.cy - ringR - 12, 20, 900, '#8fd6ff', '1,600 LIGHT-YEARS', 'middle', 1);
      // us at centre
      el('circle', { cx: MAG.cx, cy: MAG.cy, r: 6, fill: '#ffd27a' }, svg);
      text(MAG.cx, MAG.cy + 30, 16, 700, 'rgba(255,255,255,0.82)', 'us', 'middle', 1);
      // Gaia BH1 on the ring (upper-right), label to its right — clear of the ring
      const gx = MAG.cx + ringR * Math.cos(-0.62);
      const gy = MAG.cy + ringR * Math.sin(-0.62);
      el('circle', { cx: gx, cy: gy, r: 8, fill: '#ff7043' }, svg);
      el('circle', { cx: gx, cy: gy, r: 15, fill: 'none', stroke: 'rgba(255,112,67,0.55)', 'stroke-width': 2 }, svg);
      el('line', { x1: gx + 14, y1: gy, x2: MAG.cx + MAG.r + 8, y2: gy, stroke: 'rgba(255,112,67,0.7)', 'stroke-width': 2 }, svg);
      text(MAG.cx + MAG.r + 18, gy + 8, 24, 900, '#ffd9c0', 'GAIA BH1', 'start', 1);

      // caption strip under the magnifier
      text(CX, MAG.cy + MAG.r + 44, 19, 700, 'rgba(255,255,255,0.85)',
        'discovered 2022  ·  a Sun-like star seen orbiting something unseen', 'middle', 0.5);

      this.update(0);
    }

    update(t) {
      const { start, end, fade } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));
    }
  }

  global.SR.NearestDiagram = NearestDiagram;
})(window);
