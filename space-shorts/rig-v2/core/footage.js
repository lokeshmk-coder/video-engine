/*
 * HYBRID FOOTAGE (rig v2) — real footage / photos composited with the 3D world.
 *
 * Footage is NEVER decoded as video in Chromium. rig-v2/scripts/footage.mjs
 * conforms each clip once (trim, cover-crop to the target frame x oversample,
 * render fps, the series footage grade) to a numbered JPEG sequence
 * assets/footage/<episode>/conformed/<clip>/f%05d.jpg (+ meta.json); a photo is
 * one graded still. A layer shows plate frame k = round((t - start) * fps) +
 * from (clamped: past the last frame it HOLDS — no hang, unlike photo-panel's
 * loop:false video). Before every output frame rig2 awaits prepare(t), so the
 * exact JPEG for that frame is decoded before anything is drawn: a frame is a
 * pure function of t, same as the rest of the rig.
 *
 * FootageLayer — overlay { type: 'footage' | 'kenBurns', id, clip, start, end, ... }
 *   A full-frame DOM canvas (z 1 inside #ui: above the WebGL canvas, under every
 *   other overlay). Opaque (navy behind the plate) except where a transition
 *   cuts it open to reveal the 3D world underneath.
 *
 *   view   [{ t, zoom = 1, cx = 0.5, cy = 0.5, rot = 0 (deg), ease }]   pan / zoom / roll over the plate
 *          (zoom 1 = plate covers the frame; cx, cy = plate point at frame centre,
 *          0..1; kept inside the plate unless clamp: false). Eased keys = Ken Burns for a
 *          photo ('kenBurns' is the same class).
 *   fadeIn, fadeOut  (s; default 0 = cut)       from = 0 (first plate frame)
 *   masks  [{ keys: [{ t, x, y, w, h, ease }] | quadFile (tracked quad, grow), mode: 'blur' |
 *            'pixelate' | 'fill', amount = 28, feather = 18, radius = 12, css (extra filter after
 *            the blur, e.g. 'grayscale(1) brightness(0.7)'), start, end, color }]
 *          BRAND SAFETY: logos, QR stands, shop signs, bank names, number plates.
 *          Keys in PLATE pixels, so a mask rides the pan / zoom / push-in.
 *   screen { quadFile }  a tracked phone screen (no transition): quadAt(t) + tracks 'screen', 'screenTL'..
 *          for overlays (ui/overlays-otp.js screenUI composites a UI onto it)
 *   tracks { name: [{ t, x, y, ease }] }  plate-pixel 2D tracks (keyed by hand);
 *          pointAt(name, t) -> frame px, so a goldLabel can follow a phone.
 *   pushIn   { start, end, quad: [{ t, q: [[x,y] TL, TR, BR, BL] }] | rect: [x,y,w,h] | quadFile,
 *              reveal = [0.12, 0.42], handoff = 0.28, overshoot = 1.06, ease = 'in', rim = true, upright = true }
 *          "INTO THE SCREEN": the view zooms (and rolls the screen upright) until the
 *          phone's screen quad covers the frame; from reveal[0]..reveal[1] (fractions of the window) the
 *          screen is cut open and the 3D canvas — mapped by a CSS homography
 *          onto the screen quad, clipped to the screen's aspect — shows through;
 *          over the last `handoff` the mapping eases to identity. After `end` the
 *          layer is gone and the canvas is untouched.
 *   wipe     { start, end, dir = 'down' | 'up' | 'left' | 'right', feather = 70,
 *              line = true, lineWidth = 5, ease = 'inOut' }
 *          X-RAY WIPE: a gold scanline crosses the frame; behind it the footage is
 *          cut away and the 3D layer underneath shows. Layer gone after `end`.
 *   matchCut { at, dir = 'out' | 'in', rect: [x,y,w,h] (plate px), to: [x,y,w,h] (frame px),
 *              lead = 0.5, ease = 'inOut' }
 *          MATCH CUT on shape/motion: 'out' eases the view over `lead` s so `rect`
 *          lands exactly on `to` (where the 3D shape sits), then hard-cuts away at
 *          `at`; 'in' appears at `at` aligned and eases back to its own view.
 */
