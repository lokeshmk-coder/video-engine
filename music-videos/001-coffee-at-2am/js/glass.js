/*
 * Rain on the window glass.
 *
 *  - static droplets, born over time (more when the rain is heavier), each a
 *    tiny inverted lens: it shows a flipped, minified, *sharp* copy of the
 *    city behind it — the detail that makes rain on glass read as real.
 *  - sliding drops that run down in stop-go motion and leave a clear trail
 *    through the fine mist, with beads of water left behind.
 *  - a faint mist veil, warmer near the lamp, cut away along the trails.
 *
 * Positions live on the glass plane (world cm) and are projected through
 * the shot's camera, so the rain sits *on the glass*, never in front of the
 * lens. All motion is a closed-form function of t.
 */
(function (global) {
  const { V, css, clamp, lerp, smooth, noise1, fbm1, hash } = MV;
  const GZ = 298;
  const PANES = [{ x0: -90, x1: -2.5, y0: 97, y1: 217 }, { x0: 2.5, x1: 90, y0: 97, y1: 217 }];

  function inPane(x, y, m = 0) { return PANES.some((p) => x > p.x0 + m && x < p.x1 - m && y > p.y0 + m && y < p.y1 - m); }

  function build(seed) {
    const rng = SR.makeRng(seed);
    const drops = [];
    const N = 3400;
    for (let i = 0; i < N; i++) {
      const x = rng.range(-90, 90), y = rng.range(97, 217);
      if (!inPane(x, y, 0.3)) continue;
      const u = rng.next();
      const r = u < 0.55 ? rng.range(0.07, 0.18) : u < 0.92 ? rng.range(0.18, 0.4) : rng.range(0.4, 0.75);
      // ~60% already on the glass when the film starts, the rest arrive
      // through it; `k` gates arrivals by rain intensity
      const born = rng.next() < 0.6 ? -100 : rng.range(-2, 92);
      drops.push({ x, y, r, born, k: rng.next(), sx: rng.range(0.92, 1.08), hl: rng.range(0.6, 1) });
    }
    drops.sort((a, b) => a.r - b.r);
    const sliders = [];
    for (let i = 0; i < 110; i++) {
      const pane = PANES[i % 2];
      sliders.push({
        x0: rng.range(pane.x0 + 2, pane.x1 - 2), y0: rng.range(150, 214), t0: rng.range(-25, 90),
        v: rng.range(2.6, 7.5), P: rng.range(1.1, 2.4), r: rng.range(0.28, 0.5),
        seed: rng.int(1, 1e6), k: rng.next(), pane,
      });
    }
    // fine mist texture in glass space (8 px / cm)
    const mist = MV.canvas(180 * 6, 120 * 6), m = mist.getContext('2d');
    for (let i = 0; i < 26000; i++) {
      const x = rng.range(0, mist.width), y = rng.range(0, mist.height), r = rng.range(0.25, 1.1);
      m.fillStyle = rng.next() < 0.5 ? 'rgba(200,210,225,0.10)' : 'rgba(0,0,0,0.10)';
      m.beginPath(); m.arc(x, y, r, 0, Math.PI * 2); m.fill();
    }
    return { drops, sliders, mist };
  }

  function sliderAt(s, t) {
    const tau = t - s.t0;
    if (tau < 0) return null;
    const dist = s.v * (tau - (s.P / (2 * Math.PI)) * 0.78 * Math.sin((2 * Math.PI * tau) / s.P));
    const y = s.y0 - dist;
    if (y < s.pane.y0 + 0.5) return { done: true, y: s.pane.y0 + 0.5, dist: s.y0 - s.pane.y0 };
    return { y, dist };
  }
  const sliderX = (s, y) => clamp(s.x0 + 1.1 * fbm1(s.seed, y * 0.13) + 0.6 * fbm1(s.seed + 5, y * 0.5), s.pane.x0 + 0.4, s.pane.x1 - 0.4);

  /*
   * st: { t, rain(t0) → intensity fn, sharp (canvas), lampI, focus }
   * ctx is the glass layer (already DOF-bucketed by the caller).
   */
  function draw(g, ctx, cam, st) {
    const { t } = st;
    const ks = st.sharp.width / cam.W;
    // clip to the two panes
    ctx.save();
    ctx.beginPath();
    for (const p of PANES) {
      const sp = MV.projectPoly(cam, [V(p.x0, p.y0, GZ), V(p.x1, p.y0, GZ), V(p.x1, p.y1, GZ), V(p.x0, p.y1, GZ)]);
      if (sp) MV.pathPoly(ctx, sp);
    }
    ctx.clip();

    // --- mist veil (with trails wiped clear) -----------------------------
    const a = cam.p(V(-90, 217, GZ)), b = cam.p(V(90, 217, GZ)), c = cam.p(V(-90, 97, GZ));
    const veil = st.veil, vx = veil.getContext('2d'), kv = veil.width / cam.W;
    vx.setTransform(1, 0, 0, 1, 0, 0);
    vx.clearRect(0, 0, veil.width, veil.height);
    vx.setTransform(kv, 0, 0, kv, 0, 0);
    const vg = vx.createLinearGradient(0, a.y, 0, c.y);
    vg.addColorStop(0, css([0.5, 0.55, 0.65], 0.035));
    vg.addColorStop(0.75, css([0.55, 0.58, 0.66], 0.07));
    vg.addColorStop(1, css([0.62, 0.62, 0.66], 0.14));
    vx.fillStyle = vg; vx.fillRect(Math.min(a.x, c.x) - 10, a.y - 10, b.x - a.x + 20, c.y - a.y + 20);
    // warm scatter from the lamp in the mist
    if (st.lampI > 0.01) {
      vx.globalCompositeOperation = 'lighter';
      MV.glow(vx, cam, V(32, 108, GZ), 70, [0.55, 0.33, 0.16], 0.16 * st.lampI);
      vx.globalCompositeOperation = 'source-over';
    }
    // mist speckle texture, mapped onto the glass
    vx.save();
    vx.globalAlpha = 0.8;
    vx.transform((b.x - a.x) / g.mist.width, (b.y - a.y) / g.mist.width, (c.x - a.x) / g.mist.height, (c.y - a.y) / g.mist.height, a.x, a.y);
    vx.drawImage(g.mist, 0, 0);
    vx.restore();
    // wipe the trails
    vx.globalCompositeOperation = 'destination-out';
    vx.lineCap = 'round'; vx.lineJoin = 'round';
    const live = [];
    for (const s of g.sliders) {
      if (s.k > st.rainAt(s.t0)) continue;
      const h = sliderAt(s, t);
      if (!h) continue;
      const pts = [];
      for (let y = s.y0; y > h.y; y -= 0.6) pts.push(V(sliderX(s, y), y, GZ));
      pts.push(V(sliderX(s, h.y), h.y, GZ));
      live.push({ s, h, pts });
      if (pts.length < 2) continue;
      const sp = pts.map((p) => cam.p(p));
      vx.strokeStyle = 'rgba(0,0,0,0.9)';
      vx.lineWidth = cam.px(s.r * 1.1, sp[0].z);
      vx.beginPath(); vx.moveTo(sp[0].x, sp[0].y); for (const q of sp) vx.lineTo(q.x, q.y); vx.stroke();
    }
    vx.globalCompositeOperation = 'source-over';
    ctx.drawImage(veil, 0, 0, cam.W, cam.H);

    // --- static droplets ----------------------------------------------------
    const sharp = st.sharp;
    for (const d of g.drops) {
      if (d.born > t) continue;
      if (d.born > -50 && d.k > st.rainAt(d.born)) continue;
      const grow = d.born > -50 ? smooth(d.born, d.born + 0.12, t) : 1;
      const p = cam.p(V(d.x, d.y, GZ));
      if (p.x < -20 || p.x > cam.W + 20 || p.y < -20 || p.y > cam.H + 20) continue;
      const R = cam.px(d.r, p.z) * grow;
      if (R < 0.35) continue;
      lens(ctx, sharp, ks, p.x, p.y, R, R * 1.06 * d.sx, d.hl, st.lampI);
    }
    // --- sliding drops + their beads ---------------------------------------
    ctx.lineCap = 'round';
    for (const { s, h, pts } of live) {
      const sp = pts.map((p) => cam.p(p));
      // faint rivulet sheen
      if (sp.length > 1) {
        ctx.strokeStyle = css([0.75, 0.8, 0.9], 0.05);
        ctx.lineWidth = Math.max(0.6, cam.px(s.r * 0.5, sp[0].z));
        ctx.beginPath(); ctx.moveTo(sp[0].x, sp[0].y); for (const q of sp) ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      // beads left behind
      for (let y = s.y0 - 0.8; y > h.y + 1.2; y -= 1.3) {
        const hh = hash(Math.round(y * 10) * 31 + s.seed);
        if (hh < 0.35) continue;
        const bp = cam.p(V(sliderX(s, y) + (hh - 0.5) * 0.3, y, GZ));
        const R = cam.px(s.r * (0.18 + 0.32 * hh), bp.z);
        if (R > 0.35) lens(ctx, sharp, ks, bp.x, bp.y, R, R, 0.8, st.lampI);
      }
      if (!h.done) {
        const hp = cam.p(V(sliderX(s, h.y), h.y, GZ));
        const R = cam.px(s.r, hp.z);
        lens(ctx, sharp, ks, hp.x, hp.y + R * 0.15, R * 0.95, R * 1.25, 1, st.lampI);
      }
    }
    ctx.restore();
  }

  // one water droplet: inverted lens of the city + dark rim + highlights
  function lens(ctx, sharp, ks, x, y, rx, ry, hl, lampI) {
    if (rx < 1.3) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.arc(x, y + rx * 0.2, rx, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(225,215,200,${(0.16 + 0.2 * hl).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x - rx * 0.3, y - rx * 0.3, rx * 0.55, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    // what's behind, flipped and minified (~3.2x wider field)
    const k = 3.2;
    ctx.translate(x, y); ctx.scale(1, -1);
    ctx.drawImage(sharp, (x - k * rx) * ks, (y - k * ry) * ks, 2 * k * rx * ks, 2 * k * ry * ks, -rx, -ry, 2 * rx, 2 * ry);
    ctx.restore();
    ctx.save();
    // rim: dark at the edge, heavier at the bottom
    const g = ctx.createRadialGradient(x, y - ry * 0.25, 0, x, y, Math.max(rx, ry) * 1.02);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.62, 'rgba(0,0,0,0.05)');
    g.addColorStop(0.92, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    // bright caustic crescent at the bottom
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(160,175,200,${(0.10 * hl).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(x, y + ry * 0.55, rx * 0.55, ry * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    // specular glint — warm when the lamp is on (it's to the left)
    const w = lampI;
    const col = [lerp(0.8, 1.0, w), lerp(0.85, 0.78, w), lerp(0.95, 0.55, w)];
    ctx.fillStyle = css(col, 0.35 + 0.4 * hl * (0.4 + 0.6 * w));
    ctx.beginPath(); ctx.arc(x - rx * 0.38, y - ry * 0.42, Math.max(0.5, rx * 0.17), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  global.Glass = { build, draw, GZ, PANES };
})(window);
