/*
 * The apartment: walls, window frame, curtains, desk and everything on it.
 *
 * Lighting is computed, not painted: every surface is albedo × (cool ambient
 * + window fill + warm lamp), with the lamp's inverse-square-ish falloff and
 * its shade's cone. So when the lamp fades (intro / outro) the whole room
 * falls back to blue window light the way a real room would.
 *
 * Exposes Room.objects(st) → [{ key, z, draw(ctx, cam, st) }] for the
 * depth-sorted, depth-of-field compositor in js/film.js.
 */
(function (global) {
  const { V, add, sub, mul, dot, norm, len, css, cmul, cadd, cprod, cmix, clamp, lerp, smooth, hash, noise1 } = MV;

  // ---- fixed geometry -----------------------------------------------------
  const WALL_Z = 290, GZ = 298, CEIL = 255;
  const WIN = { x0: -95, x1: 95, y0: 92, y1: 222 };
  const DESK = { x0: -110, x1: 110, y: 76, z0: 220, z1: 288 };
  const LAMP = {
    base: V(68, 76, 273), elbow: V(65, 121, 282), joint: V(41, 129, 264),
    open: V(31, 116.5, 256), openR: 8.2, bulb: V(32.5, 119, 257.5),
    pool: V(22, 0, 251),
  };
  LAMP.axis = norm(sub(LAMP.open, LAMP.joint));
  const CUP_HOME = V(13, 76, 242);
  const AMB = [0.04, 0.05, 0.075];
  const LAMP_COL = [1.0, 0.68, 0.4];
  const WIN_COL = [0.26, 0.34, 0.5];

  // light reaching point p with surface normal n → rgb multiplier
  function lightAt(p, n, st, opts = {}) {
    let c = cmul(AMB, st.ambK ?? 1);
    // window fill: from the glass, stronger near it and on faces turned to it
    const wc = V(clamp(p.x, -80, 80), clamp(p.y, 100, 210), GZ);
    const wd = sub(wc, p), wl = len(wd);
    const ndw = n ? Math.max(0, dot(n, mul(wd, 1 / (wl || 1)))) : 0.6;
    const wAtt = 1 / (1 + Math.pow(wl / 90, 2));
    c = cadd(c, cmul(WIN_COL, st.winI * (0.25 + 0.75 * ndw) * wAtt * 0.9));
    // warm bounce off the lit desk / notebook (keeps shadow sides from going cold)
    if (st.lampI > 0.001) {
      const bd = len(sub(p, V(LAMP.pool.x, 80, LAMP.pool.z)));
      const up = n ? 0.55 + 0.45 * Math.max(-1, Math.min(1, -n.y * 0.5 + 0.5)) : 0.8;
      c = cadd(c, cmul([0.15, 0.085, 0.045], st.lampI * up / (1 + Math.pow(bd / 55, 2))));
    }
    // lamp
    if (st.lampI > 0.001) {
      const ld = sub(LAMP.bulb, p), d = len(ld), l = mul(ld, 1 / d);
      const ndl = n ? Math.max(0, dot(n, l)) : 0.7;
      const cosA = -dot(l, LAMP.axis);
      const cone = smooth(0.3, 0.72, cosA) * 0.9 + (opts.spill ?? 0.1);
      const att = 1 / (1 + Math.pow(d / 34, 2));
      c = cadd(c, cmul(LAMP_COL, st.lampI * 3.4 * ndl * cone * att));
    }
    return c;
  }
  const shadeCol = (albedo, p, n, st, o) => cprod(albedo, lightAt(p, n, st, o));

  // ---- helpers -----------------------------------------------------------------
  function clipPoly(ctx, cam, pts) {
    const sp = MV.projectPoly(cam, pts);
    if (!sp) return false;
    ctx.beginPath(); MV.pathPoly(ctx, sp); ctx.clip();
    return true;
  }
  // additive lamp pool on a horizontal surface at height y (pre-clipped)
  function lampPool(ctx, cam, y, albedo, st, gain = 1) {
    if (st.lampI < 0.002) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const h = LAMP.bulb.y - y;
    const centre = V(LAMP.pool.x, y, LAMP.pool.z);
    const k = st.lampI * gain * 34 / (h + 6);
    const col = cprod(albedo, LAMP_COL);
    // tight hot core + broad falloff
    let rem = k * 1.5;
    while (rem > 0.001) { const a = Math.min(1, rem); MV.planePool(ctx, cam, centre, 30 + h * 0.35, col, a, 0.25); rem -= a; }
    rem = k * 0.55;
    while (rem > 0.001) { const a = Math.min(1, rem); MV.planePool(ctx, cam, centre, 72 + h * 0.6, col, a); rem -= a; }
    ctx.restore();
  }
  // soft contact / cast shadow on a horizontal plane
  function shadow(ctx, cam, c, rx, rz, alpha) {
    const a = cam.p(c), bx = cam.p(V(c.x + rx, c.y, c.z)), bz = cam.p(V(c.x, c.y, c.z + rz)), fz = cam.p(V(c.x, c.y, c.z - rz));
    ctx.save();
    ctx.transform(bx.x - a.x, bx.y - a.y, (fz.x - bz.x) / 2, (fz.y - bz.y) / 2, (fz.x + bz.x) / 2, (fz.y + bz.y) / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(0.5, `rgba(0,0,0,${alpha * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // cast shadow direction on the desk (away from the lamp)
  function castOffset(p, k) {
    const d = sub(p, V(LAMP.bulb.x, p.y, LAMP.bulb.z));
    const l = len(d) || 1;
    return V(p.x + (d.x / l) * k, p.y, p.z + (d.z / l) * k);
  }
  // world-space linear gradient across a cylinder's visible width
  function cylGradient(ctx, cam, c, r, y, st, albedo, n = 9, extra) {
    const right = cam.right;
    // view direction to the cylinder axis, flattened
    const vd = norm(V(c.x - cam.pos.x, 0, c.z - cam.pos.z));
    const side = norm(V(vd.z, 0, -vd.x)); // perpendicular, points right-ish
    const pl = cam.p(V(c.x - side.x * r, y, c.z - side.z * r)), pr = cam.p(V(c.x + side.x * r, y, c.z + side.z * r));
    const g = ctx.createLinearGradient(pl.x, pl.y, pr.x, pr.y);
    for (let i = 0; i <= n; i++) {
      const u = i / n;                       // 0 = left silhouette, 1 = right
      const ang = Math.PI * u;              // sweep the front half
      const nrm = norm(add(mul(side, -Math.cos(ang)), mul(vd, -Math.sin(ang))));
      const p = V(c.x + nrm.x * r, y, c.z + nrm.z * r);
      let col = shadeCol(albedo, p, nrm, st);
      if (extra) col = extra(col, nrm, u);
      g.addColorStop(u, css(col));
    }
    return g;
  }

  // ---- shell: floor, side walls, ceiling, back wall + window ------------------
  function drawShell(ctx, cam, st) {
    const wallAlb = [0.42, 0.4, 0.38];
    // floor
    const fl = [V(-175, 0, -200), V(175, 0, -200), V(175, 0, WALL_Z), V(-175, 0, WALL_Z)];
    MV.fillPoly(ctx, cam, fl, css(shadeCol([0.16, 0.11, 0.08], V(0, 0, 200), V(0, 1, 0), st)));
    ctx.save();
    if (clipPoly(ctx, cam, fl)) {
      ctx.globalCompositeOperation = 'lighter';
      MV.planePool(ctx, cam, V(10, 0, 205), 120, cprod([0.16, 0.11, 0.08], LAMP_COL), 0.35 * st.lampI);
      // cool sheen of the window on the floorboards
      MV.planePool(ctx, cam, V(0, 0, 265), 110, [0.05, 0.065, 0.09], 0.6 * st.winI);
    }
    ctx.restore();
    // side walls + ceiling
    const lw = [V(-175, 0, -200), V(-175, 0, WALL_Z), V(-175, CEIL, WALL_Z), V(-175, CEIL, -200)];
    const rw = [V(175, 0, -200), V(175, CEIL, -200), V(175, CEIL, WALL_Z), V(175, 0, WALL_Z)];
    const ce = [V(-175, CEIL, -200), V(-175, CEIL, WALL_Z), V(175, CEIL, WALL_Z), V(175, CEIL, -200)];
    for (const [pts, n, at] of [[lw, V(1, 0, 0), V(-175, 120, 200)], [rw, V(-1, 0, 0), V(175, 120, 200)], [ce, V(0, -1, 0), V(0, CEIL, 220)]]) {
      const sp = MV.projectPoly(cam, pts);
      if (!sp) continue;
      const near = cam.p(V(at.x, at.y, 0)), far = cam.p(at);
      const g = ctx.createLinearGradient(near.x, near.y, far.x, far.y);
      g.addColorStop(0, css(cmul(shadeCol(wallAlb, at, n, st), 0.35)));
      g.addColorStop(1, css(shadeCol(wallAlb, at, n, st)));
      ctx.beginPath(); MV.pathPoly(ctx, sp); ctx.fillStyle = g; ctx.fill();
    }
    // car light sweeping across the ceiling (window image cast up from the street)
    if (st.sweeps && st.sweeps.length) {
      ctx.save();
      if (clipPoly(ctx, cam, ce)) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.filter = `blur(${Math.max(2, cam.px(10, 200)).toFixed(1)}px)`;
        for (const sw of st.sweeps) {
          for (const pane of [[WIN.x0 + 5, -2.5], [2.5, WIN.x1 - 5]]) {
            const quad = [V(pane[0], WIN.y0 + 5, GZ), V(pane[1], WIN.y0 + 5, GZ), V(pane[1], WIN.y1 - 5, GZ), V(pane[0], WIN.y1 - 5, GZ)].map((w) => {
              const k = (CEIL - sw.src.y) / (w.y - sw.src.y);
              return add(sw.src, mul(sub(w, sw.src), k));
            });
            MV.fillPoly(ctx, cam, quad, css(sw.col, sw.a));
          }
        }
      }
      ctx.restore();
    }
    // back wall with the window cut out
    const wall = [V(-175, 0, WALL_Z), V(175, 0, WALL_Z), V(175, CEIL, WALL_Z), V(-175, CEIL, WALL_Z)];
    const hole = [V(WIN.x0, WIN.y0, WALL_Z), V(WIN.x0, WIN.y1, WALL_Z), V(WIN.x1, WIN.y1, WALL_Z), V(WIN.x1, WIN.y0, WALL_Z)];
    const sw = MV.projectPoly(cam, wall), sh = MV.projectPoly(cam, hole);
    if (sw && sh) {
      ctx.save();
      ctx.beginPath(); MV.pathPoly(ctx, sw); MV.pathPoly(ctx, sh);
      ctx.fillStyle = css(shadeCol(wallAlb, V(0, 160, WALL_Z), V(0, 0, -1), st));
      ctx.fill('evenodd');
      ctx.clip('evenodd');
      if (st.lampI > 0.002) {
        ctx.globalCompositeOperation = 'lighter';
        const wcol = cprod(wallAlb, LAMP_COL);
        // bright arc thrown by the shade onto the wall just above the desk
        let { g, s, R } = MV.worldRadial(ctx, cam, V(30, 79, WALL_Z), 52, [[0, css(wcol, 0.62 * st.lampI)], [0.45, css(wcol, 0.3 * st.lampI)], [1, css(wcol, 0)]]);
        ctx.fillStyle = g; ctx.fillRect(s.x - R, s.y - R, 2 * R, 2 * R);
        // soft leak above the shade
        ({ g, s, R } = MV.worldRadial(ctx, cam, V(42, 140, WALL_Z), 75, [[0, css(wcol, 0.14 * st.lampI)], [1, css(wcol, 0)]]));
        ctx.fillStyle = g; ctx.fillRect(s.x - R, s.y - R, 2 * R, 2 * R);
      }
      ctx.restore();
    }
    // reveal (inner faces of the window opening), lit by the night outside
    const rv = [
      [[V(WIN.x0, WIN.y0, WALL_Z), V(WIN.x0, WIN.y0, GZ), V(WIN.x0, WIN.y1, GZ), V(WIN.x0, WIN.y1, WALL_Z)], V(1, 0, 0)],
      [[V(WIN.x1, WIN.y0, WALL_Z), V(WIN.x1, WIN.y1, WALL_Z), V(WIN.x1, WIN.y1, GZ), V(WIN.x1, WIN.y0, GZ)], V(-1, 0, 0)],
      [[V(WIN.x0, WIN.y1, WALL_Z), V(WIN.x0, WIN.y1, GZ), V(WIN.x1, WIN.y1, GZ), V(WIN.x1, WIN.y1, WALL_Z)], V(0, -1, 0)],
    ];
    for (const [pts, n] of rv) {
      if (dot(n, sub(cam.pos, pts[0])) <= 0) continue;
      const a = cam.p(pts[0]), b = cam.p(pts[1]);
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const base = shadeCol([0.45, 0.44, 0.43], pts[0], n, st);
      g.addColorStop(0, css(base)); g.addColorStop(1, css(cadd(base, cmul(WIN_COL, 0.16 * st.winI))));
      MV.fillPoly(ctx, cam, pts, g);
    }
  }

  function drawFrame(ctx, cam, st) {
    const alb = [0.7, 0.69, 0.66];
    const shade = (name, n, c) => {
      let col = shadeCol(alb, c, n, st);
      if (name !== 'front') col = cadd(cmul(col, 0.8), cmul(WIN_COL, 0.12 * st.winI));
      return css(col);
    };
    const z0 = GZ - 3, z1 = GZ + 0.5;
    MV.drawBox(ctx, cam, V(WIN.x0, WIN.y0, z0), V(WIN.x0 + 5, WIN.y1, z1), shade);
    MV.drawBox(ctx, cam, V(WIN.x1 - 5, WIN.y0, z0), V(WIN.x1, WIN.y1, z1), shade);
    MV.drawBox(ctx, cam, V(WIN.x0, WIN.y1 - 5, z0), V(WIN.x1, WIN.y1, z1), shade);
    MV.drawBox(ctx, cam, V(WIN.x0, WIN.y0, z0), V(WIN.x1, WIN.y0 + 5, z1), shade);
    MV.drawBox(ctx, cam, V(-2.5, WIN.y0, z0 - 0.5), V(2.5, WIN.y1, z1), shade);
    // window latch
    MV.drawBox(ctx, cam, V(-1.6, 150, z0 - 2.2), V(1.6, 156, z0 - 0.5), (n, nn, c) => css(cadd(shadeCol([0.5, 0.45, 0.38], c, nn, st), [0.02, 0.02, 0.02])));
    // sill board
    const sillAlb = [0.66, 0.64, 0.6];
    MV.drawBox(ctx, cam, V(WIN.x0 - 9, WIN.y0 - 3, WALL_Z - 13), V(WIN.x1 + 9, WIN.y0, GZ - 3), (name, n, c) => {
      let col = shadeCol(sillAlb, c, n, st);
      if (name === 'top') col = cadd(col, cmul(WIN_COL, 0.1 * st.winI));
      return css(col);
    });
    // lamp light on the sill top
    ctx.save();
    if (clipPoly(ctx, cam, [V(WIN.x0 - 9, WIN.y0, WALL_Z - 13), V(WIN.x1 + 9, WIN.y0, WALL_Z - 13), V(WIN.x1 + 9, WIN.y0, GZ - 3), V(WIN.x0 - 9, WIN.y0, GZ - 3)])) lampPool(ctx, cam, WIN.y0, sillAlb, st, 0.55);
    ctx.restore();
  }

  function drawCurtains(ctx, cam, st) {
    const rod = [V(-160, 243, WALL_Z - 8), V(160, 243, WALL_Z - 8)];
    MV.strokeLine(ctx, cam, rod, 1.6, css(shadeCol([0.2, 0.18, 0.16], V(0, 243, 280), V(0, 0, -1), st)));
    for (const [x0, x1, seed] of [[-146, -97, 3], [97, 132, 9]]) {
      const z = WALL_Z - 6;
      const pts = [V(x0, 30, z), V(x1, 30, z), V(x1 + 1, 241, z), V(x0 - 1, 241, z)];
      const sp = MV.projectPoly(cam, pts);
      if (!sp) continue;
      const a = cam.p(V(x0, 150, z)), b = cam.p(V(x1, 150, z));
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const alb = [0.34, 0.36, 0.41];
      const N = 18;
      for (let i = 0; i <= N; i++) {
        const u = i / N, x = lerp(x0, x1, u);
        const fold = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * ((x1 - x0) / 11) + seed);
        const n = norm(V(Math.cos(fold * 2.2 - 1.1) * 0.8, 0, -1));
        let col = shadeCol(alb, V(x, 120, z), n, st);
        // translucent edge next to the window glows cool
        const edge = x0 < 0 ? smooth(x1 - 14, x1, x) : 1 - smooth(x0, x0 + 14, x);
        col = cadd(cmul(col, 0.55 + 0.45 * fold), cmul(WIN_COL, edge * 0.12 * st.winI));
        g.addColorStop(u, css(col));
      }
      ctx.beginPath(); MV.pathPoly(ctx, sp); ctx.fillStyle = g; ctx.fill();
      // darker toward the floor
      const top = cam.p(V(x0, 241, z)), bot = cam.p(V(x0, 30, z));
      const vg = ctx.createLinearGradient(0, top.y, 0, bot.y);
      vg.addColorStop(0, 'rgba(0,0,0,0.25)'); vg.addColorStop(0.4, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = vg; ctx.fill();
    }
  }

  // plant on the sill (pothos), polaroid leaning on the glass
  function drawSill(ctx, cam, st) {
    const y = WIN.y0;
    // polaroid — the only daylight in the room: a faded summer photo, face out
    const pz = GZ - 5, px = -58, lean = 0.22;
    const pw = 8.8, ph = 10.7;
    const P = (u, v) => V(px + u, y + v * Math.cos(lean), pz - 1 + v * Math.sin(lean));
    const fr = [P(0, 0), P(pw, 0), P(pw, ph), P(0, ph)];
    MV.fillPoly(ctx, cam, fr, css(shadeCol([0.78, 0.76, 0.72], V(px + 4, y + 5, pz), V(0, 0.2, -1), st)));
    const ph0 = [P(0.6, 2.6), P(pw - 0.6, 2.6), P(pw - 0.6, ph - 0.6), P(0.6, ph - 0.6)];
    const sp = MV.projectPoly(cam, ph0);
    if (sp) {
      const g = ctx.createLinearGradient(sp[3].x, sp[3].y, sp[0].x, sp[0].y);
      const k = lightAt(V(px + 4, y + 5, pz), V(0, 0.2, -1), st);
      const L = Math.min(1, (k[0] + k[1] + k[2]) / 1.4);
      g.addColorStop(0, css(cmul([0.62, 0.7, 0.78], L)));
      g.addColorStop(0.55, css(cmul([0.72, 0.62, 0.45], L)));
      g.addColorStop(1, css(cmul([0.4, 0.34, 0.24], L)));
      ctx.beginPath(); MV.pathPoly(ctx, sp); ctx.fillStyle = g; ctx.fill();
      // two blurred figures on a beach, too small and soft to resolve
      ctx.fillStyle = css(cmul([0.22, 0.16, 0.12], L * 1.2), 0.8);
      for (const [u, h] of [[3.3, 3.4], [5.3, 3.1]]) {
        const q = MV.projectPoly(cam, [P(u - 0.45, 3.4), P(u + 0.45, 3.4), P(u + 0.4, 3.4 + h), P(u - 0.4, 3.4 + h)]);
        if (q) { ctx.beginPath(); MV.pathPoly(ctx, q); ctx.fill(); }
      }
    }
    // pot
    const pc = V(70, y, GZ - 9);
    const pot = [];
    for (const p of MV.circleXZ(V(pc.x, y, pc.z), 4.6, 20, Math.PI, Math.PI * 2)) pot.push(p);
    for (const p of MV.circleXZ(V(pc.x, y + 10, pc.z), 5.6, 20, Math.PI, Math.PI * 2).reverse()) pot.push(p);
    MV.fillPoly(ctx, cam, pot, cylGradient(ctx, cam, pc, 5.2, y + 5, st, [0.55, 0.32, 0.22]));
    // leaves: dark heart shapes on arcing stems, silhouetted against the city
    const rng = SR.makeRng(4242);
    const sway = 0.6 * Math.sin(st.t * 0.4);
    for (let i = 0; i < 11; i++) {
      const ang = rng.range(-2.6, 0.5), reach = rng.range(6, 22), up = rng.range(4, 20);
      const tip = V(pc.x + Math.cos(ang) * reach + sway * (i % 3) * 0.2, y + 10 + up - (reach > 16 ? reach * 0.6 : 0), pc.z - 2 + Math.sin(ang) * 6);
      MV.strokeLine(ctx, cam, [V(pc.x, y + 9, pc.z), V((pc.x + tip.x) / 2, y + 12 + up * 0.8, (pc.z + tip.z) / 2), tip], 0.35, css(shadeCol([0.08, 0.12, 0.06], tip, null, st)));
      const s = rng.range(2.6, 4.2), a = ang + rng.range(-0.6, 0.6);
      const leaf = [];
      for (let k = 0; k <= 12; k++) {
        const u = (k / 12) * Math.PI * 2;
        const r = s * (0.55 + 0.45 * Math.cos(u)) ;
        leaf.push(V(tip.x + Math.cos(a) * r * Math.cos(u) * 1.2, tip.y + Math.sin(u) * s * 0.55 + r * 0.25, tip.z + Math.sin(a) * r * 0.4));
      }
      const col = shadeCol([0.1, 0.17, 0.08], tip, V(0, 0.3, -1), st, { spill: 0.15 });
      MV.fillPoly(ctx, cam, leaf, css(col));
    }
  }

  // ---- the desk and everything flat on it ---------------------------------------
  function drawDesk(ctx, cam, st) {
    const wood = [0.34, 0.235, 0.16];
    const shade = (name, n, c) => css(shadeCol(name === 'top' ? wood : cmul(wood, 0.8), c, n, st, { spill: 0.02 }));
    // legs + apron
    for (const x of [DESK.x0 + 2, DESK.x1 - 6]) for (const z of [DESK.z0 + 2, DESK.z1 - 6]) MV.drawBox(ctx, cam, V(x, 0, z), V(x + 4, 73, z + 4), shade);
    MV.drawBox(ctx, cam, V(DESK.x0 + 2, 64, DESK.z0 + 2), V(DESK.x1 - 2, 73, DESK.z0 + 4), shade);
    MV.drawBox(ctx, cam, V(DESK.x0, 73, DESK.z0), V(DESK.x1, DESK.y, DESK.z1), shade);
    const top = [V(DESK.x0, DESK.y, DESK.z0), V(DESK.x1, DESK.y, DESK.z0), V(DESK.x1, DESK.y, DESK.z1), V(DESK.x0, DESK.y, DESK.z1)];
    ctx.save();
    if (clipPoly(ctx, cam, top)) {
      // wood grain (multiply, before the light so it reads in shadow too)
      ctx.globalCompositeOperation = 'multiply';
      const rng = SR.makeRng(77);
      for (let i = 0; i < 34; i++) {
        const z = rng.range(DESK.z0, DESK.z1), wob = rng.range(0.2, 0.9), ph = rng.range(0, 6);
        const x0 = rng.range(DESK.x0, DESK.x1 - 40), x1 = Math.min(DESK.x1, x0 + rng.range(40, 160));
        const pts = [];
        for (let x = x0; x <= x1; x += 6) pts.push(V(x, DESK.y, z + Math.sin(x * 0.03 + ph) * wob));
        MV.strokeLine(ctx, cam, pts, rng.range(0.1, 0.35), `rgba(${rng.int(150, 200)},${rng.int(120, 150)},${rng.int(95, 120)},${rng.range(0.35, 0.6).toFixed(2)})`, 'butt');
      }
      // two plank seams
      for (const z of [242.5, 265.5]) MV.strokeLine(ctx, cam, [V(DESK.x0, DESK.y, z), V(DESK.x1, DESK.y, z)], 0.18, 'rgba(60,40,30,0.7)', 'butt');
      ctx.globalCompositeOperation = 'source-over';
      lampPool(ctx, cam, DESK.y, wood, st, 1);
      // a faint varnish sheen of the window along the back of the desk
      ctx.globalCompositeOperation = 'lighter';
      MV.planePool(ctx, cam, V(10, DESK.y, 290), 60, [0.08, 0.1, 0.14], 0.7 * st.winI);
      ctx.globalCompositeOperation = 'source-over';
      // old coffee ring — it's been a long night
      MV.strokeLine(ctx, cam, MV.circleXZ(V(5, DESK.y, 233), 3.9, 30), 0.25, 'rgba(40,20,8,0.3)');
      // contact + cast shadows
      const cup = st.cup;
      const lift = clamp(1 - (cup.pos.y - DESK.y) / 10);
      if (lift > 0) {
        shadow(ctx, cam, V(cup.pos.x, DESK.y, cup.pos.z), 5.8, 5.8, 0.5 * lift);
        shadow(ctx, cam, castOffset(V(cup.pos.x, DESK.y, cup.pos.z), 7), 7, 4.5, 0.35 * lift * st.lampI);
      }
      shadow(ctx, cam, V(-70, DESK.y, 263), 22, 15, 0.45);
      shadow(ctx, cam, castOffset(V(-70, DESK.y, 263), 8), 22, 14, 0.3 * st.lampI);
      shadow(ctx, cam, V(-96, DESK.y, 276), 15, 15, 0.5);
      shadow(ctx, cam, LAMP.base, 10, 10, 0.5);
      shadow(ctx, cam, V(92, DESK.y, 281), 9, 6, 0.5);
      shadow(ctx, cam, castOffset(V(-17, DESK.y, 248), 3), 22, 14, 0.25);
    }
    ctx.restore();
    // front edge highlight where the pool reaches it
    if (st.lampI > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = cam.p(V(-70, DESK.y, DESK.z0)), b = cam.p(V(50, DESK.y, DESK.z0)), m = cam.p(V(-14, DESK.y, DESK.z0));
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      g.addColorStop(0, 'rgba(255,170,90,0)'); g.addColorStop(0.45, css([1, 0.62, 0.32], 0.22 * st.lampI)); g.addColorStop(1, 'rgba(255,170,90,0)');
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.7, cam.px(0.35, m.z));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
    }
    drawNotebook(ctx, cam, st);
    drawLaptop(ctx, cam, st);
    drawCoaster(ctx, cam, st);
  }

  // open notebook: the theme's first phrase, pencilled onto a staff
  const NB = { c: V(-17, DESK.y + 0.25, 248), w: 38, d: 25, yaw: 0.06 };
  function nbPoint(u, v, lift = 0) { // u: -1..1 across, v: -1..1 depth
    const c = Math.cos(NB.yaw), s = Math.sin(NB.yaw);
    const x = (u * NB.w) / 2, z = (v * NB.d) / 2;
    const curl = 0.45 * (1 - Math.pow(Math.abs(u) * 2 - 1, 2)) * (Math.abs(u) > 0.02 ? 1 : 0);
    return V(NB.c.x + x * c - z * s, NB.c.y + lift + curl * 0.6, NB.c.z + x * s + z * c);
  }
  function drawNotebook(ctx, cam, st) {
    const paper = [0.8, 0.76, 0.68];
    // cover edge peeking out
    MV.fillPoly(ctx, cam, [nbPoint(-1.03, -1.04, -0.2), nbPoint(1.03, -1.04, -0.2), nbPoint(1.03, 1.04, -0.2), nbPoint(-1.03, 1.04, -0.2)], css(shadeCol([0.18, 0.1, 0.07], NB.c, V(0, 1, 0), st)));
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) pts.push(nbPoint(side < 0 ? -1 + i / 8 : i / 8, -1));
      for (let i = 8; i >= 0; i--) pts.push(nbPoint(side < 0 ? -1 + i / 8 : i / 8, 1));
      ctx.save();
      const sp = MV.fillPoly(ctx, cam, pts, css(shadeCol(paper, NB.c, V(0, 1, 0), st)));
      if (sp) {
        ctx.beginPath(); MV.pathPoly(ctx, sp); ctx.clip();
        lampPool(ctx, cam, NB.c.y, paper, st, 1);
        // gutter shadow
        const g0 = cam.p(nbPoint(0, 0)), g1 = cam.p(nbPoint(side * 0.25, 0));
        const gg = ctx.createLinearGradient(g0.x, g0.y, g1.x, g1.y);
        gg.addColorStop(0, 'rgba(30,18,10,0.35)'); gg.addColorStop(1, 'rgba(30,18,10,0)');
        ctx.fillStyle = gg; ctx.fillRect(0, 0, cam.W, cam.H);
        ctx.globalCompositeOperation = 'multiply';
        if (side < 0) drawScribbles(ctx, cam);
        else drawStaff(ctx, cam, st);
      }
      ctx.restore();
    }
    // pencil across the right page
    const p0 = nbPoint(0.18, 0.85, 0.5), p1 = nbPoint(0.82, -0.35, 0.5);
    MV.strokeLine(ctx, cam, [p0, p1], 0.75, css(shadeCol([0.55, 0.42, 0.12], p0, V(0, 1, 0), st)), 'butt');
    const tipD = sub(p1, p0), tl = len(tipD);
    const tip0 = add(p1, mul(tipD, 1.6 / tl)), tip1 = add(p1, mul(tipD, 2.8 / tl));
    MV.strokeLine(ctx, cam, [p1, tip0], 0.6, css(shadeCol([0.7, 0.55, 0.38], p1, V(0, 1, 0), st)), 'butt');
    MV.strokeLine(ctx, cam, [tip0, tip1], 0.25, css(shadeCol([0.1, 0.1, 0.1], p1, V(0, 1, 0), st)), 'round');
  }
  function drawScribbles(ctx, cam) {
    const rng = SR.makeRng(91);
    for (let line = 0; line < 9; line++) {
      const v = 0.78 - line * 0.17;
      const u1 = -0.92 + rng.range(0.4, 0.82);
      const pts = [];
      for (let u = -0.88; u < u1; u += 0.02) pts.push(nbPoint(u, v + 0.012 * Math.sin(u * 90 + line * 7) + 0.01 * rng.range(-1, 1)));
      if (pts.length > 1) MV.strokeLine(ctx, cam, pts, 0.09, 'rgba(70,64,60,0.55)');
    }
    // a crossed-out line
    MV.strokeLine(ctx, cam, [nbPoint(-0.86, -0.56), nbPoint(-0.4, -0.52)], 0.1, 'rgba(60,55,50,0.6)');
  }
  function drawStaff(ctx, cam, st) {
    // bars 3-6 (theme phrase 1) then bars 7-10, from the release's score
    const staves = [
      { v: 0.55, notes: [[64, 1 / 8], [69, 1 / 8], [72, 3 / 8], [71, 1 / 8], [69, 3 / 4], [64, 1 / 8], [67, 1 / 8], [76, 3 / 8], [74, 1 / 8], [71, 3 / 4]] },
      { v: -0.15, notes: [[64, 1 / 8], [69, 1 / 8], [72, 3 / 8], [74, 1 / 8], [76, 3 / 8], [74, 1 / 8], [72, 1 / 2], [67, 1 / 8], [72, 1 / 8], [71, 3 / 8], [69, 1 / 8], [67, 3 / 8], [64, 5 / 8]] },
    ];
    const STEP = { 64: 0, 65: 1, 67: 2, 69: 3, 71: 4, 72: 5, 74: 6, 76: 7, 77: 8, 79: 9 };
    const sp = 0.045; // staff space in v units
    const ink = 'rgba(62,56,52,0.75)';
    for (const sf of staves) {
      for (let l = 0; l < 5; l++) MV.strokeLine(ctx, cam, [nbPoint(0.07, sf.v + l * sp), nbPoint(0.95, sf.v + l * sp)], 0.06, 'rgba(70,64,60,0.45)', 'butt');
      // treble-clef-ish squiggle
      const cl = [];
      for (let k = 0; k <= 40; k++) { const a = k / 40; cl.push(nbPoint(0.12 + 0.025 * Math.sin(a * 14), sf.v - sp + a * sp * 6 + 0.01 * Math.cos(a * 14))); }
      MV.strokeLine(ctx, cam, cl, 0.08, ink);
      let u = 0.2, total = 0;
      for (const [pitch, dur] of sf.notes) {
        const v = sf.v + (STEP[pitch] * sp) / 2;
        const head = nbPoint(u, v);
        const hollow = dur >= 1 / 2;
        const ring = MV.circleXZ(head, 0.32, 14);
        const sp2 = MV.projectPoly(cam, ring);
        if (sp2) {
          ctx.beginPath(); MV.pathPoly(ctx, sp2);
          if (hollow) { ctx.lineWidth = Math.max(0.6, cam.px(0.08, sp2[0].z)); ctx.strokeStyle = ink; ctx.stroke(); }
          else { ctx.fillStyle = ink; ctx.fill(); }
        }
        if (dur < 1) MV.strokeLine(ctx, cam, [nbPoint(u + 0.012, v), nbPoint(u + 0.012, v + sp * 3.3)], 0.05, ink, 'butt');
        if (dur === 3 / 8 || dur === 3 / 4) MV.strokeLine(ctx, cam, [nbPoint(u + 0.03, v + 0.01), nbPoint(u + 0.032, v + 0.011)], 0.12, ink);
        u += 0.05 + dur * 0.16;
        total += dur;
        if (Math.abs(total - Math.round(total)) < 1e-6 && total > 0) {
          MV.strokeLine(ctx, cam, [nbPoint(u - 0.02, sf.v), nbPoint(u - 0.02, sf.v + 4 * sp)], 0.05, 'rgba(70,64,60,0.6)', 'butt');
          u += 0.02;
        }
      }
    }
  }

  function drawLaptop(ctx, cam, st) {
    const o = V(-70, DESK.y, 263), yaw = 0.12;
    const alu = [0.24, 0.245, 0.26];
    MV.drawYawBox(ctx, cam, o, yaw, V(-18, 0, -12), V(18, 1.7, 12), (name, n, c) => {
      let col = shadeCol(alu, c, n, st);
      if (name === 'top') col = cadd(col, cmul(WIN_COL, 0.05 * st.winI));
      if (name === 'front') col = cmul(col, 0.7);
      return css(col);
    });
    // lid sheen: the window reflected in the brushed aluminium
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const R = (x, z) => V(o.x + x * cs - z * sn, o.y + 1.75, o.z + x * sn + z * cs);
    ctx.save();
    if (clipPoly(ctx, cam, [R(-18, -12), R(18, -12), R(18, 12), R(-18, 12)])) {
      ctx.globalCompositeOperation = 'lighter';
      const a = cam.p(R(0, 12)), b = cam.p(R(0, -12));
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      g.addColorStop(0, css([0.1, 0.12, 0.16], 0.9 * st.winI)); g.addColorStop(0.6, css([0.03, 0.035, 0.05], 0.5)); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cam.W, cam.H);
      MV.planePool(ctx, cam, R(-14, -4), 18, cprod(alu, LAMP_COL), 0.5 * st.lampI);
    }
    ctx.restore();
    // sleep LED, breathing once per bar of the music
    const led = R(0, -12.15);
    const k = st.ledI;
    if (k > 0.004) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      MV.glow(ctx, cam, V(led.x, led.y - 0.9, led.z), 0.9, [0.85, 0.9, 1.0], 0.9 * k);
      MV.glow(ctx, cam, V(led.x, led.y - 0.9, led.z), 3.5, [0.6, 0.7, 1.0], 0.18 * k);
      ctx.restore();
    }
  }

  function drawCoaster(ctx, cam, st) {
    const c = V(CUP_HOME.x, DESK.y + 0.3, CUP_HOME.z);
    const ring = MV.circleXZ(c, 5.4, 36);
    MV.fillPoly(ctx, cam, ring, css(shadeCol([0.3, 0.24, 0.19], c, V(0, 1, 0), st)));
    ctx.save();
    const sp = MV.projectPoly(cam, ring);
    if (sp) { ctx.beginPath(); MV.pathPoly(ctx, sp); ctx.clip(); lampPool(ctx, cam, c.y, [0.3, 0.24, 0.19], st, 0.6); }
    ctx.restore();
  }

  // ---- upright things on the desk ------------------------------------------------
  function drawBooks(ctx, cam, st) {
    const books = [[0, 3.4, [0.36, 0.13, 0.11], 0.04], [3.4, 2.7, [0.12, 0.22, 0.24], -0.06], [6.1, 3.8, [0.48, 0.38, 0.2], 0.03]];
    for (const [y0, h, alb, yaw] of books) {
      MV.drawYawBox(ctx, cam, V(-96, DESK.y + y0, 276), yaw, V(-12, 0, -9), V(12, h, 9), (name, n, c) => {
        let col = shadeCol(name === 'front' || name === 'right' ? [0.7, 0.66, 0.58] : alb, c, n, st);
        if (name === 'left' || name === 'back') col = shadeCol(alb, c, n, st);
        if (name === 'front') col = cmix(col, shadeCol(alb, c, n, st), 0.35);
        return css(col);
      });
    }
  }

  function drawClock(ctx, cam, st) {
    const o = V(92, DESK.y, 281);
    MV.drawBox(ctx, cam, V(o.x - 6.5, o.y, o.z - 3), V(o.x + 6.5, o.y + 6.5, o.z + 3), (name, n, c) => css(shadeCol([0.08, 0.08, 0.085], c, n, st)));
    // seven-segment digits on the front face: "2:07" (later "2:58")
    const digits = st.clock;
    const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
    const z = o.z - 3.05, cy = o.y + 3.3, hgt = 3.0, wd = 1.5;
    const col = [1.0, 0.5, 0.18];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const seg = (x, s) => {
      const L = [x, cy + hgt / 2], R = [x + wd, cy + hgt / 2], ML = [x, cy], MR = [x + wd, cy], BL = [x, cy - hgt / 2], BR = [x + wd, cy - hgt / 2];
      const segs = { a: [L, R], b: [R, MR], c: [MR, BR], d: [BL, BR], e: [ML, BL], f: [L, ML], g: [ML, MR] };
      for (const ch of s) { const [p, q] = segs[ch]; MV.strokeLine(ctx, cam, [V(p[0], p[1], z), V(q[0], q[1], z)], 0.28, css(col, 0.85), 'round'); }
    };
    const xs = [o.x - 4.8, o.x - 0.6, o.x + 1.6 + 0.4];
    seg(o.x - 4.6, SEG[digits[0]]);
    seg(o.x - 0.5, SEG[digits[1]]);
    seg(o.x + 2.3, SEG[digits[2]]);
    if (Math.floor(st.t) % 2 === 0) { MV.glow(ctx, cam, V(o.x - 1.7, cy + 0.7, z), 0.25, col, 0.9); MV.glow(ctx, cam, V(o.x - 1.7, cy - 0.7, z), 0.25, col, 0.9); }
    MV.glow(ctx, cam, V(o.x, cy, z - 0.5), 7, col, 0.08);
    ctx.restore();
  }

  function drawLamp(ctx, cam, st) {
    const metal = [0.1, 0.12, 0.1];
    // base
    const b = LAMP.base;
    const base = [...MV.circleXZ(V(b.x, b.y, b.z), 8, 24, Math.PI, Math.PI * 2), ...MV.circleXZ(V(b.x, b.y + 2.4, b.z), 7.4, 24, Math.PI, Math.PI * 2).reverse()];
    MV.fillPoly(ctx, cam, base, cylGradient(ctx, cam, b, 7.8, b.y + 1, st, metal));
    MV.fillPoly(ctx, cam, MV.circleXZ(V(b.x, b.y + 2.4, b.z), 7.4, 24), css(shadeCol(metal, V(b.x, b.y + 2.4, b.z), V(0, 1, 0), st)));
    // arms (rim-lit by its own bulb)
    const arm = css(shadeCol([0.16, 0.17, 0.16], LAMP.elbow, V(0.3, 0, -1), st, { spill: 0.4 }));
    MV.strokeLine(ctx, cam, [V(b.x, b.y + 2, b.z), LAMP.elbow], 1.1, arm);
    MV.strokeLine(ctx, cam, [LAMP.elbow, LAMP.joint], 1.0, arm);
    MV.glow(ctx, cam, LAMP.elbow, 1.1, [0.2, 0.2, 0.2], 0.6);
    // shade: cone from the joint to the opening rim
    const ax = LAMP.axis;
    const u = norm(MV.cross(ax, V(0, 1, 0)).x === 0 ? V(1, 0, 0) : MV.cross(ax, V(0, 1, 0)));
    const w = MV.cross(ax, u);
    const rim = [];
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; rim.push(add(LAMP.open, add(mul(u, Math.cos(a) * LAMP.openR), mul(w, Math.sin(a) * LAMP.openR)))); }
    const apex = add(LAMP.joint, mul(ax, 2));
    const sp = rim.map((p) => cam.p(p)), ap = cam.p(apex);
    // convex hull of apex + rim (screen space)
    // a domed shade: the rim, a narrower ring near the top, and the apex
    const neck = rim.map((p) => cam.p(add(apex, add(mul(sub(p, LAMP.open), 0.42), mul(ax, 2.2)))));
    const hull = convexHull([...sp, ap, ...neck]);
    ctx.beginPath(); hull.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
    const lg = ctx.createLinearGradient(ap.x, ap.y, cam.p(LAMP.open).x, cam.p(LAMP.open).y);
    const shadeAlb = [0.16, 0.22, 0.17];
    lg.addColorStop(0, css(shadeCol(shadeAlb, apex, V(0, 1, -0.3), st)));
    lg.addColorStop(1, css(cadd(shadeCol(shadeAlb, LAMP.open, V(-0.3, 0.6, -1), st), cmul(LAMP_COL, 0.05 * st.lampI))));
    ctx.fillStyle = lg; ctx.fill();
    // inside of the shade + bulb, visible through the opening if it faces us
    const facing = -dot(ax, norm(sub(LAMP.open, cam.pos)));
    if (facing > -0.2) {
      const k = clamp((facing + 0.2) / 0.5);
      ctx.save();
      ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
      ctx.fillStyle = css(cadd(cmul([0.9, 0.6, 0.35], 0.95 * st.lampI), [0.03, 0.03, 0.03]), 0.5 + 0.5 * k);
      ctx.fill();
      ctx.restore();
    }
    // rim highlight
    ctx.save();
    ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
    ctx.lineWidth = Math.max(0.7, cam.px(0.35, sp[0].z)); ctx.strokeStyle = css(cadd(cmul([1, 0.66, 0.36], 0.75 * st.lampI), [0.05, 0.05, 0.05]));
    ctx.stroke();
    ctx.restore();
  }
  function convexHull(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  // ---- the cup ----------------------------------------------------------------------
  // st.cup = { pos (base centre), tilt?, rot (handle angle), fill (0..1) }
  function drawCup(ctx, cam, st) {
    const { pos, rot } = st.cup;
    const H = 9.4, rb = 3.75, rt = 4.25;
    const cer = [0.84, 0.8, 0.72];
    const top = V(pos.x, pos.y + H, pos.z);
    const rimCol = (col, n, u) => cadd(col, cmul(WIN_COL, 0.25 * st.winI * Math.pow(Math.max(0, n.z), 3)));
    // handle (behind/right): drawn first if on the far side
    const hAng = rot;
    const hx = Math.cos(hAng), hz = Math.sin(hAng);
    const handle = [];
    for (let i = 0; i <= 18; i++) {
      const a = -Math.PI / 2 + (i / 18) * Math.PI;
      const out = rt - 0.2 + 2.6 * Math.cos(a);
      handle.push(V(pos.x + hx * out, pos.y + 4.9 + 3.0 * Math.sin(a), pos.z + hz * out));
    }
    const handleFar = dot(V(hx, 0, hz), cam.fwd) > 0.15;
    const handleCol = css(shadeCol(cer, add(pos, V(hx * 6, 5, hz * 6)), V(hx, 0, hz), st));
    if (handleFar) MV.strokeLine(ctx, cam, handle, 1.05, handleCol);
    // body
    const body = [...MV.circleXZ(V(pos.x, pos.y + 0.3, pos.z), rb, 28, 0, Math.PI), ...MV.circleXZ(top, rt, 28, 0, Math.PI).reverse()];
    // choose the half facing the camera
    const vd = norm(V(pos.x - cam.pos.x, 0, pos.z - cam.pos.z));
    const base = Math.atan2(-vd.z, -vd.x) - Math.PI / 2;
    const front = [...MV.circleXZ(V(pos.x, pos.y + 0.2, pos.z), rb, 28, base, base + Math.PI), ...MV.circleXZ(top, rt, 28, base, base + Math.PI).reverse()];
    MV.fillPoly(ctx, cam, front, cylGradient(ctx, cam, V(pos.x, 0, pos.z), (rb + rt) / 2, pos.y + H * 0.55, st, cer, 11, rimCol));
    // top: rim ring, inner wall, coffee
    const rimO = MV.circleXZ(top, rt, 40), rimI = MV.circleXZ(top, rt - 0.32, 40);
    MV.fillPoly(ctx, cam, rimO, css(cadd(shadeCol(cer, top, V(0, 1, 0), st), [0.03, 0.03, 0.03])));
    MV.fillPoly(ctx, cam, rimI, css(cmul(shadeCol(cer, top, V(0, 0.2, 0.9), st), 0.8)));
    const lvl = pos.y + H * (0.3 + 0.4 * st.cup.fill);
    const cof = MV.circleXZ(V(pos.x, lvl, pos.z), rt - 0.45, 40);
    // inner wall shading: far side lit, near side in shadow (clip to inner rim)
    ctx.save();
    const ri = MV.projectPoly(cam, rimI);
    if (ri) {
      ctx.beginPath(); MV.pathPoly(ctx, ri); ctx.clip();
      const csp = MV.projectPoly(cam, cof);
      if (csp) {
        ctx.beginPath(); MV.pathPoly(ctx, csp);
        const cc = cam.p(V(pos.x, lvl, pos.z));
        const coffee = [0.09, 0.045, 0.02];
        const g = ctx.createRadialGradient(cc.x, cc.y, 0, cc.x, cc.y, Math.max(2, cam.px(rt, cc.z)));
        g.addColorStop(0, css(cadd(cmul(coffee, 0.6), cmul(LAMP_COL, 0.03 * st.lampI))));
        g.addColorStop(1, css(cmul(coffee, 0.5)));
        ctx.fillStyle = g; ctx.fill();
        // a dried line where the coffee used to be
        ctx.strokeStyle = 'rgba(60,30,12,0.45)';
        const ring2 = MV.projectPoly(cam, MV.circleXZ(V(pos.x, lvl + 1.6, pos.z), rt - 0.42, 30));
        if (ring2) { ctx.beginPath(); MV.pathPoly(ctx, ring2); ctx.lineWidth = Math.max(0.5, cam.px(0.15, cc.z)); ctx.stroke(); }
        // the lamp reflected in the coffee surface
        if (st.lampI > 0.01) {
          ctx.globalCompositeOperation = 'lighter';
          const refl = V(pos.x - 1.6, lvl, pos.z + 0.4);
          MV.glow(ctx, cam, refl, 1.1, [1.0, 0.72, 0.42], 0.75 * st.lampI);
          MV.glow(ctx, cam, refl, 0.4, [1.0, 0.85, 0.65], 0.9 * st.lampI);
        }
      }
    }
    ctx.restore();
    if (!handleFar) MV.strokeLine(ctx, cam, handle, 1.05, handleCol);
    // specular on the glaze — the lamp, small and soft
    if (st.lampI > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const toL = norm(V(LAMP.bulb.x - pos.x, 0, LAMP.bulb.z - pos.z));
      const toC = norm(V(cam.pos.x - pos.x, 0, cam.pos.z - pos.z));
      const h = norm(add(toL, toC));
      const sp = V(pos.x + h.x * rt * 0.98, pos.y + H * 0.72, pos.z + h.z * rt * 0.98);
      const s1 = cam.p(sp), s2 = cam.p(V(sp.x, sp.y - 4.5, sp.z));
      const g = ctx.createLinearGradient(s1.x, s1.y, s2.x, s2.y);
      g.addColorStop(0, css([1, 0.85, 0.65], 0.55 * st.lampI)); g.addColorStop(1, css([1, 0.85, 0.65], 0));
      ctx.strokeStyle = g; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(0.8, cam.px(0.55, s1.z));
      ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
      ctx.restore();
    }
  }

  // ---- chair --------------------------------------------------------------------------
  function drawChair(ctx, cam, st) {
    const c = st.chair; // { pos, yaw }
    const wood = [0.27, 0.16, 0.1];
    const shade = (name, n, cc) => css(shadeCol(name === 'top' ? cmul(wood, 1.1) : wood, cc, n, st, { spill: 0.25 }));
    const parts = [
      [V(-20, 0, -19), V(-17, 44, -16)], [V(17, 0, -19), V(20, 44, -16)], [V(-20, 0, 16), V(-17, 44, 19)], [V(17, 0, 16), V(20, 44, 19)],
      [V(-21, 43, -20), V(21, 46, 20)],
      [V(-20, 46, -19.5), V(-17, 93, -16.5)], [V(17, 46, -19.5), V(20, 93, -16.5)],
      [V(-19, 84, -19.2), V(19, 92, -16.8)], [V(-19, 64, -18.8), V(19, 67, -17.2)],
    ];
    // sort parts far → near in view
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const W = (p) => V(c.pos.x + p.x * cs - p.z * sn, p.y, c.pos.z + p.x * sn + p.z * cs);
    parts.sort((a, b) => cam.depth(W(MV.mul(add(b[0], b[1]), 0.5))) - cam.depth(W(MV.mul(add(a[0], a[1]), 0.5))));
    for (const [mn, mx] of parts) MV.drawYawBox(ctx, cam, c.pos, c.yaw, mn, mx, shade);
  }

  // ---- foreground: a big potted plant very close to the lens, deep out of focus ------
  function drawForeground(ctx, cam, st) {
    const rng = SR.makeRng(515);
    const base = V(-150, 0, 95);
    for (let i = 0; i < 9; i++) {
      const tip = V(base.x + rng.range(-10, 55), rng.range(95, 175), base.z + rng.range(-25, 25));
      const s = rng.range(14, 24), a = rng.range(-0.9, 0.9);
      const leaf = [];
      for (let k = 0; k <= 16; k++) {
        const u = (k / 16) * Math.PI * 2;
        leaf.push(V(tip.x + Math.cos(u) * s * 0.55 * Math.cos(a) - Math.sin(u) * s * 0.9 * Math.sin(a), tip.y + Math.sin(u) * s * 0.9 * Math.cos(a) + Math.cos(u) * s * 0.55 * Math.sin(a), tip.z + Math.cos(u) * 3));
      }
      MV.strokeLine(ctx, cam, [V(base.x + 20, 60, base.z), tip], 0.8, css(shadeCol([0.06, 0.09, 0.05], tip, null, st)));
      MV.fillPoly(ctx, cam, leaf, css(shadeCol([0.07, 0.11, 0.06], tip, V(0.4, 0.3, 0.8), st, { spill: 0.3 })));
    }
  }

  global.Room = {
    WALL_Z, GZ, WIN, DESK, LAMP, CUP_HOME, LAMP_COL, WIN_COL, lightAt, shadeCol,
    drawShell, drawFrame, drawCurtains, drawSill, drawDesk, drawBooks, drawClock, drawLamp, drawCup, drawChair, drawForeground,
  };
})(window);
