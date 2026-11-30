/*
 * "Sound in air vs. sound in vacuum" cutaway — a compact SVG overlay used
 * for a few seconds mid-explainer.
 *
 * LEFT  ("IN AIR"): a source dot emits rings that expand outward and keep
 *                   going — the wave is carried by molecules.
 * RIGHT ("IN VACUUM"): the source flashes, a ring tries to form and
 *                   instantly dies — nothing to carry it.
 *
 * Pure function of t. Visible only within [window.start, window.end], with
 * its own fade in/out. Reusable: it's just another timed overlay in the
 * config (SR_CONFIG.overlays[]), keyed by `type: 'ringDiagram'`.
 *
 * opts: { start, end, fade? , title?:'DOES SOUND TRAVEL?' }
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  class RingDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.4, title: 'DOES SOUND TRAVEL?' }, opts);

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute',
        left: '0',
        right: '0',
        top: '14%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        opacity: '0',
        zIndex: '9',
      });
      mountEl.appendChild(this.root);

      const title = document.createElement('div');
      title.textContent = this.opts.title;
      Object.assign(title.style, {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontWeight: '900',
        fontSize: '34px',
        letterSpacing: '1.5px',
        color: '#fff',
        textTransform: 'uppercase',
        WebkitTextStroke: '2px rgba(0,0,0,0.9)',
        textShadow: '0 0 10px rgba(0,0,0,0.9), 0 4px 14px rgba(0,0,0,0.8)',
        marginBottom: '18px',
      });
      this.root.appendChild(title);

      const W = 980;
      const H = 460;
      const svg = el('svg', { width: '92%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);

      const mkPanel = (x, label, labelColor) => {
        const g = el('g', {});
        g.appendChild(el('rect', {
          x, y: 0, width: 440, height: H, rx: 22,
          fill: 'rgba(6,10,24,0.55)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2,
        }));
        const lab = el('text', {
          x: x + 220, y: 44, 'text-anchor': 'middle',
          'font-family': 'Arial Black, Arial, sans-serif', 'font-size': 30, 'font-weight': 900,
          fill: labelColor, 'letter-spacing': 2,
        });
        lab.textContent = label;
        g.appendChild(lab);
        // source dot
        g.appendChild(el('circle', { cx: x + 220, cy: 250, r: 13, fill: labelColor }));
        svg.appendChild(g);
        return { gx: x + 220, gy: 250 };
      };

      this.air = mkPanel(20, 'IN AIR', '#5ec6ff');
      this.vac = mkPanel(520, 'IN VACUUM', '#ff8a5c');

      // molecule dots on the AIR side (they jiggle a touch — pure fn of t)
      this.mol = [];
      const rng = SR.makeRng(99);
      for (let i = 0; i < 60; i++) {
        const c = el('circle', {
          r: 3,
          fill: 'rgba(160,210,255,0.5)',
          cx: 20 + 30 + rng.next() * 380,
          cy: 70 + rng.next() * 340,
        });
        c.dataset.ph = String(rng.next() * Math.PI * 2);
        c.dataset.bx = c.getAttribute('cx');
        c.dataset.by = c.getAttribute('cy');
        svg.appendChild(c);
        this.mol.push(c);
      }

      // ring pools
      this.airRings = [];
      for (let i = 0; i < 5; i++) {
        const r = el('circle', {
          cx: this.air.gx, cy: this.air.gy, r: 0, fill: 'none',
          stroke: '#5ec6ff', 'stroke-width': 4,
        });
        svg.appendChild(r);
        this.airRings.push(r);
      }
      this.vacRing = el('circle', {
        cx: this.vac.gx, cy: this.vac.gy, r: 0, fill: 'none',
        stroke: '#ff8a5c', 'stroke-width': 4,
      });
      svg.appendChild(this.vacRing);
      this.vacX = el('text', {
        x: this.vac.gx, y: this.vac.gy + 130, 'text-anchor': 'middle',
        'font-family': 'Arial Black, Arial', 'font-size': 26, 'font-weight': 900, fill: '#ff8a5c',
      });
      this.vacX.textContent = 'no medium → no sound';
      svg.appendChild(this.vacX);
    }

    update(t) {
      const { start, end, fade } = this.opts;
      if (t < start - fade || t > end + fade) {
        this.root.style.opacity = '0';
        return;
      }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      const tau = Math.max(0, t - start);

      // AIR: rings continuously expand & repeat
      const period = 1.1;
      const maxR = 190;
      for (let i = 0; i < this.airRings.length; i++) {
        const phase = (tau / period + i / this.airRings.length) % 1;
        const r = phase * maxR;
        this.airRings[i].setAttribute('r', r.toFixed(1));
        this.airRings[i].setAttribute('stroke-opacity', (1 - phase).toFixed(3));
      }
      // molecule jiggle
      for (const c of this.mol) {
        const ph = parseFloat(c.dataset.ph);
        const bx = parseFloat(c.dataset.bx);
        const by = parseFloat(c.dataset.by);
        c.setAttribute('cx', (bx + Math.sin(tau * 6 + ph) * 3).toFixed(2));
        c.setAttribute('cy', (by + Math.cos(tau * 5 + ph) * 3).toFixed(2));
      }

      // VACUUM: ring tries every `period`, dies almost immediately
      const vph = (tau % period) / period;
      if (vph < 0.16) {
        const k = vph / 0.16;
        this.vacRing.setAttribute('r', (k * 46).toFixed(1));
        this.vacRing.setAttribute('stroke-opacity', (1 - k).toFixed(3));
      } else {
        this.vacRing.setAttribute('stroke-opacity', '0');
      }
      this.vacX.setAttribute('opacity', tau > 0.6 ? '1' : '0');
    }
  }

  SR.RingDiagram = RingDiagram;
})(window);
