/*
 * NERVE PATH DIAGRAM — side-view head/neck/torso with the hiccup machinery:
 * the diaphragm (a dome that "jerks"), the glottis (snaps shut right after),
 * and the phrenic nerve's long route from the neck (C3–C5) down to the
 * diaphragm. An optional morph swaps the body for a fish outline with gill
 * arches, the nerve shrinking to a short hop from the brainstem to the
 * gills — and back again. Built for config/hiccups.js (B2–B4, B6).
 *
 * Same overlay contract and look as rig/voice-paths.js: a near-opaque
 * rounded card in #ui, Arial Black labels, flat line art, deterministic
 * update(t). Every animated quantity is a closed-form function of t (jerk
 * envelope, glottis closure, draw-on, morph, travelling dots); paths are
 * sampled in JS so lengths are known analytically and the human and fish
 * nerve routes can be resampled to the same point count and lerped.
 *
 * CONTENT
 *   - human: head/neck/torso silhouette (facing right), spine with C3–C5
 *     highlighted, faint lung + heart, airway with a glottis marker,
 *     diaphragm dome
 *   - fish: body outline, eye, operculum, 4 gill arches, water dots
 *     flowing mouth -> gills -> out (visible only in fish mode)
 *   - nerve: glowing line + bright core; draw-on from nerveAt; impulse dot
 *     runs down it before every jerk; faint signal dots once drawn
 *   - jerks[]: diaphragm snaps down over 0.15 s then recovers; the body
 *     jolts a few px; the glottis closes ~35 ms later (Kahrilas & Shi
 *     1997) with a flash ring and an optional "HIC!" pop
 *   - morphs[]: {at, to: 0|1, dur} — 0 = human, 1 = fish
 *   - titles[]: {at, text, color?} — latest one wins, 0.3 s crossfade
 *
 * PLACEMENT: left-anchored card (left 4%, width 80% = x 43..907 at 1080
 * wide) so nothing sits under the Shorts right-side UI rail (~918+); with
 * top 12% it ends at ~y 1286, well above the caption band.
 *
 * opts:
 *   start, end, fade?(0.08)
 *   jerks?: [sec | {at, glottis?, hic?}]  diaphragm jerks; a bare number is
 *                            a full hiccup (jerk + glottis + HIC!), an object
 *                            can drop the glottis closure and/or the HIC!
 *   snaps?: [sec]            glottis-only closures (no jerk, no HIC!)
 *   jerkDepth?(44)           px the dome apex drops
 *   glottisDelay?(0.035)     s from jerk to glottis closed
 *   hicLabel?('HIC!')        popped near the mouth on each closure ('' = off)
 *   nerveAt?                 absolute second the nerve starts drawing
 *   drawDur?(1.2)
 *   morphs?: [{at, to, dur?(0.9)}]
 *   titles?: [{at, text, color?}]
 *   labels?(true)            anatomical labels (each fades with its mode)
 *   top?('12%'), left?('4%'), width?('80%')
 *   breathe?(0.025)          slow linear scale-up of the card across [start,end]
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  const lerp = (a, b, x) => a + (b - a) * x;

  const NERVE = '#ffe066';
  const DIA = '#ff6b6b';
  const GILL = '#ff8fa3';
  const WATER = '#6fd8ff';
  const LINE = '#cfe6f2';
  const N = 64; // nerve resample count (human and fish routes share it)
  const LABEL_FADE = 0.15; // labels/titles out (and back in) around a morph

  function sampleCubics(segs, perSeg) {
    const pts = [];
    segs.forEach(([p0, c1, c2, p1], si) => {
      for (let i = si === 0 ? 0 : 1; i <= perSeg; i++) {
        const u = i / perSeg, v = 1 - u;
        pts.push({
          x: v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0],
          y: v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1],
        });
      }
    });
    let L = 0;
    pts.forEach((p, i) => {
      if (i) L += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
      p.s = L;
    });
    return { pts, len: L };
  }
  function at(path, s) {
    const { pts } = path;
    let i = 1;
    while (i < pts.length - 1 && pts[i].s < s) i++;
    const a = pts[i - 1], b = pts[i];
    const f = b.s > a.s ? clamp01((s - a.s) / (b.s - a.s)) : 0;
    return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) };
  }
  // N points at equal arc length
  const resample = (path) => Array.from({ length: N }, (_, i) => at(path, path.len * i / (N - 1)));

  class NervePathDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.08, jerks: [], snaps: [], jerkDepth: 44, glottisDelay: 0.035, hicLabel: 'HIC!',
        drawDur: 1.2, morphs: [], titles: [], labels: true, breathe: 0.025,
        top: '12%', left: '4%', width: '79.3%',
      }, opts);
      const o = this.opts;
      // a jerk is a number (full hiccup: jerk + glottis + HIC!) or
      // { at, glottis?: false, hic?: false }
      this.jerks = o.jerks.map((j) => (typeof j === 'number' ? { at: j } : j)).sort((a, b) => a.at - b.at);
      this.closures = this.jerks.filter((j) => j.glottis !== false)
        .map((j) => ({ at: j.at + o.glottisDelay, hic: j.hic !== false }))
        .concat(o.snaps.map((at) => ({ at, hic: false })))
        .sort((a, b) => a.at - b.at);
      this.morphs = o.morphs.slice().sort((a, b) => a.at - b.at);

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: o.left, top: o.top, width: o.width,
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        // anchored on the RIGHT edge so the breathe grows leftward only
        transformOrigin: '100% 40%', willChange: 'transform, opacity',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
      });
      mountEl.appendChild(this.root);

      // drawing space is 900 x 1100; the viewBox crops it to the content's
      // x span (VX..VX+VW) so the art renders ~15% larger in the same card
      // width. The fish is drawn at FISH_K about FISH_C so it fits that span.
      const H = 1100, VX = 112, VW = 776;
      const svg = el('svg', { width: '100%', viewBox: `${VX} 0 ${VW} ${H}` });
      this.root.appendChild(svg);
      const defs = el('defs', {});
      const glow = el('filter', { id: 'np-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' });
      glow.appendChild(el('feGaussianBlur', { stdDeviation: 9 }));
      defs.appendChild(glow);
      svg.appendChild(defs);
      svg.appendChild(el('rect', {
        x: VX + 5, y: 5, width: VW - 10, height: H - 10, rx: 26,
        fill: 'rgba(6,10,18,0.95)', stroke: 'rgba(170,210,240,0.18)', 'stroke-width': 2,
      }));

      const text = (parent, x, y, value, size, fill, anchor) => {
        const n = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': size, 'font-weight': 900, fill, 'letter-spacing': 1,
        });
        n.textContent = value;
        parent.appendChild(n);
        return n;
      };
      this.titleEls = this.opts.titles.map((ti) => {
        const n = text(svg, VX + VW / 2, 80, ti.text, 36, ti.color || '#eaf4fb');
        n.setAttribute('opacity', '0');
        return n;
      });

      // ================= HUMAN =================
      this.human = el('g', {});
      svg.appendChild(this.human);
      this.human.appendChild(el('path', {
        d: 'M 300 1060 C 290 900 285 700 310 560 C 330 470 370 440 410 420 '
          + 'C 428 400 432 362 428 332 C 382 302 360 232 390 172 '
          + 'C 420 112 490 92 550 102 C 620 112 660 162 665 215 '
          + 'C 668 240 680 255 690 268 C 700 280 702 290 690 296 '
          + 'C 685 304 680 312 684 320 C 686 334 678 344 666 350 '
          + 'C 640 362 606 360 594 370 C 590 392 592 412 602 432 '
          + 'C 662 462 702 522 706 602 C 710 682 692 762 682 842 '
          + 'C 674 922 680 992 690 1060',
        fill: 'rgba(150,200,230,0.11)', stroke: LINE, 'stroke-width': 5,
        'stroke-linejoin': 'round', 'stroke-linecap': 'round',
      }));
      // lung + heart (context only, faint)
      this.human.appendChild(el('path', {
        d: 'M 486 480 C 546 452 640 484 660 560 C 674 630 664 690 646 716 '
          + 'C 560 700 470 720 404 752 C 388 660 408 528 486 480 Z',
        fill: 'rgba(120,170,220,0.10)', stroke: 'rgba(160,200,235,0.35)', 'stroke-width': 3,
      }));
      this.human.appendChild(el('ellipse', {
        cx: 604, cy: 662, rx: 52, ry: 40, transform: 'rotate(-28 604 662)',
        fill: 'rgba(255,107,107,0.14)', stroke: 'rgba(255,140,140,0.4)', 'stroke-width': 3,
      }));
      // airway: mouth -> throat -> windpipe
      this.human.appendChild(el('path', {
        d: 'M 668 322 C 630 322 600 330 590 352 C 578 390 576 430 566 476',
        fill: 'none', stroke: 'rgba(160,200,235,0.45)', 'stroke-width': 14, 'stroke-linecap': 'round',
      }));
      // spine: 7 cervical then thoracic/lumbar along one curve
      this.spine = sampleCubics([
        [[476, 336], [470, 400], [404, 476], [374, 620]],
        [[374, 620], [352, 760], [352, 900], [362, 1046]],
      ], 40);
      this.cervical = [];
      const cervLen = 150;
      const addVert = (s, w, h, i) => {
        const p = at(this.spine, s), q = at(this.spine, Math.min(this.spine.len, s + 2));
        const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI - 90;
        const r = el('rect', {
          x: (p.x - w / 2).toFixed(1), y: (p.y - h / 2).toFixed(1), width: w, height: h, rx: 5,
          transform: `rotate(${ang.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`,
          fill: 'rgba(220,230,240,0.22)', stroke: 'rgba(220,230,240,0.55)', 'stroke-width': 2,
        });
        this.human.appendChild(r);
        return { r, p };
      };
      for (let i = 0; i < 7; i++) this.cervical.push(addVert(8 + i * (cervLen - 8) / 6, 30, 16, i));
      for (let s = cervLen + 30; s < this.spine.len - 10; s += 36) addVert(s, 40, 24);
      // C3–C5 highlight (indices 2..4) + the nerve origin
      this.c35 = this.cervical.slice(2, 5);
      this.origin = this.c35[1].p;

      // diaphragm dome (redrawn each frame)
      this.diaGlow = el('path', { fill: 'none', stroke: DIA, 'stroke-width': 26, opacity: 0, filter: 'url(#np-glow)', 'stroke-linecap': 'round' });
      this.dia = el('path', { fill: 'none', stroke: DIA, 'stroke-width': 11, 'stroke-linecap': 'round' });
      this.human.appendChild(this.diaGlow);
      this.human.appendChild(this.dia);

      // glottis: two folds across the airway at the throat
      this.gl = { x: 586, y: 392 };
      this.glFlash = el('circle', { cx: this.gl.x, cy: this.gl.y, r: 20, fill: 'none', stroke: '#ffffff', 'stroke-width': 5, opacity: 0 });
      this.human.appendChild(this.glFlash);
      this.foldA = el('line', { stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round' });
      this.foldB = el('line', { stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round' });
      this.human.appendChild(this.foldA);
      this.human.appendChild(this.foldB);

      this.humanLabels = el('g', {});
      this.human.appendChild(this.humanLabels);
      if (o.labels) {
        text(this.humanLabels, 404, this.origin.y + 13, 'C3–C5', 40, NERVE, 'end');
        text(this.humanLabels, 548, 934, 'DIAPHRAGM', 44, DIA);
        this.glLabel = text(this.humanLabels, 772, 422, 'GLOTTIS', 34, '#eaf4fb');
        this.humanLabels.appendChild(el('line', { x1: 672, y1: 410, x2: 606, y2: 394, stroke: 'rgba(234,244,251,0.6)', 'stroke-width': 3 }));
      }
      this.nerveLabel = o.labels ? text(svg, 792, 540, 'PHRENIC', 34, NERVE) : null;
      this.nerveLabel2 = o.labels ? text(svg, 792, 580, 'NERVE', 34, NERVE) : null;
      this.hicX = 776;
      this.hic = text(svg, this.hicX, 270, o.hicLabel || '', 64, '#ffffff');
      this.hic.setAttribute('opacity', '0');
      this.hic.setAttribute('stroke', '#000');
      this.hic.setAttribute('stroke-width', '3');

      // ================= FISH =================
      const FISH_K = 0.85, FISH_C = [445, 560];
      const fishPt = (x, y) => ({ x: FISH_C[0] + (x - FISH_C[0]) * FISH_K, y: FISH_C[1] + (y - FISH_C[1]) * FISH_K });
      this.fish = el('g', { opacity: 0,
        transform: `translate(${FISH_C[0]} ${FISH_C[1]}) scale(${FISH_K}) translate(${-FISH_C[0]} ${-FISH_C[1]})` });
      svg.appendChild(this.fish);
      this.fish.appendChild(el('path', {
        d: 'M 838 560 C 828 492 770 446 670 438 C 530 428 390 452 270 500 '
          + 'C 210 524 168 536 128 520 L 52 430 L 84 560 L 52 690 L 128 600 '
          + 'C 168 584 210 596 270 620 C 390 668 530 692 670 682 '
          + 'C 770 674 828 628 838 560 Z',
        fill: 'rgba(150,200,230,0.11)', stroke: LINE, 'stroke-width': 5, 'stroke-linejoin': 'round',
      }));
      // dorsal + pectoral fins
      this.fish.appendChild(el('path', { d: 'M 420 448 C 450 380 520 360 560 372 C 540 400 530 420 528 436', fill: 'rgba(150,200,230,0.08)', stroke: LINE, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      this.fish.appendChild(el('path', { d: 'M 560 610 C 520 650 470 690 440 700 C 470 660 500 630 520 604', fill: 'rgba(150,200,230,0.08)', stroke: LINE, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      // eye, mouth
      this.fish.appendChild(el('circle', { cx: 762, cy: 520, r: 15, fill: '#eaf4fb' }));
      this.fish.appendChild(el('circle', { cx: 766, cy: 520, r: 7, fill: '#06101a' }));
      this.fish.appendChild(el('path', { d: 'M 836 570 C 818 580 800 582 786 578', fill: 'none', stroke: LINE, 'stroke-width': 4, 'stroke-linecap': 'round' }));
      // gill arches (under the cover), then the operculum edge
      for (let i = 0; i < 4; i++) {
        const x = 700 - i * 20;
        this.fish.appendChild(el('path', {
          d: `M ${x} ${488 + i * 4} C ${x - 26} ${530} ${x - 26} ${592} ${x} ${636 - i * 4}`,
          fill: 'none', stroke: GILL, 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.9,
        }));
      }
      this.fish.appendChild(el('path', { d: 'M 640 458 C 600 520 602 604 644 664', fill: 'none', stroke: LINE, 'stroke-width': 5, 'stroke-linecap': 'round' }));
      // water flow mouth -> gills -> out the cover
      this.water = sampleCubics([[[830, 568], [760, 572], [700, 560], [660, 570]], [[660, 570], [620, 580], [600, 600], [560, 612]]], 30);
      this.waterDots = [0, 1, 2, 3, 4].map(() => {
        const c = el('circle', { r: 8, fill: WATER, opacity: 0 });
        this.fish.appendChild(c);
        return c;
      });
      // brainstem in drawing space (the nerve is drawn outside the fish group)
      this.brainstem = fishPt(716, 478);
      this.fishLabels = el('g', {});
      this.fish.appendChild(this.fishLabels);
      if (o.labels) {
        // sizes are pre-FISH_K (54 -> ~46 on screen, 40 -> 34)
        text(this.fishLabels, 640, 800, 'GILLS', 54, GILL);
        text(this.fishLabels, 740, 404, 'BRAINSTEM', 40, NERVE);
        this.fishLabels.appendChild(el('line', { x1: 650, y1: 752, x2: 670, y2: 640, stroke: 'rgba(255,143,163,0.7)', 'stroke-width': 3 }));
      }

      // ================= NERVE (shared, morphs) =================
      this.dome = (d) => {
        // dome apex drops by d and flattens slightly
        return `M 362 792 C ${404} ${682 + d * 1.15} ${640} ${652 + d * 1.15} ${692} 762`;
      };
      this.humanNerve = resample(sampleCubics([
        [[this.origin.x, this.origin.y], [512, 402], [536, 446], [538, 506]],
        [[538, 506], [540, 580], [528, 640], [524, 694]],
      ], 40));
      const fp = (x, y) => { const q = fishPt(x, y); return [q.x, q.y]; };
      this.fishNerve = resample(sampleCubics([
        [fp(716, 478), fp(708, 500), fp(694, 528), fp(684, 560)],
      ], 40));
      this.nerveGroup = el('g', {});
      svg.appendChild(this.nerveGroup);
      this.nerveGlow = el('path', { fill: 'none', stroke: NERVE, 'stroke-width': 26, opacity: 0.55, filter: 'url(#np-glow)', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      this.nerveLine = el('path', { fill: 'none', stroke: NERVE, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      this.nerveCore = el('path', { fill: 'none', stroke: '#fffbe6', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      this.originGlow = el('circle', { r: 30, fill: NERVE, opacity: 0, filter: 'url(#np-glow)' });
      this.nerveHead = el('circle', { r: 12, fill: '#fffbe6', opacity: 0 });
      this.impulse = el('circle', { r: 15, fill: '#ffffff', opacity: 0, filter: 'url(#np-glow)' });
      this.impulseCore = el('circle', { r: 8, fill: '#ffffff', opacity: 0 });
      this.sigDots = [0, 1, 2].map(() => el('circle', { r: 6, fill: '#fffbe6', opacity: 0 }));
      [this.nerveGlow, this.nerveLine, this.nerveCore, this.originGlow, this.nerveHead,
        this.impulse, this.impulseCore].concat(this.sigDots).forEach((n) => this.nerveGroup.appendChild(n));

      this.ready = Promise.resolve();
      this.update(o.start || 0);
    }

    // Each morph runs in three phases inside its own [at, at + dur] window:
    // outgoing labels + title fade out (LABEL_FADE), shapes morph with no
    // labels, incoming labels + title fade in (LABEL_FADE).
    morphAt(t) {
      let m = 0;
      for (const ev of this.morphs) {
        if (t < ev.at) break;
        const dur = ev.dur || 0.9, fd = Math.min(LABEL_FADE, dur / 3);
        m = lerp(m, ev.to, smooth((t - ev.at - fd) / Math.max(0.001, dur - 2 * fd)));
      }
      return m;
    }

    // 1 = labels/titles fully shown, 0 = hidden (mid-morph)
    labelGate(t) {
      let g = 1;
      for (const ev of this.morphs) {
        const dur = ev.dur || 0.9, fd = Math.min(LABEL_FADE, dur / 3);
        const s = t - ev.at;
        if (s < 0 || s > dur) continue;
        g = Math.min(g, s < fd ? 1 - s / fd : s < dur - fd ? 0 : (s - (dur - fd)) / fd);
      }
      return clamp01(g);
    }

    update(t) {
      const o = this.opts;
      const { start, end, fade } = o;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));
      const breathe = 1 + o.breathe * clamp01((t - start) / Math.max(0.001, end - start));
      this.root.style.transform = `scale(${breathe.toFixed(5)})`;

      // ---- morph + label gate ----
      const m = this.morphAt(t);
      const gate = this.labelGate(t);
      this.human.setAttribute('opacity', (1 - m).toFixed(3));
      this.fish.setAttribute('opacity', m.toFixed(3));
      const humanLab = m < 0.5 ? gate : 0;
      this.humanLabels.setAttribute('opacity', humanLab.toFixed(3));
      this.fishLabels.setAttribute('opacity', (m >= 0.5 ? gate : 0).toFixed(3));

      // ---- titles: sequential, never overlapping — on a change at `a` the
      // old one fades out over [a, a+LABEL_FADE], the new one fades in over
      // the next LABEL_FADE; everything is also held under the morph gate ----
      let cur = -1;
      o.titles.forEach((ti, i) => { if (t >= ti.at) cur = i; });
      this.titleEls.forEach((n, i) => {
        let a = 0;
        if (i === cur) a = cur === 0 ? 1 : clamp01((t - o.titles[i].at - LABEL_FADE) / LABEL_FADE);
        else if (i === cur - 1) a = 1 - clamp01((t - o.titles[cur].at) / LABEL_FADE);
        n.setAttribute('opacity', (a * gate).toFixed(3));
      });

      // ---- jerk envelope (latest jerk dominates; they never overlap) ----
      let d = 0, gClose = 0, sinceG = Infinity, sinceH = Infinity;
      for (const j of this.jerks) {
        const s = t - j.at;
        if (s < 0) continue;
        const down = s < 0.15 ? 1 - (1 - s / 0.15) * (1 - s / 0.15) : 1 - smooth((s - 0.15) / 0.45);
        d = Math.max(d, o.jerkDepth * down);
      }
      // glottis closures: every jerk with glottis !== false (glottisDelay
      // after it) plus every glottis-only snap
      for (const g0 of this.closures) {
        const sg = t - g0.at;
        if (sg < 0) continue;
        sinceG = Math.min(sinceG, sg);
        if (g0.hic) sinceH = Math.min(sinceH, sg);
        const g = sg < 0.04 ? sg / 0.04 : sg < 0.4 ? 1 : 1 - smooth((sg - 0.4) / 0.2);
        gClose = Math.max(gClose, g);
      }
      const idle = 6 * Math.sin(t * 1.7);
      const dd = d + (d > 0 ? 0 : idle);
      this.dia.setAttribute('d', this.dome(dd));
      this.diaGlow.setAttribute('d', this.dome(dd));
      this.diaGlow.setAttribute('opacity', (0.9 * d / o.jerkDepth).toFixed(3));
      this.human.setAttribute('transform', `translate(0 ${(d * 0.12).toFixed(2)})`);

      // glottis folds: open = V with a gap, closed = meeting across the airway
      const gx = this.gl.x, gy = this.gl.y;
      const gap = lerp(12, 0, gClose);
      this.foldA.setAttribute('x1', gx - 20); this.foldA.setAttribute('y1', gy - 6);
      this.foldA.setAttribute('x2', (gx - gap).toFixed(1)); this.foldA.setAttribute('y2', gy + 4);
      this.foldB.setAttribute('x1', gx + 20); this.foldB.setAttribute('y1', gy - 6);
      this.foldB.setAttribute('x2', (gx + gap).toFixed(1)); this.foldB.setAttribute('y2', gy + 4);
      const flash = sinceG < 0.35 ? sinceG / 0.35 : -1;
      const sg = sinceH;
      this.glFlash.setAttribute('r', flash >= 0 ? (18 + 50 * flash).toFixed(1) : '18');
      this.glFlash.setAttribute('opacity', flash >= 0 ? (0.9 * (1 - flash)).toFixed(3) : '0');
      if (o.hicLabel) {
        const hp = sg >= 0 && sg < 0.6 ? sg : -1;
        const pop = hp >= 0 ? (hp < 0.08 ? 0.6 + 0.6 * hp / 0.08 : 1.2 - 0.2 * clamp01((hp - 0.08) / 0.12)) : 1;
        this.hic.setAttribute('opacity', hp >= 0 ? (clamp01((0.6 - hp) / 0.2) * (1 - m)).toFixed(3) : '0');
        this.hic.setAttribute('transform', `translate(${this.hicX} 270) scale(${pop.toFixed(3)}) translate(${-this.hicX} -270)`);
      }

      // ---- nerve: morphing route, draw-on, impulses ----
      const pts = this.humanNerve.map((p, i) => {
        const f = this.fishNerve[i];
        // the last third rides the diaphragm's jerk in human mode
        const ride = (1 - m) * smooth((i / (N - 1) - 0.66) / 0.34) * dd * 1.0;
        return { x: lerp(p.x, f.x, m), y: lerp(p.y, f.y, m) + ride };
      });
      const dp = o.nerveAt != null ? smooth((t - o.nerveAt) / o.drawDur) : 0;
      const k = dp * (N - 1);
      const kk = Math.floor(k);
      const drawn = pts.slice(0, kk + 1);
      if (kk < N - 1 && dp > 0) {
        const a = pts[kk], b = pts[kk + 1], f = k - kk;
        drawn.push({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) });
      }
      const dstr = dp > 0 ? drawn.map((p, i) => (i ? 'L' : 'M') + `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') : 'M 0 0';
      [this.nerveGlow, this.nerveLine, this.nerveCore].forEach((n) => n.setAttribute('d', dstr));
      this.nerveGroup.setAttribute('opacity', dp > 0 ? '1' : '0');
      const head = drawn[drawn.length - 1] || pts[0];
      this.nerveHead.setAttribute('cx', head.x.toFixed(1));
      this.nerveHead.setAttribute('cy', head.y.toFixed(1));
      this.nerveHead.setAttribute('opacity', dp > 0 && dp < 1 ? '1' : '0');
      // origin pulse (C3–C5 / brainstem)
      const o0 = pts[0];
      this.originGlow.setAttribute('cx', o0.x.toFixed(1));
      this.originGlow.setAttribute('cy', o0.y.toFixed(1));
      this.originGlow.setAttribute('opacity', (dp > 0 ? 0.35 + 0.25 * Math.sin(t * 6) : 0).toFixed(3));
      const c35on = dp > 0 ? 1 : 0;
      this.c35.forEach(({ r }) => {
        r.setAttribute('fill', c35on ? 'rgba(255,224,102,0.55)' : 'rgba(220,230,240,0.22)');
        r.setAttribute('stroke', c35on ? NERVE : 'rgba(220,230,240,0.55)');
      });
      const labA = smooth((dp - 0.6) / 0.4) * humanLab;
      if (this.nerveLabel) {
        this.nerveLabel.setAttribute('opacity', labA.toFixed(3));
        this.nerveLabel2.setAttribute('opacity', labA.toFixed(3));
      }

      // impulse: travels origin -> end over 0.28 s, arriving on each jerk
      let imp = -1;
      for (const j of this.jerks) {
        const u = (t - (j.at - 0.28)) / 0.28;
        if (u >= 0 && u <= 1) imp = u;
      }
      const impOn = imp >= 0 && dp >= 1;
      if (impOn) {
        const idx = imp * (N - 1), i0 = Math.floor(idx), i1 = Math.min(N - 1, i0 + 1);
        const x = lerp(pts[i0].x, pts[i1].x, idx - i0), y = lerp(pts[i0].y, pts[i1].y, idx - i0);
        [this.impulse, this.impulseCore].forEach((c) => { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
      }
      this.impulse.setAttribute('opacity', impOn ? '1' : '0');
      this.impulseCore.setAttribute('opacity', impOn ? '1' : '0');
      // faint signal dots once fully drawn
      this.sigDots.forEach((c, i) => {
        const x = t * 0.7 + i / this.sigDots.length;
        const cyc = x - Math.floor(x);
        const idx = cyc * (N - 1), i0 = Math.floor(idx), i1 = Math.min(N - 1, i0 + 1);
        c.setAttribute('cx', lerp(pts[i0].x, pts[i1].x, idx - i0).toFixed(1));
        c.setAttribute('cy', lerp(pts[i0].y, pts[i1].y, idx - i0).toFixed(1));
        c.setAttribute('opacity', dp >= 1 && !impOn ? (0.8 * Math.sin(Math.PI * cyc)).toFixed(3) : '0');
      });

      // ---- fish water flow ----
      this.waterDots.forEach((c, i) => {
        const x = t * 0.8 + i / this.waterDots.length;
        const cyc = x - Math.floor(x);
        const p = at(this.water, cyc * this.water.len);
        c.setAttribute('cx', p.x.toFixed(1));
        c.setAttribute('cy', p.y.toFixed(1));
        c.setAttribute('opacity', (0.85 * Math.sin(Math.PI * cyc)).toFixed(3));
      });
    }
  }

  global.SR.NervePathDiagram = NervePathDiagram;
})(window);
