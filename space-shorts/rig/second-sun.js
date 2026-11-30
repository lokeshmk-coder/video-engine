/*
 * SECOND SUN — a full-bleed stock sky plate (still or video) with a second
 * sun composited onto it. Built for config/two-suns.js (B1, B6, B7).
 *
 * The overlay OWNS its plate rather than sitting on top of a photoPanel:
 * plate and sun are drawn into ONE canvas under ONE push-in transform, so
 * the composite can never drift off the plate, and the real sun's colour
 * can be sampled straight from the decoded pixels.
 *
 * Plate playback uses the same frame-accurate method as rig/photo-panel.js:
 * in render mode the hidden <video> is paused and seeked to the exact local
 * time on every update(), and update() returns a Promise that resolves once
 * that frame has been presented (requestVideoFrameCallback, else 'seeked').
 * In preview mode it just plays.
 *
 * SUN LOOK (all canvas 2D, additive 'lighter' / 'screen', deterministic):
 *   - wide bloom: big soft radial in the sampled sky-glow colour
 *   - core glow: tighter, brighter radial in the sampled rim colour
 *   - disc: near-white core, soft edge into the rim colour (matches a
 *     clipped real sunset disc)
 *   - flare: a thin horizontal anamorphic streak, low alpha
 *   - extinction: within `extinctionR` radii of the horizon the disc
 *     reddens and dims, like the real sun near the horizon
 * Everything below `horizon` occludes the sun: the sun layers are clipped
 * to the sky polygon above it, so a setting sun slides behind the plate's
 * own horizon. The glow fades as the disc goes down (fraction of the disc
 * still above the line).
 *
 * REFLECTION (optional, for water plates): the plate's own glitter path
 * under the REAL sun is cloned, horizontally feathered, and drawn under the
 * second sun with 'lighten' (only pixels brighter than the water there
 * come through), so the second sun gets real moving glints, not a painted
 * streak. Its strength follows the sun's visibility.
 *
 * COORDINATES: every position is in frame px of the cover-cropped plate at
 * push scale 1.0 (1080x1920 for a portrait render), so values can be read
 * straight off a still of the plate. The push-in scales plate + sun
 * together about `pushOrigin`.
 *
 * opts:
 *   start, end, fade?(0.001 = hard cut)
 *   src                  image or video (.mp4/.webm/.mov/.m4v)
 *   clipStart?(0)        video: local time = clipStart + (t - start)
 *   push?: [s0, s1]      linear scale across [start, end] (default [1, 1])
 *   pushOrigin?: [x, y]  frame px (default frame centre)
 *   realSun: { x, y, r } the plate's own sun (frame px); x/y are only used
 *                        when there is no track
 *   track?: [{ t, x, y }] real-sun centroid vs CLIP time (from a tracking
 *                        pass). Where the clone/reflection lift from, and
 *                        the second sun follows its drift from
 *                        track(clipStart), so camera/sky motion carries it
 *   sun: [{ t, x, y }]   second-sun keyframes, ABSOLUTE timeline seconds,
 *                        smoothstep between keys (sunEase:'linear' for a
 *                        constant-speed path), held outside them
 *   radius?(realSun.r)   disc radius px
 *   colors?: { core, rim, glow }  CSS colours; default = sampled from the
 *                        plate at realSun on load (core = mean inside 0.5r,
 *                        rim = ring 1.05–1.3r, glow = ring 1.6–3r)
 *   intensity?(1)        overall multiplier on bloom/glow/flare
 *   bloomR?(6)           wide-bloom radius, in disc radii
 *   look?('clone')       'clone' (needs realSun) | 'synthetic' (drawn disc)
 *   cloneR?(3)           clone look: lifted region radius, in real-sun radii
 *   haloGain?(1.6)       clone look: brightness of the transplanted halo
 *   flare?(0.12)         streak alpha (0 = off)
 *   horizon              y px, or polyline [[x, y], ...] (left to right)
 *   extinctionR?(2.5)    reddening/dimming band above the horizon, radii
 *   reflection?: { halfWidth, strength?(0.85), feather?(0.45) }
 *   vignette?(0)         0..1 dark radial edges (drawn over everything)
 *   plateRect?: [x, y, w, h]  draw the WHOLE media frame into this frame-px
 *                        rect instead of a cover crop (e.g. zoomed out so a
 *                        wide angle fits); positions stay in frame px. If it
 *                        stops short of the frame bottom, the plate's own
 *                        bottom rows are mirrored (and darkened) into the gap
 *   skyExtend?: { fadePx?(110), darken?(0.6), rows?(8), blur?(140), grain?(5) }
 *                        fill the frame above plateRect by continuing the
 *                        plate's top rows upward (deepening toward the top)
 */
