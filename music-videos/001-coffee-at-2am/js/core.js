/*
 * MV core — math, seeded noise, a real perspective camera, world-space draw
 * helpers and the depth-of-field compositor for the "Coffee at 2AM" film.
 *
 * World units are centimetres. x → right, y → up (0 = apartment floor),
 * z → into the room toward the window (back wall at z = 300).
 *
 * Every function here is pure: given the same inputs it draws the same
 * pixels. No Math.random(), no wall-clock time.
 */
(function (global) {
  const MV = (global.MV = global.MV || {});

  // ---- scalar helpers ------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  // cinematic ease: slow out, slow in (cosine), never overshoots
  const ease = (k) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(k));
  // gentler start/stop for long camera moves (quintic smootherstep)
  const ease5 = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
  const ramp = (t, a, b) => ease((t - a) / (b - a));
  Object.assign(MV, { clamp, lerp, smooth, ease, ease5, ramp });

  // ---- seeded hash noise ---------------------------------------------------
  function hash(n) {
    n = (n | 0) ^ 0x9e3779b9;
    n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
    n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  // 1D value noise, smooth, in [-1, 1]
  function noise1(seed, x) {
    const i = Math.floor(x), f = x - i;
    const a = hash(i * 374761 + seed * 668265), b = hash((i + 1) * 374761 + seed * 668265);
    const u = f * f * (3 - 2 * f);
    return (a + (b - a) * u) * 2 - 1;
  }
  // fractal 1D noise
  const fbm1 = (seed, x) => noise1(seed, x) * 0.6 + noise1(seed + 17, x * 2.1) * 0.3 + noise1(seed + 31, x * 4.3) * 0.1;
  Object.assign(MV, { hash, noise1, fbm1 });

  // ---- vectors -------------------------------------------------------------
  const V = (x, y, z) => ({ x, y, z });
  const add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z);
  const sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);
  const mul = (a, k) => V(a.x * k, a.y * k, a.z * k);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const len = (a) => Math.sqrt(dot(a, a));
  const norm = (a) => mul(a, 1 / (len(a) || 1));
  const vlerp = (a, b, k) => V(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));
  Object.assign(MV, { V, add, sub, mul, dot, cross, len, norm, vlerp });

  // ---- colour --------------------------------------------------------------
  // colours are [r,g,b] in 0..1 (display space). css() converts, with alpha.
  const css = (c, a = 1) => `rgba(${Math.round(clamp(c[0]) * 255)},${Math.round(clamp(c[1]) * 255)},${Math.round(clamp(c[2]) * 255)},${+clamp(a).toFixed(4)})`;
  const cmul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const cmix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const cadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const cprod = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
  Object.assign(MV, { css, cmul, cmix, cadd, cprod });

  // ---- camera --------------------------------------------------------------
  /*
   * A real pinhole camera. `f` is the focal length in pixels at the 1920-wide
   * reference frame; the canvas width rescales it so previews at any scale
   * frame identically. `aperture` (cm) and `focus` (cm along the view axis)
   * drive the depth-of-field circle of confusion.
   */
  function makeCamera(o, W, H) {
    const S = W / 1920;
    const pos = o.pos, fwd = norm(sub(o.target, pos));
    let right = norm(cross(V(0, 1, 0), fwd));
    let up = cross(fwd, right);
    if (o.roll) {
      const c = Math.cos(o.roll), s = Math.sin(o.roll);
      const r2 = add(mul(right, c), mul(up, s)), u2 = add(mul(up, c), mul(right, -s));
      right = r2; up = u2;
    }
    const f = o.f * S;
    const cx = W / 2, cy = H / 2;
    const near = 1.5;
    const cam = {
      W, H, S, f, pos, fwd, right, up, near,
      aperture: o.aperture ?? 0.8,
      focus: o.focus ?? len(sub(o.target, pos)),
      depth: (p) => dot(sub(p, pos), fwd),
      // world → screen. returns {x, y, z} with z = view depth (cm)
      p(p) {
        const d = sub(p, pos);
        const z = dot(d, fwd);
        const zz = z < near ? near : z;
        return { x: cx + (f * dot(d, right)) / zz, y: cy - (f * dot(d, up)) / zz, z };
      },
      // world length at depth z → pixels
      px(lenCm, z) { return (f * lenCm) / Math.max(near, z); },
      // circle-of-confusion diameter (px) for a point at view depth z
      coc(z) {
        if (z <= near) return 0;
        return (cam.aperture * f * Math.abs(1 / cam.focus - 1 / z));
      },
    };
    return cam;
  }
  MV.makeCamera = makeCamera;

  // ---- world-space drawing -------------------------------------------------
  // clip a polygon (world points) against the near plane, then project
  function projectPoly(cam, pts) {
    const near = cam.near + 0.5;
    const d = pts.map((p) => cam.depth(p));
    if (d.every((z) => z > near)) return pts.map((p) => cam.p(p));
    if (d.every((z) => z <= near)) return null;
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], da = d[i], db = d[(i + 1) % pts.length];
      if (da > near) out.push(a);
      if ((da > near) !== (db > near)) out.push(vlerp(a, b, (near - da) / (db - da)));
    }
    return out.map((p) => cam.p(p));
  }
  function pathPoly(ctx, sp) {
    ctx.moveTo(sp[0].x, sp[0].y);
    for (let i = 1; i < sp.length; i++) ctx.lineTo(sp[i].x, sp[i].y);
    ctx.closePath();
  }
  function fillPoly(ctx, cam, pts, style) {
    const sp = projectPoly(cam, pts);
    if (!sp) return null;
    ctx.beginPath(); pathPoly(ctx, sp);
    ctx.fillStyle = style; ctx.fill();
    return sp;
  }
  // polyline in world space, stroked with a world-space width
  function strokeLine(ctx, cam, pts, widthCm, style, cap = 'round') {
    const sp = pts.map((p) => cam.p(p));
    if (pts.some((p) => cam.depth(p) < cam.near + 0.5)) return;
    const z = cam.depth(pts[Math.floor(pts.length / 2)]);
    ctx.beginPath(); ctx.moveTo(sp[0].x, sp[0].y);
    for (let i = 1; i < sp.length; i++) ctx.lineTo(sp[i].x, sp[i].y);
    ctx.lineWidth = Math.max(0.5, cam.px(widthCm, z)); ctx.strokeStyle = style; ctx.lineCap = cap; ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // horizontal circle (y = const) as a world polygon
  function circleXZ(c, r, n = 40, a0 = 0, a1 = Math.PI * 2) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push(V(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)); }
    return pts;
  }
  // axis-aligned box faces visible from the camera (back-face culled),
  // drawn far-to-near. shade(faceName, normal, centre) → fill style
  function drawBox(ctx, cam, min, max, shade) {
    const faces = [
      ['top', V(0, 1, 0), [V(min.x, max.y, min.z), V(max.x, max.y, min.z), V(max.x, max.y, max.z), V(min.x, max.y, max.z)]],
      ['bottom', V(0, -1, 0), [V(min.x, min.y, min.z), V(min.x, min.y, max.z), V(max.x, min.y, max.z), V(max.x, min.y, min.z)]],
      ['front', V(0, 0, -1), [V(min.x, min.y, min.z), V(max.x, min.y, min.z), V(max.x, max.y, min.z), V(min.x, max.y, min.z)]],
      ['back', V(0, 0, 1), [V(min.x, min.y, max.z), V(min.x, max.y, max.z), V(max.x, max.y, max.z), V(max.x, min.y, max.z)]],
      ['left', V(-1, 0, 0), [V(min.x, min.y, min.z), V(min.x, max.y, min.z), V(min.x, max.y, max.z), V(min.x, min.y, max.z)]],
      ['right', V(1, 0, 0), [V(max.x, min.y, min.z), V(max.x, min.y, max.z), V(max.x, max.y, max.z), V(max.x, max.y, min.z)]],
    ];
    const vis = [];
    for (const [name, n, pts] of faces) {
      const c = mul(pts.reduce((s, p) => add(s, p), V(0, 0, 0)), 0.25);
      if (dot(n, sub(cam.pos, c)) <= 0) continue;
      vis.push({ name, n, pts, c, d: cam.depth(c) });
    }
    vis.sort((a, b) => b.d - a.d);
    for (const f of vis) fillPoly(ctx, cam, f.pts, shade(f.name, f.n, f.c, f.pts));
  }
  // a box rotated about the vertical axis through `origin` by `yaw`
  function drawYawBox(ctx, cam, origin, yaw, min, max, shade) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rot = (p) => V(origin.x + p.x * c - p.z * s, p.y, origin.z + p.x * s + p.z * c);
    const rn = (n) => V(n.x * c - n.z * s, n.y, n.x * s + n.z * c);
    const proxy = {
      ...cam,
      depth: (p) => cam.depth(rot(p)), p: (p) => cam.p(rot(p)),
    };
    // reuse drawBox with transformed points/normals
    const faces = [
      ['top', V(0, 1, 0), [V(min.x, max.y, min.z), V(max.x, max.y, min.z), V(max.x, max.y, max.z), V(min.x, max.y, max.z)]],
      ['front', V(0, 0, -1), [V(min.x, min.y, min.z), V(max.x, min.y, min.z), V(max.x, max.y, min.z), V(min.x, max.y, min.z)]],
      ['back', V(0, 0, 1), [V(min.x, min.y, max.z), V(min.x, max.y, max.z), V(max.x, max.y, max.z), V(max.x, min.y, max.z)]],
      ['left', V(-1, 0, 0), [V(min.x, min.y, min.z), V(min.x, max.y, min.z), V(min.x, max.y, max.z), V(min.x, min.y, max.z)]],
      ['right', V(1, 0, 0), [V(max.x, min.y, min.z), V(max.x, min.y, max.z), V(max.x, max.y, max.z), V(max.x, max.y, min.z)]],
    ];
    const vis = [];
    for (const [name, n, pts] of faces) {
      const wp = pts.map(rot), wn = rn(n);
      const cc = mul(wp.reduce((q, p) => add(q, p), V(0, 0, 0)), 0.25);
      if (dot(wn, sub(cam.pos, cc)) <= 0) continue;
      vis.push({ name, n: wn, pts: wp, c: cc, d: cam.depth(cc) });
    }
    vis.sort((a, b) => b.d - a.d);
    for (const f of vis) fillPoly(ctx, cam, f.pts, shade(f.name, f.n, f.c, f.pts));
    return proxy;
  }
  // radial gradient of world radius r around world point c, as a screen circle
  function worldRadial(ctx, cam, c, r, stops) {
    const s = cam.p(c), R = cam.px(r, s.z);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, Math.max(1, R));
    for (const [k, col] of stops) g.addColorStop(k, col);
    return { g, s, R };
  }
  // glow sprite: additive soft disc at world point
  function glow(ctx, cam, c, r, color, alpha) {
    const s = cam.p(c);
    if (s.z < cam.near + 1) return;
    const R = cam.px(r, s.z);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R);
    g.addColorStop(0, css(color, alpha));
    g.addColorStop(0.35, css(color, alpha * 0.35));
    g.addColorStop(1, css(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(s.x - R, s.y - R, 2 * R, 2 * R);
  }
  // radial light pool on a horizontal plane (y = c.y): draws an ellipse that
  // is the projection of a world circle; additive when used with 'lighter'
  function planePool(ctx, cam, c, r, color, alpha, inner = 0) {
    const a = cam.p(c), bx = cam.p(V(c.x + r, c.y, c.z)), bz = cam.p(V(c.x, c.y, c.z + r));
    const fz = cam.p(V(c.x, c.y, c.z - r));
    if (a.z < cam.near + 1) return;
    ctx.save();
    // affine frame: x axis → (bx - a), y axis → average of ±z half-axes
    const ux = bx.x - a.x, uy = bx.y - a.y;
    const vx = (fz.x - bz.x) / 2, vy = (fz.y - bz.y) / 2;
    const cxp = (fz.x + bz.x) / 2, cyp = (fz.y + bz.y) / 2;
    ctx.transform(ux, uy, vx, vy, cxp, cyp);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, css(color, alpha));
    if (inner) g.addColorStop(inner, css(color, alpha * 0.85));
    g.addColorStop(0.55, css(color, alpha * 0.32));
    g.addColorStop(1, css(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  Object.assign(MV, { projectPoly, pathPoly, fillPoly, strokeLine, circleXZ, drawBox, drawYawBox, worldRadial, glow, planePool });

  // ---- canvases ------------------------------------------------------------
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  MV.canvas = canvas;

  /*
   * Depth-of-field compositor. Objects are drawn far → near; consecutive
   * objects that share a blur bucket go into one scratch layer, which is
   * flushed onto the frame with a gaussian blur matching the bucket's circle
   * of confusion. Large blurs are done at reduced resolution (cheaper, and
   * indistinguishable once blurred).
   */
  function makeCompositor(W, H) {
    const scratch = canvas(W, H), sctx = scratch.getContext('2d');
    const small = [canvas(W / 2, H / 2), canvas(W / 4, H / 4), canvas(W / 8, H / 8)];
    let cur = null; // {sigma}
    function quant(sigma) {
      if (sigma < 0.45) return 0;
      // ~12% steps — invisible differences, far fewer flushes
      return +(Math.round(Math.log(sigma) / 0.12) * 0.12).toFixed(3);
    }
    function blurDraw(dst, src, sigma, op = 'source-over', alpha = 1) {
      dst.save();
      dst.globalCompositeOperation = op; dst.globalAlpha = alpha;
      if (sigma < 0.45) { dst.drawImage(src, 0, 0, W, H); dst.restore(); return; }
      let lvl = sigma > 14 ? 2 : sigma > 6 ? 1 : sigma > 2.5 ? 0 : -1;
      if (lvl < 0) {
        dst.filter = `blur(${sigma.toFixed(2)}px)`;
        dst.drawImage(src, 0, 0, W, H);
      } else {
        const sc = small[lvl], k = sc.width / W, c2 = sc.getContext('2d');
        c2.clearRect(0, 0, sc.width, sc.height);
        c2.filter = `blur(${(sigma * k).toFixed(2)}px)`;
        c2.drawImage(src, 0, 0, sc.width, sc.height);
        c2.filter = 'none';
        dst.imageSmoothingEnabled = true; dst.imageSmoothingQuality = 'high';
        dst.drawImage(sc, 0, 0, W, H);
      }
      dst.restore();
    }
    return {
      scratch, sctx, blurDraw,
      begin(sigma) {
        const q = quant(sigma);
        if (cur && cur.q === q) return sctx;
        this.flush();
        cur = { q, sigma: q ? Math.exp(q) : 0 };
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.clearRect(0, 0, W, H);
        return sctx;
      },
      target: null,
      flush() {
        if (!cur) return;
        blurDraw(this.target, scratch, cur.sigma);
        cur = null;
      },
    };
  }
  MV.makeCompositor = makeCompositor;
})(window);
