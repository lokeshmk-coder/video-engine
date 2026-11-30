/*
 * Two-column animal grid (Leftovers #3, data beat): "MAKE THEIR OWN"
 * (dog, cat, goat — ✓) vs "CAN'T" (human, monkey, guinea pig — accent ✕).
 * Each silhouette + mark pops in on its spoken word. Silhouettes are simple
 * shapes built around each animal's most recognisable features (dog: snout
 * + floppy ear + wagging tail; cat: pointed ears + curled tail; goat: horns
 * + beard; human: upright figure; monkey: long curled tail + round ears;
 * guinea pig: tail-less loaf body), each NAMED (series font, ~30 px on
 * screen = 25 px x the 1.2 cell scale) the moment its ✓/✕ pops.
 * The animal lists are exactly the scripted ones — nothing added.
 *
 * overlay: { type: 'animalGrid', series, start, end, fadeIn, fadeOut,
 *            left: [{ id, at }], right: [{ id, at }], rightHeaderAt,
 *            push: [1, 1.06] }
 * Layout keeps everything below mid-height left of x = 883.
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
  const FILL = '#ece4d6';

  // silhouettes drawn in a local box ~240 x 170, feet at y = 70, centred on x = 0
  const DRAW = {
    dog(g) {
      mk('ellipse', { cx: 0, cy: 0, rx: 78, ry: 30, fill: FILL }, g);
      mk('path', { d: 'M -60 -14 L -84 -50 L -66 -58 L -44 -18 Z', fill: FILL }, g);               // neck
      mk('ellipse', { cx: -92, cy: -58, rx: 30, ry: 24, fill: FILL }, g);                         // head
      mk('rect', { x: -146, y: -62, width: 46, height: 24, rx: 10, fill: FILL }, g);              // muzzle
      mk('circle', { cx: -144, cy: -56, r: 7, fill: '#0B0F14' }, g);                              // nose
      mk('circle', { cx: -104, cy: -66, r: 4.5, fill: '#0B0F14' }, g);                            // eye
      mk('path', { d: 'M -86 -80 Q -64 -82 -66 -56 Q -68 -34 -80 -40 Q -82 -60 -86 -80 Z', fill: '#bfb19b' }, g); // drooping ear
      mk('path', { d: 'M 72 -12 Q 100 -40 106 -72', stroke: FILL, 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round' }, g);
      [-52, -30, 38, 60].forEach((x) => mk('rect', { x: x - 8, y: 14, width: 16, height: 56, rx: 6, fill: FILL }, g));
    },
    cat(g) {
      mk('ellipse', { cx: 6, cy: 6, rx: 70, ry: 28, fill: FILL }, g);
      mk('circle', { cx: -72, cy: -26, r: 26, fill: FILL }, g);
      mk('path', { d: 'M -94 -38 L -92 -72 L -74 -48 Z', fill: FILL }, g);
      mk('path', { d: 'M -70 -50 L -52 -76 L -50 -40 Z', fill: FILL }, g);
      mk('path', { d: 'M 72 0 Q 112 -10 104 -54 Q 98 -76 82 -66', stroke: FILL, 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round' }, g);
      [-40, -22, 40, 58].forEach((x) => mk('rect', { x: x - 7, y: 22, width: 14, height: 48, rx: 6, fill: FILL }, g));
    },
    goat(g) {
      mk('ellipse', { cx: 0, cy: -6, rx: 72, ry: 32, fill: FILL }, g);
      mk('path', { d: 'M -58 -26 L -80 -70 L -60 -76 L -42 -34 Z', fill: FILL }, g);              // neck
      mk('ellipse', { cx: -96, cy: -66, rx: 34, ry: 16, fill: FILL, transform: 'rotate(28 -96 -66)' }, g); // long head, nose down-left
      mk('path', { d: 'M -84 -82 Q -64 -128 -26 -118', stroke: '#cfc4b2', 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round' }, g); // horn
      mk('path', { d: 'M -76 -80 Q -52 -112 -20 -100', stroke: '#cfc4b2', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, g);  // 2nd horn
      mk('ellipse', { cx: -66, cy: -72, rx: 16, ry: 6, fill: FILL, transform: 'rotate(-20 -66 -72)' }, g);  // ear, sideways
      mk('path', { d: 'M -120 -48 L -116 -14 L -104 -44 Z', fill: FILL }, g);                    // beard
      mk('circle', { cx: -98, cy: -74, r: 4.5, fill: '#0B0F14' }, g);                             // eye
      mk('path', { d: 'M 66 -30 L 82 -52 L 82 -24 Z', fill: FILL }, g);                          // short upright tail
      [-48, -30, 34, 52].forEach((x) => mk('rect', { x: x - 6, y: 18, width: 12, height: 52, rx: 5, fill: FILL }, g));
    },
    human(g) {
      mk('circle', { cx: 0, cy: -108, r: 24, fill: FILL }, g);
      mk('rect', { x: -28, y: -80, width: 56, height: 82, rx: 20, fill: FILL }, g);
      mk('rect', { x: -44, y: -74, width: 14, height: 70, rx: 7, fill: FILL }, g);
      mk('rect', { x: 30, y: -74, width: 14, height: 70, rx: 7, fill: FILL }, g);
      mk('rect', { x: -24, y: -2, width: 20, height: 72, rx: 8, fill: FILL }, g);
      mk('rect', { x: 4, y: -2, width: 20, height: 72, rx: 8, fill: FILL }, g);
    },
    monkey(g) {
      mk('ellipse', { cx: 0, cy: -10, rx: 40, ry: 52, fill: FILL }, g);
      mk('circle', { cx: 0, cy: -80, r: 30, fill: FILL }, g);
      mk('circle', { cx: -32, cy: -84, r: 12, fill: FILL }, g);
      mk('circle', { cx: 32, cy: -84, r: 12, fill: FILL }, g);
      mk('ellipse', { cx: 0, cy: -72, rx: 18, ry: 14, fill: '#cfc4b2' }, g);                     // face
      mk('path', { d: 'M 34 20 Q 96 30 92 -30 Q 88 -66 62 -56', stroke: FILL, 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round' }, g); // curled tail
      mk('rect', { x: -40, y: 22, width: 20, height: 48, rx: 8, fill: FILL }, g);
      mk('rect', { x: 20, y: 22, width: 20, height: 48, rx: 8, fill: FILL }, g);
      mk('path', { d: 'M -38 -30 Q -70 0 -52 40', stroke: FILL, 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round' }, g);
    },
    guineapig(g) {
      mk('ellipse', { cx: 0, cy: 20, rx: 84, ry: 46, fill: FILL }, g);
      mk('ellipse', { cx: -72, cy: 22, rx: 30, ry: 28, fill: FILL }, g);
      mk('ellipse', { cx: -62, cy: -10, rx: 12, ry: 8, fill: '#cfc4b2' }, g);                     // ear
      mk('circle', { cx: -86, cy: 14, r: 4, fill: '#0B0F14' }, g);
      [-56, -20, 30, 58].forEach((x) => mk('rect', { x: x - 8, y: 56, width: 16, height: 14, rx: 6, fill: FILL }, g));
    },
  };
  const NAMES = { dog: 'DOG', cat: 'CAT', goat: 'GOAT', human: 'HUMAN', monkey: 'MONKEY', guineapig: 'GUINEA PIG' };

  class AnimalGrid {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: '520px 820px' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);

      const COLX = [290, 720], ROWY = [510, 800, 1090];   // right ✕ edge <= ~870 at full push (rail 883)
      const head = (txt, x, color) => { const e = mk('text', { x, y: 340, fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 42, 'text-anchor': 'middle', 'letter-spacing': 1 }, svg); e.textContent = txt; return e; };
      this.headL = head('MAKE THEIR OWN', COLX[0], P.white);
      this.headR = head("CAN'T", COLX[1], P.accent);
      mk('line', { x1: 505, y1: 300, x2: 505, y2: 1210, stroke: 'rgba(138,148,163,0.35)', 'stroke-width': 3 }, svg);

      this.cells = [];
      const add = (list, col, mark) => list.forEach((it, r) => {
        const cx = COLX[col], cy = ROWY[r];
        const g = mk('g', { opacity: 0 }, svg);
        const inner = mk('g', {}, g);
        DRAW[it.id](inner);
        // name label: series font, pops in WITH the ✓/✕ (not the silhouette) so each
        // animal is named the moment it is marked — guinea pig/goat read reliably
        const name = mk('text', { x: 0, y: 102, fill: '#d6dbe3', 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': 25, 'text-anchor': 'middle', 'letter-spacing': 1, opacity: 0 }, g);
        name.textContent = NAMES[it.id];
        const m = mk('g', {}, g);
        if (mark === 'check') {
          mk('circle', { cx: 0, cy: 0, r: 30, fill: '#2f7a46' }, m);
          mk('path', { d: 'M -14 0 L -4 11 L 15 -12', stroke: '#ffffff', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, m);
        } else {
          mk('circle', { cx: 0, cy: 0, r: 30, fill: P.accent }, m);
          mk('path', { d: 'M -11 -11 L 11 11 M 11 -11 L -11 11', stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round' }, m);
        }
        this.cells.push({ g, m, name, cx, cy, at: it.at, mx: 88, my: -78 });
      });
      add(o.left || [], 0, 'check');
      add(o.right || [], 1, 'cross');
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const p = clamp01((t - o.start) / (o.end - o.start));
      const push = o.push || [1, 1.06];
      const dx = 18 - 36 * p;
      this.root.style.transform = `translate(${dx.toFixed(2)}px, 0) scale(${(push[0] + (push[1] - push[0]) * p).toFixed(5)})`;
      this.headR.setAttribute('opacity', clamp01((t - o.rightHeaderAt) / 0.25).toFixed(3));
      for (const c of this.cells) {
        const k = backOut((t - c.at) / 0.35);
        c.g.setAttribute('opacity', clamp01((t - c.at) / 0.15).toFixed(3));
        c.g.setAttribute('transform', `translate(${c.cx} ${c.cy}) scale(${(1.2 * (0.7 + 0.3 * Math.max(0, k))).toFixed(4)})`);   // 1.2x for phone size
        const mk2 = backOut((t - c.at - 0.12) / 0.3);
        c.m.setAttribute('transform', `translate(${c.mx} ${c.my}) scale(${Math.max(0.001, mk2).toFixed(4)})`);
        c.name.setAttribute('opacity', clamp01((t - c.at - 0.12) / 0.2).toFixed(3));
      }
    }
  }

  SR.AnimalGrid = AnimalGrid;
})(window);