(function (global) {
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  const lerp = (a, b, x) => a + (b - a) * x;
  const isVideoSrc = (s) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(s || '');

  // piecewise keyframe sampler; `ease` shapes each segment
  function sampleKeys(keys, t, ease) {
    if (!keys || !keys.length) return null;
    if (t <= keys[0].t) return keys[0];
    const last = keys[keys.length - 1];
    if (t >= last.t) return last;
    let i = 1;
    while (keys[i].t < t) i++;
    const a = keys[i - 1], b = keys[i];
    const u = ease((t - a.t) / (b.t - a.t));
    return { t, x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
  }

  const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, a).toFixed(4)})`;
  function parseCss(c) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const x = cv.getContext('2d');
    x.fillStyle = c;
    x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  class SecondSun {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.001, clipStart: 0, push: [1, 1], intensity: 1, bloomR: 6, flare: 0.12, cloneR: 3, haloGain: 1.6,
        extinctionR: 2.5, vignette: 0,
      }, opts);
      const o = this.opts;
      const R = (global.SR_CONFIG && global.SR_CONFIG.render) || { width: 1080, height: 1920 };
      this.W = R.width; this.H = R.height;
      this.radius = o.radius || (o.realSun && o.realSun.r) || 60;
      // clone look whenever the plate has a real sun to lift; 'synthetic' forces the drawn one
      this.useClone = !!o.realSun && o.look !== 'synthetic';
      this.pushOrigin = o.pushOrigin || [this.W / 2, this.H / 2];
      // horizon as a polyline spanning the frame
      const hz = typeof o.horizon === 'number'
        ? [[-this.W, o.horizon], [2 * this.W, o.horizon]]
        : (o.horizon || [[-this.W, this.H], [2 * this.W, this.H]]);
      this.horizon = hz;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%',
        opacity: '0', zIndex: '9', pointerEvents: 'none', background: '#000', overflow: 'hidden',
      });
      this.canvas = document.createElement('canvas');
      this.canvas.width = this.W; this.canvas.height = this.H;
      Object.assign(this.canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      this.root.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      mountEl.appendChild(this.root);

      // plate frame, cover-cropped once per frame at scale 1 (sampling +
      // the reflection clone read from this, never from the pushed canvas)
      this.plate = document.createElement('canvas');
      this.plate.width = this.W; this.plate.height = this.H;
      this.pctx = this.plate.getContext('2d', { willReadFrequently: true });
      this.strip = document.createElement('canvas');
      this.sctx = this.strip.getContext('2d');

      this.isVideo = isVideoSrc(o.src);
      let media;
      if (this.isVideo) {
        media = document.createElement('video');
        Object.assign(media.style, { position: 'fixed', left: '-9999px', top: '-9999px', width: '2px', height: '2px' });
        media.muted = true; media.loop = false; media.playsInline = true; media.preload = 'auto';
        media.src = o.src;
        document.body.appendChild(media);
        this._previewPlaying = false;
      } else {
        media = new Image();
        media.src = o.src;
      }
      this.media = media;

      const loaded = this.isVideo
        ? new Promise((res) => {
          if (media.readyState >= 2) { res(); return; }
          media.addEventListener('loadeddata', () => res(), { once: true });
          media.addEventListener('error', () => res(), { once: true });
        })
        : (media.decode ? media.decode().catch(() => {}) : new Promise((res) => { media.onload = res; media.onerror = res; }));
      // sample the real sun's colours from the first plate frame (clipStart)
      this.ready = loaded.then(() => (this.isVideo ? this._seek(o.clipStart) : null)).then(() => {
        this._drawPlate(o.start);
        this._initColors();
      });
      this._initColors(true);
    }

    // ---- colours: explicit, else sampled from the plate at realSun ----
    _initColors(fallbackOnly) {
      const o = this.opts;
      const c = o.colors || {};
      let core = [255, 250, 236], rim = [255, 190, 110], glow = [255, 120, 40];
      if (!fallbackOnly && o.realSun && !(c.core && c.rim && c.glow)) {
        const { x, y } = this.realSunAt(o.start), r = o.realSun.r;
        const d = this.pctx.getImageData(0, 0, this.W, this.H).data;
        const ring = (r0, r1) => {
          let s = [0, 0, 0], n = 0;
          const x0 = Math.max(0, Math.floor(x - r1)), x1 = Math.min(this.W - 1, Math.ceil(x + r1));
          const y0 = Math.max(0, Math.floor(y - r1)), y1 = Math.min(this.H - 1, Math.ceil(y + r1));
          for (let yy = y0; yy <= y1; yy += 2) for (let xx = x0; xx <= x1; xx += 2) {
            const q = Math.hypot(xx - x, yy - y);
            if (q < r0 || q > r1) continue;
            const k = (yy * this.W + xx) * 4;
            s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++;
          }
          return n ? s.map((v) => v / n) : null;
        };
        core = ring(0, r * 0.5) || core;
        rim = ring(r * 1.05, r * 1.3) || rim;
        glow = ring(r * 1.6, r * 3) || glow;
      }
      this.cCore = c.core ? parseCss(c.core) : core;
      this.cRim = c.rim ? parseCss(c.rim) : rim;
      this.cGlow = c.glow ? parseCss(c.glow) : glow;
      this.sampled = { core: this.cCore.map(Math.round), rim: this.cRim.map(Math.round), glow: this.cGlow.map(Math.round) };
    }

    _seek(local) {
      const v = this.media;
      if (!(v.readyState >= 1) || !isFinite(v.duration) || v.duration <= 0) return null;
      const tt = Math.max(0, Math.min(v.duration - 0.02, local));
      if (Math.abs(v.currentTime - tt) < 0.001) return null;
      return new Promise((resolve) => {
        const done = () => resolve();
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(done);
        else v.addEventListener('seeked', done, { once: true });
        v.currentTime = tt;
      });
    }

    _drawPlate(t) {
      const m = this.media, o = this.opts;
      const mw = this.isVideo ? m.videoWidth : m.naturalWidth;
      const mh = this.isVideo ? m.videoHeight : m.naturalHeight;
      if (!mw || !mh) return;
      if (!o.plateRect) {
        const s = Math.max(this.W / mw, this.H / mh);
        const sw = this.W / s, sh = this.H / s;
        this.pctx.drawImage(m, (mw - sw) / 2, (mh - sh) / 2, sw, sh, 0, 0, this.W, this.H);
        return;
      }
      const [px, py, pw, ph] = o.plateRect;
      const c = this.pctx;
      c.fillStyle = '#000';
      c.fillRect(0, 0, this.W, this.H);
      c.drawImage(m, 0, 0, mw, mh, px, py, pw, ph);
      if (o.skyExtend && py > 0) this._extendSky(py, t || 0);
      // below a plate that stops short of the frame bottom: mirror its own
      // bottom rows downward (water texture reads naturally mirrored),
      // darkened toward the edge. Off unless plateRect leaves a gap.
      const bot = py + ph;
      if (bot < this.H) {
        const gap = Math.ceil(this.H - bot);
        c.save();
        c.translate(0, 2 * bot);
        c.scale(1, -1);
        c.drawImage(this.pctx.canvas, 0, bot - gap, this.W, gap, 0, bot - gap, this.W, gap);
        c.restore();
        const g = c.createLinearGradient(0, bot, 0, this.H);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.55)');
        c.fillStyle = g;
        c.fillRect(0, bot, this.W, gap);
      }
    }

    // SKY EXTENSION: continue the plate's own top rows upward. Each column
    // keeps its colour (horizontally blurred, so the plate's glow/vignette
    // shape carries on), deepening toward the top of the frame; a feathered
    // seam over the plate's top `fadePx`, plus a little per-frame grain so
    // the clean gradient doesn't read flatter than the footage below it.
    _extendSky(top, t) {
      const o = this.opts, W = this.W;
      const se = Object.assign({ fadePx: 110, darken: 0.6, rows: 8, blur: 140, grain: 5 }, o.skyExtend);
      const row = this.pctx.getImageData(0, Math.round(top + 2), W, se.rows).data;
      const col = new Float32Array(W * 3);
      for (let x = 0; x < W; x++) for (let r = 0; r < se.rows; r++) {
        const k = (r * W + x) * 4;
        col[x * 3] += row[k] / se.rows; col[x * 3 + 1] += row[k + 1] / se.rows; col[x * 3 + 2] += row[k + 2] / se.rows;
      }
      // box blur (two passes ≈ triangle) so single bright pixels don't streak
      const blur = (src) => {
        const out = new Float32Array(src.length), R = Math.round(se.blur / 2);
        for (let x = 0; x < W; x++) {
          let a = [0, 0, 0], n = 0;
          for (let j = Math.max(0, x - R); j <= Math.min(W - 1, x + R); j++) { a[0] += src[j * 3]; a[1] += src[j * 3 + 1]; a[2] += src[j * 3 + 2]; n++; }
          out[x * 3] = a[0] / n; out[x * 3 + 1] = a[1] / n; out[x * 3 + 2] = a[2] / n;
        }
        return out;
      };
      const cb = blur(blur(col));
      if (!this.sky) {
        this.sky = document.createElement('canvas'); this.skx = this.sky.getContext('2d');
        this.strip1 = document.createElement('canvas'); this.strip1.width = W; this.strip1.height = 1;
        // grain tile, seeded (deterministic)
        this.grain = document.createElement('canvas'); this.grain.width = this.grain.height = 256;
        const gx = this.grain.getContext('2d'), gi = gx.createImageData(256, 256);
        let sd = 12345;
        for (let i = 0; i < gi.data.length; i += 4) {
          sd = (sd * 1103515245 + 12345) & 0x7fffffff;
          const v = 128 + ((sd >> 8) % 255) - 127;
          gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255;
        }
        gx.putImageData(gi, 0, 0);
      }
      const h = Math.ceil(top + se.fadePx);
      if (this.sky.width !== W || this.sky.height !== h) { this.sky.width = W; this.sky.height = h; }
      const s1 = this.strip1.getContext('2d'), sd = s1.createImageData(W, 1);
      for (let x = 0; x < W; x++) { sd.data[x * 4] = cb[x * 3]; sd.data[x * 4 + 1] = cb[x * 3 + 1]; sd.data[x * 4 + 2] = cb[x * 3 + 2]; sd.data[x * 4 + 3] = 255; }
      s1.putImageData(sd, 0, 0);
      const k = this.skx;
      k.globalCompositeOperation = 'source-over';
      k.globalAlpha = 1;
      k.drawImage(this.strip1, 0, 0, W, 1, 0, 0, W, h);
      // deepen upward (multiply: white at the seam -> darker at the top)
      k.globalCompositeOperation = 'multiply';
      const d = Math.round(255 * se.darken);
      const g = k.createLinearGradient(0, 0, 0, top);
      g.addColorStop(0, `rgb(${d},${Math.round(d * 0.8)},${Math.round(d * 0.9)})`);
      g.addColorStop(1, 'rgb(255,255,255)');
      k.fillStyle = g;
      k.fillRect(0, 0, W, top);
      // grain: soft-light, offset per frame (seeded by frame index)
      k.globalCompositeOperation = 'soft-light';
      k.globalAlpha = se.grain / 100;
      const fi = Math.round(t * 30);
      const ox = -((fi * 97) % 256), oy = -((fi * 57) % 256);
      for (let y = oy; y < h; y += 256) for (let x = ox; x < W; x += 256) k.drawImage(this.grain, x, y);
      k.globalAlpha = 1;
      // feather into the plate (destination-in clears everything outside
      // the filled rect, so the mask must cover the whole canvas)
      k.globalCompositeOperation = 'destination-in';
      const f = k.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, 'rgba(0,0,0,1)');
      f.addColorStop(top / h, 'rgba(0,0,0,1)');
      f.addColorStop(1, 'rgba(0,0,0,0)');
      k.fillStyle = f;
      k.fillRect(0, 0, W, h);
      this.pctx.drawImage(this.sky, 0, 0);
    }

    horizonAt(x) {
      const h = this.horizon;
      if (x <= h[0][0]) return h[0][1];
      for (let i = 1; i < h.length; i++) {
        if (x <= h[i][0]) {
          const u = (x - h[i - 1][0]) / (h[i][0] - h[i - 1][0]);
          return lerp(h[i - 1][1], h[i][1], u);
        }
      }
      return h[h.length - 1][1];
    }

    // second-sun centre at absolute t (plate px, before push)
    sunAt(t) {
      const o = this.opts;
      const p = sampleKeys(o.sun, t, o.sunEase === 'linear' ? clamp01 : smooth) || { x: this.W * 0.3, y: this.H * 0.4 };
      let dx = 0, dy = 0;
      if (o.track && o.track.length) {
        const lin = (u) => clamp01(u);
        const local = o.clipStart + Math.max(0, t - o.start);
        const a = sampleKeys(o.track, o.clipStart, lin), b = sampleKeys(o.track, local, lin);
        dx = b.x - a.x; dy = b.y - a.y;
      }
      return { x: p.x + dx, y: p.y + dy };
    }

    update(t) {
      const o = this.opts;
      if (t < o.start - o.fade || t > o.end + o.fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - o.start + o.fade) / o.fade);
      const fout = Math.min(1, Math.max(0, (o.end + o.fade - t) / o.fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      if (!this.isVideo) { this._compose(t); return; }
      const mode = (global.SR_meta && global.SR_meta.mode) || 'preview';
      if (mode === 'render') {
        if (!this.media.paused) this.media.pause();
        const p = this._seek(o.clipStart + Math.max(0, t - o.start));
        if (p) return p.then(() => this._compose(t));
        this._compose(t);
        return;
      }
      if (!this._previewPlaying && this.media.readyState >= 2) {
        this._previewPlaying = true;
        this.media.currentTime = o.clipStart;
        this.media.play().catch(() => {});
      }
      this._compose(t);
    }

    _compose(t) {
      const o = this.opts, ctx = this.ctx, W = this.W, H = this.H;
      this._drawPlate(t);
      const span = Math.max(0.001, o.end - o.start);
      const k = lerp(o.push[0], o.push[1], clamp01((t - o.start) / span));
      const [ox, oy] = this.pushOrigin;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.translate(ox, oy); ctx.scale(k, k); ctx.translate(-ox, -oy);
      ctx.drawImage(this.plate, 0, 0);

      const r = this.radius;
      const s = this.sunAt(t);
      const hy = this.horizonAt(s.x);
      // fraction of the disc above the horizon (chord-area approx, smooth)
      const above = smooth((hy - s.y + r) / (2 * r));
      // the glow lingers a little after the disc is gone
      const glowVis = smooth((hy - s.y + 2.2 * r) / (3.2 * r));
      // extinction: 0 high in the sky -> 1 sitting on the horizon
      const ext = 1 - clamp01((hy - s.y) / (o.extinctionR * r));
      const I = o.intensity;

      if (o.reflection && o.realSun && glowVis > 0) this._reflection(t, s, glowVis * (1 - 0.35 * ext));

      // sky polygon above the horizon: everything below it occludes the sun
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-W, -H);
      ctx.lineTo(2 * W, -H);
      for (let i = this.horizon.length - 1; i >= 0; i--) ctx.lineTo(this.horizon[i][0], this.horizon[i][1]);
      ctx.closePath();
      ctx.clip();

      const ext3 = (c, deep) => [c[0], lerp(c[1], c[1] * deep, ext), lerp(c[2], c[2] * deep * 0.6, ext)];
      const glowC = ext3(this.cGlow, 0.55), rimC = ext3(this.cRim, 0.6), coreC = ext3(this.cCore, 0.8);
      const dim = 1 - 0.3 * ext;

      if (this.useClone) {
        this._cloneSun(t, s, ext, glowVis);
      } else {
        this._syntheticSun(s, r, I, glowVis, above, dim, glowC, rimC, coreC);
      }

      // anamorphic flare streak
      if (o.flare > 0) {
        ctx.globalCompositeOperation = 'screen';
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(1, 0.035);
        const L = r * 7.5;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L);
        g.addColorStop(0, rgba(rimC, o.flare * I * above * dim));
        g.addColorStop(0.4, rgba(glowC, o.flare * 0.35 * I * above * dim));
        g.addColorStop(1, rgba(glowC, 0));
        ctx.fillStyle = g;
        ctx.fillRect(-L, -L, 2 * L, 2 * L);
        ctx.restore();
      }
      ctx.restore(); // clip

      if (o.vignette > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) / 2);
        v.addColorStop(0, 'rgba(0,0,0,0)');
        v.addColorStop(1, `rgba(0,0,0,${o.vignette})`);
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    // real sun's position in the CURRENT plate frame (realSun + tracked drift)
    realSunAt(t) {
      const o = this.opts;
      if (o.track && o.track.length) {
        const p = sampleKeys(o.track, o.clipStart + Math.max(0, t - o.start), clamp01);
        return { x: p.x, y: p.y };
      }
      return { x: o.realSun.x, y: o.realSun.y };
    }

    // CLONE LOOK: lift the real sun (disc + rim + halo) out of this very
    // plate frame, feather it radially, and lay it down at the second sun
    // with 'lighten' — exact colour, brightness, refraction-flattened shape
    // and frame-to-frame shimmer of the real one. Near the horizon it is
    // multiplied toward deep orange (extinction).
    _cloneSun(t, s, ext, glowVis) {
      const o = this.opts, ctx = this.ctx;
      const rs = this.realSunAt(t);
      const R0 = o.realSun.r, k = this.radius / R0;
      const cr = Math.ceil(R0 * o.cloneR);
      const size = 2 * cr;
      const sx = Math.round(rs.x - cr), sy = Math.round(rs.y - cr);
      if (!this.cl) {
        this.cl = document.createElement('canvas'); this.clx = this.cl.getContext('2d');
        this.hl = document.createElement('canvas'); this.hlx = this.hl.getContext('2d');
        this.gl2 = document.createElement('canvas'); this.gl2x = this.gl2.getContext('2d');
      }
      if (this.cl.width !== size) { this.cl.width = this.cl.height = this.hl.width = this.hl.height = this.gl2.width = this.gl2.height = size; }
      // local sky behind the real sun: mean of the ring at (cloneR-0.4 .. cloneR) radii
      const d = this.pctx.getImageData(sx, sy, size, size).data;
      const sky = [0, 0, 0]; let n = 0;
      const rin = (o.cloneR - 0.4) * R0;
      for (let y = 0; y < size; y += 3) for (let x = 0; x < size; x += 3) {
        const q = Math.hypot(x - cr, y - cr);
        if (q < rin || q > cr) continue;
        const i = (y * size + x) * 4;
        sky[0] += d[i]; sky[1] += d[i + 1]; sky[2] += d[i + 2]; n++;
      }
      if (n) { sky[0] /= n; sky[1] /= n; sky[2] /= n; }
      const tint = ext > 0 ? `rgb(255,${Math.round(lerp(255, 100, ext))},${Math.round(lerp(255, 10, ext))})` : null;
      const cutRadial = (c, stops) => {
        c.globalCompositeOperation = 'destination-in';
        const g = c.createRadialGradient(cr, cr, 0, cr, cr, cr);
        stops.forEach(([p, al]) => g.addColorStop(p, `rgba(0,0,0,${al})`));
        c.fillStyle = g;
        c.fillRect(0, 0, size, size);
      };
      const f = R0 / cr; // one real-sun radius as a gradient fraction

      // DISC: the real disc + rim, opaque, laid down with 'lighten'
      let c = this.clx;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, size, size);
      c.drawImage(this.plate, sx, sy, size, size, 0, 0, size, size);
      const discStops = [[0, 1], [f * 1.03, 1], [f * 1.12, 0], [1, 0]];
      cutRadial(c, discStops);
      if (tint) { c.globalCompositeOperation = 'multiply'; c.fillStyle = tint; c.fillRect(0, 0, size, size); cutRadial(c, discStops); }

      // HALO: only the light in EXCESS of the local sky (|plate - sky|),
      // added on top — so it brightens whatever sky it lands on instead
      // of pasting the real sun's (brighter) surroundings there
      const h = this.hlx;
      h.globalCompositeOperation = 'source-over';
      h.clearRect(0, 0, size, size);
      h.drawImage(this.plate, sx, sy, size, size, 0, 0, size, size);
      h.globalCompositeOperation = 'difference';
      h.fillStyle = `rgb(${sky[0] | 0},${sky[1] | 0},${sky[2] | 0})`;
      h.fillRect(0, 0, size, size);
      // excess as LUMINANCE, re-coloured with the real rim colour: raw
      // per-channel excess is mostly green on a saturated sky, which reads
      // olive once it lands on a darker red
      const g2 = this.gl2x;
      g2.globalCompositeOperation = 'source-over';
      g2.clearRect(0, 0, size, size);
      g2.filter = `grayscale(1) brightness(${o.haloGain})`;
      g2.drawImage(this.hl, 0, 0);
      g2.filter = 'none';
      g2.globalCompositeOperation = 'multiply';
      const rc = this.cRim;
      g2.fillStyle = tint
        ? `rgb(${rc[0] | 0},${(rc[1] * lerp(1, 0.55, ext)) | 0},${(rc[2] * lerp(1, 0.3, ext)) | 0})`
        : `rgb(${rc[0] | 0},${rc[1] | 0},${rc[2] | 0})`;
      g2.fillRect(0, 0, size, size);
      cutRadial(g2, [[0, 0], [f * 0.8, 0], [f * 1.02, 1], [0.55, 0.6], [1, 0]]);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // the transplanted halo carries the real sky's gradient; fade it as
      // the disc reddens so it can't read as an offset second rim
      ctx.globalAlpha = clamp01(o.intensity * glowVis * (1 - 0.8 * ext));
      ctx.drawImage(this.gl2, s.x - cr * k, s.y - cr * k, size * k, size * k);
      ctx.globalCompositeOperation = 'lighten';
      ctx.globalAlpha = 1;
      ctx.drawImage(this.cl, s.x - cr * k, s.y - cr * k, size * k, size * k);
      ctx.restore();
    }

    _syntheticSun(s, r, I, glowVis, above, dim, glowC, rimC, coreC) {
      const o = this.opts, ctx = this.ctx;
      let g;
      ctx.globalCompositeOperation = 'screen';
      // wide bloom
      g = ctx.createRadialGradient(s.x, s.y, r * 0.8, s.x, s.y, r * o.bloomR);
      g.addColorStop(0, rgba(glowC, 0.55 * I * glowVis * dim));
      g.addColorStop(0.35, rgba(glowC, 0.22 * I * glowVis * dim));
      g.addColorStop(1, rgba(glowC, 0));
      ctx.fillStyle = g;
      ctx.fillRect(s.x - r * o.bloomR, s.y - r * o.bloomR, 2 * r * o.bloomR, 2 * r * o.bloomR);
      // core glow
      g = ctx.createRadialGradient(s.x, s.y, r * 0.9, s.x, s.y, r * 2.1);
      g.addColorStop(0, rgba(rimC, 0.85 * I * glowVis * dim));
      g.addColorStop(1, rgba(rimC, 0));
      ctx.fillStyle = g;
      ctx.fillRect(s.x - r * 2.1, s.y - r * 2.1, r * 4.2, r * 4.2);

      // disc (source-over so it is opaque like a clipped real sun)
      if (above > 0) {
        ctx.globalCompositeOperation = 'source-over';
        g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 1.06);
        g.addColorStop(0, rgb(coreC));
        g.addColorStop(0.78, rgb(coreC));
        g.addColorStop(0.93, rgba(rimC, dim));
        g.addColorStop(1, rgba(rimC, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(s.x, s.y, r * 1.06, 0, Math.PI * 2); ctx.fill();
      }
    }

    // clone the real sun's glitter path under the second sun
    _reflection(t, s, vis) {
      const o = this.opts, ctx = this.ctx, H = this.H;
      const rf = Object.assign({ strength: 0.85, feather: 0.45 }, o.reflection);
      const hw = rf.halfWidth || this.radius * 1.4;
      const rs = this.realSunAt(t);
      const sx0 = Math.round(rs.x - hw);
      const hy = Math.round(this.horizonAt(rs.x)) + 1;
      const w = Math.round(2 * hw), h = H - hy;
      if (w <= 0 || h <= 0) return;
      if (this.strip.width !== w || this.strip.height !== h) { this.strip.width = w; this.strip.height = h; }
      const c = this.sctx;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, w, h);
      c.drawImage(this.plate, sx0, hy, w, h, 0, 0, w, h);
      // horizontal feather: keep the centre, fade the strip's edges
      c.globalCompositeOperation = 'destination-in';
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(rf.feather / 2, 'rgba(0,0,0,1)');
      g.addColorStop(1 - rf.feather / 2, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighten';
      ctx.globalAlpha = clamp01(rf.strength * vis);
      ctx.drawImage(this.strip, Math.round(s.x - hw), this.horizonAt(s.x) + 1);
      ctx.restore();
    }
  }

  global.SR.SecondSun = SecondSun;
})(window);
