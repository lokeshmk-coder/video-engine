/*
 * Fish -> YOU morph (Leftovers #5, Shot 3 — the key visual).
 *
 * One body, described along its own axis from the head: u = distance along
 * the body (head -> tail/chest), v = across it (+v = belly / front). The
 * axis turns from horizontal (fish, side view, swimming left) to vertical
 * (you, side view from the left, facing left — the same orientation as
 * Shot 2), while the neck lengthens. The gill arches fade except ONE blood
 * vessel; the nerve runs from the brain back past the gills, behind that
 * vessel, and forward again to its target (fish: a gill muscle; you: the
 * voice box). As the vessel (with the heart) is carried away from the head,
 * the nerve — hooked behind it — is dragged into the long loop.
 *
 * Timing (absolute s):
 *   morphAt..reshapeEnd   axis turns, neck lengthens, gills fade, heart +
 *                         vessel slide part-way (uV 335 -> uMid)
 *   reshapeEnd..pullEnd   THE PULL: accent pulse at the hook, vessel drags
 *                         the nerve the rest of the way (uMid -> 600)
 *   nerveAt               the nerve draws itself in (brain -> past the gills,
 *                         behind the vessel, to its target) over 1.8 s
 *   hookLabelAt           "hooked behind a vessel" label (follows the hook)
 *   fishLabel / youAt     FISH -> YOU labels
 * The hook point is ringed in accent from hookLabelAt to the end.
 * No species, no arch numbers. Pure function of t.
 */
