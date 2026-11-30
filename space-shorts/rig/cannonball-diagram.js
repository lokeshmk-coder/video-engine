/*
 * "Newton's cannonball" schematic — a compact SVG overlay for the
 * payoff_2 line ("Newton imagined a cannonball fired so fast it would
 * fall forever, circling the planet instead of hitting it").
 *
 * A schematic Earth with a mountain-top cannon at the pole, and three
 * dashed trajectory arcs of increasing launch speed:
 *   1. slow    — curves straight down into the surface
 *   2. faster  — arcs further around, still falls to the surface
 *   3. fast    — closed ellipse: it keeps missing -> an orbit
 * A small dot ("cannonball") travels each path; they launch in sequence
 * (slow first) so the "progressively faster" idea reads over the ~6.5s
 * the line runs. The orbit dot then loops for as long as the overlay is up.
 *
 * The panel is near-opaque on purpose: for these ~6s it's a DIAGRAM
 * MOMENT, so it deliberately covers the real Earth/Moon behind it rather
 * than competing with them. Schematic / line-art only — NOT a 3D
 * cannonball. Same overlay contract as rig/ring-diagram.js: pure function
 * of t, visible within [start,end] with its own fade, keyed in
 * SR_CONFIG.overlays[] by `type: 'cannonballDiagram'`.
 *
 * opts: { start, end, fade? , title?:"NEWTON'S CANNONBALL" }
 */
(function (global) {
  const SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // schematic geometry (SVG user units, viewBox 0 0 900 760)
  const EX = 382, EY = 430, ER = 140;          // Earth centre + radius
  const LX = EX, LY = EY - ER - 4;             // cannon muzzle (north pole)
  const ORX = 250, ORY = 150;                  // orbit ellipse radii (clears ER)

  class CannonballDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.5, title: "NEWTON'S CANNONBALL" }, opts);

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: '12%',
        display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.7))',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = 760;
      const svg = el('svg', { width: '92%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);

      // near-opaque panel: this is a diagram beat, it covers the scene
      svg.appendChild(el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(5,8,18,0.93)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2,
      }));

      const title = el('text', {
        x: W / 2, y: 66, 'text-anchor': 'middle',
        'font-family': '"Arial Black", Arial, sans-serif', 'font-size': 34, 'font-weight': 900,
        fill: '#fff', 'letter-spacing': 3,
      });
      title.textContent = this.opts.title;
      svg.appendChild(title);

      // --- schematic Earth ---
      svg.appendChild(el('circle', {
        cx: EX, cy: EY, r: ER,
        fill: 'rgba(40,84,128,0.92)', stroke: 'rgba(150,210,255,0.7)', 'stroke-width': 2.5,
      }));
      svg.appendChild(el('circle', { cx: EX, cy: EY, r: 4, fill: 'rgba(255,255,255,0.45)' }));
      // mountain-top cannon (little nub at the pole)
      svg.appendChild(el('path', {
        d: `M ${EX - 16} ${LY + 15} L ${EX} ${LY - 3} L ${EX + 16} ${LY + 15} Z`,
        fill: 'rgba(210,228,255,0.85)',
      }));

      const mkArc = (d, color) => {
        const p = el('path', {
          d, fill: 'none', stroke: color, 'stroke-width': 3.5,
          'stroke-dasharray': '8 6', 'stroke-linecap': 'round', 'stroke-opacity': 0.95,
        });
        svg.appendChild(p);
        return p;
      };
      // 1: slow — tight curve straight down into the surface
      this.arc1 = mkArc(`M ${LX} ${LY} C 455 284, 505 322, 500 404`, '#ff7a5c');
      // 2: faster — bulges further out, still falls in lower down
      this.arc2 = mkArc(`M ${LX} ${LY} C 560 262, 665 435, 432 556`, '#ffcf87');
      // 3: fast — closed orbit ellipse
      this.orbit = el('ellipse', {
        cx: EX, cy: EY, rx: ORX, ry: ORY, fill: 'none',
        stroke: '#5ec6ff', 'stroke-width': 3.5, 'stroke-dasharray': '8 6', 'stroke-opacity': 0.35,
      });
      svg.appendChild(this.orbit);

      const mkLabel = (x, y, text, fill, anchor) => {
        const tx = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': 'Arial Black, Arial, sans-serif', 'font-size': 22, 'font-weight': 900,
          fill, 'letter-spacing': 1,
        });
        tx.textContent = text;
        svg.appendChild(tx);
        return tx;
      };
      mkLabel(520, 392, 'falls back', '#ff9a7c', 'start');
      mkLabel(430, 620, 'falls further', '#ffd9a0');
      this.orbitLabel = mkLabel(EX + 96, EY - ORY - 14, 'orbit', '#8fd6ff', 'start');
      this.orbitLabel.setAttribute('opacity', '0.4');

      const mkDot = (color) => {
        const c = el('circle', { r: 8, cx: LX, cy: LY, fill: color, stroke: 'rgba(255,255,255,0.9)', 'stroke-width': 1.6 });
        svg.appendChild(c);
        return c;
      };
      this.dot1 = mkDot('#ff7a5c');
      this.dot2 = mkDot('#ffcf87');
      this.dot3 = mkDot('#5ec6ff');
      this.dot2.setAttribute('opacity', '0');
      this.dot3.setAttribute('opacity', '0');

      this.len1 = this.arc1.getTotalLength();
      this.len2 = this.arc2.getTotalLength();
    }

    update(t) {
      const { start, end, fade } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      const t0 = Math.max(0, t - start);

      // slow shot: fires immediately, ~1.4s to impact, then holds at the surface
      const p1 = Math.min(1, t0 / 1.4);
      const a = this.arc1.getPointAtLength(this.len1 * p1);
      this.dot1.setAttribute('cx', a.x.toFixed(1));
      this.dot1.setAttribute('cy', a.y.toFixed(1));

      // faster shot: fires at +0.7s, ~2.4s to impact
      this.dot2.setAttribute('opacity', t0 > 0.7 ? '1' : '0');
      const p2 = Math.min(1, Math.max(0, (t0 - 0.7) / 2.4));
      const b = this.arc2.getPointAtLength(this.len2 * p2);
      this.dot2.setAttribute('cx', b.x.toFixed(1));
      this.dot2.setAttribute('cy', b.y.toFixed(1));

      // fast shot: fires at +1.5s, then loops the orbit for good
      const show3 = t0 > 1.5;
      this.dot3.setAttribute('opacity', show3 ? '1' : '0');
      this.orbit.setAttribute('stroke-opacity', show3 ? '0.95' : '0.35');
      this.orbitLabel.setAttribute('opacity', show3 ? '1' : '0.4');
      const ang = show3 ? ((t0 - 1.5) / 2.8) * Math.PI * 2 : 0;
      this.dot3.setAttribute('cx', (EX + ORX * Math.sin(ang)).toFixed(1));
      this.dot3.setAttribute('cy', (EY - ORY * Math.cos(ang)).toFixed(1));
    }
  }

  global.SR.CannonballDiagram = CannonballDiagram;
})(window);
