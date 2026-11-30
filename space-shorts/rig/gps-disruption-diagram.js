/*
 * GPS / ionosphere schematic for "The Sun Can Break Your GPS".
 *
 * The diagram earns the takeover: it shows the causal chain that a 3D
 * Sun/Earth shot cannot make precise — satellite timing signals must cross
 * the ionosphere, and a storm can delay or scatter them.  It follows the
 * standard overlay contract: deterministic `update(t)`, no timers, and a
 * near-opaque panel during the explanation beat.
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };

  class GpsDisruptionDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.4, title: 'WHY GPS GETS CONFUSED' }, opts);
      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '5% 0 auto', display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = 1320, CX = 450;
      const svg = el('svg', { width: '92%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);
      svg.appendChild(el('rect', { x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(5,8,18,0.95)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2 }));
      const text = (x, y, value, size, fill = '#fff', anchor = 'middle', weight = 800) => {
        const n = el('text', { x, y, 'text-anchor': anchor, 'font-family': 'Arial Black, Arial, sans-serif',
          'font-size': size, 'font-weight': weight, fill, 'letter-spacing': 1 });
        n.textContent = value;
        svg.appendChild(n);
        return n;
      };
      text(CX, 68, this.opts.title, 36, '#fff', 'middle', 900);

      // Satellite row — four separate clocks make the triangulation idea tangible.
      [145, 350, 550, 755].forEach((x) => {
        svg.appendChild(el('rect', { x: x - 34, y: 146, width: 68, height: 28, rx: 5,
          fill: '#9bd7ff', stroke: '#fff', 'stroke-width': 2 }));
        svg.appendChild(el('path', { d: `M ${x - 60} 160 H ${x - 34} M ${x + 34} 160 H ${x + 60}`,
          stroke: '#9bd7ff', 'stroke-width': 6, 'stroke-linecap': 'round' }));
      });
      text(CX, 220, 'GPS SATELLITES SEND TIMING SIGNALS', 23, '#cfe8ff');

      // Ionosphere: the layer that changes during the storm.
      this.iono = el('path', { d: 'M 62 545 Q 180 510 300 542 T 540 535 T 838 530 L 838 680 Q 700 654 570 677 T 300 670 T 62 682 Z',
        fill: 'rgba(92,198,255,0.14)', stroke: 'rgba(120,215,255,0.65)', 'stroke-width': 3 });
      svg.appendChild(this.iono);
      this.ionoLabel = text(CX, 615, 'IONOSPHERE', 30, '#8fdfff', 'middle', 900);
      this.stormLabel = text(CX, 660, 'CALM: SIGNALS STAY PREDICTABLE', 19, 'rgba(255,255,255,0.72)');

      // Normal straight paths, then a turbulent duplicate fades in.
      const targets = [270, 390, 510, 630];
      this.clean = [];
      this.stormy = [];
      [145, 350, 550, 755].forEach((x, i) => {
        const clean = el('line', { x1: x, y1: 178, x2: targets[i], y2: 1010,
          stroke: '#8fdfff', 'stroke-width': 3, 'stroke-dasharray': '10 9', 'stroke-opacity': 0.9 });
        svg.appendChild(clean); this.clean.push(clean);
        const midY = 604;
        const stormy = el('path', { d: `M ${x} 178 L ${x - 12} ${midY - 80} Q ${x + 55} ${midY - 18} ${x - 15} ${midY + 48} Q ${x - 58} ${midY + 90} ${targets[i]} 1010`,
          fill: 'none', stroke: '#ff8a5c', 'stroke-width': 5, 'stroke-dasharray': '12 9', 'stroke-opacity': 0 });
        svg.appendChild(stormy); this.stormy.push(stormy);
      });

      // Receiver and its "wrong" ghost position.
      svg.appendChild(el('circle', { cx: CX, cy: 1045, r: 92, fill: 'rgba(42,92,142,0.88)', stroke: '#9bd7ff', 'stroke-width': 3 }));
      text(CX, 1060, 'YOU', 28, '#fff', 'middle', 900);
      this.trueDot = el('circle', { cx: CX, cy: 956, r: 11, fill: '#fff', stroke: '#5ec6ff', 'stroke-width': 5 });
      svg.appendChild(this.trueDot);
      this.wrongDot = el('circle', { cx: 605, cy: 920, r: 11, fill: '#ff8a5c', stroke: '#fff', 'stroke-width': 3, opacity: 0 });
      svg.appendChild(this.wrongDot);
      this.errorLine = el('path', { d: 'M 470 950 Q 535 900 595 923', fill: 'none', stroke: '#ff8a5c',
        'stroke-width': 3, 'stroke-dasharray': '7 6', opacity: 0 });
      svg.appendChild(this.errorLine);
      this.result = text(CX, 1215, 'MEASURE TIME → CALCULATE POSITION', 25, '#cfe8ff', 'middle', 900);
    }

    update(t) {
      const { start, end, fade } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));
      const p = Math.max(0, t - start);
      const storm = Math.max(0, Math.min(1, (p - 2.0) / 1.0));
      const error = Math.max(0, Math.min(1, (p - 3.2) / 0.8));
      this.iono.setAttribute('fill', storm ? `rgba(255,105,84,${(0.13 + storm * 0.25).toFixed(2)})` : 'rgba(92,198,255,0.14)');
      this.iono.setAttribute('stroke', storm ? '#ff8a5c' : 'rgba(120,215,255,0.65)');
      this.ionoLabel.setAttribute('fill', storm ? '#ffae91' : '#8fdfff');
      this.stormLabel.textContent = storm > 0.55 ? 'STORM: SIGNALS DELAY, BEND, OR FLICKER' : 'CALM: SIGNALS STAY PREDICTABLE';
      this.clean.forEach((n) => n.setAttribute('stroke-opacity', String(0.9 * (1 - storm))));
      this.stormy.forEach((n, i) => { n.setAttribute('stroke-opacity', String(0.92 * storm)); n.setAttribute('stroke-dashoffset', String(-p * 34 * (i + 1))); });
      this.wrongDot.setAttribute('opacity', String(error));
      this.errorLine.setAttribute('opacity', String(error));
      this.result.textContent = error > 0.7 ? 'TINY DELAY → WRONG DISTANCE → WRONG LOCATION' : 'MEASURE TIME → CALCULATE POSITION';
      this.result.setAttribute('fill', error > 0.7 ? '#ffae91' : '#cfe8ff');
    }
  }
  global.SR.GpsDisruptionDiagram = GpsDisruptionDiagram;
})(window);