(function (global) {
  const SR = global.SR;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const smoother = (x) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  const FISH = { O: [210, 780], theta: 0, L: 760, uFront: -110 };
  const YOU = { O: [575, 420], theta: Math.PI / 2, L: 900, uFront: -120 };
  const U_V0 = 335, U_V1 = 600;            // hooked vessel position along the body
  const U_T = 250;                          // nerve target (fish gill muscle -> voice box), stays near the head

  function wFish(u, L) {
    if (u < 0) return 95 * Math.sqrt(Math.max(0, 1 - (u / 110) * (u / 110)));
    if (u < 500) return lerp(95, 70, u / 500);
    return lerp(70, 16, (u - 500) / (L - 500));
  }
  function wYou(u) {
    if (u < 120) return Math.sqrt(Math.max(0, 120 * 120 - u * u));
    if (u < 330) return 56;
    if (u < 430) return lerp(56, 175, smooth((u - 330) / 100));
    return 175;
  }

  class FishToMammal {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.P = P;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0', transformOrigin: '540px 860px' });
      this.layer.appendChild(this.root);
      const svg = mk('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920' });
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0' });
      this.root.appendChild(svg);
      this.body = mk('path', { fill: 'rgba(214,219,227,0.12)', stroke: 'rgba(214,219,227,0.55)', 'stroke-width': 4 }, svg);
      this.tail = mk('path', { fill: 'rgba(214,219,227,0.12)', stroke: 'rgba(214,219,227,0.55)', 'stroke-width': 4 }, svg);
      this.eye = mk('circle', { r: 11, fill: '#d6dbe3' }, svg);
      this.brain = mk('ellipse', { rx: 46, ry: 30, fill: 'rgba(200,190,230,0.3)', stroke: 'rgba(200,190,230,0.6)', 'stroke-width': 3 }, svg);
      this.gills = [170, 225, 280, 390].map(() => mk('path', { fill: 'none', stroke: '#c24a4a', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.8 }, svg));
      this.gillU = [170, 225, 280, 390];
      this.vessel = mk('path', { fill: 'none', stroke: '#c24a4a', 'stroke-width': 16, 'stroke-linecap': 'round' }, svg);
      this.heart = mk('ellipse', { rx: 44, ry: 34, fill: '#b13c3c' }, svg);
      this.larynx = mk('rect', { width: 40, height: 50, rx: 12, fill: '#9fc3d8', opacity: 0 }, svg);
      this.nerve = mk('path', { fill: 'none', stroke: P.accent, 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
      this.hookRing = mk('circle', { r: 30, fill: 'none', stroke: P.accent, 'stroke-width': 5, opacity: 0 }, svg);
      this.hookPulse = mk('circle', { r: 30, fill: 'none', stroke: '#ffd2bd', 'stroke-width': 6, opacity: 0 }, svg);
      const text = (txt, size, color) => { const e = mk('text', { fill: color, 'font-family': '"Arial Black", Arial, sans-serif', 'font-weight': 900, 'font-size': size, 'paint-order': 'stroke', stroke: 'rgba(0,0,0,0.85)', 'stroke-width': 6, 'letter-spacing': 1 }, svg); e.textContent = txt; return e; };
      this.hookLabel = text('hooked behind a vessel', 32, P.accent);
      this.fishLabel = text('FISH', 64, P.white); this.fishLabel.setAttribute('x', 100); this.fishLabel.setAttribute('y', 1240);
      this.youLabel = text('YOU', 64, P.white); this.youLabel.setAttribute('x', 100); this.youLabel.setAttribute('y', 1240);
    }

    // body-space (u, v) -> screen
    xf(st, u, v) {
      const c = Math.cos(st.theta), s = Math.sin(st.theta);
      return [st.O[0] + u * c - v * s, st.O[1] + u * s + v * c];
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.min(clamp01((t - o.start) / (o.fadeIn || 0.3)), clamp01((o.end - t) / (o.fadeOut || 0.3))));
      const pp = clamp01((t - o.start) / (o.end - o.start));
      this.root.style.transform = `scale(${(1 + 0.05 * pp).toFixed(4)})`;

      const m = smoother((t - o.morphAt) / (o.reshapeEnd - o.morphAt));          // reshape 0..1
      const pull = smoother((t - o.reshapeEnd) / (o.pullEnd - o.reshapeEnd));    // the emphasised pull
      const uMid = lerp(U_V0, U_V1, 0.42);
      const uV = pull > 0 ? lerp(uMid, U_V1, pull) : lerp(U_V0, uMid, m);
      const bob = 9 * Math.sin(t * 1.4) * (1 - m);   // the fish swims gently until it reshapes
      const st = {
        O: [lerp(FISH.O[0], YOU.O[0], m), lerp(FISH.O[1], YOU.O[1], m) + bob],
        theta: lerp(FISH.theta, YOU.theta, m),
      };
      const L = lerp(FISH.L, YOU.L, m), uF = lerp(FISH.uFront, YOU.uFront, m);
      const P = (u, v) => this.xf(st, u, v);
      const pt = (a) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`;

      // body outline: sample normalised positions, morph widths
      const top = [], bot = [];
      for (let k = 0; k <= 60; k++) {
        const s = k / 60;
        const ufi = FISH.uFront + s * (FISH.L - FISH.uFront), uyo = YOU.uFront + s * (YOU.L - YOU.uFront);
        const u = lerp(ufi, uyo, m);
        const w = lerp(wFish(ufi, FISH.L), wYou(uyo), m);
        top.push(P(u, -w)); bot.push(P(u, w));
      }
      this.body.setAttribute('d', `M ${pt(top[0])} ` + top.slice(1).map((q) => `L ${pt(q)}`).join(' ') + ' ' + bot.reverse().map((q) => `L ${pt(q)}`).join(' ') + ' Z');
      // tail fin (fish only), wagging gently
      const wag = 14 * Math.sin(t * 3.2);
      const tf = 1 - smooth(m / 0.5);
      this.tail.setAttribute('opacity', tf.toFixed(3));
      const tb = P(L, 0);
      this.tail.setAttribute('d', `M ${pt(tb)} L ${pt(P(L + 110, -70 + wag))} L ${pt(P(L + 80, 0))} L ${pt(P(L + 110, 70 + wag))} Z`);
      // eye + brain
      const eye = P(lerp(-45, -40, m), lerp(-22, 30, m));
      this.eye.setAttribute('cx', eye[0].toFixed(1)); this.eye.setAttribute('cy', eye[1].toFixed(1));
      const br = P(lerp(-10, 10, m), lerp(-38, -40, m));
      this.brain.setAttribute('cx', br[0].toFixed(1)); this.brain.setAttribute('cy', br[1].toFixed(1));
      this.brain.setAttribute('transform', `rotate(${(st.theta * 180 / Math.PI).toFixed(2)} ${br[0].toFixed(1)} ${br[1].toFixed(1)})`);
      // gill arches (fade away)
      this.gills.forEach((g, j) => {
        const u = this.gillU[j];
        g.setAttribute('d', `M ${pt(P(u + 10, -48))} Q ${pt(P(u - 18, 0))} ${pt(P(u + 10, 48))}`);
        g.setAttribute('opacity', (0.8 * (1 - smooth(m / 0.6))).toFixed(3));
      });
      // the hooked vessel (fish arch vessel -> aortic arch) + heart
      const vs = `M ${pt(P(uV + 60, 46))} C ${pt(P(uV - 34, 46))} ${pt(P(uV - 34, -46))} ${pt(P(uV + 40, -46))} L ${pt(P(uV + lerp(160, 300, m), -50))}`;
      this.vessel.setAttribute('d', vs);
      const ht = P(uV + 78, 70);
      this.heart.setAttribute('cx', ht[0].toFixed(1)); this.heart.setAttribute('cy', ht[1].toFixed(1));
      // voice box (appears as the body becomes "you")
      const lx = P(U_T, 44);
      this.larynx.setAttribute('x', (lx[0] - 20).toFixed(1)); this.larynx.setAttribute('y', (lx[1] - 25).toFixed(1));
      this.larynx.setAttribute('opacity', smooth((m - 0.6) / 0.4).toFixed(3));
      // nerve: brain -> along the back -> behind the vessel -> under it -> forward to the target
      const B0 = P(lerp(-8, 30, m), -42), N1 = P(uV * 0.5, -58), N2 = P(uV + 58, -24), N3 = P(uV + 60, 36), H = P(uV + 26, 70);
      const N5 = P(uV - 34, 46), N6 = P(Math.min(U_T + 50, uV - 50), 52), T = P(U_T + 6, 40);
      this.nerve.setAttribute('d', `M ${pt(B0)} C ${pt(N1)} ${pt(P(uV + 20, -60))} ${pt(N2)} C ${pt(N3)} ${pt(P(uV + 58, 66))} ${pt(H)} C ${pt(P(uV - 8, 74))} ${pt(N5)} ${pt(N5)} C ${pt(N6)} ${pt(N6)} ${pt(T)}`);
      const nd = smooth((t - o.nerveAt) / 1.8);
      if (nd < 1) {
        const len = this.nerve.getTotalLength() || 1;
        this.nerve.setAttribute('stroke-dasharray', `${len} ${len}`);
        this.nerve.setAttribute('stroke-dashoffset', (len * (1 - nd)).toFixed(2));
      } else { this.nerve.removeAttribute('stroke-dasharray'); this.nerve.removeAttribute('stroke-dashoffset'); }
      this.nerve.setAttribute('opacity', nd > 0 ? '1' : '0');
      // hook highlight + the pull pulse
      const hookOn = smooth((t - o.hookLabelAt) / 0.4);
      const hp = P(uV + 40, 58);
      this.hookRing.setAttribute('cx', hp[0].toFixed(1)); this.hookRing.setAttribute('cy', hp[1].toFixed(1));
      this.hookRing.setAttribute('opacity', hookOn.toFixed(3));
      this.hookRing.setAttribute('r', (30 + 3 * Math.sin(t * 5)).toFixed(2));
      const pu = (t - o.reshapeEnd) / 0.7;
      this.hookPulse.setAttribute('cx', hp[0].toFixed(1)); this.hookPulse.setAttribute('cy', hp[1].toFixed(1));
      this.hookPulse.setAttribute('r', (30 + 60 * clamp01(pu)).toFixed(1));
      this.hookPulse.setAttribute('opacity', (pu > 0 && pu < 1 ? (1 - pu) : 0).toFixed(3));
      // hook label follows the hook (kept on screen, left of the rail)
      const hlx = Math.max(60, Math.min(880 - 380, hp[0] - 120)), hly = Math.max(560, Math.min(1260, hp[1] + 96));   // below the hook, clear of the nerve
      this.hookLabel.setAttribute('x', hlx.toFixed(1)); this.hookLabel.setAttribute('y', hly.toFixed(1));
      this.hookLabel.setAttribute('opacity', (hookOn * (1 - smooth((t - o.youAt) / 0.4))).toFixed(3));
      // FISH -> YOU
      this.fishLabel.setAttribute('opacity', (clamp01((t - o.start) / 0.4) * (1 - smooth((t - o.morphAt) / 0.6))).toFixed(3));
      this.youLabel.setAttribute('opacity', smooth((t - o.youAt) / 0.4).toFixed(3));
    }
  }

  SR.FishToMammal = FishToMammal;
})(window);
