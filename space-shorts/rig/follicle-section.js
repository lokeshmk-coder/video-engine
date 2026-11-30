/*
 * Skin cross-section — hair follicles + arrector pili muscles (Leftovers #2,
 * Shots 2-3), then fur + trapped air, then a puffing cat silhouette.
 *
 * ANATOMY (schematic): each follicle runs into the dermis at an angle; its
 * hair leaves the skin sloping to the right. The arrector pili muscle joins
 * the follicle on the obtuse-angle side (below the slope), part-way down,
 * and anchors under the epidermis. A sympathetic nerve signal (pulses along
 * a dermal fibre) makes every muscle contract at once: the follicle swings
 * upright, the hair stands, and the skin over it rises into a bump.
 *
 * STATES (all keyed to VO word times in the config):
 *   nerveAt        pulses run along the nerve to each muscle
 *   pullAt         muscles contract -> hairs upright, bumps form
 *   furAt          hairs become thick, long, dense fur (lying flat)
 *   raiseAt        fur rises (muscles contract again)
 *   airAt          accent "trapped warm air" band between skin and fur tips
 *   catAt, puffAt  dissolve to a cat silhouette; it bristles + grows
 * camera: [[t, cx, cy, scale], ...] — frame point (cx, cy) is brought to the
 *   frame centre-ish anchor at that scale; smoothstep between keys.
 * labels: [{ text, at, end, x, y, color, follicle, part: 'tube'|'muscle'|'hair' }]
 *   text at frame (x,y); leader to that follicle part's LIVE position (or to
 *   a fixed camera-space point tx,ty when no `part` is given)
 *
 * Pure function of t. Frame px, 1080x1920; content kept above y 1300
 * (caption band) and left of x 918 below mid-height.
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const D2R = Math.PI / 180;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const backOut = (x) => { x = clamp01(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const Y0 = 760;            // skin surface
  const EPI = 38;            // epidermis thickness
  const DERM_BOTTOM = 1230;
  const FOLL_LEN = 320;
  const MAIN_X = [150, 390, 630, 870];

  class FollicleSection {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.P = P;
      const rng = SR.makeRng(o.seed || 7);
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      const defs = mk('defs', {}, svg);
      const air = mk('linearGradient', { id: 'fsAir', x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
      mk('stop', { offset: '0', 'stop-color': P.accent, 'stop-opacity': 0.55 }, air);
      mk('stop', { offset: '1', 'stop-color': P.accent, 'stop-opacity': 0 }, air);
      const derm = mk('linearGradient', { id: 'fsDerm', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      mk('stop', { offset: '0', 'stop-color': '#d9937c' }, derm);
      mk('stop', { offset: '0.85', 'stop-color': '#c27a66' }, derm);
      mk('stop', { offset: '1', 'stop-color': '#c27a66', 'stop-opacity': 0 }, derm);

      this.cam = mk('g', {}, svg);            // camera transform target
      const C = this.cam;
      this.airBand = mk('path', { fill: 'url(#fsAir)', opacity: 0 }, C);
      this.dermis = mk('path', { fill: 'url(#fsDerm)' }, C);
      this.epi = mk('path', { fill: '#efbea0' }, C);
      this.surf = mk('path', { fill: 'none', stroke: '#f6d2bb', 'stroke-width': 3 }, C);

      // nerve fibre + branches to each muscle
      this.nerve = mk('path', { fill: 'none', stroke: '#ffe9b0', 'stroke-width': 3, opacity: 0.55,
        d: `M -200 1170 C 200 1150, 600 1190, 1280 1160` }, C);
      this.branches = MAIN_X.map(() => mk('path', { fill: 'none', stroke: '#ffe9b0', 'stroke-width': 2.4, opacity: 0.55 }, C));
      this.pulses = MAIN_X.map(() => mk('circle', { r: 9, fill: '#fff6d8', opacity: 0 }, C));

      // follicles (main 4 drawn in full) + fur-only extra hairs
      this.follicles = MAIN_X.map((x) => ({
        x,
        tube: mk('path', { fill: '#b9685a', stroke: '#8e4a3f', 'stroke-width': 2 }, C),
        bulb: mk('ellipse', { fill: '#8e4a3f', rx: 22, ry: 26 }, C),
        muscle: mk('path', { fill: '#e0585c', stroke: '#a83a3e', 'stroke-width': 2 }, C),
      }));
      this.extra = [];
      for (let x = -120; x < 1220; x += 34) {
        if (MAIN_X.some((m) => Math.abs(m - x) < 18)) continue;
        this.extra.push({ x: x + rng.range(-8, 8), len: rng.range(0.85, 1.15), wob: rng.range(-0.06, 0.06) });
      }
      this.hairG = mk('g', {}, C);
      this.mainHairs = MAIN_X.map(() => mk('path', { fill: 'none', 'stroke-linecap': 'round' }, this.hairG));
      this.extraHairs = this.extra.map(() => mk('path', { fill: 'none', 'stroke-linecap': 'round' }, this.hairG));

      // labels (frame-space, drawn over the camera group so they stay crisp)
      this.labelG = mk('g', {}, svg);
      this.labels = (o.labels || []).map((L) => {
        const g = mk('g', { opacity: 0 }, this.labelG);
        const line = mk('line', { stroke: L.color || P.white, 'stroke-width': 3 }, g);
        const dot = mk('circle', { r: 6, fill: L.color || P.white }, g);
        const tx = mk('text', { fill: L.color || P.white, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': L.size || 36, 'text-anchor': L.anchor || 'start', 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6 }, g);
        tx.textContent = L.text;
        return { L, g, line, dot, tx };
      });

      // cat silhouette (separate group, own fade)
      this.catG = mk('g', { opacity: 0 }, svg);
      this.buildCat(rng);
    }

    buildCat() {
      const G = this.catG, P = this.P;
      const fill = '#ece4d6';
      this.catScaleG = mk('g', {}, G);
      const S = this.catScaleG;
      this.catBristle = mk('g', { stroke: fill, 'stroke-width': 7, 'stroke-linecap': 'round' }, S);
      this.catTail = mk('path', { fill: 'none', stroke: fill, 'stroke-linecap': 'round' }, S);
      this.catBody = mk('ellipse', { fill }, S);
      this.catLegs = [395, 445, 655, 705].map((x) => mk('rect', { x: x - 14, width: 28, fill, rx: 10 }, S));
      this.catHead = mk('circle', { r: 74, fill }, S);
      this.catEars = [0, 1].map(() => mk('path', { fill }, S));
      this.catEye = mk('ellipse', { rx: 9, ry: 11, fill: P.night }, S);
      this.bristleLines = [];
      for (let i = 0; i < 70; i++) this.bristleLines.push(mk('line', {}, this.catBristle));
      this.tailBristles = [];
      for (let i = 0; i < 18; i++) this.tailBristles.push(mk('line', {}, this.catBristle));
    }

    // follicle angle from vertical (deg) and fur morph state at time t
    state(t) {
      const o = this.o;
      const pull = backOut((t - o.pullAt) / 0.45);
      const fur = smooth((t - o.furAt) / 0.7);
      const raise = backOut((t - o.raiseAt) / 0.55);
      // human: 32° lying -> 9° standing; fur: lies flat 64° -> raised 14°
      let theta = lerp(32, 9, pull);
      theta = lerp(theta, 64, fur);
      theta = lerp(theta, 14, raise);
      const contract = Math.max(pull * (1 - fur), raise);   // muscle shortening 0..1
      return { theta, fur, contract };
    }

    surfaceY(x, bumps, h) {
      let y = Y0;
      for (const bx of bumps) { const d = (x - bx) / 46; y -= h * Math.exp(-d * d); }
      return y;
    }

    update(t) {
      const o = this.o;
      const on = t >= o.start && t <= o.end;
      if (!on) { this.root.style.opacity = '0'; this.catG.setAttribute('opacity', 0); return; }
      const fin = clamp01((t - o.start) / (o.fadeIn || 0.5));
      const fout = clamp01((o.end - t) / (o.fadeOut || 0.3));
      this.root.style.opacity = String(Math.min(fin, fout));

      // ---- camera ----
      const K = o.camera;
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const [t0, x0, y0, s0] = K[i], [t1, x1, y1, s1] = K[Math.min(i + 1, K.length - 1)];
      const k = t1 > t0 ? smooth((t - t0) / (t1 - t0)) : 1;
      const cx = lerp(x0, x1, k), cy = lerp(y0, y1, k), s = lerp(s0, s1, k);
      this.cam.setAttribute('transform', `translate(540 860) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`);

      // ---- skin ----
      const st = this.state(t);
      const bumpH = 26 * st.contract;
      const bumpXs = st.fur > 0.5 ? MAIN_X.concat(this.extra.map((e) => e.x)) : MAIN_X;
      const bh = st.fur > 0.5 ? bumpH * 0.55 : bumpH;
      const pts = [];
      for (let x = -260; x <= 1340; x += 10) pts.push([x, this.surfaceY(x, bumpXs, bh)]);
      const top = pts.map(([x, y], j) => `${j ? 'L' : 'M'} ${x} ${y.toFixed(2)}`).join(' ');
      this.surf.setAttribute('d', top);
      this.epi.setAttribute('d', `${top} L 1340 ${Y0 + EPI} L -260 ${Y0 + EPI} Z`);
      this.dermis.setAttribute('d', `M -260 ${Y0 + EPI} L 1340 ${Y0 + EPI} L 1340 ${DERM_BOTTOM} L -260 ${DERM_BOTTOM} Z`);

      // ---- follicles, muscles, hairs ----
      const th = st.theta * D2R;
      const down = [-Math.sin(th), Math.cos(th)];   // follicle axis, into the skin (down-left)
      const up = [Math.sin(th), -Math.cos(th)];     // hair direction (up-right)
      const hairLen = lerp(85, 250, st.fur), hairW = lerp(3.4, 7.5, st.fur);
      this.geo = [];
      const hairCol = st.fur > 0.5 ? '#b07f55' : '#f0d6c2';   // fine pale hair -> mid-brown fur (both read on night)
      this.follicles.forEach((f, j) => {
        const ex = f.x, ey = this.surfaceY(ex, bumpXs, bh);
        const bx = ex + down[0] * FOLL_LEN, by = ey + down[1] * FOLL_LEN;
        const nx = -down[1], ny = down[0];                 // normal (to the right of the axis)
        const w = 15;
        f.tube.setAttribute('d', `M ${ex - nx * w} ${ey - ny * w} L ${bx - nx * w} ${by - ny * w} L ${bx + nx * w} ${by + ny * w} L ${ex + nx * w} ${ey + ny * w} Z`);
        f.bulb.setAttribute('cx', bx.toFixed(2)); f.bulb.setAttribute('cy', by.toFixed(2));
        f.bulb.setAttribute('transform', `rotate(${(-st.theta).toFixed(2)} ${bx.toFixed(2)} ${by.toFixed(2)})`);
        // muscle: from the follicle (obtuse side, 45 % down) to an anchor under the epidermis
        const ax = ex + down[0] * FOLL_LEN * 0.45 + nx * w, ay = ey + down[1] * FOLL_LEN * 0.45 + ny * w;
        const qx = ex + 120, qy = Y0 + EPI + 14;
        const mw = 11 + 7 * st.contract;
        const mxv = qx - ax, myv = qy - ay, ml = Math.hypot(mxv, myv) || 1;
        const px = -myv / ml * mw, py = mxv / ml * mw;
        const midx = (ax + qx) / 2, midy = (ay + qy) / 2;
        f.muscle.setAttribute('d', `M ${ax} ${ay} Q ${midx + px} ${midy + py} ${qx} ${qy} Q ${midx - px} ${midy - py} ${ax} ${ay} Z`);
        this.geo[j] = { tube: [ex + down[0] * FOLL_LEN * 0.62, ey + down[1] * FOLL_LEN * 0.62], muscle: [midx, midy], hair: [ex + up[0] * hairLen * 0.6, ey + up[1] * hairLen * 0.6] };
        // hair shaft
        const len = hairLen * (j % 2 ? 1.05 : 0.95);
        const hx = ex + up[0] * len, hy = ey + up[1] * len;
        const curl = 18 * (1 - st.contract) * (st.fur > 0.5 ? 1 : 0.4);
        this.mainHairs[j].setAttribute('d', `M ${ex} ${ey} Q ${(ex + hx) / 2 + curl} ${(ey + hy) / 2 + curl * 0.3} ${hx} ${hy}`);
        this.mainHairs[j].setAttribute('stroke', hairCol);
        this.mainHairs[j].setAttribute('stroke-width', hairW.toFixed(2));
        // nerve branch + pulse
        const brx = ax - 10, bry = ay + 14;
        this.branches[j].setAttribute('d', `M ${ex - 40} 1166 C ${ex - 10} 1100, ${brx - 30} ${bry + 80}, ${brx} ${bry}`);
        const u = (t - o.nerveAt - j * 0.08) / 0.9;
        const pc = this.pulses[j];
        if (u > 0 && u < 1) {
          const len2 = this.branches[j].getTotalLength();
          const p = this.branches[j].getPointAtLength(len2 * smooth(u));
          pc.setAttribute('cx', p.x.toFixed(2)); pc.setAttribute('cy', p.y.toFixed(2));
          pc.setAttribute('opacity', String(Math.min(1, u * 5, (1 - u) * 5)));
        } else pc.setAttribute('opacity', 0);
      });
      // extra fur hairs (only once fur grows)
      this.extra.forEach((e, j) => {
        const el = this.extraHairs[j];
        if (st.fur <= 0.01) { el.setAttribute('opacity', 0); return; }
        const ey = this.surfaceY(e.x, bumpXs, bh);
        const a = th + e.wob;
        const len = hairLen * e.len * st.fur;
        const hx = e.x + Math.sin(a) * len, hy = ey - Math.cos(a) * len;
        const curl = 18 * (1 - st.contract);
        el.setAttribute('d', `M ${e.x} ${ey} Q ${(e.x + hx) / 2 + curl} ${(ey + hy) / 2 + curl * 0.3} ${hx} ${hy}`);
        el.setAttribute('stroke', hairCol); el.setAttribute('stroke-width', hairW.toFixed(2));
        el.setAttribute('opacity', st.fur.toFixed(3));
      });
      // trapped air: band from the skin up to the fur tips
      const air = smooth((t - o.airAt) / 0.6);
      if (air > 0) {
        const tipY = Y0 - hairLen * Math.cos(th) * 0.92;
        const a = pts.map(([x, y], j) => `${j ? 'L' : 'M'} ${x} ${(y - 4).toFixed(2)}`).join(' ');
        this.airBand.setAttribute('d', `${a} L 1340 ${tipY} L -260 ${tipY} Z`);
      }
      this.airBand.setAttribute('opacity', (air * (0.85 + 0.15 * Math.sin((t - o.airAt) * 3))).toFixed(3));

      // ---- labels ----
      for (const l of this.labels) {
        const L = l.L;
        const a = clamp01((t - L.at) / 0.3) * clamp01((L.end - t) / 0.3);
        l.g.setAttribute('opacity', a.toFixed(3));
        if (a <= 0) continue;
        // targets live in camera space -> map to frame space
        // leader target: live geometry (L.follicle + L.part) or a fixed camera-space point
        const tg = L.part && this.geo[L.follicle || 0] ? this.geo[L.follicle || 0][L.part] : [L.tx, L.ty];
        const fx = 540 + (tg[0] - cx) * s, fy = 860 + (tg[1] - cy) * s;
        l.tx.setAttribute('x', L.x); l.tx.setAttribute('y', L.y);
        l.line.setAttribute('x1', L.lx != null ? L.lx : L.x); l.line.setAttribute('y1', L.ly != null ? L.ly : L.y + 12);
        l.line.setAttribute('x2', fx.toFixed(1)); l.line.setAttribute('y2', fy.toFixed(1));
        l.dot.setAttribute('cx', fx.toFixed(1)); l.dot.setAttribute('cy', fy.toFixed(1));
      }

      // ---- cat ----
      const catIn = smooth((t - o.catAt) / 0.4);
      this.catG.setAttribute('opacity', catIn.toFixed(3));
      this.cam.setAttribute('opacity', (1 - catIn).toFixed(3));
      this.labelG.setAttribute('opacity', (1 - catIn).toFixed(3));
      if (catIn > 0) this.drawCat(t);
    }

    drawCat(t) {
      const o = this.o;
      const q = Math.max(0, backOut((t - o.puffAt) / 0.4));       // puff 0..1 (overshoot)
      const drift = clamp01((t - o.catAt) / (o.end - o.catAt));
      // calm cat drifts + slides in (no static hold), then bristles and grows
      const sc = 0.92 + 0.16 * q + 0.10 * drift;
      const slide = 70 * (1 - smooth(drift * 1.6));
      this.catScaleG.setAttribute('transform', `translate(${(560 + slide).toFixed(2)} 1060) scale(${sc.toFixed(4)}) translate(-560 -1060)`);
      const bodyCy = 860 - 34 * q, bodyRy = 95 + 30 * q;
      this.catBody.setAttribute('cx', 560); this.catBody.setAttribute('cy', bodyCy.toFixed(2));
      this.catBody.setAttribute('rx', 210); this.catBody.setAttribute('ry', bodyRy.toFixed(2));
      this.catLegs.forEach((r) => { const top = bodyCy + bodyRy * 0.5; r.setAttribute('y', top.toFixed(2)); r.setAttribute('height', (1060 - top).toFixed(2)); });
      const hy = 792 - 18 * q;
      this.catHead.setAttribute('cx', 336); this.catHead.setAttribute('cy', hy.toFixed(2));
      this.catEars[0].setAttribute('d', `M 288 ${hy - 40} L 296 ${hy - 104} L 338 ${hy - 62} Z`);
      this.catEars[1].setAttribute('d', `M 340 ${hy - 64} L 378 ${hy - 108} L 392 ${hy - 40} Z`);
      this.catEye.setAttribute('cx', 312); this.catEye.setAttribute('cy', (hy - 8).toFixed(2));
      this.catEye.setAttribute('ry', (11 + 4 * q).toFixed(2));
      // tail: lazy curve -> straight up and thick
      const tw = 24 + 26 * q;
      this.catTail.setAttribute('stroke-width', tw.toFixed(2));
      const tx2 = lerp(860, 800, q), ty2 = lerp(760, 560, q);
      this.catTail.setAttribute('d', `M 752 ${bodyCy - 10} Q ${lerp(840, 790, q)} ${lerp(840, 720, q)} ${tx2} ${ty2}`);
      // bristles along the back + tail
      const spike = 4 + 34 * q;
      this.bristleLines.forEach((ln, i) => {
        const a = Math.PI + (i / (this.bristleLines.length - 1)) * Math.PI;   // top half of the body ellipse
        const bx = 560 + Math.cos(a) * 205, by = bodyCy + Math.sin(a) * (bodyRy - 4);
        const nx = Math.cos(a) / 205, ny = Math.sin(a) / bodyRy, nl = Math.hypot(nx, ny);
        const len = spike * (0.7 + 0.3 * Math.sin(i * 2.3));
        ln.setAttribute('x1', bx.toFixed(1)); ln.setAttribute('y1', by.toFixed(1));
        ln.setAttribute('x2', (bx + nx / nl * len).toFixed(1)); ln.setAttribute('y2', (by + ny / nl * len).toFixed(1));
      });
      this.tailBristles.forEach((ln, i) => {
        const u = (i + 1) / (this.tailBristles.length + 1);
        const x = lerp(752, tx2, u) + (i % 2 ? 1 : -1) * tw * 0.5, y = lerp(bodyCy - 10, ty2, u);
        const len = spike * 0.8;
        ln.setAttribute('x1', x.toFixed(1)); ln.setAttribute('y1', y.toFixed(1));
        ln.setAttribute('x2', (x + (i % 2 ? 1 : -1) * len).toFixed(1)); ln.setAttribute('y2', (y - len * 0.3).toFixed(1));
      });
    }
  }

  SR.FollicleSection = FollicleSection;
})(window);
