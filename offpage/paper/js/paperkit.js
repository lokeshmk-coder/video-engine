/*
 * OFFPAGE PAPER KIT — cut-paper primitives for the paper engine (Canvas2D).
 * New module; js/engine.js (the doodle copy) is not changed by it.
 *
 * Everything is seeded: the same call draws the same pixels. Colours come only
 * from the brand palette (ivory / ink / signal) and tones derived from them;
 * shading uses ink or white at low opacity.
 *
 *   PAPER.init(brand)                     brand = exports of brand/brand.mjs
 *   PAPER.texture(w, h, kind, seed)       paper sheet: 'ivory' | 'ink' | 'signal' | 'shade'
 *   PAPER.edge(a, b, opts)                points from a to b: straight, or torn
 *   PAPER.shape(vertices)                 closed outline from vertices [{x,y,torn}]
 *   PAPER.piece(ctx, shape, opts)         a cut / torn sheet with shadow, torn core and texture
 *   PAPER.duotone(source, opts)           monochrome ink -> ivory image (+ grain / halftone)
 *   PAPER.sphere(img, d, opts)            lit globe from an equirectangular map
 *   PAPER.cutout(ctx, canvas, x, y, opts) image cut-out with shadow
 *   PAPER.headline / highlight / badge / label / text
 */