import { track, clamp01, lerp, EASES, prog } from './util.js';

const NAVY = '#050914';
const GOLD = '#FFB627';

// ---- plate loading (shared by FootageLayer and world/footage-plane.js) ----
export class PlateSource {
  constructor(base, name) {
    this.dir = `${base}${name}/`;
    this.cache = new Map();   // k -> Promise<img>
    this.done = new Map();    // k -> img (decoded)
    this.ready = fetch(this.dir + 'meta.json', { cache: 'no-store' }).then((r) => {
      if (!r.ok) throw new Error(`footage not conformed: ${this.dir}meta.json (node rig-v2/scripts/footage.mjs conform)`);
      return r.json();
    }).then((m) => { this.meta = m; return m; });
  }
  load(k) {
    k = Math.max(0, Math.min(this.meta.n - 1, k));
    let p = this.cache.get(k);
    if (!p) {
      const img = new Image();
      img.decoding = 'sync';
      img.src = `${this.dir}f${String(k).padStart(5, '0')}.jpg`;
      p = img.decode().then(() => { this.done.set(k, img); return img; });
      this.cache.set(k, p);
    }
    return p;
  }
  /** await frame k; prefetch the next few; forget frames far behind (bounded memory) */
  async need(k, ahead = 3) {
    k = Math.max(0, Math.min(this.meta.n - 1, k));
    for (let j = 1; j <= ahead; j++) if (k + j < this.meta.n) this.load(k + j).catch(() => {});
    for (const key of [...this.cache.keys()]) if (key < k - 6 || key > k + 12) { this.cache.delete(key); this.done.delete(key); }
    return this.load(k);
  }
  /** decoded image for k, else the nearest decoded one (preview only — render awaits need(k)) */
  get(k) {
    if (this.done.has(k)) return this.done.get(k);
    this.load(k).catch(() => {});
    let best = null, bd = 1e9;
    for (const [j, img] of this.done) if (Math.abs(j - k) < bd) { bd = Math.abs(j - k); best = img; }
    return best;
  }
}

/** per-component keyed track over arrays: keys [{ t, v: [...], ease }] */
function vecTrack(keys) {
  const n = keys[0].v.length;
  const tr = Array.from({ length: n }, (_, i) => track(keys.map((k) => ({ t: k.t, v: k.v[i], ease: k.ease || 'inOut' }))));
  return (t) => tr.map((f) => f(t));
}

/** 3x3 homography taking 4 src points to 4 dst points (row-major, h22 = 1) */
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  // gaussian elimination with partial pivoting (8x8)
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < 8; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const h = new Array(8);
  for (let r = 7; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < 8; k++) s -= A[r][k] * h[k]; h[r] = s / A[r][r]; }
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}
const matrix3d = (H) => `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, H[8]].map((x) => +x.toFixed(9)).join(',')})`;

