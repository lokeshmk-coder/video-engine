/*
 * CLOCK DIALS (Inside Your Phone #1) — split view of two clock faces over
 * the dimmed hero scene: "EARTH" (white hand) and "SATELLITE" (accent hand),
 * with a faint ghost hand at Earth time and an accent wedge showing the gap
 * on the satellite dial. Optional chips (breakdown pills) and tags.
 *
 * Two hand modes:
 *  - sweep (default): both hands sweep at `sweep` deg/s; the satellite hand
 *    runs `lead` degrees ahead (piecewise in t).
 *  - ticks: both hands TICK (`step` deg every `period` s, short snap). From
 *    `slowAt` the satellite ticks at `ratio` x the Earth rate (on the ground,
 *    set slow). Optional launch: from `launchAt` the satellite dial lifts
 *    `lift` px into a dashed orbit arc with a small satellite icon; then from
 *    `syncAt` its hand catches up and stays LOCKED to the Earth hand.
 *
 * overlay: { type: 'clockDials', series, start, end, top = 520, r = 135,
 *            dials: [{ label: 'EARTH', cx }, { label: 'SATELLITE', cx, sat: true }],
 *            divider: true, sweep = 30, lead: [[t, deg], ...],
 *            ticks: { period, step, slowAt, ratio, launchAt, launchDur, lift, syncAt, syncDur },
 *            chips: [{ text, at, x, y, accent, size, resolveAt, toY }],
 *            tags: [{ text, at, end, dy }] }     // tags sit under the satellite dial
 * A chip with `resolveAt` slides to `toY` and fades out over 0.45 s from then
 * (breakdown chips resolving into the result chip).
 * Pure function of t; frame-px layout. The overlay fades INSIDE [start, end].
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeIO = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const backOut = (x) => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const NS = 'http://www.w3.org/2000/svg';
  function pw(keys, t, def) {
    if (!keys || !keys.length) return def;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) { const k = (t - keys[i - 1][0]) / Math.max(1e-6, keys[i][0] - keys[i - 1][0]); return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * k; }
    }
    return keys[keys.length - 1][1];
  }

  class ClockDials {
    constructor(mountEl, o) {
      this.o = o;
      const P = (this.P = SR.Series[o.series || 'phone'].palette);
      this.layer = SR.Series.frameLayer(mountEl, 13);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', opacity: '0' });
      this.layer.appendChild(this.root);
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', '1080'); svg.setAttribute('height', '1920');
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0', overflow: 'visible' });
      this.root.appendChild(svg);
      const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
      const top = o.top || 520;
      const r = (this.r = o.r || 135), cy = (this.cy = top + 60 + r);
      if (o.divider) mk('line', { x1: 540, y1: top - 10, x2: 540, y2: cy + r + 30, stroke: 'rgba(200,214,226,0.28)', 'stroke-width': '2' });
      this.dials = (o.dials || []).map((d) => {
        const wrap = mk('g', {});
        const g = mk('g', { transform: `translate(${d.cx} ${cy})` }, wrap);
        mk('circle', { r, fill: 'rgba(8,13,20,0.9)', stroke: d.sat ? P.accent : '#c9d4de', 'stroke-width': '5' }, g);
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2, r1 = r - (i % 3 ? 14 : 24);
          mk('line', { x1: (Math.sin(a) * r1).toFixed(1), y1: (-Math.cos(a) * r1).toFixed(1), x2: (Math.sin(a) * (r - 6)).toFixed(1), y2: (-Math.cos(a) * (r - 6)).toFixed(1), stroke: '#8a94a3', 'stroke-width': i % 3 ? '3' : '5' }, g);
        }
        const wedge = d.sat ? mk('path', { fill: P.accent, opacity: '0.28' }, g) : null;
        const ghost = d.sat ? mk('line', { x1: 0, y1: 0, x2: 0, y2: -(r - 22), stroke: '#c9d4de', 'stroke-width': '5', 'stroke-linecap': 'round', opacity: '0.45' }, g) : null;
        const hand = mk('line', { x1: 0, y1: 18, x2: 0, y2: -(r - 22), stroke: d.sat ? P.accent : '#ffffff', 'stroke-width': '8', 'stroke-linecap': 'round' }, g);
        mk('circle', { r: 10, fill: d.sat ? P.accent : '#ffffff' }, g);
        const lab = document.createElement('div');
        lab.textContent = d.label;
        Object.assign(lab.style, { position: 'absolute', left: (d.cx - 200) + 'px', width: '400px', top: top + 'px', textAlign: 'center',
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '38px', letterSpacing: '2px', color: d.sat ? P.accent : '#ffffff',
          textShadow: '0 0 12px rgba(0,0,0,0.95)' });
        this.root.appendChild(lab);
        return { d, wrap, hand, ghost, wedge, lab };
      });
      // launch dressing (ticks mode): ground line, orbit arc, satellite icon
      const T = o.ticks;
      const S = this.dials.find((x) => x.d.sat);
      if (T && T.launchAt != null && S) {
        const sx = S.d.cx, gy = cy + r + 26, lift = T.lift || 90;
        this.ground = mk('line', { x1: 90, y1: gy, x2: 880, y2: gy, stroke: 'rgba(200,214,226,0.45)', 'stroke-width': '3', 'stroke-dasharray': '2 0' });
        // orbit ring: a flat dashed ellipse behind the lifted dial (inserted first = drawn under the faces)
        const ar = r + 30, ocy = cy - lift;   // right end stays left of the 918 px rail
        this.orbit = mk('ellipse', { cx: sx, cy: ocy, rx: ar, ry: 30, fill: 'none', stroke: P.accent, 'stroke-width': '3', 'stroke-dasharray': '12 10', opacity: '0' });
        svg.insertBefore(this.orbit, svg.firstChild);
        this.icon = mk('g', { opacity: '0' });
        mk('rect', { x: -9, y: -9, width: 18, height: 18, rx: 3, fill: '#b8963f' }, this.icon);
        mk('rect', { x: -38, y: -6, width: 24, height: 12, fill: '#2f57a0', stroke: '#7ea0dc', 'stroke-width': '1.5' }, this.icon);
        mk('rect', { x: 14, y: -6, width: 24, height: 12, fill: '#2f57a0', stroke: '#7ea0dc', 'stroke-width': '1.5' }, this.icon);
        this.trail = mk('line', { stroke: P.accent, 'stroke-width': '4', 'stroke-linecap': 'round', opacity: '0' });
        this.launch = { sx, gy, lift, ar, ocy };
      }
      const pill = (text, accent, size) => {
        const el = document.createElement('div');
        el.textContent = text;
        Object.assign(el.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', opacity: '0', transformOrigin: '50% 50%',
          padding: '10px 22px', borderRadius: '999px', border: `3px solid ${accent ? P.accent : 'rgba(201,212,222,0.7)'}`,
          background: accent ? 'rgba(34,211,238,0.16)' : 'rgba(8,13,20,0.88)', color: accent ? P.accent : '#ffffff',
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: (size || 38) + 'px', letterSpacing: '1px',
          textShadow: '0 0 10px rgba(0,0,0,0.9)' });
        this.root.appendChild(el);
        return el;
      };
      this.chips = (o.chips || []).map((c) => ({ c, el: pill(c.text, c.accent, c.size) }));
      this.tags = (o.tags || []).map((g) => ({ g, el: pill(g.text, true, 30) }));
    }

    // tick-mode hand angles (deg) at t
    tickAngles(t) {
      const T = this.o.ticks, per = T.period || 0.5, step = T.step || 30, snap = 0.08;
      const ang = (tt, p) => { const n = Math.floor(tt / p); return step * (n - 1 + easeOut((tt - n * p) / snap)); };
      const earth = ang(t, per);
      let sat = earth;
      if (T.slowAt != null && t > T.slowAt) {
        const sp = per / (T.ratio || 0.6);
        sat = ang(T.slowAt, per) + Math.max(0, ang(t - T.slowAt, sp));   // ticks counted from slowAt at the slow period
      }
      if (T.syncAt != null && t > T.syncAt) sat = sat + (earth - sat) * easeIO((t - T.syncAt) / (T.syncDur || 0.35));
      return { earth, sat };
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / 0.35), clamp01((o.end - t) / 0.35)));
      let base, satAng;
      if (o.ticks) { const a = this.tickAngles(t); base = a.earth; satAng = a.sat; }
      else { base = (t * (o.sweep || 30)) % 360; satAng = base + pw(o.lead, t, 0); }
      const lead = satAng - base;
      const r = this.r;
      // launch: lift the satellite dial into orbit
      let lift = 0;
      const T = o.ticks, L = this.launch;
      if (L) {
        const k = easeIO((t - T.launchAt) / (T.launchDur || 0.6));
        lift = L.lift * k;
        this.ground.setAttribute('opacity', (1 - k * 0.6).toFixed(3));
        this.orbit.setAttribute('opacity', clamp01((t - T.launchAt - (T.launchDur || 0.6) * 0.6) / 0.3).toFixed(3));
        const ia = t >= T.launchAt ? 1 : 0;
        this.icon.setAttribute('opacity', String(ia));
        if (ia) {
          // icon rides from the ground up to the orbit ring
          const ix = L.sx - 20 - (L.ar - 20) * k, iy = L.gy - (L.gy - L.ocy) * k;   // rides up to the ring's left end
          this.icon.setAttribute('transform', `translate(${ix.toFixed(1)} ${iy.toFixed(1)}) rotate(${(-30 * k).toFixed(1)})`);
          this.trail.setAttribute('opacity', (0.7 * (k > 0 && k < 1 ? 1 : 0)).toFixed(3));
          this.trail.setAttribute('x1', (L.sx - 20).toFixed(1)); this.trail.setAttribute('y1', L.gy.toFixed(1));
          this.trail.setAttribute('x2', ix.toFixed(1)); this.trail.setAttribute('y2', (iy + 12).toFixed(1));
        }
      }
      for (const D of this.dials) {
        const ang = D.d.sat ? satAng : base;
        const dy = D.d.sat ? -lift : 0;
        D.wrap.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
        D.lab.style.transform = `translateY(${dy.toFixed(1)}px)`;
        D.hand.setAttribute('transform', `rotate(${ang.toFixed(2)})`);
        if (D.ghost) {
          D.ghost.setAttribute('transform', `rotate(${base.toFixed(2)})`);
          D.ghost.setAttribute('opacity', Math.abs(lead) > 0.5 ? '0.45' : '0');
          const a0 = base * Math.PI / 180, a1 = (base + lead) * Math.PI / 180, rr = r - 26;
          const big = Math.abs(lead) > 180 ? 1 : 0, sw = lead >= 0 ? 1 : 0;
          D.wedge.setAttribute('d', Math.abs(lead) > 0.5
            ? `M0 0 L${(Math.sin(a0) * rr).toFixed(1)} ${(-Math.cos(a0) * rr).toFixed(1)} A${rr} ${rr} 0 ${big} ${sw} ${(Math.sin(a1) * rr).toFixed(1)} ${(-Math.cos(a1) * rr).toFixed(1)} Z`
            : '');
        }
      }
      for (const { c, el } of this.chips) {
        let a = clamp01((t - c.at) / 0.2), y = c.y, s = 0.8 + 0.2 * backOut((t - c.at) / 0.3);
        if (c.resolveAt != null && t > c.resolveAt) {
          const k = easeIO((t - c.resolveAt) / 0.45);
          y = c.y + ((c.toY != null ? c.toY : c.y) - c.y) * k; a *= 1 - k; s *= 1 - 0.15 * k;
        }
        el.style.opacity = String(a);
        if (a <= 0) continue;
        const w = el.offsetWidth || 300;
        el.style.transform = `translate(${(c.x - w / 2).toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      }
      const S = this.dials.find((x) => x.d.sat) || this.dials[0];
      for (const { g, el } of this.tags) {
        const a = Math.min(clamp01((t - g.at) / 0.2), g.end != null ? clamp01((g.end - t) / 0.25) : 1);
        el.style.opacity = String(a);
        if (a <= 0) continue;
        const w = el.offsetWidth || 300;
        const x = Math.max(60, Math.min(883 - w, S.d.cx - w / 2 + (g.dx || 0)));
        const y = this.cy + r + (g.dy != null ? g.dy : 40) - (g.lifted ? lift : 0);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(0.8 + 0.2 * backOut((t - g.at) / 0.3)).toFixed(3)})`;
      }
    }
  }

  SR.ClockDials = ClockDials;
})(window);
