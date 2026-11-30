/*
 * VOICE PATHS DIAGRAM — side-view head with the two routes your own voice
 * takes to your inner ear. Built for config/own-voice.js's mechanism beats
 * (B2-B4); generic enough for any "air vs bone conduction" beat.
 *
 * Same overlay contract and look as the other diagram panels
 * (rig/finger-cutaway-diagram.js): a near-opaque rounded card in #ui,
 * Arial Black labels, flat line art, deterministic update(t) — every
 * animated quantity is a closed-form function of t (draw-on progress,
 * travelling dots, wave phase), no timers, no getTotalLength() (paths are
 * sampled in JS so their lengths are known analytically).
 *
 * CONTENT
 *   - head silhouette (profile, facing right), outer ear, inner-ear spiral
 *   - mouth ripples: small arcs leaving the mouth, always on (motion)
 *   - AIR path (cool blue): mouth -> out in front -> over the head ->
 *     down the back to the ear. Dashed, drawn on from airAt, then dots
 *     travel along it.
 *   - BONE path (warm orange): mouth -> through the jaw/skull -> inner ear.
 *     A vibrating sine "wire", drawn on from boneAt.
 *   - bassAt: the bone wave goes bigger + slower and a "+ EXTRA BASS" tag
 *     pops in.
 *   - boneFadeAt: the bone path fades to a ghost and the title swaps to
 *     titleB (e.g. "RECORDING = AIR ONLY").
 *   - the inner ear glows briefly as each path arrives.
 *
 * PLACEMENT: left-anchored card (left 4%, width 80% = x 43..907 at 1080
 * wide) so nothing sits under the Shorts right-side UI rail (~918+), and
 * it ends well above the caption band.
 *
 * opts:
 *   start, end, fade?(0.08 — reads as a cut, like the footage panels)
 *   airAt, boneAt        absolute seconds each path starts drawing
 *   drawDur?(0.9)        seconds for a path to draw on
 *   bassAt?              absolute second the bass emphasis starts
 *   boneFadeAt?          absolute second the bone path starts fading
 *   boneFadeDur?(0.6)
 *   title?('HOW YOU HEAR YOURSELF'), titleB?('RECORDING = AIR ONLY')
 *   top?('15%'), left?('4%'), width?('80%')
 *   breathe?(0.025)      slow linear scale-up of the card across [start,end]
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

  const AIR = '#6fd8ff';
  const BONE = '#F2994A';
  const LINE = '#cfe6f2';

  // sample a chain of cubic beziers [[p0,c1,c2,p1], ...] into points with
  // cumulative arc length
  function sampleCubics(segs, perSeg) {
    const pts = [];
    segs.forEach(([p0, c1, c2, p1], si) => {
      for (let i = si === 0 ? 0 : 1; i <= perSeg; i++) {
        const u = i / perSeg, v = 1 - u;
        const x = v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0];
        const y = v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1];
        pts.push({ x, y });
      }
    });
    let L = 0;
    pts.forEach((p, i) => {
      if (i) L += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
      p.s = L;
    });
    return { pts, len: L };
  }
  // point + unit normal at arc length s
  function at(path, s) {
    const { pts } = path;
    let i = 1;
    while (i < pts.length - 1 && pts[i].s < s) i++;
    const a = pts[i - 1], b = pts[i];
    const f = b.s > a.s ? clamp01((s - a.s) / (b.s - a.s)) : 0;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), nx: -dy / d, ny: dx / d };
  }

  class VoicePathsDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.08, drawDur: 0.9, boneFadeDur: 0.6, breathe: 0.025,
        title: 'HOW YOU HEAR YOURSELF', titleB: 'RECORDING = AIR ONLY',
        top: '15%', left: '4%', width: '80%',
      }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: o.left, top: o.top, width: o.width,
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        // scale anchored on the RIGHT edge so the breathe grows leftward only
        // and the card never creeps toward the right-side UI rail
        transformOrigin: '100% 40%', willChange: 'transform, opacity',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = 1100;
      const svg = el('svg', { width: '100%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);
      svg.appendChild(el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(6,10,18,0.95)', stroke: 'rgba(170,210,240,0.18)', 'stroke-width': 2,
      }));

      const text = (x, y, value, size, fill, anchor) => {
        const n = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': size, 'font-weight': 900, fill, 'letter-spacing': 1,
        });
        n.textContent = value;
        svg.appendChild(n);
        return n;
      };
      this.titleA = text(W / 2, 78, o.title, 40, '#eaf4fb');
      this.titleBEl = text(W / 2, 78, o.titleB, 40, AIR);
      this.titleBEl.setAttribute('opacity', '0');

      // ---- head silhouette (profile, facing right) ----
      svg.appendChild(el('path', {
        d: 'M 330 1030 C 320 930 300 860 262 800 C 200 700 190 560 220 450 '
          + 'C 250 330 340 250 470 238 C 590 228 690 290 712 410 '
          + 'C 718 450 712 470 722 500 C 740 540 770 560 762 580 '
          + 'C 755 596 728 596 720 604 C 732 616 730 630 716 640 '
          + 'C 728 650 728 666 714 676 C 722 700 718 730 700 752 '
          + 'C 680 780 640 792 606 800 C 596 860 600 940 610 1030',
        fill: 'rgba(150,200,230,0.13)', stroke: LINE, 'stroke-width': 5,
        'stroke-linejoin': 'round', 'stroke-linecap': 'round',
      }));
      // outer ear
      svg.appendChild(el('path', {
        d: 'M 352 520 C 322 506 300 530 304 566 C 308 606 330 628 358 622',
        fill: 'none', stroke: LINE, 'stroke-width': 5, 'stroke-linecap': 'round',
      }));
      // inner ear: glow disc + spiral
      this.earX = 382; this.earY = 568;
      this.earGlow = el('circle', { cx: this.earX, cy: this.earY, r: 44, fill: '#ffffff', opacity: 0 });
      svg.appendChild(this.earGlow);
      let sp = '';
      for (let i = 0; i <= 60; i++) {
        const a = i / 60 * Math.PI * 4.2, r = 4 + i * 0.36;
        sp += (i ? 'L' : 'M') + `${(this.earX + Math.cos(a) * r).toFixed(1)} ${(this.earY + Math.sin(a) * r).toFixed(1)} `;
      }
      svg.appendChild(el('path', { d: sp, fill: 'none', stroke: '#ffe9b0', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      text(this.earX + 6, this.earY + 92, 'INNER EAR', 24, 'rgba(234,244,251,0.7)');

      // ---- mouth ripples ----
      this.mouth = { x: 732, y: 652 };
      this.ripples = [0, 1, 2].map(() => {
        const p = el('path', { fill: 'none', stroke: '#eaf4fb', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0 });
        svg.appendChild(p);
        return p;
      });

      // ---- paths (sampled) ----
      this.air = sampleCubics([
        [[742, 640], [850, 620], [890, 330], [700, 190]],
        [[700, 190], [520, 60], [230, 120], [170, 330]],
        [[170, 330], [130, 470], [230, 560], [312, 566]],
      ], 40);
      this.bone = sampleCubics([
        [[700, 662], [610, 700], [520, 690], [470, 640]],
        [[470, 640], [440, 610], [420, 580], [this.earX + 22, this.earY + 4]],
      ], 40);

      this.airLine = el('path', {
        fill: 'none', stroke: AIR, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-dasharray': '18 14',
      });
      svg.appendChild(this.airLine);
      this.airHead = el('circle', { r: 11, fill: AIR, opacity: 0 });
      svg.appendChild(this.airHead);
      this.airDots = [0, 1, 2, 3].map(() => {
        const c = el('circle', { r: 9, fill: '#e6f9ff', opacity: 0 });
        svg.appendChild(c);
        return c;
      });

      this.boneGroup = el('g', {});
      svg.appendChild(this.boneGroup);
      this.boneLine = el('path', { fill: 'none', stroke: BONE, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      this.boneGroup.appendChild(this.boneLine);
      this.boneHead = el('circle', { r: 12, fill: BONE, opacity: 0 });
      this.boneGroup.appendChild(this.boneHead);

      // labels
      this.airLabel = text(790, 300, 'AIR', 46, AIR);
      this.boneLabel = text(560, 790, 'BONE', 46, BONE);
      this.boneGroup.appendChild(this.boneLabel);
      this.bassTag = text(560, 852, '+ EXTRA BASS', 34, BONE);
      this.boneGroup.appendChild(this.bassTag);
      this.airLabel.setAttribute('opacity', '0');
      this.boneLabel.setAttribute('opacity', '0');
      this.bassTag.setAttribute('opacity', '0');

      this.ready = Promise.resolve();
      this.update(o.start || 0);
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

      // ---- mouth ripples: 3 arcs, each cycling outward (closed form) ----
      this.ripples.forEach((p, i) => {
        const x = t * 1.4 + i / 3;
        const c = x - Math.floor(x);
        const r = 16 + c * 46;
        const a0 = -0.6, a1 = 0.6;
        const mx = this.mouth.x, my = this.mouth.y;
        p.setAttribute('d', `M ${(mx + Math.cos(a0) * r).toFixed(1)} ${(my + Math.sin(a0) * r).toFixed(1)} `
          + `A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(mx + Math.cos(a1) * r).toFixed(1)} ${(my + Math.sin(a1) * r).toFixed(1)}`);
        p.setAttribute('opacity', (0.75 * Math.sin(Math.PI * c)).toFixed(3));
      });

      // ---- AIR: draw-on, then travelling dots ----
      const aP = o.airAt != null ? smooth((t - o.airAt) / o.drawDur) : 0;
      const aLen = this.air.len * aP;
      this.airLine.setAttribute('d', this.polyTo(this.air, aLen, () => 0));
      this.airLine.setAttribute('stroke-dashoffset', (-t * 40).toFixed(1));
      const aHead = at(this.air, aLen);
      this.airHead.setAttribute('cx', aHead.x.toFixed(1));
      this.airHead.setAttribute('cy', aHead.y.toFixed(1));
      this.airHead.setAttribute('opacity', aP > 0 && aP < 1 ? '1' : '0');
      this.airLabel.setAttribute('opacity', smooth((aP - 0.5) / 0.4).toFixed(3));
      this.airDots.forEach((c, i) => {
        const x = t * 0.45 + i / this.airDots.length;
        const cyc = x - Math.floor(x);
        const p = at(this.air, cyc * this.air.len);
        c.setAttribute('cx', p.x.toFixed(1));
        c.setAttribute('cy', p.y.toFixed(1));
        c.setAttribute('opacity', aP >= 1 ? (0.9 * Math.sin(Math.PI * cyc)).toFixed(3) : '0');
      });

      // ---- BONE: vibrating wire, draw-on, bass emphasis, fade-out ----
      const bP = o.boneAt != null ? smooth((t - o.boneAt) / o.drawDur) : 0;
      const bass = o.bassAt != null ? smooth((t - o.bassAt) / 0.5) : 0;
      const amp = lerp(7, 17, bass);
      const wl = lerp(34, 70, bass); // wavelength px: longer = "lower"
      const bLen = this.bone.len * bP;
      this.boneLine.setAttribute('d', this.polyTo(this.bone, bLen, (s) => {
        const taper = Math.min(1, s / 30, (this.bone.len - s) / 30);
        return Math.sin((s / wl) * Math.PI * 2 - t * 9) * amp * Math.max(0, taper);
      }));
      this.boneLine.setAttribute('stroke-width', String(lerp(8, 11, bass)));
      const bHead = at(this.bone, bLen);
      this.boneHead.setAttribute('cx', bHead.x.toFixed(1));
      this.boneHead.setAttribute('cy', bHead.y.toFixed(1));
      this.boneHead.setAttribute('opacity', bP > 0 && bP < 1 ? '1' : '0');
      this.boneLabel.setAttribute('opacity', smooth((bP - 0.5) / 0.4).toFixed(3));
      const tagPop = o.bassAt != null ? clamp01((t - o.bassAt) / 0.35) : 0;
      this.bassTag.setAttribute('opacity', tagPop.toFixed(3));
      const fadeB = o.boneFadeAt != null ? smooth((t - o.boneFadeAt) / o.boneFadeDur) : 0;
      this.boneGroup.setAttribute('opacity', lerp(1, 0.1, fadeB).toFixed(3));

      // ---- titles ----
      this.titleA.setAttribute('opacity', clamp01(1 - fadeB * 2).toFixed(3));
      this.titleBEl.setAttribute('opacity', clamp01(fadeB * 2 - 1).toFixed(3));

      // ---- inner-ear arrival glow (each path), dimmed with the bone fade ----
      const pulse = (arr) => (arr == null ? 0 : Math.max(0, 1 - Math.abs(t - arr) / 0.45));
      const g = 0.35 * Math.max(pulse(o.airAt != null ? o.airAt + o.drawDur : null),
        pulse(o.boneAt != null ? o.boneAt + o.drawDur : null) * (1 - fadeB));
      this.earGlow.setAttribute('opacity', g.toFixed(3));
    }

    // polyline from s=0 to s=upto, offset along the normal by off(s)
    polyTo(path, upto, off) {
      if (upto <= 0.5) return 'M 0 0';
      let d = '';
      const step = 4;
      for (let s = 0; s <= upto; s += step) {
        const p = at(path, s), k = off(s);
        d += (d ? 'L' : 'M') + `${(p.x + p.nx * k).toFixed(1)} ${(p.y + p.ny * k).toFixed(1)} `;
      }
      const p = at(path, upto), k = off(upto);
      d += `L ${(p.x + p.nx * k).toFixed(1)} ${(p.y + p.ny * k).toFixed(1)}`;
      return d;
    }
  }

  global.SR.VoicePathsDiagram = VoicePathsDiagram;
})(window);