(function () {
  'use strict';
  const P = { brand: null };
  let B, C;

  // ---------- seeded randomness ----------
  function hash(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === 'number' ? seed : hash(seed)) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // 1-D value noise, smooth, period-free
  function noise1(seed) { const r = rng(seed), v = Array.from({ length: 512 }, () => r() * 2 - 1); return (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return v[i & 511] * (1 - s) + v[(i + 1) & 511] * s; }; }
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  function init(brand) {
    B = P.brand = brand;
    C = P.C = {
      ivory: brand.PALETTE.ivory, ink: brand.PALETTE.ink, signal: brand.PALETTE.signal,
      paperLight: brand.DERIVED.paper.light, shade1: brand.DERIVED.paper.shade1, shade2: brand.DERIVED.paper.shade2, shade3: brand.DERIVED.paper.shade3,
      inkLift: brand.DERIVED.inkPaper.lift1, signalShade: brand.DERIVED.signal.shade,
    };
    const a = brand.STYLE.light.angleDeg * Math.PI / 180;          // light comes from this direction; shadows fall the other way
    P.lightDir = [-Math.cos(a), Math.sin(a)];
  }
  const inkA = (a) => B.inkAlpha(a);
  const whiteA = (a) => `rgba(255,255,255,${a})`;

  // ---------- paper texture ----------
  const texCache = new Map();
  function texture(w, h, kind = 'ivory', seed = 1) {
    const key = [w, h, kind, seed].join(); if (texCache.has(key)) return texCache.get(key);
    const base = { ivory: C.ivory, ink: C.ink, signal: C.signal, shade: C.shade1, shade2: C.shade2 }[kind];
    const dark = kind === 'ink';
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), r = rng(hash(kind) + seed * 977);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    // mottle: broad, soft light and dark patches
    const blobs = Math.round((w * h) / 52000);
    for (let i = 0; i < blobs; i++) {
      const px = r() * w, py = r() * h, rad = 90 + r() * 320, g = x.createRadialGradient(px, py, 0, px, py, rad), lit = r() < 0.5;
      g.addColorStop(0, lit ? whiteA(dark ? 0.035 : 0.16) : inkA(dark ? 0.22 : 0.035)); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    // crumple: faint straight creases with a lit and a shaded side
    for (let i = 0; i < Math.round((w + h) / 420); i++) {
      const px = r() * w, py = r() * h, a = r() * Math.PI, len = 260 + r() * 700, dx = Math.cos(a), dy = Math.sin(a), wd = 26 + r() * 50;
      const g = x.createLinearGradient(px - dy * wd, py + dx * wd, px + dy * wd, py - dx * wd);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.47, whiteA(dark ? 0.02 : 0.06)); g.addColorStop(0.53, inkA(dark ? 0.12 : 0.028)); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = g; x.setTransform(1, 0, 0, 1, 0, 0);
      x.beginPath(); x.moveTo(px - dx * len - dy * wd, py - dy * len + dx * wd); x.lineTo(px + dx * len - dy * wd, py + dy * len + dx * wd); x.lineTo(px + dx * len + dy * wd, py + dy * len - dx * wd); x.lineTo(px - dx * len + dy * wd, py - dy * len - dx * wd); x.closePath(); x.fill(); x.restore();
    }
    // fibres
    x.lineWidth = 1;
    for (let i = 0; i < Math.round((w * h) / 2600); i++) {
      const px = r() * w, py = r() * h, a = r() * Math.PI, l = 6 + r() * 30;
      x.strokeStyle = r() < 0.5 ? inkA(dark ? 0.25 : 0.03 + r() * 0.05) : whiteA(dark ? 0.03 + r() * 0.05 : 0.2 + r() * 0.25);
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (r() - 0.5) * 7, py + Math.sin(a) * l * 0.5 + (r() - 0.5) * 7, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    // fine grain, per pixel
    const im = x.getImageData(0, 0, w, h), d = im.data, amp = dark ? 9 : 7;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 2 * amp + (r() < 0.012 ? (r() - 0.5) * 34 : 0); d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n, 0, 255); }
    x.putImageData(im, 0, 0);
    texCache.set(key, c); return c;
  }

  // ---------- edges and shapes ----------
  // torn: irregular rip with broad wander and fine teeth; returns points a..b inclusive
  function edge(a, b, o = {}) {
    if (!o.torn) return [[a[0], a[1]], [b[0], b[1]]];
    const amp = o.amp == null ? 16 : o.amp, seed = o.seed || 1, len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(8, Math.round(len / 5));
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, n1 = noise1(seed), n2 = noise1(seed + 31), n3 = noise1(seed + 67), r = rng(seed + 5), pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = t * len, taper = Math.min(1, Math.min(t, 1 - t) * 14);
      const dsp = (n1(s / 190) * 1.0 + n2(s / 46) * 0.42 + n3(s / 11) * 0.16 + (r() - 0.5) * 0.14) * amp * taper;
      pts.push([a[0] + (b[0] - a[0]) * t + nx * dsp, a[1] + (b[1] - a[1]) * t + ny * dsp]);
    }
    return pts;
  }
  // vertices: [{x, y, torn?, amp?, seed?}] — `torn` describes the edge leaving that vertex
  function shape(verts, seed = 1) {
    const pts = [], torn = [];
    verts.forEach((v, i) => {
      const w = verts[(i + 1) % verts.length], e = edge([v.x, v.y], [w.x, w.y], { torn: v.torn, amp: v.amp, seed: (v.seed || seed) + i * 101 });
      if (v.torn) torn.push({ from: pts.length, pts: e, core: v.core == null ? 13 : v.core, seed: (v.seed || seed) + i * 101 });
      e.slice(0, -1).forEach((p) => pts.push(p));
    });
    return { pts, torn };
  }
  function trace(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }

  // ---------- a sheet of paper ----------
  // opts: kind ('ivory'|'ink'|'signal'|'shade'), texSeed, lift (0..1 height above the layer below), core (false to hide the torn core), image
  function piece(ctx, sh, o = {}) {
    const lift = o.lift == null ? 0.5 : o.lift, [lx, ly] = P.lightDir, off = 5 + lift * 22, blur = 8 + lift * 34;
    // torn core: the lighter fibre exposed where the sheet was ripped, peeking out past the coloured face
    const cores = [];
    if (o.core !== false) for (const t of sh.torn) {
      const n = noise1(t.seed + 400), n2 = noise1(t.seed + 433), out = [];
      const a = t.pts[0], b = t.pts[t.pts.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
      // which side is outside? test against the shape centroid
      const cx = sh.pts.reduce((s, p) => s + p[0], 0) / sh.pts.length, cy = sh.pts.reduce((s, p) => s + p[1], 0) / sh.pts.length;
      const sgn = ((a[0] + b[0]) / 2 - cx) * nx + ((a[1] + b[1]) / 2 - cy) * ny > 0 ? 1 : -1;
      t.pts.forEach((p, i) => { const s = (i / (t.pts.length - 1)) * len, taper = Math.min(1, Math.min(i, t.pts.length - 1 - i) / 6), wdt = t.core * (0.55 + 0.45 * n(s / 60) + 0.25 * n2(s / 9)) * taper; out.push([p[0] + nx * sgn * wdt, p[1] + ny * sgn * wdt]); });
      cores.push(t.pts.concat(out.reverse()));
    }
    // 1. cast shadow (the whole silhouette, including the core)
    ctx.save();
    ctx.shadowColor = inkA(0.34 + lift * 0.1); ctx.shadowBlur = blur; ctx.shadowOffsetX = lx * off; ctx.shadowOffsetY = ly * off;
    ctx.fillStyle = C.ink; trace(ctx, sh.pts); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.shadowColor = inkA(0.3); ctx.shadowBlur = 3; ctx.shadowOffsetX = lx * 1.5; ctx.shadowOffsetY = ly * 1.5;   // tight contact shadow
    for (const c of cores) { ctx.fillStyle = C.paperLight; trace(ctx, c); ctx.fill(); }
    ctx.restore();
    // 2. face: paper texture (or an image), clipped to the outline
    const xs = sh.pts.map((p) => p[0]), ys = sh.pts.map((p) => p[1]), x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - x0, h = Math.ceil(Math.max(...ys)) - y0;
    ctx.save(); trace(ctx, sh.pts); ctx.clip();
    if (o.image) { const im = o.image, s = Math.max(w / im.width, h / im.height) * (o.imageScale || 1), ax = o.imageAlign ? o.imageAlign[0] : 0.5, ay = o.imageAlign ? o.imageAlign[1] : 0.5; ctx.drawImage(im, x0 + (w - im.width * s) * ax, y0 + (h - im.height * s) * ay, im.width * s, im.height * s); }
    else { const tex = texture(Math.min(2048, Math.max(64, w + 2)), Math.min(2048, Math.max(64, h + 2)), o.kind || 'ivory', o.texSeed || 1); ctx.drawImage(tex, x0, y0); }
    // 3. edge lighting: a thin lit rim towards the light, a shaded rim away from it
    ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.strokeStyle = (o.kind === 'ink' || o.image) ? whiteA(0.07) : whiteA(0.5); ctx.translate(-lx * 1.2, -ly * 1.2); trace(ctx, sh.pts); ctx.stroke();
    ctx.strokeStyle = inkA(o.kind === 'ink' ? 0.5 : 0.1); ctx.translate(lx * 2.4, ly * 2.4); trace(ctx, sh.pts); ctx.stroke();
    ctx.restore();
  }
  const rect = (x, y, w, h, o = {}) => shape([{ x, y, torn: o.top, amp: o.amp }, { x: x + w, y, torn: o.right, amp: o.amp }, { x: x + w, y: y + h, torn: o.bottom, amp: o.amp }, { x, y: y + h, torn: o.left, amp: o.amp }], o.seed || 1);

  // ---------- monochrome imagery ----------
  // any source -> ink..ivory duotone with film grain; optional halftone dots
  function duotone(src, o = {}) {
    const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const im = x.getImageData(0, 0, w, h), d = im.data, a = rgb(o.shadows || C.ink), b = rgb(o.highlights || C.ivory), r = rng(o.seed || 7);
    const con = o.contrast == null ? 1.25 : o.contrast, gam = o.gamma == null ? 1 : o.gamma, grain = o.grain == null ? 0.07 : o.grain, cell = o.halftone || 0;
    for (let yy = 0, i = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++, i += 4) {
      let l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      l = clamp(Math.pow(clamp((l - 0.5) * con + 0.5), gam) + (r() - 0.5) * grain * 2);
      if (cell) {                                   // 45-degree dot screen
        const u = (xx + yy) / cell, v = (xx - yy) / cell, fu = u - Math.floor(u) - 0.5, fv = v - Math.floor(v) - 0.5, dist = Math.sqrt(fu * fu + fv * fv) * 1.42;
        l = clamp(l * 0.55 + clamp((l - dist) * 4 + 0.5) * 0.45);
      }
      d[i] = a[0] + (b[0] - a[0]) * l; d[i + 1] = a[1] + (b[1] - a[1]) * l; d[i + 2] = a[2] + (b[2] - a[2]) * l;
    }
    x.putImageData(im, 0, 0); return c;
  }
  // lit globe from an equirectangular map; alpha outside the disc
  function sphere(img, D, o = {}) {
    const t = document.createElement('canvas'); t.width = img.naturalWidth || img.width; t.height = img.naturalHeight || img.height;
    const tx = t.getContext('2d'); tx.drawImage(img, 0, 0); const td = tx.getImageData(0, 0, t.width, t.height).data;
    const c = document.createElement('canvas'); c.width = c.height = D; const x = c.getContext('2d'), im = x.createImageData(D, D), d = im.data;
    const lon0 = (o.lon || 0) * Math.PI / 180, lat0 = (o.lat || 0) * Math.PI / 180, L = o.light || [-0.55, -0.5, 0.67], ll = Math.hypot(...L), amb = o.ambient == null ? 0.06 : o.ambient;
    const cl = Math.cos(lat0), sl = Math.sin(lat0);
    for (let py = 0; py < D; py++) for (let px = 0; px < D; px++) {
      const nx = (px + 0.5) / D * 2 - 1, ny = (py + 0.5) / D * 2 - 1, rr = nx * nx + ny * ny; if (rr > 1) continue;
      const nz = Math.sqrt(1 - rr), y1 = -ny * cl + nz * sl, z1 = ny * sl + nz * cl;        // tilt
      const lon = Math.atan2(nx, z1) + lon0, lat = Math.asin(clamp(y1, -1, 1));
      let u = ((lon / (2 * Math.PI) + 0.5) % 1 + 1) % 1, v = 0.5 - lat / Math.PI;
      const sx = Math.min(t.width - 1, Math.floor(u * t.width)), sy = Math.min(t.height - 1, Math.floor(v * t.height)), s = (sy * t.width + sx) * 4;
      const lit = clamp((nx * L[0] + ny * L[1] + nz * L[2]) / ll), sh = amb + (1 - amb) * Math.pow(lit, 0.85), i = (py * D + px) * 4;
      d[i] = td[s] * sh; d[i + 1] = td[s + 1] * sh; d[i + 2] = td[s + 2] * sh; d[i + 3] = 255 * clamp((1 - Math.sqrt(rr)) * D * 0.5);   // 1-px soft rim
    }
    x.putImageData(im, 0, 0); return c;
  }
  // an image cut out of its sheet: drop shadow, optional light paper border (scissor-cut look)
  function cutout(ctx, img, x, y, o = {}) {
    const w = o.w || img.width, h = o.h || img.height * (w / img.width), lift = o.lift == null ? 0.6 : o.lift, [lx, ly] = P.lightDir, off = 5 + lift * 22;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
    ctx.shadowColor = inkA(0.36 + lift * 0.1); ctx.shadowBlur = 8 + lift * 34; ctx.shadowOffsetX = lx * off; ctx.shadowOffsetY = ly * off;
    if (o.border) {                                 // light paper margin left around the subject
      const b = o.border, k = document.createElement('canvas'); k.width = w + b * 2; k.height = h + b * 2; const kx = k.getContext('2d');
      kx.shadowColor = C.paperLight; kx.shadowBlur = 0;
      for (let a = 0; a < 16; a++) kx.drawImage(img, b + Math.cos(a * Math.PI / 8) * b, b + Math.sin(a * Math.PI / 8) * b, w, h);
      kx.globalCompositeOperation = 'source-in'; kx.fillStyle = C.paperLight; kx.fillRect(0, 0, k.width, k.height);
      ctx.drawImage(k, -w / 2 - b, -h / 2 - b); ctx.shadowColor = 'rgba(0,0,0,0)';
    }
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // subject on a dark, even background -> cut-out with alpha. Background = dark pixels connected to the border
  // (flood fill), so dark areas inside the subject are kept. crop = [x, y, w, h] in source pixels; out = output width.
  function keyCutout(img, crop, o = {}) {
    const [cx, cy, cw, ch] = crop, w = o.out || cw, h = Math.round(ch * (w / cw)), thr = o.threshold == null ? 34 : o.threshold;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(img, cx, cy, cw, ch, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data, bg = new Uint8Array(w * h), stack = [];
    const dark = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < thr;
    for (let xx = 0; xx < w; xx++) { stack.push(xx, xx + (h - 1) * w); } for (let yy = 0; yy < h; yy++) { stack.push(yy * w, yy * w + w - 1); }
    while (stack.length) { const i = stack.pop(); if (bg[i] || !dark(i)) continue; bg[i] = 1; const px = i % w; if (px > 0) stack.push(i - 1); if (px < w - 1) stack.push(i + 1); if (i >= w) stack.push(i - w); if (i < w * (h - 1)) stack.push(i + w); }
    // alpha with a 1-px feather: average of the 3x3 neighbourhood of the mask
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; s += bg[Y * w + X] ? 0 : 1; n++; } d[(yy * w + xx) * 4 + 3] = Math.round(255 * s / n); }
    x.putImageData(im, 0, 0); return c;
  }
  // brand signature: the OFFPAGE. wordmark, small. img = wordmark SVG image; capH = height in px; (x, y) = top-right corner when align 'right'
  function signature(ctx, img, x, y, capH, o = {}) {
    const w = capH * (img.width / img.height); ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.drawImage(img, o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, y, w, capH); ctx.restore(); return w;
  }

  // ---------- type ----------
  const font = (role, px) => B.cssFont(role, px);
  function text(ctx, str, x, y, o = {}) {
    ctx.save(); ctx.font = o.font || font(o.role || 'body', o.size || 40); ctx.fillStyle = o.color || C.ink; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'alphabetic';
    if (o.tracking != null) ctx.letterSpacing = `${o.tracking}px`;
    ctx.fillText(str, x, y); const w = ctx.measureText(str).width; ctx.restore(); return w;
  }
  function measure(ctx, str, o = {}) { ctx.save(); ctx.font = o.font || font(o.role || 'body', o.size || 40); if (o.tracking != null) ctx.letterSpacing = `${o.tracking}px`; const m = ctx.measureText(str); ctx.restore(); return m; }
  // signal-yellow highlighter block behind a run of text: slightly uneven, like a cut strip
  function highlight(ctx, x, y, w, h, seed = 1) {
    const r = rng(seed), j = () => (r() - 0.5) * 5;
    const sh = { pts: [[x + j(), y + j()], [x + w + j(), y + j() - 2], [x + w + j() + 3, y + h + j()], [x + j() - 2, y + h + j() + 2]], torn: [] };
    piece(ctx, sh, { kind: 'signal', lift: 0.12, texSeed: seed });
  }
  // headline: lines = [{ t: 'TEXT', hl: true|false }]; returns the y after the last line
  function headline(ctx, lines, x, y, o = {}) {
    const size = o.size || 150, lh = o.lineHeight || size * 1.02, role = o.role || 'headline', tracking = o.tracking == null ? -size * 0.035 : o.tracking, color = o.color || C.ink;
    const fnt = o.face ? `${o.face.weight} ${size}px "${o.face.family}"` : undefined;   // review-only override; the brand role is the default
    lines.forEach((ln, i) => {
      const by = y + i * lh, m = measure(ctx, ln.t, { role, size, tracking, font: fnt });
      if (ln.hl) { const padX = size * 0.09, top = by - size * 0.86, hgt = size * 1.06; highlight(ctx, x - padX, top, m.width + padX * 2 + tracking, hgt, (o.seed || 3) + i); }
      text(ctx, ln.t, x, by, { role, size, tracking, font: fnt, color: ln.hl ? C.ink : color });
    });
    return y + (lines.length - 1) * lh;
  }
  // pillar badge: small cut strip in signal yellow, heavy caps
  function badge(ctx, str, x, y, o = {}) {
    const size = o.size || 30, padX = size * 0.6, m = measure(ctx, str, { role: 'ui', size, tracking: size * 0.02 }), w = m.width + padX * 2, h = size * 1.75;
    piece(ctx, rect(x, y, w, h, { seed: 91 }), { kind: 'signal', lift: 0.15 });
    text(ctx, str, x + padX, y + h * 0.5, { role: 'ui', size, tracking: size * 0.02, baseline: 'middle' });
    return { w, h };
  }
  // lower-third label (IBM Plex Mono caps): kind 'breaking' | 'explainer' | 'deepDive' | 'source'
  function label(ctx, kind, x, y, o = {}) {
    const L = B.LABELS[kind], size = o.size || 30, str = (L.prefix || '') + (o.text || L.text || ''), caps = L.prefix ? L.prefix.toUpperCase() : null;
    const m = measure(ctx, str, { role: 'label', size, tracking: size * 0.12 }), padX = size * 0.7, w = m.width + padX * 2, h = size * 1.9;
    if (L.fill) piece(ctx, rect(x, y, w, h, { seed: 57 }), { kind: L.fill === C.signal ? 'signal' : L.fill === C.ink ? 'ink' : 'ivory', lift: 0.15 });
    else { ctx.save(); ctx.strokeStyle = o.color || L.outline; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, w, h); ctx.restore(); }
    text(ctx, caps ? caps + (o.text || '') : str, x + padX, y + h * 0.5 + 1, { role: 'label', size, tracking: size * 0.12, baseline: 'middle', color: o.color || L.color });
    return { w, h };
  }

  Object.assign(P, { init, hash, rng, noise1, clamp, inkA, whiteA, texture, edge, shape, rect, trace, piece, duotone, sphere, cutout, keyCutout, signature, font, text, measure, highlight, headline, badge, label });
  window.PAPER = P;
})();
