/*
 * DOODLE ENGINE: hand-drawn 2D renderer (Canvas2D + rough.js), frame by frame.
 * Every frame is a pure function of the frame number: all randomness is seeded.
 * "Line boil": sketch seeds change every BOIL frames (3 -> ~10 fps boil at 30 fps).
 *
 * An episode (episodes/<id>.js) registers: DOODLE.episode = { scenes, captions, ... }.
 * Every text drawn is recorded in DOODLE.labels (size + bbox in canvas px) for the readability QA.
 */
(function () {
  'use strict';
  const W = 1080, H = 1920, FPS = 30, BOIL = 3;
  const C = {
    ink: '#14213D', gold: '#FFB627', paper: '#F6EFDD', white: '#FFFDF6',
    blue: '#A9C4DB', blueD: '#5B7A99', red: '#E4705A', redD: '#C8402F', green: '#9CC5A1', greenD: '#3F9153',
    cream: '#F9E3A8', grey: '#C9C5B8', greyD: '#98948A', wood: '#E3C49A', skin: '#FFF4E0', sky: '#BFD9EA', pink: '#F2B5A7', drop: '#7DB7E0',
  };
  const FONT = '"Patrick Hand", sans-serif';
  // Shorts safe zones (canvas px): top UI, bottom 22%, right rail
  const SAFE = { top: 130, bottom: Math.round(H * 0.78), left: 40, right: 1040, railX: 936, railY: 900 };

  const D = { W, H, FPS, C, FONT, SAFE, ctx: null, rc: null, frame: 0, boil: 0, t: 0, labels: [], cap: null, sidBase: 1, sidN: 0, episode: null, paper: null };

  // ---------- seeded randomness ----------
  function hashStr(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const rnd = (key, i = 0) => rng(hashStr(key) + Math.imul(i + 1, 2654435761))();          // stable
  const brnd = (key, i = 0) => rng(hashStr(key) + Math.imul(i + 1, 2654435761) + Math.imul(D.boil + 1, 40503))();   // changes with the boil
  function sid(key) { D.sidBase = hashStr(key) % 1000003; D.sidN = 0; }
  const nextSeed = () => ((D.sidBase + (++D.sidN) * 7919 + D.boil * 104729) % 2147483646) + 1;

  // ---------- math / easing ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const prog = (t, t0, d) => clamp((t - t0) / d);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeIn = (x) => x * x * x;
  const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const pop = (t, t0, d = 0.32) => (t < t0 ? 0 : back(prog(t, t0, d)));        // 0 -> overshoot -> 1
  function mix(a, b, t) {
    const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const x = p(a), y = p(b); t = clamp(t);
    return '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join('');
  }

  // ---------- transforms ----------
  function withT(x, y, sx, sy, rot, fn) { const c = D.ctx; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); }
  // pop-in with overshoot + a little squash and stretch on the way
  function popAt(t, t0, x, y, fn, d = 0.34) { const s = pop(t, t0, d); if (s <= 0) return; const p = prog(t, t0, d); const st = 1 + 0.18 * Math.sin(p * Math.PI) * (1 - p); withT(x, y, s / st, s * st, 0, fn); }
  function cam(cx, cy, z, fn, shake = 0) { const c = D.ctx; c.save(); const sx = shake ? (brnd('shx') - 0.5) * shake : 0, sy = shake ? (brnd('shy') - 0.5) * shake : 0; c.translate(W / 2 + sx, H / 2 + sy); c.scale(z, z); c.translate(-cx, -cy); fn(); c.restore(); }

  // ---------- rough wrappers ----------
  const opt = (o) => Object.assign({ seed: nextSeed(), stroke: C.ink, strokeWidth: 5, roughness: 1.25, bowing: 1, fillStyle: 'solid' }, o);
  const R = {
    rect: (x, y, w, h, o) => D.rc.rectangle(x, y, w, h, opt(o)),
    circle: (x, y, d, o) => D.rc.circle(x, y, d, opt(o)),
    ellipse: (x, y, w, h, o) => D.rc.ellipse(x, y, w, h, opt(o)),
    line: (x1, y1, x2, y2, o) => D.rc.line(x1, y1, x2, y2, opt(o)),
    poly: (pts, o) => D.rc.polygon(pts, opt(o)),
    curve: (pts, o) => D.rc.curve(pts, opt(o)),
    path: (d, o) => D.rc.path(d, opt(o)),
    arc: (x, y, w, h, a0, a1, closed, o) => D.rc.arc(x, y, w, h, a0, a1, closed, opt(o)),
  };
  const rrect = (x, y, w, h, r) => `M ${x + r} ${y} L ${x + w - r} ${y} Q ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} Q ${x} ${y + h} ${x} ${y + h - r} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;

  // ---------- paper background (built once, seeded) ----------
  function makePaper() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), r = rng(20261114);
    x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {             // soft blotches
      const px = r() * W, py = r() * H, rad = 160 + r() * 380, g = x.createRadialGradient(px, py, 0, px, py, rad);
      const dark = r() < 0.5; g.addColorStop(0, dark ? 'rgba(150,120,70,0.05)' : 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 16000; i++) {          // grain
      x.fillStyle = r() < 0.55 ? `rgba(110,85,45,${(r() * 0.07).toFixed(3)})` : `rgba(255,255,255,${(r() * 0.12).toFixed(3)})`;
      x.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
    }
    x.lineWidth = 1;
    for (let i = 0; i < 420; i++) {            // fibres
      const px = r() * W, py = r() * H, a = r() * Math.PI, l = 8 + r() * 26;
      x.strokeStyle = `rgba(120,95,55,${(0.03 + r() * 0.05).toFixed(3)})`;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, py + Math.sin(a) * l * 0.5 + (r() - 0.5) * 6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    x.fillStyle = 'rgba(20,33,61,0.20)';       // faint DOT grid
    for (let gy = 30; gy < H; gy += 54) for (let gx = 27; gx < W; gx += 54) { x.beginPath(); x.arc(gx + (r() - 0.5) * 1.2, gy + (r() - 0.5) * 1.2, 2.3 + r() * 0.5, 0, 7); x.fill(); }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.74);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(120,88,40,0.14)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    return c;
  }

  // ---------- text ----------
  function record(str, size, w, align, deco, id) {
    const m = D.ctx.getTransform(), x0 = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
    const pts = [[x0, -size * 0.5], [x0 + w, -size * 0.5], [x0, size * 0.5], [x0 + w, size * 0.5]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    D.labels.push({ text: str, size: +(size * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))).toFixed(1), bbox: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => Math.round(v)), deco: !!deco, cap: !!D.inCap, id: id || str, alpha: D.ctx.globalAlpha });
  }
  function setFont(size) { D.ctx.font = `${size}px ${FONT}`; }
  function measure(str, size) { setFont(size); return D.ctx.measureText(str).width; }
  function text(str, x, y, o = {}) {
    const { size = 40, color = C.ink, align = 'center', rot = 0, bold = true, key = str, deco = false, boil = 1, id } = o;
    const c = D.ctx; c.save();
    c.translate(x + (brnd('tx' + key) - 0.5) * 1.8 * boil, y + (brnd('ty' + key) - 0.5) * 1.8 * boil);
    c.rotate(rot + (brnd('tr' + key) - 0.5) * 0.009 * boil);
    setFont(size); c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.lineJoin = 'round';
    if (bold) { c.lineWidth = size * 0.04; c.strokeStyle = color; c.strokeText(str, 0, 0); }
    c.fillText(str, 0, 0);
    const w = c.measureText(str).width;
    record(str, size, w, align, deco, id);
    c.restore();
    return w;
  }
  // gold highlighter swipe (p: 0..1 drawn from the left)
  function marker(x, y, w, h, p, key = 'mk') {
    if (p <= 0) return;
    const c = D.ctx; c.save(); c.translate(x, y); c.rotate(-0.012);
    sid('marker' + key);
    R.path(`M 0 ${h * 0.12} L ${w * p} ${-h * 0.02} L ${w * p + 6} ${h * 0.94} L -4 ${h} Z`, { fill: C.gold, stroke: 'none', roughness: 2.2, strokeWidth: 1 });
    c.restore();
  }
  // "{word}" marks highlighted spans -> tokens [{w, hl}]
  function tokens(str) { const out = []; let hl = false; for (const part of str.split(/(\{|\})/)) { if (part === '{') { hl = true; continue; } if (part === '}') { hl = false; continue; } for (const w of part.split(/\s+/).filter(Boolean)) out.push({ w, hl }); } return out; }
  // one line of tokens centred on cx, with the marker behind highlighted runs
  function richLine(toks, cx, y, size, hp, o = {}) {
    const c = D.ctx; setFont(size);
    const sp = c.measureText(' ').width, ws = toks.map((k) => c.measureText(k.w).width);
    const total = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
    let x = o.align === 'left' ? cx : cx - total / 2;
    const xs = toks.map((k, i) => { const v = x; x += ws[i] + sp; return v; });
    for (let i = 0; i < toks.length; i++) {      // marker runs
      if (!toks[i].hl) continue; let j = i; while (j + 1 < toks.length && toks[j + 1].hl) j++;
      marker(xs[i] - 10, y - size * 0.46, xs[j] + ws[j] - xs[i] + 20, size * 0.9, hp, (o.key || '') + toks[i].w + i);
      i = j;
    }
    toks.forEach((k, i) => text(k.w, xs[i], y, { size, align: 'left', color: o.color || C.ink, key: (o.key || '') + k.w + i, deco: o.deco, id: o.id ? o.id + i : undefined }));
    return total;
  }
  // greedy wrap into lines that fit maxW; returns arrays of tokens
  function wrap(toks, size, maxW) {
    setFont(size); const c = D.ctx, sp = c.measureText(' ').width; const lines = [[]]; let w = 0;
    for (const k of toks) { const kw = c.measureText(k.w).width; if (lines[lines.length - 1].length && w + sp + kw > maxW) { lines.push([]); w = 0; } w += (lines[lines.length - 1].length ? sp : 0) + kw; lines[lines.length - 1].push(k); }
    return lines;
  }
  const lineW = (toks, size) => { setFont(size); const c = D.ctx; return toks.reduce((a, k) => a + c.measureText(k.w).width, 0) + c.measureText(' ').width * (toks.length - 1); };
  // balanced 2-line split: the break that makes the wider line narrowest
  function wrap2(toks, size, maxW) {
    if (lineW(toks, size) <= maxW * 0.72 || toks.length < 2) return [toks];
    let best = null;
    for (let i = 1; i < toks.length; i++) { const a = toks.slice(0, i), b = toks.slice(i), m = Math.max(lineW(a, size), lineW(b, size)); if (!best || m < best.m) best = { m, lines: [a, b] }; }
    return best.m <= maxW ? best.lines : wrap(toks, size, maxW);
  }

  // ---------- paper strip (caption box): torn edges, slight rotation, soft shadow ----------
  function strip(cx, cy, w, h, rot, key) {
    const c = D.ctx, pts = [], j = (i, a) => (rnd('strip' + key, i) - 0.5) * a + (brnd('stripb' + key, i) - 0.5) * 1.6;
    let n = 0; const x0 = -w / 2, y0 = -h / 2;
    for (let x = x0; x < x0 + w; x += 70) pts.push([x, y0 + j(n++, 5)]);
    for (let y = y0; y < y0 + h; y += 13) pts.push([x0 + w + j(n++, 13), y]);
    for (let x = x0 + w; x > x0; x -= 70) pts.push([x, y0 + h + j(n++, 5)]);
    for (let y = y0 + h; y > y0; y -= 13) pts.push([x0 + j(n++, 13), y]);
    const trace = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
    c.save(); c.translate(cx, cy); c.rotate(rot);
    c.save(); c.translate(7, 10); trace(); c.fillStyle = 'rgba(20,33,61,0.20)'; c.fill(); c.restore();
    trace(); c.fillStyle = C.white; c.fill(); c.lineWidth = 3.5; c.strokeStyle = C.ink; c.lineJoin = 'round'; c.stroke();
    c.restore();
  }

  // ---------- small shared marks ----------
  function ground(x1, x2, y, key = 'g') {
    sid('ground' + key); R.line(x1, y, x2, y, { strokeWidth: 4, roughness: 1.6 });
    const c = D.ctx; c.save(); c.strokeStyle = C.ink; c.lineWidth = 2.6; c.lineCap = 'round'; c.globalAlpha *= 0.75;
    let i = 0;
    for (let x = x1 + 16; x < x2 - 4; x += 30, i++) {
      if (rnd('gh' + key, i) < 0.28) continue;
      const jx = (brnd('ghx' + key, i) - 0.5) * 2, l = 12 + rnd('ghl' + key, i) * 12;
      c.beginPath(); c.moveTo(x + jx, y + 9); c.lineTo(x + jx - l * 0.7, y + 9 + l); c.stroke();
    }
    c.restore();
  }
  function shadow(x, y, w) { R.ellipse(x, y, w, w * 0.16, { fill: 'rgba(20,33,61,0.30)', fillStyle: 'hachure', hachureGap: 7, fillWeight: 2.2, hachureAngle: -35, stroke: 'none', roughness: 1.6 }); }
  // hand-drawn arrow that "draws on": quadratic p0 -> p2 via control p1, progress p
  function arrow(p0, p1, p2, p, o = {}) {
    if (p <= 0) return; p = clamp(p);
    const n = 14, pts = [];
    for (let i = 0; i <= n; i++) { const u = (i / n) * p, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), cc = u * u; pts.push([a * p0[0] + b * p1[0] + cc * p2[0], a * p0[1] + b * p1[1] + cc * p2[1]]); }
    const so = { strokeWidth: o.width || 6, stroke: o.color || C.ink, roughness: 1 };
    R.curve(pts, so);
    if (p > 0.9 && !o.noHead) {
      const [ex, ey] = pts[n], [qx, qy] = pts[n - 2], a = Math.atan2(ey - qy, ex - qx), L = o.head || 30;
      R.line(ex, ey, ex - Math.cos(a - 0.5) * L, ey - Math.sin(a - 0.5) * L, so);
      R.line(ex, ey, ex - Math.cos(a + 0.5) * L, ey - Math.sin(a + 0.5) * L, so);
    }
  }
  function check(x, y, s, p, color = C.greenD) {       // draw-on tick
    if (p <= 0) return; const o = { stroke: color, strokeWidth: 11 * s, roughness: 1 };
    const a = clamp(p / 0.4), b = clamp((p - 0.4) / 0.6);
    R.line(x - 34 * s, y, x - 34 * s + 24 * s * a, y + 26 * s * a, o);
    if (b > 0) R.line(x - 10 * s, y + 26 * s, x - 10 * s + 50 * s * b, y + 26 * s - 66 * s * b, o);
  }
  function cross(x, y, s, p, color = C.redD) {         // draw-on X
    if (p <= 0) return; const o = { stroke: color, strokeWidth: 11 * s, roughness: 1 };
    const a = clamp(p / 0.5), b = clamp((p - 0.5) / 0.5);
    R.line(x - 30 * s, y - 30 * s, x - 30 * s + 60 * s * a, y - 30 * s + 60 * s * a, o);
    if (b > 0) R.line(x + 30 * s, y - 30 * s, x + 30 * s - 60 * s * b, y - 30 * s + 60 * s * b, o);
  }
  // small paper tag with a label (fact labels)
  function tag(str, cx, cy, o = {}) {
    const size = o.size || 42, toks = tokens(str), w = lineW(toks, size) + 44, h = size + 26;
    sid('tag' + (o.id || str));
    withT(cx, cy, 1, 1, o.rot || 0, () => {
      R.path(rrect(-w / 2, -h / 2, w, h, 8), { fill: o.fill || C.white, strokeWidth: 3.2, roughness: 1.1 });
      richLine(toks, 0, 2, size, o.hp == null ? 1 : o.hp, { key: 'tag' + (o.id || str), id: o.id });
    });
    return w;
  }
  function bubble(str, cx, cy, o = {}) {              // speech bubble, tail towards (o.tx,o.ty)
    const size = o.size || 60, w = measure(str, size) + 70, h = size + 50;
    sid('bubble' + str);
    if (o.tx != null) R.poly([[cx - 16, cy + h * 0.3], [cx + 22, cy + h * 0.3], [o.tx, o.ty]], { fill: C.white, strokeWidth: 4 });
    R.ellipse(cx, cy, w, h, { fill: C.white, strokeWidth: 4.5 });
    text(str, cx, cy + 2, { size, key: 'bub' + str });
  }

  // ---------- captions ----------
  // episode.captions: [{ t0, t1, text }] ("{..}" = gold keyword). Strip near the top, <= 2 lines.
  const CAP = { size: 68, minSize: 54, lh: 80, maxW: 820, top: 246, cx: 540 };
  function layoutCaption(c) {
    const toks = tokens(c.text.toUpperCase()); let size = CAP.size, lines;
    for (; size >= CAP.minSize; size -= 2) { lines = wrap2(toks, size, CAP.maxW); if (lines.length <= 2) break; }
    return { lines, size };
  }
  function drawCaptions(t) {
    const caps = D.episode.captions, i = caps.findIndex((c) => t >= c.t0 && t < c.t1);
    D.cap = null; if (i < 0) return;
    const c = caps[i], { lines, size } = layoutCaption(c);
    const w = Math.max(...lines.map((l) => lineW(l, size))) + 96, h = lines.length * CAP.lh + 44;
    const s = 0.9 + 0.1 * back(prog(t, c.t0, 0.2)), rot = (i % 2 ? 1 : -1) * 0.017;
    D.cap = { index: i, lines: lines.length, size, text: c.text };
    const cy = CAP.top + h / 2;
    withT(CAP.cx, cy, s, s, 0, () => {
      strip(0, 0, w, h, rot, 'cap' + i);
      withT(0, 0, 1, 1, rot, () => {
        const hp = easeOut(prog(t, c.t0 + 0.14, 0.3));
        lines.forEach((l, k) => richLine(l, 0, (k - (lines.length - 1) / 2) * CAP.lh + 2, size, hp, { key: 'cap' + i + '_' + k }));
      });
    });
  }

  // ---------- frame ----------
  function sceneAt(t) { const S = D.episode.scenes; let i = 0; while (i + 1 < S.length && t >= S[i + 1].t0) i++; return i; }
  const TR = 0.3;                                // slide transition (s)
  function drawScenes(t) {
    const S = D.episode.scenes, i = sceneAt(t), lt = t - S[i].t0;
    D.transition = i > 0 && lt < TR;
    if (D.transition) {
      const e = easeIO(lt / TR);
      const keep = D.labels; D.labels = [];      // labels of the outgoing scene are not QA'd mid-slide
      D.ctx.save(); D.ctx.translate(-e * W, 0); S[i - 1].draw(t); D.ctx.restore();
      D.labels = keep;
      D.ctx.save(); D.ctx.translate((1 - e) * W, 0); S[i].draw(t); D.ctx.restore();
    } else S[i].draw(t);
    return S[i];
  }
  function renderFrame(f, o = {}) {
    const c = D.ctx;
    D.frame = f; D.boil = Math.floor(f / BOIL); D.t = f / FPS; D.labels = []; D.cap = null;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    c.drawImage(D.paper, 0, 0);
    const sc = drawScenes(D.t);
    if (D.episode.overlay) D.episode.overlay(D.t);
    if (!sc.noCaption && !o.noCaption) { D.inCap = true; drawCaptions(D.t); D.inCap = false; }
    if (o.after) o.after();
    return { scene: sc.name, transition: D.transition, cap: D.cap, labels: D.labels };
  }
  function init(canvas) {
    D.ctx = canvas.getContext('2d'); D.rc = rough.canvas(canvas); D.paper = makePaper();
  }

  Object.assign(D, { init, renderFrame, frames: () => window.DOODLE_TIMING.frames, hashStr, rng, rnd, brnd, sid, clamp, lerp, prog, easeOut, easeIn, easeIO, back, pop, mix, withT, popAt, cam, R, rrect, text, measure, marker, tokens, richLine, wrap, wrap2, lineW, strip, ground, shadow, arrow, check, cross, tag, bubble, layoutCaption, CAP, sceneAt, TR });
  window.DOODLE = D;
})();
