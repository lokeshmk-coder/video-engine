/*
 * The person at the desk — always seen from behind, never a face.
 *
 * A small 3D skeleton (shoulders, neck, head, elbows, wrists) is projected
 * per frame. The body is drawn dark (they sit with their back to us, lit
 * from in front), then given shape only by rim light: warm from the lamp in
 * front-right of them, cool from the window above it. Hands live inside an
 * oversized hoodie's sleeves; only the fingers around the cup are drawn.
 *
 * Their face exists only as a faint reflection in the rain-covered glass,
 * soft enough that it never becomes a portrait.
 */
(function (global) {
  const { V, add, sub, mul, dot, norm, len, css, cmul, cadd, cprod, cmix, clamp, lerp, smooth, noise1 } = MV;
  const CHAIR = V(-16, 0, 214);
  const HOODIE = [0.1, 0.105, 0.125];
  const HAIR = [0.07, 0.055, 0.05];
  const SKIN = [0.66, 0.47, 0.37];

  function skeleton(P) {
    const C = P.base || CHAIR;
    const b = P.breath;
    const lean = P.lean;
    const L = V(C.x - 18, 105.5 + b * 0.4, C.z + 8 + lean);
    const R = V(C.x + 18, 106.2 + b * 0.4, C.z + 8 + lean);
    const neck = V(C.x + 0.5, 112.5 + b * 0.35, C.z + 9.5 + lean);
    const p = P.pitch, y = P.yaw;
    const head = V(neck.x + Math.sin(y) * 2 + Math.sin(p) * Math.sin(y) * 10, neck.y + Math.cos(p) * 13.5, neck.z + 2 + Math.sin(p) * 12 * Math.cos(y));
    return { C, L, R, neck, head, lElbow: P.lElbow, lWrist: P.lWrist, rElbow: P.rElbow, rWrist: P.rWrist };
  }

  function capsule(ctx, cam, a, b, r, style) {
    const pa = cam.p(a), pb = cam.p(b);
    if (pa.z < cam.near + 1 || pb.z < cam.near + 1) return;
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
    ctx.lineWidth = cam.px(2 * r, (pa.z + pb.z) / 2); ctx.lineCap = 'round'; ctx.strokeStyle = style; ctx.stroke();
  }
  // a sleeve with form: dark capsule, a soft lit band toward the lamp, creases
  function sleeve(ctx, cam, st, a, b, r, seed) {
    const R = window.Room;
    const mid = MV.vlerp(a, b, 0.5);
    capsule(ctx, cam, a, b, r, css(R.shadeCol(HOODIE, mid, V(0, -0.2, 1), st)));
    const toL = norm(sub(R.LAMP.bulb, mid));
    const off = mul(toL, r * 0.45);
    ctx.save();
    const pa = cam.p(a);
    ctx.filter = `blur(${Math.max(0.5, cam.px(r * 0.35, pa.z)).toFixed(1)}px)`;
    capsule(ctx, cam, add(a, off), add(b, off), r * 0.45, css(cmul(R.shadeCol(HOODIE, add(mid, off), toL, st), 0.75), 0.6));
    ctx.restore();
    // knit creases across the sleeve
    const d = sub(b, a), L = len(d);
    const perp = norm(MV.cross(d, V(0, 1, 0)).x || MV.cross(d, V(0, 1, 0)).z ? MV.cross(d, V(0, 1, 0)) : V(1, 0, 0));
    for (let k = 0; k < 4; k++) {
      const u = 0.25 + 0.17 * k + 0.04 * noise1(seed + k, 1);
      const c = add(a, mul(d, u));
      const p0 = add(c, add(mul(perp, r * 0.8), V(0, r * 0.3, 0))), p1 = add(c, add(mul(perp, -r * 0.6), mul(norm(d), r * 0.5)));
      MV.strokeLine(ctx, cam, [p0, MV.vlerp(p0, p1, 0.5), p1], r * 0.12, 'rgba(0,0,0,0.25)');
    }
  }
  function smoothPath(ctx, sp) {
    const n = sp.length;
    const mid = (i) => ({ x: (sp[i % n].x + sp[(i + 1) % n].x) / 2, y: (sp[i % n].y + sp[(i + 1) % n].y) / 2 });
    const m0 = mid(n - 1);
    ctx.moveTo(m0.x, m0.y);
    for (let i = 0; i < n; i++) { const m = mid(i); ctx.quadraticCurveTo(sp[i].x, sp[i].y, m.x, m.y); }
    ctx.closePath();
  }

  // tousled hair: a seeded cluster of clumps over the back/top of the head
  const CLUMPS = (() => {
    const rng = SR.makeRng(2026);
    const out = [];
    for (let i = 0; i < 46; i++) {
      const a = rng.range(-Math.PI * 1.02, Math.PI * 0.02); // upper half + sides (screen)
      const rr = rng.range(0.55, 0.92);
      out.push({ a, rr, s: rng.range(0.24, 0.42), sq: rng.range(0.6, 1.0), rot: rng.range(-0.8, 0.8), sh: rng.range(-0.06, 0.05) });
    }
    // lower back of the head (nape): flatter, shorter
    for (let i = 0; i < 12; i++) out.push({ a: rng.range(0.1, Math.PI - 0.1), rr: rng.range(0.4, 0.75), s: rng.range(0.22, 0.32), sq: 0.6, rot: rng.range(-0.4, 0.4), sh: 0 });
    return out;
  })();

  function drawHead(ctx, cam, st, S, hairStyle, skinStyle) {
    const hp = cam.p(S.head);
    if (hp.z < cam.near + 2) return;
    const rx = cam.px(8.6, hp.z), ry = cam.px(10.4, hp.z);
    // ears first (skin), then hair over them
    for (const s of [-1, 1]) {
      const e = cam.p(V(S.head.x + s * 8.2 * Math.cos(st.person.yaw), S.head.y - 2, S.head.z + 1.5 - s * 8.2 * Math.sin(st.person.yaw)));
      ctx.beginPath(); ctx.ellipse(e.x, e.y, cam.px(1.6, e.z), cam.px(2.9, e.z), s * 0.15, 0, Math.PI * 2); ctx.fillStyle = skinStyle; ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(hp.x, hp.y, rx * 0.9, ry * 0.92, 0, 0, Math.PI * 2); ctx.fillStyle = hairStyle; ctx.fill();
    for (const c of CLUMPS) {
      const x = hp.x + Math.cos(c.a) * rx * c.rr, y = hp.y + Math.sin(c.a) * ry * c.rr + c.sh * ry;
      ctx.beginPath(); ctx.ellipse(x, y, rx * c.s, rx * c.s * c.sq, c.a + c.rot, 0, Math.PI * 2); ctx.fill();
    }
    // flyaway strands catching light
    ctx.lineCap = 'round'; ctx.strokeStyle = hairStyle; ctx.lineWidth = Math.max(0.5, cam.px(0.14, hp.z));
    for (let k = 0; k < 14; k++) {
      const a = -Math.PI * (0.05 + 0.9 * (k / 13)) + 0.08 * noise1(70 + k, 1);
      const x0 = hp.x + Math.cos(a) * rx * 1.08, y0 = hp.y + Math.sin(a) * ry * 1.05;
      const l = cam.px(1.6 + 1.6 * (0.5 + 0.5 * noise1(80 + k, 2)), hp.z);
      const bend = 0.6 * noise1(90 + k, 3);
      ctx.beginPath(); ctx.moveTo(x0 - Math.cos(a) * l * 0.5, y0 - Math.sin(a) * l * 0.5);
      ctx.quadraticCurveTo(x0 + Math.cos(a) * l * 0.4, y0 + Math.sin(a) * l * 0.4, x0 + Math.cos(a + bend) * l, y0 + Math.sin(a + bend) * l);
      ctx.stroke();
    }
  }

  function drawBody(ctx, cam, st, S, opts) {
    const R = window.Room, C = S.C;
    const hood = css(R.shadeCol(HOODIE, S.neck, V(0, 0.3, -1), st));
    const back = css(R.shadeCol(HOODIE, V(C.x, 85, C.z), V(0, 0, -1), st));
    // arms (reach away from us, partly behind the torso)
    sleeve(ctx, cam, st, S.L, S.lElbow, 5.6, 5);
    sleeve(ctx, cam, st, S.lElbow, S.lWrist, 4.8, 6);
    if (!opts.noRightArm) {
      sleeve(ctx, cam, st, S.R, S.rElbow, 5.6, 7);
      sleeve(ctx, cam, st, S.rElbow, S.rWrist, 4.8, 8);
    }
    // torso
    const z = C.z + 6;
    const tor = [
      V(S.L.x - 1.5, S.L.y + 2, z), V(S.neck.x - 7, S.neck.y - 1, z), V(S.neck.x + 7, S.neck.y - 1, z), V(S.R.x + 1.5, S.R.y + 2, z),
      V(S.R.x + 6.5, S.R.y - 5.5, z), V(C.x + 20.5, 86, z + 2), V(C.x + 18, 64, z + 1), V(C.x + 20, 46, z),
      V(C.x - 20, 46, z), V(C.x - 18, 64, z + 1), V(C.x - 20.5, 86, z + 2), V(S.L.x - 6.5, S.L.y - 5.5, z),
    ];
    const sp = tor.map((p) => cam.p(p));
    if (sp.every((q) => q.z > cam.near + 1)) {
      ctx.beginPath(); smoothPath(ctx, sp);
      const top = cam.p(V(C.x, S.neck.y, z)), bot = cam.p(V(C.x, 50, z));
      const g = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y);
      g.addColorStop(0, hood); g.addColorStop(1, css(cmul(R.shadeCol(HOODIE, V(C.x, 60, C.z), V(0, 0, -1), st), 0.6)));
      ctx.fillStyle = g; ctx.fill();
      // fabric: shoulder-blade creases, centre seam shadow
      ctx.save(); ctx.clip();
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue;
        const a = cam.p(V(C.x + k * 7, 101, z - 0.2)), b = cam.p(V(C.x + k * 5.5, 62, z - 0.2));
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = cam.px(1.4, a.z); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2 + cam.px(1.8, a.z) * Math.sign(k), (a.y + b.y) / 2, b.x, b.y); ctx.stroke();
      }
      ctx.restore();
    }
    // neck (in shadow)
    capsule(ctx, cam, V(S.neck.x, S.neck.y - 2, S.neck.z), V(S.head.x, S.head.y - 6, S.head.z - 1), 4.4, css(cmul(R.shadeCol(SKIN, S.neck, V(0, 0, -1), st), 0.55)));
    // head + hair
    drawHead(ctx, cam, st, S, css(R.shadeCol(HAIR, S.head, V(0, 0.4, -1), st)), css(cmul(R.shadeCol(SKIN, S.head, V(0, 0, -1), st), 0.8)));
    // the hood, bunched behind the neck: a soft roll with an inner shadow
    const hc = V(S.neck.x, S.neck.y - 3, S.neck.z - 6.5);
    const hp = cam.p(hc);
    if (hp.z > cam.near + 1) {
      const rx = cam.px(11.5, hp.z), ry = cam.px(7.2, hp.z);
      ctx.beginPath(); ctx.ellipse(hp.x, hp.y + ry * 0.15, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = hood; ctx.fill();
      ctx.beginPath(); ctx.ellipse(hp.x, hp.y - ry * 0.25, rx * 0.66, ry * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fill();
      // the roll's lower edge
      ctx.beginPath(); ctx.ellipse(hp.x, hp.y + ry * 0.25, rx * 0.92, ry * 0.75, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = cam.px(0.8, hp.z); ctx.stroke();
    }
  }

  // fingers around the cup + a knit cuff hiding the rest of the hand
  function drawGrip(ctx, cam, st, S) {
    const cup = st.cup, P = st.person, R = window.Room;
    const g = P.grip;
    if (g <= 0.001) return;
    const c = cup.pos, r = 4.05;
    const wrap = clamp((g - 0.35) / 0.65);
    ctx.save();
    ctx.globalAlpha = clamp((g - 0.3) / 0.35);
    for (let k = 3; k >= 0; k--) {
      const h = c.y + 2.6 + k * 1.7;
      const a0 = Math.PI * 1.0, a1 = a0 + wrap * (Math.PI * (0.36 + 0.05 * k - (k === 3 ? 0.06 : 0)) + 0.08 * P.fidget);
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const a = lerp(a0, a1, i / 10);
        pts.push(V(c.x + Math.cos(a) * (r + 0.72), h + 0.1 * Math.sin(i * 0.7), c.z + Math.sin(a) * (r + 0.72)));
      }
      const mid = pts[4], nrm = norm(V(mid.x - c.x, 0.3, mid.z - c.z));
      const lit = R.shadeCol(SKIN, mid, nrm, st), tipN = norm(V(pts[10].x - c.x, 0.2, pts[10].z - c.z));
      const dark = cmul(R.shadeCol(SKIN, pts[10], tipN, st), 0.85);
      MV.strokeLine(ctx, cam, pts, 1.72, css(cmul(dark, 0.4)));
      const a = cam.p(pts[0]), b = cam.p(pts[10]);
      const lg = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      lg.addColorStop(0, css(lit)); lg.addColorStop(0.7, css(cmix(lit, dark, 0.5))); lg.addColorStop(1, css(dark));
      MV.strokeLine(ctx, cam, pts, 1.42, lg);
      // fingernail glint at the tip
      MV.strokeLine(ctx, cam, [pts[9], pts[10]], 0.5, css(cadd(lit, [0.08, 0.06, 0.05]), 0.35));
    }
    ctx.restore();
    // cuff: the sleeve ends over the back of the hand, short of the fingers
    // continue the forearm a few cm past the wrist, so the cuff reads as
    // the end of the same sleeve (not a separate blob)
    const fa = norm(sub(S.rWrist, S.rElbow));
    const from = add(S.rWrist, mul(fa, -5));
    const back = add(S.rWrist, mul(fa, 2.6));
    sleeve(ctx, cam, st, from, back, 4.3, 31);
    // ribbing on the cuff
    for (let k = 0; k < 5; k++) {
      const u = 0.55 + k * 0.08;
      const cc = MV.vlerp(from, back, u);
      MV.strokeLine(ctx, cam, [add(cc, V(0, 3.4, 0)), add(cc, V(0, -3.2, 0))], 0.12, 'rgba(0,0,0,0.25)', 'butt');
    }
  }

  function draw(ctx, cam, st, pc, tmp) {
    const P = st.person;
    if (!P || P.present <= 0.001) return;
    const S = skeleton(P);
    const R = window.Room;
    const x = pc.getContext('2d'), tx = tmp.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pc.width, pc.height);
    // the right arm is drawn with the grip when holding the cup (so the
    // sleeve sits over the fingers' roots), otherwise with the body
    drawBody(x, cam, st, S, {});

    // rim lights: S minus S shifted away from the light, blurred, kept inside S
    const rim = (light, widthCm, col, alpha) => {
      const ls = cam.p(light);
      const hp = cam.p(S.neck);
      let dx = hp.x - ls.x, dy = hp.y - ls.y;
      if (ls.z < 1) { dx = -dx; dy = -dy; }
      const dl = Math.hypot(dx, dy) || 1;
      const w = cam.px(widthCm, hp.z);
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, tmp.width, tmp.height);
      tx.globalCompositeOperation = 'source-over';
      tx.drawImage(pc, 0, 0);
      tx.globalCompositeOperation = 'source-in';
      tx.fillStyle = css(col, 1); tx.fillRect(0, 0, tmp.width, tmp.height);
      tx.globalCompositeOperation = 'destination-out';
      tx.drawImage(pc, (dx / dl) * w, (dy / dl) * w);
      tx.globalCompositeOperation = 'source-over';
      x.save();
      x.globalCompositeOperation = 'source-atop';
      x.globalAlpha = alpha;
      x.filter = `blur(${Math.max(0.5, w * 0.3).toFixed(2)}px)`;
      x.drawImage(tmp, 0, 0);
      x.restore();
    };
    if (st.lampI > 0.01) rim(R.LAMP.bulb, 0.75, [1.0, 0.62, 0.32], 0.8 * st.lampI);
    rim(V(-10, 205, 298), 0.55, [0.45, 0.55, 0.72], 0.5 * st.winI);
    // backlit ears: light through skin
    if (st.lampI > 0.01) {
      x.save(); x.globalCompositeOperation = 'source-atop';
      for (const s of [-1, 1]) {
        const e = V(S.head.x + s * 8.2 * Math.cos(P.yaw), S.head.y - 2, S.head.z + 1.5 - s * 8.2 * Math.sin(P.yaw));
        MV.glow(x, cam, e, 2.4, [0.9, 0.35, 0.18], (s > 0 ? 0.5 : 0.2) * st.lampI);
      }
      x.restore();
    }
    ctx.save(); ctx.globalAlpha = P.present; ctx.drawImage(pc, 0, 0, cam.W, cam.H); ctx.restore();
    ctx.save(); ctx.globalAlpha = P.present;
    drawGrip(ctx, cam, st, S);
    ctx.restore();
  }

  // the face, only as a reflection in the glass (mirror about the glass plane)
  function drawReflection(ctx, cam, st) {
    const P = st.person;
    const R = window.Room;
    const GZ = R.GZ;
    const M = (p) => V(p.x, p.y, 2 * GZ - p.z);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (st.lampI > 0.01) {
      MV.glow(ctx, cam, M(R.LAMP.open), 9, [1.0, 0.62, 0.3], 0.5 * st.lampI);
      MV.glow(ctx, cam, M(R.LAMP.open), 30, [1.0, 0.55, 0.25], 0.12 * st.lampI);
      MV.glow(ctx, cam, M(V(15, 80, 250)), 60, [0.8, 0.45, 0.2], 0.07 * st.lampI);
    }
    if (P && P.present > 0.01 && st.lampI > 0.01) {
      const S = skeleton(P);
      const a = P.present * st.reflectK * st.lampI;
      // the face turns toward the glass when they look out; mirror it
      const head = V(S.head.x, S.head.y, S.head.z + 3);
      const h = cam.p(M(head));
      if (h.z > cam.near + 2 && a > 0.003) {
        const rx = cam.px(7.8, h.z), ry = cam.px(10.2, h.z);
        const turn = -Math.sin(P.yaw) * rx * 0.5;
        // shoulders / hoodie front, barely there
        ctx.globalAlpha = a * 0.45;
        const sh = cam.p(M(V(S.neck.x, S.neck.y - 13, S.neck.z + 4)));
        ctx.fillStyle = 'rgb(80,52,36)';
        ctx.beginPath(); ctx.ellipse(sh.x, sh.y + cam.px(5, sh.z), cam.px(21, sh.z), cam.px(12, sh.z), 0, Math.PI, 0); ctx.fill();
        // face, lit from the right by the lamp
        ctx.globalAlpha = a;
        const g = ctx.createRadialGradient(h.x + rx * 0.4 + turn, h.y + ry * 0.1, 0, h.x + turn, h.y, rx * 1.3);
        g.addColorStop(0, 'rgb(235,165,110)'); g.addColorStop(0.55, 'rgb(140,85,55)'); g.addColorStop(1, 'rgba(40,25,18,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(h.x + turn * 0.4, h.y + ry * 0.06, rx * 0.84, ry * 0.94, 0, 0, Math.PI * 2); ctx.fill();
        // hair frames the face (pulls the reflection back toward black)
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = Math.min(1, a * 2.4);
        ctx.fillStyle = 'rgb(18,16,18)';
        ctx.beginPath(); ctx.ellipse(h.x, h.y - ry * 0.5, rx * 1.08, ry * 0.58, 0, Math.PI * 1.02, -0.02); ctx.fill();
        // only the suggestion of features: soft eye shadows, nothing more
        ctx.globalAlpha = Math.min(1, a * 1.1);
        ctx.fillStyle = 'rgb(120,90,80)';
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(h.x + turn + s * rx * 0.33, h.y + ry * 0.02, rx * 0.19, ry * 0.07, 0, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
  }

  global.Figure = { draw, drawReflection, skeleton, CHAIR };
})(window);