function roundRect(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export class FootageLayer {
  constructor(mountEl, o, ctx) {
    this.o = { start: 0, end: 1e9, fadeIn: 0, fadeOut: 0, from: 0, ...o };
    this.id = o.id || o.clip;
    this.ctx = ctx;
    const { W, H } = ctx;
    this.W = W; this.H = H;
    this.el = document.createElement('canvas');
    this.el.width = W; this.el.height = H;
    Object.assign(this.el.style, { position: 'absolute', left: '0', top: '0', width: W + 'px', height: H + 'px', zIndex: String(o.z != null ? o.z : 1), opacity: '0', pointerEvents: 'none' });
    mountEl.appendChild(this.el);
    this.g = this.el.getContext('2d');
    this.off = document.createElement('canvas'); this.off.width = W; this.off.height = H;
    this.og = this.off.getContext('2d');
    this.src = new PlateSource(ctx.footageBase, o.clip);
    this.ready = this.src.ready.then((m) => this._init(m));
    ctx.layers[this.id] = this;
    this._sceneTouched = false;
  }

  _init(m) {
    const o = this.o;
    this.pw = m.w; this.ph = m.h; this.fps = m.fps;
    this.s0 = Math.max(this.W / m.w, this.H / m.h);
    const vk = (o.view && o.view.length ? o.view : [{ t: o.start }]).map((k) => ({ t: k.t, ease: k.ease, v: [k.zoom != null ? k.zoom : 1, k.cx != null ? k.cx : 0.5, k.cy != null ? k.cy : 0.5, k.rot || 0] }));
    this.viewT = vecTrack(vk);
    this.masks = (o.masks || []).map((mk) => ({ start: -1e9, end: 1e9, mode: 'blur', amount: 28, feather: 18, radius: 12, ...mk,
      at: mk.keys ? vecTrack(mk.keys.map((k) => ({ t: k.t, ease: k.ease || 'linear', v: [k.x, k.y, k.w, k.h] }))) : null }));
    this.tracks = {};
    for (const [name, keys] of Object.entries(o.tracks || {})) this.tracks[name] = vecTrack(keys.map((k) => ({ t: k.t, ease: k.ease || 'linear', v: [k.x, k.y] })));
    // screen quad: o.screen.quadFile (a tracked screen, no transition) or pushIn.{quadFile|quad|rect};
    // quadFile = a scripts/track-screen.mjs track in assets/footage/<ep>/tracks/ (key t = plate
    // seconds -> timeline start + t - from/fps). Masks may be quads too (mask.quadFile).
    const base = this.ctx.footageBase.replace(/conformed[^/]*\/$/, 'tracks/');
    const toTimeline = (j) => j.keys.map((k) => ({ t: o.start + k.t - (o.from || 0) / this.fps, q: k.q }));
    const loadTrack = (file) => fetch(base + file, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('track missing: ' + file); return r.json(); }).then(toTimeline);
    const quadTrack = (qk) => vecTrack(qk.map((k) => ({ t: k.t, ease: k.ease || 'linear', v: k.q.flat() })));
    const setQuad = (qk) => {
      this.quadT = quadTrack(qk);
      // the screen as 2D tracks too: 'screen' (centre) + 'screenTL'/'screenTR'/'screenBR'/'screenBL'
      const at = (t) => this.quadAt(t);
      this.tracks.screen = (t) => { const q = at(t); return [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4]; };
      ['TL', 'TR', 'BR', 'BL'].forEach((c, i) => { this.tracks['screen' + c] = (t) => at(t)[i]; });
    };
    const jobs = [];
    for (const m of this.masks) if (m.quadFile) jobs.push(loadTrack(m.quadFile).then((qk) => { m.quad = quadTrack(qk); }));
    const P = o.pushIn, Sc = o.screen;
    const qf = (Sc && Sc.quadFile) || (P && P.quadFile);
    if (qf) jobs.push(loadTrack(qf).then(setQuad));
    else if (P) setQuad(P.quad || [{ t: P.start, q: [[P.rect[0], P.rect[1]], [P.rect[0] + P.rect[2], P.rect[1]], [P.rect[0] + P.rect[2], P.rect[1] + P.rect[3]], [P.rect[0], P.rect[1] + P.rect[3]]] }]);
    return jobs.length ? Promise.all(jobs) : null;
  }

  frameIndex(t) {
    if (this.src.meta.kind === 'photo') return 0;
    return Math.max(0, Math.min(this.src.meta.n - 1, Math.round((t - this.o.start) * this.fps) + this.o.from));
  }
  /** visible window, accounting for transitions that end the layer */
  _span() {
    const o = this.o;
    let a = o.start, b = o.end;
    if (o.pushIn) b = Math.min(b, o.pushIn.end);
    if (o.wipe) b = Math.min(b, o.wipe.end);
    if (o.matchCut) { if ((o.matchCut.dir || 'out') === 'out') b = Math.min(b, o.matchCut.at - 1e-6); else a = Math.max(a, o.matchCut.at); }
    return [a, b];
  }
  active(t) { const [a, b] = this._span(); return t >= a && t <= b; }

  prepare(t) {
    if (!this.active(t)) return null;
    return this.src.need(this.frameIndex(t));
  }

  // ---- view: { k (frame px per plate px), cx, cy (plate px at frame centre), rot (rad, CCW on screen) } ----
  // frame = R(rot) * (plate - c) * k + frame centre
  baseView(t) {
    const [z, cx, cy, rot] = this.viewT(t);
    const v = { k: this.s0 * Math.max(0.05, z), cx: cx * this.pw, cy: cy * this.ph, rot: rot * Math.PI / 180 };
    // keep an unrolled pan / zoom inside the plate (no navy edge on a Ken Burns); clamp: false opts out
    if (this.o.clamp !== false && !v.rot) {
      const hw = this.W / (2 * v.k), hh = this.H / (2 * v.k);
      v.cx = this.pw > 2 * hw ? Math.max(hw, Math.min(this.pw - hw, v.cx)) : this.pw / 2;
      v.cy = this.ph > 2 * hh ? Math.max(hh, Math.min(this.ph - hh, v.cy)) : this.ph / 2;
    }
    return v;
  }
  _fwd(v, x, y) {
    const c = Math.cos(v.rot), s = Math.sin(v.rot), dx = (x - v.cx) * v.k, dy = (y - v.cy) * v.k;
    return [c * dx - s * dy + this.W / 2, s * dx + c * dy + this.H / 2];
  }
  /** blend two views keeping plate point P on a straight frame-space path (no drift) */
  _blend(v0, v1, e, P) {
    const F0 = this._fwd(v0, P[0], P[1]), F1 = this._fwd(v1, P[0], P[1]);
    const k = Math.exp(lerp(Math.log(v0.k), Math.log(v1.k), e)), rot = lerp(v0.rot, v1.rot, e);
    const dx = lerp(F0[0], F1[0], e) - this.W / 2, dy = lerp(F0[1], F1[1], e) - this.H / 2;
    const c = Math.cos(-rot), s = Math.sin(-rot);
    return { k, rot, cx: P[0] - (c * dx - s * dy) / k, cy: P[1] - (s * dx + c * dy) / k };
  }
  quadAt(t) { const q = this.quadT(t); return [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]]; }
  view(t) {
    const o = this.o;
    let v = this.baseView(t);
    const P = o.pushIn;
    if (P && t >= P.start) {
      // end view: the screen upright (its edges' mean tilt undone) and the screen itself
      // (edge lengths, not its bounding box) covering the frame x overshoot
      const q = this.quadAt(t);
      const c = [q.reduce((a, p) => a + p[0], 0) / 4, q.reduce((a, p) => a + p[1], 0) / 4];
      const ang = (p0, p1) => Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const tilt = (ang(q[0], q[1]) + ang(q[3], q[2]) + (ang(q[0], q[3]) - Math.PI / 2) + (ang(q[1], q[2]) - Math.PI / 2)) / 4;
      const qw = (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) + Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])) / 2;
      const qh = (Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) + Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) / 2;
      const kE = (P.overshoot || 1.06) * Math.max(this.W / qw, this.H / qh);
      const e = EASES[P.ease || 'in'](prog(t, P.start, P.end));
      v = this._blend(v, { k: kE, cx: c[0], cy: c[1], rot: P.upright === false ? v.rot : -tilt }, e, c);
    }
    const M = o.matchCut;
    if (M) {
      const [rx, ry, rw, rh] = M.rect, [tx, ty, tw, th] = M.to;
      const k = (tw / rw + th / rh) / 2;
      const Pc = [rx + rw / 2, ry + rh / 2];
      const aligned = { k, rot: 0, cx: Pc[0] - (tx + tw / 2 - this.W / 2) / k, cy: Pc[1] - (ty + th / 2 - this.H / 2) / k };
      const lead = M.lead || 0.5, ease = EASES[M.ease || 'inOut'];
      if ((M.dir || 'out') === 'out') { if (t > M.at - lead) v = this._blend(v, aligned, ease(prog(t, M.at - lead, M.at)), Pc); }
      else if (t < M.at + lead) v = this._blend(aligned, v, ease(prog(t, M.at, M.at + lead)), Pc);
    }
    return v;
  }
  toFrame(t, x, y, v = this.view(t)) { return this._fwd(v, x, y); }
  /** a named 2D track in frame px at t: { x, y, visible } */
  pointAt(name, t) {
    const tr = this.tracks[name];
    if (!tr) throw new Error(`footage ${this.id}: no track ${name}`);
    const [x, y] = tr(t);
    const [X, Y] = this.toFrame(t, x, y);
    return { x: X, y: Y, visible: this.active(t) };
  }

  /** canvas transform plate px -> frame px for view v */
  _plateXf(g, v) {
    const c = Math.cos(v.rot) * v.k, s = Math.sin(v.rot) * v.k;
    g.setTransform(c, s, -s, c, this.W / 2 - (c * v.cx - s * v.cy), this.H / 2 - (s * v.cx + c * v.cy));
  }
  _drawPlate(g, img, v) {
    this._plateXf(g, v);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** brand-safety masks, drawn in PLATE space (they ride pan / zoom / rotation) */
  _masks(t, img, v) {
    const g = this.g, og = this.og;
    for (const m of this.masks) {
      if (t < m.start || t > m.end) continue;
      const quad = m.quad ? (() => { const q = m.quad(t); const g2 = m.grow || 0, cx = (q[0] + q[2] + q[4] + q[6]) / 4, cy = (q[1] + q[3] + q[5] + q[7]) / 4; return [0, 1, 2, 3].map((i) => [q[2 * i] + (q[2 * i] - cx) * g2, q[2 * i + 1] + (q[2 * i + 1] - cy) * g2]); })() : null;
      const [x, y, w, h] = quad ? (() => { const xs = quad.map((p) => p[0]), ys = quad.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; })() : m.at(t);
      og.save(); og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'source-over'; og.filter = 'none';
      og.clearRect(0, 0, this.W, this.H);
      if (m.mode === 'fill') { og.fillStyle = m.color || NAVY; og.fillRect(0, 0, this.W, this.H); }
      else if (m.mode === 'pixelate') {
        // amount = block size in frame px
        const cell = Math.max(2, m.amount) / v.k;
        const sw = Math.max(1, Math.ceil(w / cell)), sh = Math.max(1, Math.ceil(h / cell));
        if (!this.pix) this.pix = document.createElement('canvas');
        this.pix.width = sw; this.pix.height = sh;
        const pg = this.pix.getContext('2d');
        pg.imageSmoothingEnabled = true; pg.imageSmoothingQuality = 'high';
        pg.drawImage(img, x, y, w, h, 0, 0, sw, sh);           // straight from the plate
        this._plateXf(og, v);
        og.imageSmoothingEnabled = false;
        og.drawImage(this.pix, 0, 0, sw, sh, x, y, sw * cell, sh * cell);
      } else {
        og.filter = `blur(${m.amount}px)` + (m.css ? ' ' + m.css : '');
        this._plateXf(og, v);
        og.drawImage(img, 0, 0);
        og.filter = 'none';
      }
      // feathered alpha: keep only the (rounded, soft-edged) mask rect
      og.globalCompositeOperation = 'destination-in';
      og.filter = m.feather > 0 ? `blur(${m.feather / 2}px)` : 'none';
      og.fillStyle = '#fff';
      this._plateXf(og, v);
      if (quad) { og.beginPath(); quad.forEach(([px, py], i) => (i ? og.lineTo(px, py) : og.moveTo(px, py))); og.closePath(); }
      else roundRect(og, x, y, w, h, m.radius / v.k);
      og.fill();
      og.restore();
      g.drawImage(this.off, 0, 0);
    }
  }

  _sceneTransform(css, clip) {
    const s = this.ctx.sceneEl.style;
    if (css == null) { if (this._sceneTouched) { s.transform = ''; s.transformOrigin = ''; s.clipPath = ''; this._sceneTouched = false; } return; }
    s.transformOrigin = '0 0'; s.transform = css; s.clipPath = clip; this._sceneTouched = true;
  }

  update(t) {
    const o = this.o, g = this.g, W = this.W, H = this.H;
    if (!this.src.meta || !this.active(t)) {
      this._alpha = 0;
      this.el.style.opacity = '0';
      if (o.pushIn) this._sceneTransform(null);
      return;
    }
    const [a, b] = this._span();
    const alpha = Math.min(o.fadeIn > 0 ? clamp01((t - a) / o.fadeIn) : 1, o.fadeOut > 0 ? clamp01((b - t) / o.fadeOut) : 1);
    const img = this.ctx.mode === 'render' ? this.src.done.get(this.frameIndex(t)) : this.src.get(this.frameIndex(t));
    if (!img) { this.el.style.opacity = '0'; return; }
    const v = this.view(t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    this._drawPlate(g, img, v);
    this._masks(t, img, v);
    let sceneCss = null;
    this._handoff = 0; this._open = 0;
    if (o.pushIn && t >= o.pushIn.start) sceneCss = this._pushIn(t, v);
    if (o.wipe && t >= o.wipe.start) this._wipe(t);
    if (o.pushIn) this._sceneTransform(sceneCss && sceneCss[0], sceneCss && sceneCss[1]);
    this._alpha = alpha * (1 - this._handoff);
    this.el.style.opacity = String(+this._alpha.toFixed(4));
  }

  _pushIn(t, v) {
    const P = this.o.pushIn, g = this.g, W = this.W, H = this.H;
    const u = prog(t, P.start, P.end);
    const [r0, r1] = P.reveal || [0.12, 0.42];
    const open = clamp01((u - r0) / Math.max(1e-6, r1 - r0));
    this._open = open;   // ui/overlays-otp.js screenUI fades as the screen opens
    if (open <= 0) return null;
    const q = this.quadAt(t).map(([x, y]) => this.toFrame(t, x, y, v));
    // handoff: the opening D eases from the screen quad to the frame corners — the 3D canvas
    // is mapped onto exactly D, so the cut and the picture stay together and the bezel goes
    const hf = P.handoff != null ? P.handoff : 0.28;
    const hp = EASES.smooth(clamp01((u - (1 - hf)) / Math.max(1e-6, hf)));
    const F = [[0, 0], [W, 0], [W, H], [0, H]];
    const D = q.map((p, i) => [lerp(p[0], F[i][0], hp), lerp(p[1], F[i][1], hp)]);
    this._handoff = hp;   // update() fades what is left of the footage (the bezel) with it
    // cut the screen open (feathered 1.5 px), alpha = open
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = open;
    g.filter = 'blur(1.5px)';
    g.beginPath(); D.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.restore();
    // gold rim (screen light), fades as the screen fills the frame
    if (P.rim !== false) {
      g.save();
      g.globalAlpha = 0.85 * Math.sin(Math.PI * Math.min(1, open)) * 0.6 + 0.4 * open * (1 - hp);
      g.strokeStyle = GOLD; g.lineWidth = 3; g.shadowColor = 'rgba(255,182,39,0.9)'; g.shadowBlur = 22;
      g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
      g.restore();
    }
    // map the 3D canvas onto the screen: S (aspect of the screen, centred in the canvas) -> quad,
    // both easing to the full frame over the handoff
    const qw = (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) + Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])) / 2;
    const qh = (Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) + Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) / 2;
    const asp = qw / qh;
    let sw = W, sh = H;
    if (asp < W / H) sw = H * asp; else sh = W / asp;
    sw = lerp(sw, W, hp); sh = lerp(sh, H, hp);
    const sx = (W - sw) / 2, sy = (H - sh) / 2;
    const S = [[sx, sy], [sx + sw, sy], [sx + sw, sy + sh], [sx, sy + sh]];
    if (hp >= 1) return null;   // identity: leave the canvas alone
    const Hm = homography(S, D);
    return [matrix3d(Hm), `inset(${sy.toFixed(3)}px ${(W - sx - sw).toFixed(3)}px ${(H - sy - sh).toFixed(3)}px ${sx.toFixed(3)}px)`];
  }

  _wipe(t) {
    const P = this.o.wipe, g = this.g, W = this.W, H = this.H;
    const dir = P.dir || 'down', fe = P.feather != null ? P.feather : 70;
    const e = EASES[P.ease || 'inOut'](prog(t, P.start, P.end));
    const vert = dir === 'down' || dir === 'up';
    const L = vert ? H : W;
    const pos = lerp(-fe, L + fe, e);                  // scanline position along the travel axis
    const p = dir === 'up' || dir === 'left' ? L - pos : pos;
    // cut away the passed side (feathered toward the line)
    g.save();
    g.globalCompositeOperation = 'destination-out';
    const grad = vert ? g.createLinearGradient(0, p - fe, 0, p) : g.createLinearGradient(p - fe, 0, p, 0);
    const back = dir === 'up' || dir === 'left';
    grad.addColorStop(back ? 1 : 0, 'rgba(0,0,0,1)'); grad.addColorStop(back ? 0 : 1, 'rgba(0,0,0,0)');
    g.fillStyle = '#000';
    if (vert) {
      if (!back) { g.fillRect(0, 0, W, Math.max(0, p - fe)); g.fillStyle = grad; g.fillRect(0, p - fe, W, fe); }
      else { g.fillRect(0, p + fe, W, Math.max(0, H - p - fe)); const gr = g.createLinearGradient(0, p, 0, p + fe); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, p, W, fe); }
    } else if (!back) { g.fillRect(0, 0, Math.max(0, p - fe), H); g.fillStyle = grad; g.fillRect(p - fe, 0, fe, H); }
    else { g.fillRect(p + fe, 0, Math.max(0, W - p - fe), H); const gr = g.createLinearGradient(p, 0, p + fe, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(p, 0, fe, H); }
    g.restore();
    if (P.line === false) return;
    // gold scanline + glow + a faint scan band on the footage side
    const lw = P.lineWidth || 5;
    g.save();
    const band = vert ? g.createLinearGradient(0, p, 0, p + (back ? -1 : 1) * 160) : g.createLinearGradient(p, 0, p + (back ? -1 : 1) * 160, 0);
    band.addColorStop(0, 'rgba(255,182,39,0.28)'); band.addColorStop(1, 'rgba(255,182,39,0)');
    g.fillStyle = band;
    if (vert) g.fillRect(0, back ? p - 160 : p, W, 160); else g.fillRect(back ? p - 160 : p, 0, 160, H);
    g.shadowColor = 'rgba(255,182,39,0.95)'; g.shadowBlur = 28; g.fillStyle = '#FFE2A0';
    if (vert) g.fillRect(0, p - lw / 2, W, lw); else g.fillRect(p - lw / 2, 0, lw, H);
    g.shadowBlur = 0; g.fillStyle = GOLD;
    if (vert) g.fillRect(0, p - lw / 2 - 2, W, 2); else g.fillRect(p - lw / 2 - 2, 0, 2, H);
    g.restore();
  }
}
