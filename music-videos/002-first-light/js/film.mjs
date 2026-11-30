/*
 * "First Light" frame renderer (Canvas2D, CPU Skia). render(i) is a pure
 * function of the output frame index: footage plates → dissolves + camera
 * motion → section grade → audio-reactive exposure/bloom/vignette/pulse →
 * melody line → type. All numbers come from config.mjs via timing.mjs.
 *
 * Two layouts share everything: 'land' (the full film, 1920×1080) and
 * 'vert' (the Short, 1080×1920, a window of the same film time; plates
 * are smart-cropped bands, panned along their focus track).
 */
import { sectionAt, chordAt, shotsAt, gradeAt, smooth, clamp01 } from './timing.mjs';

const lerp = (a, b, u) => a + (b - a) * u;
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export class Film {
  constructor({ R, features, plates, plateBase, layout, W, H, overlays = true }) {
    Object.assign(this, { R, F: features, P: plates, plateBase, layout, W, H, overlays });
    this.vert = layout === 'vert';
    const fps = R.fps;
    if (this.vert) {
      const s = R.outputs.short;
      this.f0 = Math.round(s.from * fps);
      this.frames = Math.round((s.to - s.from) * fps);
    } else { this.f0 = 0; this.frames = R.frames; }
    this.u = Math.min(W, H) / 1080;  // type/effect scale unit
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    this.base = mk(W, H); this.bctx = this.base.getContext('2d');
    this.small = mk(Math.round(W / 4), Math.round(H / 4)); this.sctx = this.small.getContext('2d');
    this.small2 = mk(Math.round(W / 4), Math.round(H / 4)); this.s2ctx = this.small2.getContext('2d');
    const PL = R.pitchLine[layout === 'vert' ? 'vertical' : 'landscape'];
    this.bandPad = Math.round(30 * this.u);
    this.band = mk(W, Math.round(PL.height * H + 2 * this.bandPad)); this.bandCtx = this.band.getContext('2d');
    // onset pulses: amplitude × section gain, precomputed
    const pc = R.reactive.pulse;
    this.onsets = features.onsets.map(([t, s]) => ({ t, a: Math.min(1, s * pc.strengthGain) * (pc.sectionGain[sectionAt(R, t).label] ?? 0) })).filter((o) => o.a > 0.01);
    this.tau = pc.decayMs / 1000 / 3;  // ~5% left after decayMs
    this.tint = R.pitchLine.color && hexRgb(R.pitchLine.color);
    this.melody = R.pitchLine.enabled ? this.prepareMelody() : null;
  }

  /**
   * Per-frame melody line: alpha from confidence, confident runs shorter
   * than minRunSec dropped (stray detections read as glitches), then a
   * confidence-weighted gaussian on log-pitch that only averages within
   * ±3 semitones — jitter is smoothed, note changes become short glides,
   * leaps stay leaps.
   */
  prepareMelody() {
    const PL = this.R.pitchLine, fps = this.R.fps, { hz, conf } = this.F.pitch, n = hz.length;
    const a = conf.map((c) => clamp01((c - PL.minConfidence) / (PL.fullConfidence - PL.minConfidence)));
    const minRun = Math.round(PL.minRunSec * fps);
    for (let j = 0; j < n;) {
      if (a[j] <= 0) { j++; continue; }
      let k = j; while (k < n && a[k] > 0) k++;
      if (k - j < minRun) for (let q = j; q < k; q++) a[q] = 0;
      j = k;
    }
    const median = (arr) => { const s = [...arr].sort((x, y) => x - y); return s[s.length >> 1]; };
    const raw = hz.map((h) => 12 * Math.log2(h / 440) + 69);
    // 1-2 frame flicker to a chord tone → median of 7 frames
    const st = raw.map((_, j) => median(raw.slice(Math.max(0, j - 3), j + 4)));
    // octave errors: fold each frame toward the median of its confident neighbourhood (±0.35 s)
    const ow = Math.round(0.35 * fps);
    const fixed = st.map((v, j) => {
      const nb = []; for (let k = Math.max(0, j - ow); k <= Math.min(n - 1, j + ow); k++) if (a[k] > 0) nb.push(st[k]);
      if (nb.length < 3) return v;
      const d = v - median(nb);
      return Math.abs(d) > 7 ? v - 12 * Math.round(d / 12) : v;
    });
    const sig = Math.max(0.5, PL.smoothSec * fps), rad = Math.ceil(sig * 3);
    const m = new Float64Array(n), alpha = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      let sm = 0, sw = 0, sa = 0, swa = 0;
      for (let d = -rad; d <= rad; d++) {
        const k = j + d; if (k < 0 || k >= n) continue;
        const g = Math.exp(-(d * d) / (2 * sig * sig));
        sa += g * a[k]; swa += g;
        const w = g * (a[k] + 1e-3); sm += w * fixed[k]; sw += w;
      }
      m[j] = sm / sw; alpha[j] = sa / swa;
    }
    return { m, alpha };
  }

  pulseAt(t) {
    let p = 0;
    for (const o of this.onsets) { if (o.t > t) break; const d = t - o.t; if (d < this.tau * 6) p += o.a * Math.exp(-d / this.tau); }
    return Math.min(1, p);
  }

  async plate(shot, F) {
    const e = this.P.shots[shot.id], o = e[this.vert ? 'vert' : 'land'];
    const k = Math.max(0, Math.min(e.n - 1, F - e.f0));
    const img = new Image();
    img.src = `${this.plateBase}/${o.dir}/f${String(k).padStart(5, '0')}.jpg`;
    await img.decode();
    return { img, o, k };
  }

  /** Draw one shot layer (camera motion + pulse scale) into the base canvas. */
  drawShot(ctx, { img, o, k }, shot, t, pulseScale, alpha) {
    const { W, H } = this;
    const pw = this.vert ? o.cropW : o.w, ph = o.h, sx0 = this.vert ? o.offsets[k] : 0;
    const u = (t - shot.t0) / (shot.t1 - shot.t0);
    const z = Math.max(1, lerp(shot.zoom[0], shot.zoom[1], u)) * (1 + pulseScale);
    const fit = Math.max(W / pw, H / ph);
    const vw = W / (fit * z), vh = H / (fit * z);
    const px = lerp(shot.pan[0][0], shot.pan[1][0], u), py = lerp(shot.pan[0][1], shot.pan[1][1], u);
    const cx = pw / 2 + Math.max(-1, Math.min(1, px)) * (pw - vw) / 2;
    const cy = ph / 2 + Math.max(-1, Math.min(1, py)) * (ph - vh) / 2;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, sx0 + cx - vw / 2, cy - vh / 2, vw, vh, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  async render(ctx, i) {
    const { R, W, H, u: U } = this;
    const F = this.f0 + i, t = F / R.fps;
    const env = this.F.env[Math.min(F, this.F.env.length - 1)];
    const pulse = this.pulseAt(t);
    const rx = R.reactive, g = gradeAt(R, t);
    const sec = sectionAt(R, t);

    // 1 — footage: dissolves centred on bar lines, outgoing layer underneath
    const layers = shotsAt(R, t);
    const imgs = await Promise.all(layers.map((l) => this.plate(l.shot, F)));
    const b = this.bctx;
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
    b.imageSmoothingQuality = 'high';
    layers.forEach((l, k) => this.drawShot(b, imgs[k], l.shot, t, rx.pulse.scale * pulse, l.w));

    // 2 — grade (+ reactive exposure)
    const exposure = g.exposure * (1 + rx.brightness * env + rx.pulse.brightness * pulse);
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = `brightness(${exposure.toFixed(4)}) contrast(${g.contrast.toFixed(4)}) saturate(${g.saturation.toFixed(4)})`;
    ctx.drawImage(this.base, 0, 0);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rgba(g.tint[0], g.tint[1]); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba(g.lift[0], g.lift[1]); ctx.fillRect(0, 0, W, H);

    // 3 — bloom: thresholded, blurred quarter-res copy screened back on
    const bl = rx.bloom;
    const bloomAmt = (bl.base + bl.env * env + rx.pulse.bloom * pulse) * (g.bloom ?? 1);
    if (bloomAmt > 0.003) {
      const k = 3, a = (0.5 - 0.5 / k) / bl.threshold;
      const s = this.sctx, sw = this.small.width, sh = this.small.height;
      s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, sw, sh);
      s.filter = `brightness(${a.toFixed(4)}) contrast(${k}) blur(${(bl.radius * sw).toFixed(2)}px)`;
      s.drawImage(ctx.canvas, 0, 0, sw, sh);
      s.filter = 'none';
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(1, bloomAmt);
      ctx.drawImage(this.small, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';

    // 4 — vignette (opens up when loud)
    const v = Math.max(0, rx.vignette.base + rx.vignette.env * env);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(W / Math.hypot(W, H), H / Math.hypot(W, H));
    const r = Math.hypot(W, H);
    const vg = ctx.createRadialGradient(0, 0, r * 0.32, 0, 0, r * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${v.toFixed(4)})`);
    ctx.fillStyle = vg; ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();

    // 5 — end card (full film only): blurred, dimmed outro behind the credit lines
    const ec = R.type.endCard;
    const ecT = ec.fromBar * R.bar, ecX = ec.xfadeBeats * R.beat;
    const card = this.vert || !this.overlays ? 0 : smooth((t - (ecT - ecX / 2)) / ecX);
    if (card > 0) {
      const s = this.s2ctx, sw = this.small2.width, sh = this.small2.height;
      s.clearRect(0, 0, sw, sh);       s.filter = `blur(${(ec.bgBlur * sw).toFixed(2)}px)`;
      s.drawImage(ctx.canvas, 0, 0, sw, sh);
      s.filter = 'none';
      ctx.globalAlpha = card; ctx.drawImage(this.small2, 0, 0, W, H);
      ctx.fillStyle = `rgba(6,4,2,${ec.bgDim})`; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    const overlay = 1 - card;

    // 6 — melody line (off by default — see config.pitchLine)
    if (this.overlays && R.pitchLine.enabled && overlay > 0) this.drawPitch(ctx, F, overlay);

    // 7 — type (soft shadow + optional faint backing for readability on bright footage)
    const T = R.type, ch = chordAt(R, t);
    if (this.overlays) {
      ctx.fillStyle = T.color; ctx.textBaseline = 'alphabetic';
      // section · chord, switching exactly on the bar line
      const L = this.vert ? R.outputs.short.label : R.landscapeLayout.label;
      const lb = T.label;
      this.readable(ctx, [{ text: `${sec.label}${lb.separator}${ch.name}`, x: L.x * W, y: L.y * H, size: this.vert ? lb.sizeVert : lb.size, weight: lb.weight, tracking: lb.tracking, alpha: 1 }],
        'left', lb.opacity * overlay, lb.backing);
      // title: film opening (centre) / the Short's first seconds (top)
      let ta = 0, ty;
      if (this.vert) {
        const ts = t - R.outputs.short.from, d = R.outputs.short.titleSec;
        ta = smooth(ts / 0.5) * smooth((d - ts) / 0.7); ty = R.outputs.short.title.y;
      } else {
        const tt = T.title;
        ta = smooth((t - tt.from) / tt.fadeIn) * smooth((tt.to - t) / tt.fadeOut); ty = R.landscapeLayout.title.y;
      }
      if (ta > 0) {
        const tt = T.title, size = this.vert ? tt.sizeVert : tt.size, px = size * 1080 * U;
        // letterSpacing adds trailing space after the last glyph: shift by half of it to stay optically centred
        this.readable(ctx, [{ text: tt.text.toUpperCase(), x: W / 2 + (tt.tracking * px) / 2, y: ty * H + px * 0.35, size, weight: tt.weight, tracking: tt.tracking, alpha: 1 }],
          'center', ta * tt.opacity, tt.backing);
      }
      if (card > 0) {
        let y = H * 0.5 - 0.02 * H;
        const lines = ec.lines.map((text, k) => {
          const px = ec.sizes[k] * 1080 * U;
          y += k === 0 ? 0 : px * ec.gaps[k];
          return { text, x: W / 2, y, size: ec.sizes[k], weight: ec.weights[k], tracking: ec.tracking[k], alpha: ec.opacities[k] };
        });
        this.readable(ctx, lines, 'center', card, ec.backing);
      }
    }

    // 8 — the Short fades in/out with its audio
    if (this.vert) {
      const s = R.outputs.short, ts = t - s.from;
      const fade = Math.min(smooth((ts + 1 / R.fps) / s.videoFade), smooth((s.to - t) / s.videoFade));
      if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${(1 - fade).toFixed(4)})`; ctx.fillRect(0, 0, W, H); }
    }
    return `${sec.label} · ${ch.name} · ${layers.map((l) => l.shot.id + (l.w < 1 ? `@${l.w.toFixed(2)}` : '')).join('+')}`;
  }

  /**
   * Draw a block of text lines readably: one faint, blurred translucent
   * backing behind the whole block (if `backing`), then each line with a
   * soft dark shadow. `alpha` scales everything (fades).
   */
  readable(ctx, lines, align, alpha, backing) {
    if (alpha <= 0) return;
    const T = this.R.type, RD = T.readable, U = this.u * 1080;
    ctx.save();
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = T.color;
    const boxes = lines.map((l) => {
      const px = l.size * U;
      ctx.font = `${l.weight} ${px.toFixed(2)}px "${T.font}", sans-serif`;
      ctx.letterSpacing = `${(l.tracking * px).toFixed(2)}px`;
      const w = ctx.measureText(l.text).width - l.tracking * px;   // drop the trailing letter-space
      const x0 = align === 'center' ? l.x - w / 2 - (l.tracking * px) / 2 : l.x;
      return { ...l, px, x0, x1: x0 + w, top: l.y - 0.74 * px, bottom: l.y + 0.22 * px };
    });
    if (backing && RD.backing.alpha > 0) {
      const b = RD.backing, em = Math.max(...boxes.map((q) => q.px));
      const x0 = Math.min(...boxes.map((q) => q.x0)) - b.padX * em, x1 = Math.max(...boxes.map((q) => q.x1)) + b.padX * em;
      const y0 = Math.min(...boxes.map((q) => q.top)) - b.padY * em, y1 = Math.max(...boxes.map((q) => q.bottom)) + b.padY * em;
      ctx.globalAlpha = alpha;
      ctx.filter = `blur(${(b.blur * U).toFixed(2)}px)`;
      ctx.fillStyle = `rgba(0,0,0,${b.alpha})`;
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, b.radius * em); ctx.fill();
      ctx.filter = 'none';
      ctx.fillStyle = T.color;
    }
    const s = RD.shadow;
    ctx.shadowColor = `rgba(0,0,0,${s.alpha})`; ctx.shadowBlur = s.blur * U; ctx.shadowOffsetY = s.offsetY * U;
    for (const q of boxes) {
      ctx.font = `${q.weight} ${q.px.toFixed(2)}px "${T.font}", sans-serif`;
      ctx.letterSpacing = `${(q.tracking * q.px).toFixed(2)}px`;
      ctx.globalAlpha = alpha * q.alpha;
      ctx.fillText(q.text, q.x, q.y);
    }
    ctx.restore();
    ctx.letterSpacing = '0px';
  }

  /** Thin glowing trail of the dominant flute-band pitch, faded by confidence. */
  drawPitch(ctx, F, overlay) {
    const { R, W, H } = this, PL = R.pitchLine, lay = PL[this.vert ? 'vertical' : 'landscape'];
    const fps = R.fps, hist = Math.round(PL.historySec * fps);
    const secs = PL.sections.map((l) => R.sections.find((s) => s.label === l));
    const t0 = Math.min(...secs.map((s) => s.t0)), t1 = Math.max(...secs.map((s) => s.t1)), fb = PL.fadeBars * R.bar;
    const gate = (t) => smooth((t - t0) / fb) * smooth((t1 - t) / fb);
    if (gate(F / fps) <= 0 && gate((F - hist) / fps) <= 0) return;
    const { m, alpha } = this.melody;
    const lo = 12 * Math.log2(PL.hzRange[0] / 440) + 69, hi = 12 * Math.log2(PL.hzRange[1] / 440) + 69;
    const bh = this.band.height, pad = this.bandPad, yb = bh - pad, hgt = lay.height * H;
    const pts = [];
    for (let j = F - hist; j <= F; j++) {
      if (j < 0 || j >= m.length) continue;
      const age = (j - (F - hist)) / hist;
      const a = alpha[j] * gate(j / fps) * age ** 1.4 * smooth(age / 0.15);
      const x = lerp(lay.x[0], lay.x[1], age) * W;
      const y = yb - clamp01((m[j] - lo) / (hi - lo)) * hgt;
      pts.push({ x, y, a, m: m[j] });
    }
    const bc = this.bandCtx;
    bc.clearRect(0, 0, W, bh);
    bc.lineWidth = PL.width * this.u; bc.lineCap = 'round';
    let any = false;
    for (let k = 1; k < pts.length; k++) {
      const p = pts[k - 1], q = pts[k];
      if (Math.abs(q.m - p.m) > 2.5) continue;        // only a genuine wide leap within one frame leaves a gap
      const a = Math.min(p.a, q.a);
      if (a < 0.01) continue;
      bc.strokeStyle = rgba(this.tint, a);
      bc.beginPath(); bc.moveTo(p.x, p.y); bc.lineTo(q.x, q.y); bc.stroke();
      any = true;
    }
    const head = pts[pts.length - 1];
    if (head && head.a > 0.01) { bc.fillStyle = rgba(this.tint, head.a); bc.beginPath(); bc.arc(head.x, head.y, 2.2 * this.u, 0, Math.PI * 2); bc.fill(); any = true; }
    if (!any) return;
    const by = lay.y * H - (bh - pad);
    ctx.globalAlpha = PL.opacity * overlay;
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = `blur(${(PL.glow * this.u).toFixed(2)}px)`;
    ctx.drawImage(this.band, 0, by);
    ctx.drawImage(this.band, 0, by);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.band, 0, by);
    ctx.globalAlpha = 1;
  }
}
