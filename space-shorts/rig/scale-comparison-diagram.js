/*
 * "Why a bigger black hole is gentler" — a static SVG schematic overlay
 * for video 5's explain_3/explain_4 beats.
 *
 * Same overlay contract as rig/cannonball-diagram.js / rig/ring-diagram.js:
 * a near-opaque panel that TAKES OVER the frame for a few seconds (it is
 * deliberately not blended with the 3D scene behind it), keyed in
 * SR_CONFIG.overlays[] by `type: 'scaleComparisonDiagram'`. Pure function
 * of t: visible only within [start, end] with its own fade in/out, and the
 * content is STATIC — update(t) only drives the fade envelope, nothing
 * animates inside (matches the static-panel style of the other two
 * overlays; not an animated/interactive diagram).
 *
 * Content — a vertical stack (portrait frame):
 *   TOP:  small circle  = "Sun's mass, ~3 km across"      + tidal number
 *   MID:  "now make it supermassive" divider + arrow
 *   BOT:  large circle  = "supermassive, millions of km"   + tidal number
 * The SAME small "you" figure sits on each horizon, so the contrast reads
 * as "same person, wildly different curvature". Circles are SCHEMATIC —
 * the true size ratio (~1:1,000,000) is undrawable; the size asymmetry
 * plus the two labelled tidal-acceleration numbers carry the point:
 *   solar-mass horizon : ~2,000,000,000 g  -> spaghetti hundreds of km out
 *   supermassive horizon: ~0.0000019 m/s^2 -> less than standing on Earth
 *
 * opts: { start, end, fade? , title?:'BIGGER MEANS GENTLER' }
 */
(function (global) {
  const SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // viewBox geometry (SVG user units, 900 x 1500 — tall, ~fills the frame)
  const W = 900, H = 1500, CX = 450;
  const SMALL = { cy: 322, r: 46, color: '#ff8a5c' };
  const BIG = { cy: 1066, r: 182, color: '#5ec6ff' };
  const DIV_Y = 582;

  class ScaleComparisonDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.45, title: 'BIGGER MEANS GENTLER' }, opts);

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: '5%',
        display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.7))',
      });
      mountEl.appendChild(this.root);

      const svg = el('svg', { width: '92%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);

      // near-opaque panel — this is a diagram beat, it covers the scene
      svg.appendChild(el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(5,8,18,0.94)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2,
      }));

      const text = (x, y, s, weight, fill, str, anchor, spacing) => {
        const t = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': s, 'font-weight': weight || 900, fill,
          'letter-spacing': spacing != null ? spacing : 1,
        });
        t.textContent = str;
        svg.appendChild(t);
        return t;
      };

      // title
      text(CX, 74, 40, 900, '#fff', this.opts.title, 'middle', 3);

      // a small "you" figure (~26 units tall) standing on the rim at (x, rimY)
      const mkYou = (x, rimY) => {
        const g = el('g', { stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linecap': 'round', fill: 'none' });
        g.appendChild(el('circle', { cx: x, cy: rimY - 22, r: 3.4, fill: '#ffffff', stroke: 'none' }));
        g.appendChild(el('line', { x1: x, y1: rimY - 18, x2: x, y2: rimY - 8 }));
        g.appendChild(el('line', { x1: x - 6, y1: rimY - 14, x2: x + 6, y2: rimY - 14 }));
        g.appendChild(el('line', { x1: x, y1: rimY - 8, x2: x - 5, y2: rimY }));
        g.appendChild(el('line', { x1: x, y1: rimY - 8, x2: x + 5, y2: rimY }));
        svg.appendChild(g);
      };

      const circle = (c) => {
        svg.appendChild(el('circle', {
          cx: CX, cy: c.cy, r: c.r,
          fill: c === SMALL ? 'rgba(255,138,92,0.13)' : 'rgba(94,198,255,0.09)',
          stroke: c.color, 'stroke-width': 3,
        }));
        svg.appendChild(el('circle', { cx: CX, cy: c.cy, r: 3, fill: 'rgba(255,255,255,0.5)' }));
        mkYou(CX, c.cy - c.r);
      };

      // --- TOP: small (solar-mass) horizon, labels to the right of the circle ---
      circle(SMALL);
      const lx = CX + SMALL.r + 40;
      text(lx, SMALL.cy - 34, 27, 900, '#ffd9c0', "SUN'S MASS", 'start', 1);
      text(lx, SMALL.cy - 2, 21, 700, 'rgba(255,255,255,0.72)', '~3 km across', 'start', 1);
      text(lx, SMALL.cy + 40, 19, 700, 'rgba(255,255,255,0.9)', 'tidal stretch at the horizon', 'start', 1);
      text(lx, SMALL.cy + 76, 30, 900, SMALL.color, '~ 2,000,000,000 g', 'start', 1);
      text(CX, SMALL.cy + SMALL.r + 62, 21, 700, 'rgba(255,255,255,0.82)',
        'torn apart hundreds of km before you arrive', 'middle', 0.5);

      // --- divider ---
      text(CX, DIV_Y, 24, 900, '#8fd6ff', 'NOW MAKE IT SUPERMASSIVE', 'middle', 4);
      svg.appendChild(el('path', {
        d: `M ${CX} ${DIV_Y + 16} l 0 34 m -13 -15 l 13 15 l 13 -15`,
        stroke: '#8fd6ff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round',
      }));

      // --- BOTTOM: large (supermassive) horizon, labels above + below ---
      text(CX, BIG.cy - BIG.r - 74, 27, 900, '#cfe6ff', 'SUPERMASSIVE', 'middle', 1);
      text(CX, BIG.cy - BIG.r - 42, 21, 700, 'rgba(255,255,255,0.72)', 'millions of km across', 'middle', 1);
      circle(BIG);
      text(CX, BIG.cy + BIG.r + 46, 19, 700, 'rgba(255,255,255,0.9)', 'tidal stretch at the horizon', 'middle', 1);
      text(CX, BIG.cy + BIG.r + 82, 30, 900, BIG.color, '~ 0.0000019 m/s²', 'middle', 1);
      text(CX, BIG.cy + BIG.r + 120, 20, 700, 'rgba(255,255,255,0.82)',
        'vs 0.0000055 m/s² just standing on Earth', 'middle', 0.5);
    }

    // pure function of t — only the fade envelope; content is static
    update(t) {
      const { start, end, fade } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));
    }
  }

  global.SR.ScaleComparisonDiagram = ScaleComparisonDiagram;
})(window);
