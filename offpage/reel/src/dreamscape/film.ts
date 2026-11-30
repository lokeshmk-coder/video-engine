/**
 * OFFPAGE DISCOVER 002 v2 — the film (storyboard v2 revision 5, LOCKED; style frames approved).
 * One connected paper world, one camera per scene, transitions as camera moves. Drawing is a pure
 * function of time t (seconds); everything expensive is cached as paper planes.
 * Coordinates are the 1080x1920 design space; the caller sets the device scale (0.5 for the animatic).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, C, W, H, M, SG, BARLOW, SIZE, RENDER, rgba, mix, clamp, lerp, rng, layer, trace, smooth, tornCircle, night, rim, glow, text, textW } from './kit';
import { sky, moon, cloud, sleeperHead, headPts, HEAD, door, scraps, water, lightColumn, reflect, chamber, brainPlate, REGION, labelChip, disclaimer, sourceId, subtitle, ink, trace2, paperStar } from './elements';
import { island, dayObject } from './styleframes';
import timing from '../../narration/final/discover-002-why-do-we-dream/timing.json';
import reel from '../../reels/discover-002-why-do-we-dream.json';
import { buildSubtitles, type Subtitle } from '../timeline';

export const FPS = 30, END = 63.0, HIT = 61.5, FRAMES = Math.round(END * FPS);

// ======================================================================= time
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
export function cue(line: string, word: string, end = false) {
  const l = (timing as any).lines.find((x: any) => x.key === line), w = l.words.find((x: any) => norm(x.w) === norm(word));
  if (!w) throw new Error(`cue: "${word}" not in ${line}`); return end ? w.end : w.start;
}
const pr = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eo = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const ss = (a: number, b: number, t: number) => { const x = pr(t, a, b); return x * x * (3 - 2 * x); };
const bell = (t: number, a: number, b: number) => { const x = pr(t, a, b); return Math.sin(x * Math.PI); };

// ======================================================================= camera
export type Cam = { fx: number; fy: number; z: number; r: number };
const C0: Cam = { fx: 540, fy: 960, z: 1, r: 0 };
function applyCam(ctx: CanvasRenderingContext2D, c: Cam, k = 1) {
  const z = 1 + (c.z - 1) * k, fx = 540 + (c.fx - 540) * k, fy = 960 + (c.fy - 960) * k;
  ctx.translate(540, 960); ctx.rotate(c.r); ctx.scale(z, z); ctx.translate(-fx, -fy);
}
export function proj(c: Cam, x: number, y: number, k = 1) {
  const z = 1 + (c.z - 1) * k, fx = 540 + (c.fx - 540) * k, fy = 960 + (c.fy - 960) * k, dx = (x - fx) * z, dy = (y - fy) * z, cs = Math.cos(c.r), sn = Math.sin(c.r);
  return [540 + dx * cs - dy * sn, 960 + dx * sn + dy * cs];
}
const lerpCam = (a: Cam, b: Cam, e: number): Cam => ({ fx: lerp(a.fx, b.fx, e), fy: lerp(a.fy, b.fy, e), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), e)), r: lerp(a.r, b.r, e) });
function keyCam(t: number, keys: [number, Cam][], ease = eio): Cam {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i + 1 < keys.length; i++) if (t <= keys[i + 1][0]) return lerpCam(keys[i][1], keys[i + 1][1], ease((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  return keys[keys.length - 1][1];
}
type XF = (c: Cam) => Cam;
const ID: XF = (c) => c;
function plane(ctx: CanvasRenderingContext2D, c: Cam, k: number, fn: () => void) { ctx.save(); applyCam(ctx, c, k); fn(); ctx.restore(); }

// ======================================================================= caches and helpers
const CACHE = new Map<string, HTMLCanvasElement>();
/** A cached paper plane; drawn at (-mx, -my) so the camera can travel past the frame edges. */
function lay(key: string, draw: (x: CanvasRenderingContext2D) => void, mx = 0, my = 0, w = W, h = H) {
  let c = CACHE.get(key);
  if (!c) { c = layer(w + mx * 2, h + my * 2); const x = c.getContext('2d')!; x.translate(mx, my); draw(x); CACHE.set(key, c); (c as any).mx = mx; (c as any).my = my; }
  return c;
}
function put(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, alpha = 1, blur = 0) {
  ctx.save(); if (alpha < 1) ctx.globalAlpha = alpha; if (blur) ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(c, -((c as any).mx ?? 0), -((c as any).my ?? 0)); ctx.restore();
}
function blurred(key: string, src: HTMLCanvasElement, px: number) {
  return lay(`${key}@blur${px}`, (x) => { x.filter = `blur(${px}px)`; x.drawImage(src, -((src as any).mx ?? 0), -((src as any).my ?? 0)); }, (src as any).mx ?? 0, (src as any).my ?? 0, src.width - 2 * ((src as any).mx ?? 0), src.height - 2 * ((src as any).my ?? 0));
}
/** Draw fn at full strength into a scratch layer, then composite it at `a` (fades that respect every helper). */
let SCRATCH: HTMLCanvasElement | null = null;
export const FADE = { scale: 0.5 };
function fade(ctx: CanvasRenderingContext2D, a: number, fn: (x: CanvasRenderingContext2D) => void) {
  if (a <= 0.003) return;
  if (a >= 0.997) { fn(ctx); return; }
  const m = ctx.getTransform(), w = ctx.canvas.width, h = ctx.canvas.height;
  if (!SCRATCH || SCRATCH.width !== w || SCRATCH.height !== h) SCRATCH = layer(w, h);
  const x = SCRATCH.getContext('2d', { willReadFrequently: true })!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(m);
  const prev = RENDER.alphaMul; RENDER.alphaMul = prev * a; fn(x); RENDER.alphaMul = prev;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(SCRATCH, 0, 0); ctx.restore();
}
const unit = (x: number, y: number) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** A night sky larger than the frame (base gradient, paper texture, stars) for camera moves. */
function skyBig(x: CanvasRenderingContext2D, mx: number, my: number, horizon: number, seed: number, stars = 340) {
  const g = x.createLinearGradient(0, -my, 0, horizon); g.addColorStop(0, mix(C().ink, '#000000', 0.35)); g.addColorStop(0.6, C().ink); g.addColorStop(1, mix(C().ink, C().ivory, 0.13));
  x.fillStyle = g; x.fillRect(-mx, -my, W + mx * 2, horizon + my);
  x.save(); x.globalAlpha = 0.5; x.drawImage(K.texture(W + mx * 2, Math.ceil(horizon + my), 'ink', seed), -mx, -my); x.restore();
  const r = rng(seed + 11), area = (W + mx * 2) * (horizon + my) / (W * H);
  for (let i = 0; i < stars * area; i++) { const sx = -mx + r() * (W + mx * 2), sy = -my + r() * (horizon + my - 30), s = 0.6 + r() * r() * 2.2; x.fillStyle = rgba(C().ivory, 0.25 + r() * 0.55); x.beginPath(); x.arc(sx, sy, s, 0, 7); x.fill(); }
  for (let i = 0; i < 6 * area; i++) paperStar(x, -mx + r() * (W + mx * 2), -my + r() * (horizon + my) * 0.7, 5 + r() * 6, i % 3 === 0 ? C().signal : C().ivory, 0.9);
  const hz = x.createLinearGradient(0, horizon - 140, 0, horizon + 4); hz.addColorStop(0, rgba(C().ivory, 0)); hz.addColorStop(1, rgba(C().ivory, 0.09)); x.fillStyle = hz; x.fillRect(-mx, horizon - 140, W + mx * 2, 144);
}
let GRAIN: HTMLCanvasElement | null = null;
/** Vignette and moving film grain, screen space. */
function grade(ctx: CanvasRenderingContext2D, t: number, v = 0.5, g = 0.055) {
  const gr = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.75); gr.addColorStop(0, rgba(C().ink, 0)); gr.addColorStop(1, rgba(C().ink, v));
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  if (!GRAIN) { GRAIN = layer(512, 512); const x = GRAIN.getContext('2d')!, d = x.createImageData(512, 512), r = rng(9091); for (let i = 0; i < d.data.length; i += 4) { const q = Math.floor(r() * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = q; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }
  const f = Math.floor(t * FPS), r2 = rng(f * 7 + 3);
  ctx.save(); ctx.globalAlpha = g; ctx.globalCompositeOperation = 'overlay'; ctx.translate(-r2() * 512, -r2() * 512); ctx.fillStyle = ctx.createPattern(GRAIN, 'repeat')!; ctx.fillRect(0, 0, W + 512, H + 512); ctx.restore();
}
/** A soft shadow at the foot of the frame, behind the identifier zone (keeps source lines at 4.5:1 or more). */
function footShade(ctx: CanvasRenderingContext2D, a = 0.6) { const g = ctx.createLinearGradient(0, 1220, 0, 1520); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 1220, W, H - 1220); }
/** A tiny paper sprite (cached) for animated scraps. */
function scrapSprite(i: number, size: number, sig: boolean, dark: number) {
  return lay(`scrap|${i}|${size}|${sig}|${dark}`, (x) => { x.translate(size * 1.2, size * 1.2); x.translate(-size * 1.2, -size * 1.2); scraps(x, 9000 + i, 1, { x: size * 1.2, y: size * 1.2, w: 0.01, h: 0.01 }, { size: [size, size], dark, signal: sig ? 1 : 0, light: [0.7, -0.7] }); }, 0, 0, Math.ceil(size * 2.4), Math.ceil(size * 2.4));
}
function sprite(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, x: number, y: number, rot = 0, s = 1, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore();
}
/** The flyer: a small ink paper figure (dream realm). */
function flyer(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = mix(C().ink, '#000000', 0.3); ctx.strokeStyle = mix(C().ink, '#000000', 0.3); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.ellipse(0, 0, 46, 13, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(54, -6, 15, 0, 7); ctx.fill();
  ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(30, -6); ctx.lineTo(96, -26); ctx.moveTo(-40, 2); ctx.lineTo(-92, -4); ctx.moveTo(-40, 6); ctx.lineTo(-88, 18); ctx.stroke();
  ctx.strokeStyle = rgba(C().ivory, 0.55); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, -2, 46, 12, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.beginPath(); ctx.arc(54, -6, 15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  ctx.restore();
}

// ======================================================================= scrap-letter title (same algorithm and seeds as the approved S1)
type Glyph = { img: HTMLCanvasElement; dx: number; dy: number; cx: number; cy: number; rot: number };
function glyphs(s: string, x: number, baseline: number, px: number, o: { kinds: ('ivory' | 'signal')[]; seed: number }): Glyph[] {
  const f = BARLOW(px), r = rng(o.seed), out: Glyph[] = []; let pen = x;
  const tw = (str: string) => { const c = layer(4, 4).getContext('2d')!; c.font = f; return c.measureText(str).width; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], cw = textW(layer(4, 4).getContext('2d')!, ch, f); void tw; if (ch === ' ') { pen += cw; continue; }
    const pad = 14, gw = Math.ceil(cw + pad * 2), gh = Math.ceil(px + pad * 2), kind = o.kinds[i] ?? o.kinds[o.kinds.length - 1];
    const mask = layer(gw, gh), mx = mask.getContext('2d')!; mx.font = f; mx.fillStyle = '#000'; mx.fillText(ch, pad, pad + px * 0.8);
    const tex = K.texture(gw, gh, kind, o.seed + i * 7), img = layer(gw, gh), ox = img.getContext('2d')!;
    const cols = Math.max(1, Math.round(cw / (px * 0.34))), rows = 3, P: number[][][] = [];
    for (let j = 0; j <= rows; j++) { P[j] = []; for (let k = 0; k <= cols; k++) { const edge = j === 0 || j === rows || k === 0 || k === cols; P[j][k] = [pad - 4 + k * (cw + 8) / cols + (edge ? 0 : (r() - 0.5) * cw / cols * 0.5), pad - 2 + j * (px * 0.86) / rows + (edge ? 0 : (r() - 0.5) * px * 0.12)]; } }
    for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) {
      const a = P[j][k], b = P[j][k + 1], c = P[j + 1][k + 1], d = P[j + 1][k];
      const piece = K.shape([{ x: a[0], y: a[1], torn: j > 0, amp: 2 }, { x: b[0], y: b[1], torn: k + 1 < cols, amp: 2 }, { x: c[0], y: c[1], torn: j + 1 < rows, amp: 2 }, { x: d[0], y: d[1], torn: k > 0, amp: 2 }], o.seed + i * 31 + j * 7 + k);
      const pc = layer(gw, gh), px2 = pc.getContext('2d')!;
      K.trace(px2, piece.pts); px2.save(); px2.clip(); px2.drawImage(tex, 0, 0); px2.restore();
      px2.globalCompositeOperation = 'destination-in'; px2.drawImage(mask, 0, 0); px2.globalCompositeOperation = 'source-atop';
      px2.strokeStyle = rgba(C().paperLight, 0.9); px2.lineWidth = 2.2; K.trace(px2, piece.pts); px2.stroke();
      ox.save(); ox.translate(gw / 2, gh / 2); ox.rotate((r() - 0.5) * 0.035); ox.translate(-gw / 2 + (r() - 0.5) * 2.4, -gh / 2 + (r() - 0.5) * 2.4); ox.drawImage(pc, 0, 0); ox.restore();
    }
    out.push({ img, dx: pen - pad, dy: baseline - px * 0.8 - pad, cx: pen + cw / 2, cy: baseline - px * 0.4, rot: (r() - 0.5) * 0.03 });
    pen += cw;
  }
  return out;
}
let TITLE: Glyph[] | null = null;
const titleGlyphs = () => (TITLE ??= [...glyphs('WHY DO', 66, 520, SIZE.title, { kinds: ['ivory'], seed: 121 }), ...glyphs('WE DREAM?', 66, 676, SIZE.title, { kinds: ['ivory', 'ivory', 'ivory', 'signal'], seed: 131 })]);

// ======================================================================= scenes
type Scene = (ctx: CanvasRenderingContext2D, t: number, xf: XF) => void;
const MOON1 = [858, 905, 108];

/** S1 — the title rises from the sleeper (0 – 3.7 s). Matches the approved still at frame 0. */
const sceneOpen: Scene = (ctx, t, xf) => {
  const cam = xf(keyCam(t, [[0, { fx: 540, fy: 960, z: 1.0, r: 0 }], [2.69, { fx: 540, fy: 900, z: 1.045, r: 0 }]], (x) => x));
  const back = lay('open.back', (x) => {
    skyBig(x, 200, 500, 1080, 101, 300);
    const cl = layer(); const cx = cl.getContext('2d')!; cloud(cx, 140, 1040, 150, 141, { dark: 0.86, flat: true }); cloud(cx, 560, 1060, 110, 143, { dark: 0.88, flat: true }); x.save(); x.filter = 'blur(3px)'; x.drawImage(cl, 0, 0); x.restore();
    moon(x, MOON1[0], MOON1[1], MOON1[2], 501);
    water(x, 1080, 103); lightColumn(x, MOON1[0], 1080, 120, C().ivory, 0.55, 105, 520);
  }, 200, 500);
  const L = unit(MOON1[0] - 300, MOON1[1] - 1300);
  const head = lay('open.head', (x) => {
    const pil = K.shape([{ x: -80, y: 1600, torn: true, amp: 12, core: 8 }, { x: 260, y: 1560, torn: true, amp: 12 }, { x: 640, y: 1640, torn: true, amp: 10 }, { x: 720, y: 2000 }, { x: -80, y: 2000 }], 111);
    K.piece(x, pil, { kind: 'ivory', lift: 0.6, texSeed: 112 }); night(x, pil, 0.86); rim(x, pil.pts, L, 5, C().ivory, 0.35);
    sleeperHead(x, 300, 1300, 600, -0.46, L, { rimA: 0.6 });
  }, 0, 300);
  plane(ctx, cam, 0.25, () => put(ctx, back));
  plane(ctx, cam, 1, () => put(ctx, head));
  // scraps rising from the head toward the title (continuous loop, accelerating after "worlds")
  plane(ctx, cam, 0.9, () => {
    const r = rng(151), wl = cue('L1', 'worlds');
    for (let i = 0; i < 34; i++) {
      const sz = 5 + r() * 11, sig = r() < 0.18, x0 = 180 + r() * 380, ph = r(), sp = 120 + r() * 160, sw = r() * 6.28;
      const life = (ph + t * sp / 900) % 1, up = t > wl ? (t - wl) * 520 * (0.6 + r()) : 0;
      const y = 1060 - life * 900 - up, x = x0 + Math.sin(t * 1.3 + sw) * 18 + life * (x0 - 300) * 0.25;
      const a = Math.min(1, life * 6) * Math.min(1, (1 - life) * 4);
      sprite(ctx, scrapSprite(i % 12, Math.round(sz), sig, 0.35), x, y, t * 0.8 + sw, 1, a);
    }
  });
  // the title: complete at frame 0; loosens on "creates"; flies up into the dream on "worlds"
  const cr = cue('L1', 'creates'), wl = cue('L1', 'worlds');
  plane(ctx, cam, 1, () => {
    titleGlyphs().forEach((g, i) => {
      const loose = ss(cr, wl, t), fly = eo(pr(t, wl + i * 0.03, wl + 1.1 + i * 0.03)), r = rng(700 + i);
      const jx = Math.sin(t * 3 + i) * 3 * loose, jy = Math.cos(t * 2.6 + i * 1.7) * 3 * loose;
      const dx = jx + fly * ((540 - g.cx) * 0.4 + (r() - 0.5) * 300), dy = jy - fly * (700 + r() * 500), rot = g.rot + loose * (r() - 0.5) * 0.08 + fly * (r() - 0.5) * 2.4, sc = 1 - fly * 0.55;
      ctx.save(); ctx.globalAlpha = 1 - ss(0.55, 1, fly); ctx.shadowColor = rgba(C().ink, 0.8); ctx.shadowBlur = SIZE.title * 0.12; ctx.shadowOffsetX = SIZE.title * 0.03; ctx.shadowOffsetY = SIZE.title * 0.05;
      ctx.translate(g.cx + dx, g.cy + dy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-g.cx, -g.cy); ctx.drawImage(g.img, g.dx, g.dy); ctx.restore();
    });
  });
  fade(ctx, 0.85 * (1 - ss(1.9, 2.4, t)), (x) => text(x, 'OFFPAGE DISCOVER', 72, 752, { font: SG(SIZE.mark, 500), px: SIZE.mark, color: C().ivory, tracking: 4, id: 'mark' }));
  // two large out-of-focus scraps close to the lens
  const fg = lay('open.fg', (x) => { const c = layer(); const q = c.getContext('2d')!; scraps(q, 171, 3, { x: 860, y: 1220, w: 220, h: 300 }, { size: [40, 70], dark: 0.55, signal: 0, light: L }); scraps(q, 173, 2, { x: -40, y: 160, w: 160, h: 160 }, { size: [30, 50], dark: 0.6, signal: 0, light: L }); x.filter = 'blur(9px)'; x.drawImage(c, 0, 0); });
  plane(ctx, cam, 1.3, () => put(ctx, fg));
};

/** S2 — flying through the dream island's night sky (3.0 – 5.3 s). */
const PHOTO = { x: 600, y: 930, w: 170, h: 150 };
const sceneFly: Scene = (ctx, t, xf) => {
  const fl = cue('L2', 'fly,'), rv = cue('L2', 'revisit');
  const cam = xf(keyCam(t, [[2.7, { fx: 470, fy: 1010, z: 1.0, r: -0.03 }], [fl, { fx: 560, fy: 990, z: 1.04, r: 0.07 }], [rv, { fx: PHOTO.x + PHOTO.w / 2, fy: PHOTO.y + PHOTO.h / 2, z: 1.25, r: 0.03 }]]));
  const L = unit(1, -0.5);
  const back = lay('fly.back', (x) => { skyBig(x, 300, 400, H, 211, 340); moon(x, 860, 520, 70, 509, { glow: 1.1 }); const c = layer(); const q = c.getContext('2d')!; cloud(q, 160, 1500, 190, 221, { dark: 0.9, light: L, rimA: 0.3 }); cloud(q, 900, 1650, 170, 223, { dark: 0.9, light: L, rimA: 0.3 }); x.filter = 'blur(4px)'; x.drawImage(c, 0, 0); }, 300, 400);
  const isl = lay('fly.island', (x) => {
    island(x, 430, 1260, 270, L);
    // the photograph of the same house, hanging in the air in front of it
    const ph = K.rect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, { seed: 241 }); K.piece(x, ph, { kind: 'ivory', lift: 0.6, texSeed: 242 }); night(x, ph, 0.3); rim(x, ph.pts, L, 3, C().ivory, 0.5);
    const inner = K.rect(PHOTO.x + 12, PHOTO.y + 12, PHOTO.w - 24, PHOTO.h - 34, { seed: 243 }); K.piece(x, inner, { kind: 'shade', lift: 0.05, texSeed: 244 }); night(x, inner, 0.55);
    x.save(); x.beginPath(); x.rect(PHOTO.x + 12, PHOTO.y + 12, PHOTO.w - 24, PHOTO.h - 34); x.clip(); x.translate(PHOTO.x + 85, PHOTO.y + 90); x.scale(0.26, 0.26); island(x, 0, 120, 250, L); x.restore();
    x.save(); x.strokeStyle = rgba(C().ivory, 0.5); x.lineWidth = 1.5; x.beginPath(); x.moveTo(PHOTO.x + PHOTO.w / 2, PHOTO.y); x.lineTo(PHOTO.x + PHOTO.w / 2, PHOTO.y - 220); x.stroke(); x.restore();
  }, 200, 300);
  const mid = lay('fly.mid', (x) => { cloud(x, 820, 1350, 120, 231, { dark: 0.82, light: L, rimA: 0.45 }); cloud(x, 180, 900, 100, 233, { dark: 0.84, light: L, rimA: 0.45 }); scraps(x, 251, 22, { x: 60, y: 500, w: 960, h: 1100 }, { size: [4, 12], dark: 0.4, signal: 0.15, light: L }); }, 200, 300);
  const near = lay('fly.near', (x) => { const c = layer(); const q = c.getContext('2d')!; cloud(q, 980, 1720, 260, 261, { dark: 0.72, light: L, rimA: 0.4 }); cloud(q, 60, 300, 200, 263, { dark: 0.75, light: L, rimA: 0.4 }); x.filter = 'blur(10px)'; x.drawImage(c, 0, 0); }, 300, 400);
  plane(ctx, cam, 0.25, () => put(ctx, back));
  plane(ctx, cam, 0.7, () => put(ctx, isl));
  plane(ctx, cam, 1, () => put(ctx, mid));
  // the flyer: swoops up past the camera on "fly", then heads for the photograph
  plane(ctx, cam, 1, () => {
    const a = pr(t, 3.1, fl), b = pr(t, fl, rv);
    let x = lerp(-120, 520, eo(a)), y = lerp(1500, 1120, eo(a)), s = lerp(0.9, 1.6, eio(a)), rot = lerp(-0.5, -0.25, a);
    if (t > fl) { x = lerp(520, PHOTO.x + PHOTO.w / 2, eio(b)); y = lerp(1120, PHOTO.y + PHOTO.h / 2, eio(b)); s = lerp(1.6, 0.35, eio(b)); rot = lerp(-0.25, -0.1, b); }
    flyer(ctx, x, y + Math.sin(t * 6) * 6, s, rot);
  });
  plane(ctx, cam, 1.35, () => put(ctx, near));
};

/** S3 — inside the house: a remembered room that does not quite line up (5.0 – 6.6 s). */
const WINDOW3 = { x: 600, y: 640, w: 220, h: 300 };
const sceneRoom: Scene = (ctx, t, xf) => {
  const mem = cue('L2', 'memories,');
  const cam = xf(keyCam(t, [[4.9, { fx: 540, fy: 960, z: 1.0, r: 0 }], [6.45, { fx: WINDOW3.x + WINDOW3.w / 2, fy: WINDOW3.y + WINDOW3.h / 2, z: 1.3, r: 0 }]]));
  const r = rng(301), cols = 4, rows = 6;
  const floor = lay('room.floor', (x) => {
    x.fillStyle = mix(C().ink, '#000000', 0.2); x.fillRect(-200, -200, W + 400, H + 400);
    const f = K.shape([{ x: -200, y: 1300 }, { x: W + 200, y: 1300, torn: true, amp: 4 }, { x: W + 200, y: H + 200 }, { x: -200, y: H + 200 }], 311); K.piece(x, f, { kind: 'ivory', lift: 0.5, texSeed: 312 }); night(x, f, 0.78);
    x.save(); x.strokeStyle = rgba(C().ink, 0.5); x.lineWidth = 3; for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(540 + i * 60, 1300); x.lineTo(540 + i * 260, H + 200); x.stroke(); } x.restore();
  }, 200, 200);
  plane(ctx, cam, 1, () => put(ctx, floor));
  // wall fragments: shuffle on "memories" (briefly wrong), then hold slightly off
  plane(ctx, cam, 1, () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, fw = 1300 / cols, fh = 1380 / rows, x0 = -110 + i * fw, y0 = -80 + j * fh;
      const sp = lay(`room.frag${k}`, (x) => {
        const sh = K.rect(4, 4, fw + 8, fh + 8, { top: true, right: true, bottom: true, left: true, amp: 3, seed: 320 + k }); K.piece(x, sh, { kind: 'ivory', lift: 0.4, texSeed: 330 + k }); night(x, sh, 0.55 + ((k * 37) % 10) / 70);
        x.save(); K.trace(x, sh.pts); x.clip(); for (let yy = 0; yy < fh + 16; yy += 9) for (let xx = (yy / 9) % 2 ? 4.5 : 0; xx < fw + 16; xx += 9) { const v = 0.5 + 0.5 * Math.sin(xx * 0.03 + k) * Math.cos(yy * 0.027 + k * 0.7); x.fillStyle = rgba(C().ink, 0.28); x.beginPath(); x.arc(xx, yy, 0.6 + v * 2.4, 0, 7); x.fill(); } x.restore();
      }, 0, 0, Math.ceil(fw + 16), Math.ceil(fh + 16));
      const jit = bell(t, mem - 0.2, mem + 0.5), hold = ss(mem, mem + 0.6, t) * 0.35, dx = (r() - 0.5) * 90, dy = (r() - 0.5) * 70, rot = (r() - 0.5) * 0.12;
      sprite(ctx, sp, x0 + fw / 2 + dx * (jit + hold), y0 + fh / 2 + dy * (jit + hold), rot * (jit + hold * 0.6));
    }
    // the yellow window (it stays in place: the way out)
    const wnd = lay('room.window', (x) => { glow(x, 110, 150, 260, C().signal, 0.35); K.piece(x, K.rect(4, 4, WINDOW3.w, WINDOW3.h, { seed: 351 }), { kind: 'signal', lift: 0.3, texSeed: 352 }); x.fillStyle = rgba(C().ink, 0.75); x.fillRect(4 + WINDOW3.w / 2 - 4, 4, 8, WINDOW3.h); x.fillRect(4, 4 + WINDOW3.h * 0.45, WINDOW3.w, 8); }, 0, 0, WINDOW3.w + 8, WINDOW3.h + 8);
    glow(ctx, WINDOW3.x + WINDOW3.w / 2, WINDOW3.y + WINDOW3.h / 2, 420, C().signal, 0.12);
    ctx.drawImage(wnd, WINDOW3.x - 4, WINDOW3.y - 4);
    const chair = K.shape([{ x: 300, y: 1180 }, { x: 330, y: 900 }, { x: 360, y: 900 }, { x: 350, y: 1080 }, { x: 470, y: 1080 }, { x: 470, y: 1360 }, { x: 445, y: 1360 }, { x: 445, y: 1150 }, { x: 335, y: 1150 }, { x: 325, y: 1360 }, { x: 300, y: 1360 }], 361);
    K.piece(ctx, chair, { kind: 'ink', lift: 0.4 }); rim(ctx, chair.pts, [1, -0.3], 3, C().signal, 0.35);
  });
};

/** S4 — the impossible stairs; roll on "somewhere"; the dream folds on "doesn't exist" (6.3 – 9.2 s). */
const STEPS = (() => { const st: { x: number; y: number; s: number }[] = []; let sx = 120, sy = 1900, s = 1; for (let i = 0; i < 12; i++) { st.push({ x: sx, y: sy, s }); const rh = 84 * s, td = 70 * s; sy -= rh + td * 0.55; sx += (70 - i * 3.5) * s + 12; s *= 0.855; } return st; })();
function drawStep(x: CanvasRenderingContext2D, st: { x: number; y: number; s: number }, i: number, L: number[]) {
  const tw = 500 * st.s, rh = 84 * st.s, td = 70 * st.s, d = i / 11, haze = 0.7 + d * 0.16, Ldoor = [0, 1];
  const sk = td * 0.42, L2 = st.x - tw / 2, R2 = st.x + tw / 2, T = st.y - rh;
  const side = K.shape([{ x: R2, y: T }, { x: R2 + sk, y: T - td }, { x: R2 + sk, y: st.y - td, torn: true, amp: 2 * st.s + 1 }, { x: R2, y: st.y }], 290 + i);
  K.piece(x, side, { kind: 'ivory', lift: 0.5, texSeed: 291 + i }); night(x, side, Math.min(0.9, haze + 0.12)); rim(x, side.pts, L, 2 + 4 * st.s, C().ivory, 0.55);
  const riser = K.shape([{ x: L2, y: T }, { x: R2, y: T }, { x: R2, y: st.y, torn: true, amp: 3 * st.s + 1 }, { x: L2, y: st.y }], 230 + i);
  K.piece(x, riser, { kind: 'ivory', lift: 0.6, texSeed: 231 + i }); night(x, riser, Math.min(0.92, haze + 0.32));
  const tread = K.shape([{ x: L2, y: T }, { x: L2 + sk, y: T - td, torn: true, amp: 2 }, { x: R2 + sk, y: T - td }, { x: R2, y: T }], 260 + i);
  K.piece(x, tread, { kind: 'ivory', lift: 0.3, texSeed: 261 + i }); night(x, tread, haze); rim(x, tread.pts, L, 2 + 4 * st.s, C().ivory, 0.75);
  rim(x, tread.pts, Ldoor, 3 + 6 * d, C().signal, 0.1 + d * 0.3);
}
const DOOR4 = (() => { const top = STEPS[STEPS.length - 1]; return { x: top.x - 28, y: top.y - 84 * top.s - 70 * top.s - 132, w: 72 }; })();
let STAIRS_BUF: HTMLCanvasElement | null = null;
const sceneStairs: Scene = (ctx, t, xf) => {
  const so = cue('L2', 'somewhere'), de = cue('L2', 'doesn\'t'), ex = cue('L2', 'exist.', true);
  const roll = Math.PI * eio(pr(t, so, so + 0.5));
  const base = keyCam(t, [[6.3, { fx: 520, fy: 1060, z: 1.0, r: 0 }], [so, { fx: 540, fy: 980, z: 1.08, r: 0 }], [de, { fx: DOOR4.x + 36, fy: DOOR4.y + 66, z: 1.18, r: 0 }]]);
  const cam = xf({ ...base, r: base.r + roll });
  const MOON4 = [860, 1060, 92], L = unit(MOON4[0] - 400, MOON4[1] - 1200);
  const back = lay('st.back', (x) => {
    skyBig(x, 500, 500, H + 300, 201, 340);
    const c = layer(); const q = c.getContext('2d')!; cloud(q, 140, 1330, 170, 211, { dark: 0.9, light: unit(1, -0.3), rimA: 0.3 }); cloud(q, 930, 1500, 180, 213, { dark: 0.9, light: unit(-0.2, -1), rimA: 0.3 }); cloud(q, 760, 700, 110, 215, { dark: 0.92, light: unit(0.3, 1), rimA: 0.3 }); x.save(); x.filter = 'blur(4px)'; x.globalAlpha = 0.9; x.drawImage(q.canvas, 0, 0); x.restore();
    moon(x, MOON4[0], MOON4[1], MOON4[2], 503);
  }, 500, 500);
  const isl = lay('st.island', (x) => { x.translate(0, 560); x.scale(1, -1); island(x, 470, 250, 230, unit(1, 0.4)); }, 300, 300);
  const stairs = lay('st.stairs', (x) => {
    for (let i = STEPS.length - 1; i >= 2; i--) drawStep(x, STEPS[i], i, L);
    door(x, DOOR4.x, DOOR4.y, DOOR4.w, { dark: 0.3, light: 1, lit: L, seed: 611 });
    const c = layer(); cloud(c.getContext('2d')!, 300, 820, 95, 217, { dark: 0.9, light: L, rimA: 0.5 }); x.save(); x.filter = 'blur(2px)'; x.drawImage(c, 0, 0); x.restore();
    scraps(x, 251, 26, { x: 80, y: 500, w: 900, h: 900 }, { size: [4, 12], dark: 0.4, signal: 0.15, light: L });
  }, 300, 300);
  const near = lay('st.near', (x) => { const c = layer(); const q = c.getContext('2d')!; drawStep(q, STEPS[1], 1, L); drawStep(q, STEPS[0], 0, L); x.save(); x.filter = 'blur(5px)'; x.drawImage(c, 0, 0); x.restore(); const c2 = layer(); cloud(c2.getContext('2d')!, 1000, 1560, 230, 219, { dark: 0.7, light: L }); x.save(); x.filter = 'blur(10px)'; x.drawImage(c2, 0, 0); x.restore(); }, 300, 300);
  // draw the whole stairs world into a buffer, then fold it on "doesn't exist"
  const fold = eio(pr(t, de, ex + 0.05));
  const target = fold > 0 ? (STAIRS_BUF ??= layer(ctx.canvas.width, ctx.canvas.height)) : null;
  const g = target ? (() => { const q = target.getContext('2d')!; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, target.width, target.height); q.setTransform(ctx.getTransform()); return q; })() : ctx;
  plane(g, cam, 0.25, () => put(g, back));
  plane(g, cam, 0.55, () => put(g, isl));
  plane(g, cam, 1, () => put(g, stairs));
  plane(g, cam, 1.25, () => put(g, near));
  if (target) {
    // the crease runs across the frame; both halves close toward the camera, darkening into the fold
    const m = ctx.getTransform(), hw = target.width, hh = target.height, half = hh / 2, sq = 1 - fold * 0.92;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(target, 0, 0, hw, half, 0, half - half * sq, hw, half * sq);
    ctx.drawImage(target, 0, half, hw, half, 0, half, hw, half * sq);
    const gd = ctx.createLinearGradient(0, half - half * sq, 0, half + half * sq); gd.addColorStop(0, `rgba(0,0,0,${0.5 * fold})`); gd.addColorStop(0.5, `rgba(0,0,0,${0.15 * fold})`); gd.addColorStop(1, `rgba(0,0,0,${0.5 * fold})`);
    ctx.fillStyle = gd; ctx.fillRect(0, half - half * sq, hw, half * sq * 2); ctx.restore(); void m;
  }
};

/** S5 — the wide shore: the dream folds into a cloud; its door falls into the lake (8.7 – 11.8 s). */
const HEAD5 = { x: 300, y: 1560, s: 330, r: -0.46 }, CLOUD5 = { x: 360, y: 1250, s: 62 }, DOOR5 = { x: 430, y: 1000, w: 20 };
const eye5 = () => headPts(HEAD5.x, HEAD5.y, HEAD5.s, HEAD5.r).map([0.835, 0.405]);
const sceneShore: Scene = (ctx, t, xf) => {
  const why = cue('L3', 'why'), hap = cue('L3', 'happen?');
  const [ex, ey] = eye5();
  const cam = xf(keyCam(t, [[8.7, { fx: 540, fy: 960, z: 1.06, r: 0 }], [10.4, { fx: 540, fy: 980, z: 1.0, r: 0 }], [11.75, { fx: ex, fy: ey, z: 1.0, r: 0 }]]));
  const L = unit(760 - 300, 940 - 1500);
  const back = lay('sh.back', (x) => { skyBig(x, 300, 300, 1000, 513, 320); moon(x, 760, 944, 54, 515, { glow: 1.1 }); water(x, 1000, 517); lightColumn(x, 760, 1000, 90, C().ivory, 0.55, 519, 700); }, 300, 300);
  const fore = lay('sh.fore', (x) => {
    const shore = K.shape([{ x: -300, y: 1460 }, { x: 200, y: 1430, torn: true, amp: 8 }, { x: 760, y: 1560, torn: true, amp: 8 }, { x: 1380, y: 1700, torn: true, amp: 8 }, { x: 1380, y: 2300 }, { x: -300, y: 2300 }], 521);
    K.piece(x, shore, { kind: 'ink', lift: 0.5 }); rim(x, shore.pts, L, 4, C().ivory, 0.25);
    const pil = K.shape([{ x: 80, y: 1690, torn: true, amp: 8 }, { x: 260, y: 1660, torn: true, amp: 8 }, { x: 470, y: 1720, torn: true, amp: 8 }, { x: 490, y: 1800 }, { x: 60, y: 1800 }], 523); K.piece(x, pil, { kind: 'ivory', lift: 0.5 }); night(x, pil, 0.82);
    sleeperHead(x, HEAD5.x, HEAD5.y, HEAD5.s, HEAD5.r, L, { rimA: 0.6, eyeLine: false });
  }, 300, 400);
  plane(ctx, cam, 0.35, () => put(ctx, back));
  // the door falls from the folding dream and lands upright in the lake on "happen"
  plane(ctx, cam, 0.6, () => {
    const p = eio(pr(t, 9.15, hap)), x = lerp(CLOUD5.x, DOOR5.x, p), y = lerp(CLOUD5.y - 20, DOOR5.y - DOOR5.w * 1.85, p) - Math.sin(p * Math.PI) * 120, s = lerp(1.6, 1, p);
    if (t > 9.15) { ctx.save(); ctx.translate(x + DOOR5.w / 2, y + DOOR5.w); ctx.rotate((1 - p) * 4.2); ctx.scale(s, s); ctx.translate(-(x + DOOR5.w / 2), -(y + DOOR5.w)); door(ctx, x, y, DOOR5.w, { dark: 0.45, light: 0.85, seed: 619 }); ctx.restore(); }
    const rp = pr(t, hap, hap + 1.4); if (rp > 0 && rp < 1) { ctx.save(); ctx.strokeStyle = rgba(C().ivory, 0.5 * (1 - rp)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(DOOR5.x + DOOR5.w / 2, DOOR5.y + 2, 8 + rp * 70, 2 + rp * 12, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  });
  plane(ctx, cam, 1, () => put(ctx, fore));
  // the folded dream: a small paper cloud above the head; its scraps circle once on "why"
  plane(ctx, cam, 1, () => {
    const cl = lay('sh.cloud', (x) => cloud(x, 140, 120, CLOUD5.s, 531, { dark: 0.55, light: L, rimA: 0.5 }), 0, 0, 280, 240);
    ctx.save(); ctx.globalAlpha = ss(8.75, 9.25, t); ctx.drawImage(cl, CLOUD5.x - 140, CLOUD5.y - 120); ctx.restore();
    const orb = pr(t, why - 0.1, why + 1.0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + eio(orb) * Math.PI * 2, rr = 70 + (i % 3) * 14, k = Math.sin(orb * Math.PI); sprite(ctx, scrapSprite(i, 7, i % 4 === 0, 0.4), CLOUD5.x + Math.cos(a) * rr * (0.4 + 0.6 * k), CLOUD5.y + Math.sin(a) * rr * 0.6 * (0.4 + 0.6 * k), a, 1, ss(8.9, 9.3, t)); }
  });
};

/** S6 — rapid eye movement: the closed eye, close, in clean linework (11.4 – 14.4 s). */
const seamY = (x: number, xb: number) => { const u = (x - 130) / 820, y = 1000 + (930 - 1000) * u + Math.sin(u * Math.PI) * 95; return y - 9 * Math.exp(-(((x - xb) / 150) ** 2)); };
function eyeBulgeX(t: number) { const T = [380, 640, 470, 710, 430, 600, 520, 680, 400, 620], step = 0.42, i = Math.floor(t / step), f = pr(t - i * step, 0, 0.09); return lerp(T[i % T.length], T[(i + 1) % T.length], eio(f)); }
const sceneEye: Scene = (ctx, t, xf) => {
  const vv = cue('L4', 'vivid'), rem = cue('L4', 'REM');
  const cam = xf(keyCam(t, [[11.4, { fx: 540, fy: 960, z: 1.0, r: 0 }], [vv, { fx: 540, fy: 960, z: 1.035, r: 0 }], [vv + 0.7, { fx: 540, fy: 955, z: 1.1, r: 0 }], [14.4, { fx: 540, fy: 950, z: 1.16, r: 0 }]], (x) => x));
  const skin = lay('eye.skin', (x) => {
    const g = x.createLinearGradient(0, -200, 0, H + 200); g.addColorStop(0, mix(C().ink, C().ivory, 0.06)); g.addColorStop(1, mix(C().ink, '#000000', 0.4)); x.fillStyle = g; x.fillRect(-200, -200, W + 400, H + 400);
    x.save(); x.globalAlpha = 0.45; x.drawImage(K.texture(W + 400, H + 400, 'ink', 641), -200, -200); x.restore();
    glow(x, 900, 300, 700, C().ivory, 0.06);
  }, 200, 200);
  plane(ctx, cam, 1, () => {
    put(ctx, skin);
    const xb = eyeBulgeX(t);
    // the eye moving under the closed lid: a soft lit bulge (a physical sign of REM sleep; steady rhythm, C5)
    const by = seamY(xb, xb) - 70, bg = ctx.createRadialGradient(xb - 30, by - 30, 10, xb, by, 190); bg.addColorStop(0, rgba(C().ivory, 0.16)); bg.addColorStop(1, rgba(C().ivory, 0));
    ctx.fillStyle = bg; ctx.fillRect(xb - 220, by - 200, 440, 400);
    const sh = ctx.createRadialGradient(xb, by + 120, 10, xb, by + 120, 180); sh.addColorStop(0, rgba('#000000', 0.22)); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(xb - 220, by, 440, 300);
    const line = (dy: number, a: number, w: number) => { ctx.save(); ctx.strokeStyle = rgba(C().ivory, a); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let x = 130; x <= 950; x += 6) { const y = seamY(x, xb) + dy * Math.sin(((x - 130) / 820) * Math.PI); x === 130 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore(); };
    ctx.save(); ctx.beginPath(); for (let x = 130; x <= 950; x += 10) { const y = seamY(x, xb); x === 130 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } for (let x = 950; x >= 130; x -= 10) ctx.lineTo(x, seamY(x, xb) - 150 * Math.sin(((x - 130) / 820) * Math.PI)); ctx.closePath();
    const lg = ctx.createLinearGradient(0, 760, 0, 1060); lg.addColorStop(0, rgba(C().ivory, 0.02)); lg.addColorStop(0.7, rgba(C().ivory, 0.09)); lg.addColorStop(1, rgba(C().ivory, 0.03)); ctx.fillStyle = lg; ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.filter = 'blur(6px)'; ctx.beginPath(); for (let x = 150; x <= 930; x += 8) { const y = seamY(x, xb) + 6; x === 150 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
    line(-340, 0.12, 6); line(-150, 0.24, 3); line(0, 0.85, 4.5); line(55, 0.16, 2.5);
  });
  fade(ctx, ss(rem - 0.05, rem + 0.3, t) * (1 - ss(13.55, 13.75, t)), (x) => { const c = labelChip(x, 'REM · RAPID EYE MOVEMENT SLEEP', 220, 1150); ink(x, 2, () => { x.beginPath(); x.moveTo(c.x + 40, c.y); x.lineTo(c.x + 40, 1060); x.stroke(); }, rgba(C().ivory, 0.8)); });
  fade(ctx, ss(11.9, 12.3, t) * (1 - ss(13.55, 13.75, t)), (x) => sourceId(x, 'Tsunematsu 2023'));
};
const seamPath = (ctx: CanvasRenderingContext2D, t: number, top: boolean) => { const xb = eyeBulgeX(t); ctx.beginPath(); ctx.moveTo(-400, top ? -400 : 2400); ctx.lineTo(-400, seamY(130, xb)); for (let x = 130; x <= 950; x += 10) ctx.lineTo(x, seamY(x, xb)); ctx.lineTo(1500, seamY(950, xb)); ctx.lineTo(1500, top ? -400 : 2400); ctx.closePath(); };

/** S7–S9 — the science chamber: the brain plate (13.6 – 24.0 s). Approved S8 framing at 18.7 s. */
const BOX8 = { x: 110, y: 440, w: 860, h: 680 }, ROT8 = -0.035;
const bp8 = (u: number, v: number) => { const x = BOX8.x + u * BOX8.w, y = BOX8.y + v * BOX8.h, dx = x - 540, dy = y - 800; return [540 + dx * Math.cos(ROT8) - dy * Math.sin(ROT8), 800 + dx * Math.sin(ROT8) + dy * Math.cos(ROT8)]; };
export const V1_LOG: number[][][] = [];
function brainCam(t: number): Cam {
  const vis = bp8(0.8, 0.615), amy = bp8(0.31, 0.665), pf = bp8(0.18, 0.3);
  return keyCam(t, [[13.6, { fx: 540, fy: 790, z: 1.45, r: 0.03 }], [15.3, C0], [15.8, C0], [16.6, { fx: vis[0] - 40, fy: vis[1], z: 1.32, r: -0.01 }], [17.55, { fx: vis[0] - 60, fy: vis[1] + 10, z: 1.32, r: -0.01 }], [17.95, { fx: amy[0] + 60, fy: amy[1], z: 1.28, r: 0.01 }], [18.4, { fx: amy[0] + 70, fy: amy[1] - 10, z: 1.28, r: 0.01 }], [18.85, C0], [19.5, { fx: pf[0] + 30, fy: pf[1] + 20, z: 1.5, r: -0.015 }], [22.9, { fx: pf[0] + 80, fy: pf[1] + 30, z: 1.58, r: -0.015 }]]);
}
function brainState(t: number) {
  const su = cue('L4', 'surprisingly'), vi = cue('L4', 'vision'), em = cue('L4', 'emotion'), en = cue('L4', 'engaged,'), le = cue('L4', 'less');
  return { pulses: true, t, pulseAmt: ss(su, su + 0.5, t), visual: eo(pr(t, vi - 0.1, vi + 0.45)), cutaway: eio(pr(t, em - 0.15, em + 0.55)), amygdala: eo(pr(t, em + 0.1, em + 0.55)), engaged: bell(t, en, en + 0.5), prefrontalDim: eo(pr(t, le, le + 0.5)) };
}
function drawBrain(ctx: CanvasRenderingContext2D, t: number, cam: Cam) {
  ctx.save(); applyCam(ctx, cam, 1); ctx.translate(540, 800); ctx.rotate(ROT8); ctx.translate(-540, -800);
  brainPlate(ctx, BOX8, brainState(t), 31, 'film brain plate');
  // the projected occipital-pole region (for the per-frame V1 check)
  const m = ctx.getTransform(), R = REGION.v1, pts: number[][] = [];
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = BOX8.x + (R.c[0] + Math.cos(a) * R.r[0]) * BOX8.w, y = BOX8.y + (R.c[1] + Math.sin(a) * R.r[1]) * BOX8.h; pts.push([m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]); }
  V1_LOG.push(pts);
  ctx.restore();
}
const sceneBrain: Scene = (ctx, t, xf) => {
  const cam = xf(brainCam(t));
  const ch = lay('br.chamber', (x) => chamber(x, { x: 540, y: 820, r: 720 }), 400, 400);
  plane(ctx, cam, 0.3, () => put(ctx, ch));
  drawBrain(ctx, t, cam);
  footShade(ctx, 0.55);
  // labels with leaders to the projected regions
  const vi = cue('L4', 'vision'), em = cue('L4', 'emotion'), le = cue('L4', 'less');
  const leader = (x: CanvasRenderingContext2D, from: number[], to: number[]) => ink(x, 2.5, () => { x.beginPath(); x.moveTo(from[0], from[1]); x.lineTo(from[0], to[1]); x.lineTo(to[0], to[1]); x.stroke(); x.fillStyle = C().ivory; x.beginPath(); x.arc(to[0], to[1], 6, 0, 7); x.fill(); }, rgba(C().ivory, 0.9));
  const P = (u: number, v: number) => { const [x, y] = bp8(u, v); return proj(cam, x, y); };
  fade(ctx, ss(vi + 0.1, vi + 0.4, t) * (1 - ss(19.1, 19.35, t)), (x) => { const v = P(0.8, 0.615); const c = labelChip(x, 'VISUAL AREAS', 936, 1196, { align: 'right' }); leader(x, [Math.min(Math.max(v[0], c.x + 20), c.x + c.w - 20), c.y], v); });
  fade(ctx, ss(em + 0.3, em + 0.6, t) * (1 - ss(19.1, 19.35, t)), (x) => { const a = P(0.31, 0.665); const c = labelChip(x, 'AMYGDALA · EMOTION', M, 1270); leader(x, [Math.min(Math.max(a[0], c.x + 20), c.x + c.w - 20), c.y], a); });
  fade(ctx, ss(le + 0.08, le + 0.38, t) * (1 - ss(23.0, 23.3, t)), (x) => { const a = P(0.18, 0.3); const c = labelChip(x, 'PREFRONTAL CORTEX · LESS ACTIVE', M, 1190); leader(x, [Math.min(Math.max(a[0], c.x + 20), c.x + c.w - 20), c.y], a); });
  fade(ctx, ss(14.2, 14.6, t) * (1 - ss(23.0, 23.4, t)), (x) => disclaimer(x, 'ILLUSTRATION · NOT A BRAIN SCAN'));
  fade(ctx, ss(14.4, 14.8, t) * (1 - ss(16.15, 16.4, t)), (x) => sourceId(x, 'Siclari et al. 2017'));
  fade(ctx, ss(16.35, 16.6, t) * (1 - ss(19.15, 19.4, t)), (x) => sourceId(x, 'Braun et al. 1998 · Maquet et al. 1996'));
  fade(ctx, ss(19.4, 19.65, t) * (1 - ss(23.0, 23.3, t)), (x) => sourceId(x, 'Braun et al. 1998'));
};

/** S10–S11 — the night's sleep chart, low over the plate (22.9 – 30.6 s). Approved S11 framing at 28.9 s. */
const SEG: [number, number, 'R' | 'N'][] = [[0, 0.14, 'N'], [0.14, 0.22, 'R'], [0.22, 0.36, 'N'], [0.36, 0.44, 'R'], [0.44, 0.58, 'N'], [0.58, 0.66, 'R'], [0.66, 0.8, 'N'], [0.8, 0.88, 'R'], [0.88, 1, 'N']];
const CW = 2600, CHH = 560, REM_Y = 170, NREM_Y = 400;
let FLAT: HTMLCanvasElement | null = null;
const BG_BRAIN = { x: 430, y: 252, w: 460, h: 364 };
function chartParams(t: number) {
  const kn = cue('L5', 'know:');
  const k = keyCam(t, [[22.9, { fx: 430, fy: 790, z: 1, r: 0 }], [kn, { fx: 60, fy: 830, z: 1, r: 0 }], [26.3, { fx: 60, fy: 830, z: 1, r: 0 }], [28.3, { fx: -170, fy: 880, z: 1, r: 0 }]]);
  return { XN: k.fx, VPY: k.fy };
}
const sceneChart: Scene = (ctx, t, xf) => {
  const cam = xf(C0);
  const ch = lay('ch.chamber', (x) => chamber(x, { x: 620, y: 860, r: 760 }), 400, 400);
  plane(ctx, cam, 0.3, () => put(ctx, ch));
  // the brain above, out of focus, in its inherited S9 state (V1 flat and unlit)
  const bb = lay('ch.brain', (x) => { const c = layer(); brainPlate(c.getContext('2d')!, BG_BRAIN, { pulses: true, visual: 1, amygdala: 1, prefrontalDim: 1, cutaway: 1 }, 33, 'film background brain plate (out of focus, S9 state)'); x.save(); x.filter = 'blur(9px)'; x.globalAlpha = 0.85; x.drawImage(c, 0, 0); x.restore(); });
  plane(ctx, cam, 0.5, () => put(ctx, bb, ss(23.6, 24.0, t)));
  // the chart: drawn flat (plate, REM bands, stepped line revealed as the camera trucks), projected as a long plate
  const so = cue('L5', 'something'), nr = cue('L5', 'non-REM');
  const draw = eio(pr(t, 22.95, 25.4));
  if (!FLAT) FLAT = layer(CW, CHH);
  const base = lay('ch.base', (x) => { x.drawImage(K.texture(CW, CHH, 'ivory', 401), 0, 0); ink(x, 2, () => { x.globalAlpha = 0.35; for (const y of [REM_Y, NREM_Y]) { x.beginPath(); x.moveTo(0, y); x.lineTo(CW, y); x.stroke(); } }, C().ink, [6, 10]); }, 0, 0, CW, CHH);
  const bands = lay('ch.bands', (x) => { for (const [a, b, k] of SEG) if (k === 'R') K.piece(x, K.rect(a * CW, REM_Y - 26, (b - a) * CW, 52, { seed: 410 + a * 100 }), { kind: 'signal', lift: 0.7 }); }, 0, 0, CW, CHH);
  const line = lay('ch.line', (x) => ink(x, 9, () => { x.beginPath(); SEG.forEach(([a, b, k], i) => { const y = k === 'R' ? REM_Y : NREM_Y; if (i) x.lineTo(a * CW, y); else x.moveTo(a * CW, y); x.lineTo(b * CW, y); }); x.stroke(); }), 0, 0, CW, CHH);
  const fx = FLAT.getContext('2d')!; fx.clearRect(0, 0, CW, CHH); fx.drawImage(base, 0, 0); fx.save(); fx.beginPath(); fx.rect(0, 0, CW * draw, CHH); fx.clip(); fx.drawImage(bands, 0, 0); fx.drawImage(line, 0, 0); fx.restore();
  const { XN, VPY } = chartParams(t), VP = [1030, VPY], z = (u: number) => 1 + 5.2 * u, sx = (u: number) => VP[0] + (XN - VP[0]) / z(u), top = (u: number) => VP[1] - (VP[1] - 650) / z(u), bot = (u: number) => VP[1] + (1240 - VP[1]) / z(u);
  const ent = eo(pr(t, 22.9, 23.9));
  plane(ctx, cam, 1, () => {
    ctx.save(); ctx.translate(0, (1 - ent) * 500); ctx.globalAlpha = ent;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.filter = 'blur(14px)'; ctx.beginPath(); ctx.moveTo(sx(0), bot(0) + 30); for (let u = 0; u <= 1.001; u += 0.05) ctx.lineTo(sx(u), bot(u) + 30 / z(u)); ctx.lineTo(sx(1), bot(1)); ctx.lineTo(sx(0), bot(0)); ctx.fill(); ctx.restore();
    for (let c = 0; c < CW; c += 4) { const u0 = c / CW, u1 = (c + 4) / CW, x0 = sx(u0), x1 = sx(u1); if (x1 < -40 || x0 > W + 40) continue; ctx.drawImage(FLAT!, c, 0, 4, CHH, x0, top(u0), Math.max(1, x1 - x0 + 0.7), bot(u0) - top(u0)); }
    ctx.fillStyle = mix(C().ivory, C().ink, 0.55); ctx.beginPath(); ctx.moveTo(sx(0), bot(0)); for (let u = 0; u <= 1.001; u += 0.02) ctx.lineTo(sx(u), bot(u)); for (let u = 1; u >= -0.001; u -= 0.02) ctx.lineTo(sx(u), bot(u) + 14 / z(u)); ctx.fill();
    // symbols, not data: exactly one identical icon per sleep period; REM symbols on "something", non-REM on "non-REM"
    const icon = (u: number, a: number) => { const x = sx(u), y = top(u) - 62 / z(u), s = 50 / z(u) * (0.85 + 0.15 * a);
      ctx.save(); ctx.globalAlpha = 0.85 * a * ent; ctx.strokeStyle = C().ivory; ctx.lineWidth = Math.max(2, 5 / z(u)); ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.35); ctx.arc(x - s * 0.55, y, s * 0.45, Math.PI * 0.9, Math.PI * 1.75); ctx.arc(x + s * 0.05, y - s * 0.2, s * 0.6, Math.PI * 1.15, Math.PI * 1.95); ctx.arc(x + s * 0.62, y + s * 0.02, s * 0.38, Math.PI * 1.45, Math.PI * 0.4); ctx.closePath(); ctx.stroke(); ctx.restore(); };
    let ri = 0, ni = 0; for (const [a, b, k] of SEG) { const c0 = k === 'R' ? so + 0.12 * ri++ : nr + 0.12 * ni++; icon((a + b) / 2, eo(pr(t, c0, c0 + 0.35))); }
    ctx.restore();
  });
  // far end of the plate softens (depth of field)
  const yAt = (u: number, cy: number) => lerp(top(u), bot(u), cy / CHH);
  const out11 = 1 - ss(28.75, 29.0, t);
  fade(ctx, ss(23.8, 24.2, t) * ent * out11, (x) => { labelChip(x, 'REM', M, yAt(0.07, REM_Y) - 32 - 70); labelChip(x, 'NON-REM', M, yAt(0.07, NREM_Y) + 40); });
  fade(ctx, ss(nr + 0.4, nr + 0.75, t) * out11, (x) => labelChip(x, 'DREAMS IN NON-REM SLEEP TOO', M, 1262, { px: SIZE.claimTag, kind: 'signal' }));
  fade(ctx, ss(23.5, 23.9, t) * out11, (x) => disclaimer(x, 'ILLUSTRATIVE NIGHT · NOT REAL DATA'));
  fade(ctx, ss(23.7, 24.0, t) * (1 - ss(26.1, 26.35, t)), (x) => sourceId(x, 'Tsunematsu 2023'));
  fade(ctx, ss(26.35, 26.6, t) * out11, (x) => sourceId(x, 'Siclari et al. 2017 · Nielsen 2000'));
};

/** S12–S13 — the sky, then the lake: one continuous tilt (29.0 – 42.2 s). The cover artwork, without the headline. */
const HZL = 1010, MOONL = [770, 938, 66];
const OBJ: [string, number, number, number, number, number][] = [['letter', 140, 800, 1.15, 0.3, 35.55], ['bus', 330, 890, 1.25, -0.22, 35.85], ['cup', 610, 790, 1.15, 0.42, 36.3], ['umbrella', 520, 930, 1.0, -0.35, 38.45], ['key', 930, 790, 1.2, -0.75, 38.75]];
const sceneLake: Scene = (ctx, t, xf) => {
  const cam = xf(keyCam(t, [[29.0, { fx: 540, fy: 600, z: 1.95, r: 0 }], [34.6, { fx: 540, fy: 620, z: 1.8, r: 0 }], [35.8, C0], [40.4, { fx: 540, fy: 990, z: 1.07, r: 0 }]]));
  const Lm = (x: number, y: number) => unit(MOONL[0] - x, MOONL[1] - y);
  const back = lay('lk.back', (x) => { skyBig(x, 200, 400, HZL, 501, 360); moon(x, MOONL[0], MOONL[1], MOONL[2], 505, { glow: 1.2 });
    const shore = K.shape([{ x: -220, y: HZL - 26 }, { x: 260, y: HZL - 40, torn: true, amp: 4 }, { x: 520, y: HZL - 18, torn: true, amp: 3 }, { x: 1300, y: HZL - 30, torn: true, amp: 3 }, { x: 1300, y: HZL + 2 }, { x: -220, y: HZL + 2 }], 511); K.piece(x, shore, { kind: 'ink', lift: 0.2 });
    door(x, 330, HZL - 46, 25, { dark: 0.5, light: 0.85, seed: 613 }); }, 200, 400);
  const lake = lay('lk.water', (x) => { water(x, HZL, 521); const snap = layer(); const q = snap.getContext('2d')!; q.drawImage(back, -200, -400); reflect(x, snap, HZL, { depth: 420, alpha: 0.32, tint: 0.4, seed: 523, amp: 7 }); lightColumn(x, MOONL[0], HZL, 110, C().ivory, 0.6, 525, 760);
    x.fillStyle = mix(C().ink, '#000000', 0.3); x.fillRect(-200, H, W + 400, 400); }, 200, 400);
  plane(ctx, cam, 1, () => { put(ctx, back); put(ctx, lake); });
  // constellations (S12): stars ignite on their words; dashed links draw from "links" to "processing"
  const lk = cue('L6', 'links'), dr = cue('L6', 'dreaming,'), me = cue('L6', 'memory'), emo = cue('L6', 'emotional'), pc = cue('L6', 'processing.');
  plane(ctx, cam, 1, () => {
    ctx.save(); ctx.translate(540, 1500); ctx.rotate(-0.087 * ss(29.5, 41, t)); ctx.translate(-540, -1500);
    const star = (x: number, y: number, r: number, a: number) => { if (a > 0) paperStar(ctx, x, y, r * (0.6 + 0.4 * a), C().ivory, 0.95 * a); };
    const dashP = (pts: number[][], p: number, a: number) => { if (p <= 0) return; let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); let acc = 0; const lim = L * p;
      ink(ctx, 2, () => { ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= lim) { const k = (lim - acc) / d; ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); break; } ctx.lineTo(pts[i][0], pts[i][1]); acc += d; } ctx.stroke(); }, C().ivory, [8, 9]); };
    const cl = [[120, 700], [150, 650], [205, 630], [250, 600], [310, 615], [350, 650], [395, 665], [400, 712], [120, 712], [120, 700]];
    const ph = [[470, 560], [610, 548], [622, 660], [482, 672], [470, 560]];
    const wv: number[][] = []; for (let i = 0; i <= 6; i++) wv.push([690 + i * 45, 640 + Math.sin(i * 1.1) * 32]);
    const ig = (c0: number) => eo(pr(t, c0 - 0.1, c0 + 0.5)), lp = pr(t, lk, pc + 0.2);
    dashP(cl, Math.min(1, lp * 1.6), 0.5); dashP(ph, clamp(lp * 1.6 - 0.3), 0.5); dashP(wv, clamp(lp * 1.6 - 0.6), 0.5);
    dashP([[400, 680], [482, 650]], clamp(lp * 2 - 0.8), 0.35); dashP([[622, 620], [690, 640]], clamp(lp * 2 - 1), 0.35);
    cl.slice(0, 9).forEach(([x, y]) => star(x, y, 4, ig(dr))); ph.slice(0, 4).forEach(([x, y]) => star(x, y, 5, ig(me))); star(546, 610, 3, ig(me)); wv.forEach(([x, y]) => star(x, y, 3.5, ig(emo)));
    ctx.restore();
  });
  // the day falls toward the water (S13); only its rearranged dream reflection appears in the lake
  plane(ctx, cam, 1, () => {
    for (const [kind, x, y, s, rot, t0] of OBJ) {
      const p = eio(pr(t, t0, t0 + 1.6)); if (p <= 0) continue;
      const sp = lay(`lk.obj.${kind}`, (q) => dayObject(q, kind, 150, 150, s, 0, Lm(x, y), 0.34), 0, 0, 300, 300);
      const bob = Math.sin(t * 1.1 + x) * 5;
      sprite(ctx, sp, x + (1 - p) * 40, lerp(y - 620, y, p) + bob, rot + (1 - p) * 0.9 + Math.sin(t * 0.7 + x) * 0.03, 1, ss(0, 0.15, p));
    }
    const rf = cue('L6', 'reflect'), xp = cue('L6', 'experiences'), emn = cue('L6', 'emotions.');
    const dream = lay('lk.dream', (q) => { const d = layer(); const dx = d.getContext('2d')!, Lr = unit(1, -0.4);
      let sx2 = 300, sy2 = 980; for (let i = 0; i < 7; i++) { const w = 120 - i * 9, h = 22; const st = K.rect(sx2, sy2 - h, w, h, { seed: 540 + i }); K.piece(dx, st, { kind: 'ivory', lift: 0.3, texSeed: 541 + i }); night(dx, st, 0.45); rim(dx, st.pts, Lr, 3, C().ivory, 0.5); sx2 += 34; sy2 -= 26; }
      door(dx, sx2 + 10, sy2 - 92, 50, { dark: 0.35, light: 1, seed: 615 });
      const hx = 610, hy = 905, walls = K.rect(hx, hy, 120, 75, { seed: 551 }); K.piece(dx, walls, { kind: 'ivory', lift: 0.3 }); night(dx, walls, 0.5);
      const roofPts: number[][] = []; for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; roofPts.push([hx + 60 + Math.cos(a) * 78, hy + 4 + Math.sin(a) * 50]); }
      const roof = K.shape(roofPts.map(([x, y]) => ({ x, y })), 553); K.piece(dx, roof, { kind: 'ivory', lift: 0.4 }); night(dx, roof, 0.6); rim(dx, roof.pts, Lr, 3, C().ivory, 0.5);
      K.piece(dx, K.rect(hx + 44, hy + 22, 32, 34, { seed: 555 }), { kind: 'signal', lift: 0.1 }); glow(dx, hx + 60, hy + 40, 90, C().signal, 0.4);
      q.translate(0, HZL * 2 + 8); q.scale(1, -1); q.drawImage(d, 0, 0); });
    const da = 0.6 * ss(rf - 0.1, rf + 0.6, t) + 0.4 * ss(xp - 0.1, xp + 0.6, t);
    if (da > 0) { const r = rng(561); for (let y = HZL + 6; y < HZL + 330; y += 3) { const d = (y - HZL) / 330, off = Math.sin(y * 0.11 + t * 1.6 + r()) * 6 * (0.3 + d); ctx.save(); ctx.globalAlpha = 0.95 * (1 - d * 0.6) * da; ctx.drawImage(dream, 0, y, W, 3, off, y, W, 3); ctx.restore(); } }
    const rp = t - emn; if (rp > -0.1) { ctx.save(); ctx.beginPath(); ctx.rect(250, HZL + 4, 600, 330); ctx.clip(); for (let i = 0; i < 6; i++) { const g = rp * 0.9 - i * 0.12; if (g <= 0) continue; const k = Math.min(1, g); ctx.strokeStyle = rgba(C().signal, (0.55 - i * 0.08) * Math.min(1, g * 3)); ctx.lineWidth = 3.5 - i * 0.4; ctx.beginPath(); ctx.ellipse(560, HZL + 120, (70 + i * 52) * (0.4 + 0.6 * k), (14 + i * 10) * (0.4 + 0.6 * k), 0, 0, 7); ctx.stroke(); } ctx.restore(); }
  });
  // the sleeper's head drops away beneath us as we leave the crown (start of S12)
  const hd = lay('lk.head', (x) => sleeperHead(x, 540, 2050, 900, 0, [0, -1], { rimA: 0.5, eyeLine: false }), 0, 400);
  const hp = eo(pr(t, 29.6, 31.2)); if (hp < 1) { ctx.save(); ctx.translate(0, hp * 900); put(ctx, hd, 1 - hp * 0.3); ctx.restore(); }
  const fg = lay('lk.fg', (x) => { const c = layer(); scraps(c.getContext('2d')!, 571, 2, { x: 820, y: 1500, w: 200, h: 200 }, { size: [50, 80], dark: 0.65, signal: 0, light: Lm(900, 1600) }); x.filter = 'blur(10px)'; x.drawImage(c, 0, 0); });
  plane(ctx, cam, 1.3, () => put(ctx, fg, ss(35.0, 36.0, t)));
  fade(ctx, ss(pc - 0.1, pc + 0.25, t) * (1 - ss(35.0, 35.3, t)), (x) => labelChip(x, 'LINKS, NOT PROOF', M, 1262, { px: SIZE.claimTag, kind: 'signal' }));
  fade(ctx, ss(31.0, 31.4, t) * (1 - ss(35.0, 35.3, t)), (x) => sourceId(x, 'Wamsley et al. 2010 · Holder & Wamsley 2026'));
  const po = cue('L6', 'possibility');
  fade(ctx, ss(po, po + 0.3, t) * (1 - ss(40.4, 40.8, t)), (x) => labelChip(x, 'ONE POSSIBILITY', M, 1262, { px: SIZE.claimTag, kind: 'signal' }));
  fade(ctx, ss(35.8, 36.2, t) * (1 - ss(40.4, 40.8, t)), (x) => sourceId(x, 'Wamsley et al. 2010 · Tsunematsu 2023'));
};
const DOOR_L = { x: 330, y: HZL - 46, w: 25, h: 46 };

/** S14 / S17 / S18a — the door in the shallows (41.0 – 45.0 s and 52.9 – 60.0 s). One constant door (C7). */
const DJ = { x: 390, y: 744, w: 300 }, DJH = DJ.w * 1.85, HZJ = 1290;
const KEYHOLE = { x: DJ.x + DJ.w * 0.8 - 9, y: DJ.y + DJH * 0.6 - 4, w: 18, h: 34 };
function doorOpen(t: number) { const re = cue('L10', 'reason'), wo = cue('L10', 'worlds?'), my = cue('L11', 'mystery.'); return t < 50 ? 0 : eio(pr(t, re, re + 0.6)) * 0.35 + eio(pr(t, wo - 0.2, wo + 0.5)) * 0.4 - eio(pr(t, my - 0.1, my + 0.2)) * 0.75; }
const sceneDoor: Scene = (ctx, t, xf) => {
  const so = cue('L7', 'solved'), my7 = cue('L7', 'mystery.');
  const cam = xf(t < 50 ? keyCam(t, [[41.0, { fx: 540, fy: 1000, z: 1.0, r: 0 }], [43.9, { fx: 540, fy: 980, z: 1.07, r: 0 }]]) : keyCam(t, [[53.0, { fx: 560, fy: 1000, z: 1.0, r: 0 }], [55.2, { fx: 600, fy: 990, z: 1.18, r: 0 }], [57.6, { fx: 590, fy: 1000, z: 1.12, r: 0 }]]));
  const back = lay('dj.back', (x) => {
    skyBig(x, 700, 400, HZJ, 701, 300); glow(x, 980, 520, 520, C().ivory, 0.07);
    water(x, HZJ, 703); x.fillStyle = mix(C().ink, '#000000', 0.3); x.fillRect(-700, H, W + 1400, 400);
    const wx = layer(W + 1400, 1000); water(wx.getContext('2d')!, 0, 704); x.drawImage(wx, -700, HZJ); x.drawImage(wx, W, HZJ);
    const c = layer(); const q = c.getContext('2d')!; for (let i = 0; i < 4; i++) cloud(q, 120 + i * 300, HZJ - 30 + (i % 2) * 18, 150, 711 + i, { dark: 0.86, flat: true }); x.save(); x.filter = 'blur(12px)'; x.globalAlpha = 0.8; x.drawImage(c, 0, 0); x.restore();
  }, 700, 400);
  plane(ctx, cam, 0.4, () => put(ctx, back));
  const open = clamp(doorOpen(t)), ang = open * 1.1;
  const flick = 1 - 0.55 * bell(t, my7 - 0.02, my7 + 0.22);
  const lightOut = t > 50 ? 1 - ss(57.3, 57.75, t) : 1;
  const L = unit(1, -0.6);
  plane(ctx, cam, 1, () => {
    const h = DJH, gapR = DJ.x + DJ.w, leafR = DJ.x + DJ.w * Math.cos(ang), sq = Math.sin(ang) * h * 0.06;
    // light: under the door (thin line, always dimly on until S18), and through the gap when it opens
    const li = (0.55 + 0.45 * open) * flick * lightOut;
    glow(ctx, DJ.x + DJ.w / 2, DJ.y + h, DJ.w * 1.7 * (0.6 + open), C().signal, 0.32 * li);
    if (open > 0.01) {
      ctx.save(); ctx.beginPath(); ctx.rect(DJ.x, DJ.y, DJ.w, h); ctx.clip();
      const g = ctx.createLinearGradient(DJ.x, 0, gapR, 0); g.addColorStop(0, rgba(C().signal, 0.95)); g.addColorStop(1, rgba(mix(C().signal, C().ivory, 0.5), 1)); ctx.fillStyle = g; ctx.fillRect(DJ.x, DJ.y, DJ.w, h);
      // glimpses of the dream through the gap: the flyer, the stairs, the lit window
      ctx.globalAlpha = 0.75; flyer(ctx, DJ.x + 200 + Math.sin(t * 1.4) * 30, DJ.y + 180 + Math.cos(t * 1.1) * 14, 0.7, -0.2);
      ctx.fillStyle = mix(C().ink, C().signal, 0.35); for (let i = 0; i < 5; i++) ctx.fillRect(DJ.x + 150 + i * 26, DJ.y + h - 60 - i * 28, 70, 10);
      ctx.fillStyle = mix(C().ink, C().signal, 0.25); ctx.fillRect(DJ.x + 210, DJ.y + 300, 60, 46); ctx.fillStyle = C().signal; ctx.fillRect(DJ.x + 228, DJ.y + 314, 22, 20);
      ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sp = ctx.createLinearGradient(0, DJ.y + h, 0, DJ.y + h + 520); sp.addColorStop(0, rgba(C().signal, 0.38 * open * lightOut)); sp.addColorStop(1, rgba(C().signal, 0));
      ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(leafR, DJ.y + h); ctx.lineTo(gapR, DJ.y + h); ctx.lineTo(gapR + 360 * open, DJ.y + h + 520); ctx.lineTo(leafR - 120 * open, DJ.y + h + 520); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    // the frame and the leaf (hinged on the left)
    const frame = lay('dj.frame', (x) => { const fr = K.rect(DJ.x - DJ.w * 0.08, DJ.y - DJ.w * 0.08, DJ.w * 1.16, h + DJ.w * 0.08, { seed: 721 }); K.piece(x, fr, { kind: 'ivory', lift: 0.6, texSeed: 722 }); night(x, fr, 0.4); rim(x, fr.pts, L, 4, C().ivory, 0.4); x.save(); x.globalCompositeOperation = 'destination-out'; x.fillRect(DJ.x, DJ.y, DJ.w, h); x.restore(); });
    put(ctx, frame);
    const leaf = [[DJ.x, DJ.y], [leafR, DJ.y + sq], [leafR, DJ.y + h - sq], [DJ.x, DJ.y + h]];
    const lt = lay('dj.leafTex', (x) => { x.drawImage(K.texture(DJ.w, Math.ceil(h), 'ivory', 731), DJ.x, DJ.y); }, 0, 0);
    ctx.save(); trace(ctx, leaf); ctx.clip(); ctx.drawImage(lt, 0, 0); ctx.fillStyle = rgba(C().ink, 0.32 + open * 0.2); ctx.fillRect(DJ.x, DJ.y, DJ.w, h); ctx.restore();
    ink(ctx, 2, () => { ctx.globalAlpha = 0.5; trace(ctx, leaf); ctx.stroke(); });
    // the lever handle turns on "solved" and stops; the keyhole below it
    if (open < 0.15) {
      const hx = DJ.x + DJ.w * 0.8, hy = DJ.y + h * 0.52, ha = -0.42 * bell(t, so - 0.05, so + 0.75);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ha); ctx.fillStyle = mix(C().ivory, C().ink, 0.2); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; ctx.beginPath(); ctx.roundRect(-46, -7, 56, 14, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.restore();
      ctx.fillStyle = mix(C().ink, '#000000', 0.5); ctx.beginPath(); ctx.arc(KEYHOLE.x + 9, KEYHOLE.y + 10, 8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(KEYHOLE.x + 5, KEYHOLE.y + 12); ctx.lineTo(KEYHOLE.x + 13, KEYHOLE.y + 12); ctx.lineTo(KEYHOLE.x + 16, KEYHOLE.y + 34); ctx.lineTo(KEYHOLE.x + 2, KEYHOLE.y + 34); ctx.fill();
      glow(ctx, KEYHOLE.x + 9, KEYHOLE.y + 18, 26, C().signal, 0.35 * li);
    }
    // the thin line of light under the door (on, dim, until it goes out in S18)
    ctx.save(); ctx.fillStyle = rgba(C().signal, Math.min(1, 0.95 * li)); ctx.shadowColor = rgba(C().signal, 0.9); ctx.shadowBlur = 16; ctx.fillRect(DJ.x + 4, DJ.y + h - 5, DJ.w - 8, 5); ctx.restore();
    // reflection in the water
    ctx.save(); ctx.globalAlpha = 0.13; ctx.translate(0, (DJ.y + h) * 2 + 6); ctx.scale(1, -1); ctx.beginPath(); ctx.rect(DJ.x - 30, DJ.y, DJ.w + 60, h); ctx.clip(); put(ctx, frame); ctx.fillStyle = rgba(mix(C().ivory, C().ink, 0.45), 1); trace(ctx, leaf); ctx.fill(); ctx.restore();
  });
  // mist low over the water, in front of the door's foot
  const mist = lay('dj.mist', (x) => { const c = layer(); const q = c.getContext('2d')!; for (let i = 0; i < 5; i++) cloud(q, -50 + i * 280, HZJ + 30 + (i % 2) * 30, 170, 741 + i, { dark: 0.78, flat: true }); x.filter = 'blur(16px)'; x.globalAlpha = 0.55; x.drawImage(c, 0, 0); }, 300, 0);
  plane(ctx, cam, 1.2, () => { ctx.save(); ctx.translate(Math.sin(t * 0.2) * 30, 0); put(ctx, mist); ctx.restore(); });
};

/** S15 — the keyhole; three keys that do not turn (44.0 – 50.4 s). */
const KH = { x: 300, y: 880 };
const KEYS: { tag: string; cue: [string, string]; hang: number[]; tagAt: number[] }[] = [
  { tag: 'MEMORY?', cue: ['L8', 'no'], hang: [660, 560], tagAt: [540, 440] },
  { tag: 'EMOTION?', cue: ['L8', 'accepted'], hang: [700, 770], tagAt: [580, 650] },
  { tag: 'SOMETHING ELSE?', cue: ['L8', 'why'], hang: [640, 1160], tagAt: [520, 1040] },
];
const sceneKeyhole: Scene = (ctx, t, xf) => {
  const cam = xf(keyCam(t, [[44.0, { fx: 520, fy: 960, z: 1.0, r: 0 }], [48.8, { fx: 560, fy: 950, z: 1.03, r: 0 }]], (x) => x));
  const surf = lay('kh.surf', (x) => {
    x.drawImage(K.texture(W + 400, H + 400, 'ivory', 751), -200, -200); x.fillStyle = rgba(C().ink, 0.5); x.fillRect(-200, -200, W + 400, H + 400);
    x.save(); x.strokeStyle = rgba(C().ink, 0.12); x.lineWidth = 2; for (let i = -200; i < W + 200; i += 46) { x.beginPath(); x.moveTo(i, -200); x.lineTo(i + 30, H + 200); x.stroke(); } x.restore();
    glow(x, KH.x, KH.y + 40, 260, C().signal, 0.25);
    x.fillStyle = mix(C().ink, '#000000', 0.55); x.beginPath(); x.arc(KH.x, KH.y, 52, 0, 7); x.fill(); x.beginPath(); x.moveTo(KH.x - 26, KH.y + 20); x.lineTo(KH.x + 26, KH.y + 20); x.lineTo(KH.x + 44, KH.y + 190); x.lineTo(KH.x - 44, KH.y + 190); x.closePath(); x.fill();
    const g = x.createRadialGradient(KH.x, KH.y + 60, 4, KH.x, KH.y + 60, 120); g.addColorStop(0, rgba(C().signal, 0.55)); g.addColorStop(1, rgba(C().signal, 0)); x.save(); x.beginPath(); x.arc(KH.x, KH.y, 52, 0, 7); x.moveTo(KH.x - 26, KH.y + 20); x.lineTo(KH.x + 26, KH.y + 20); x.lineTo(KH.x + 44, KH.y + 190); x.lineTo(KH.x - 44, KH.y + 190); x.clip(); x.fillStyle = g; x.fillRect(KH.x - 120, KH.y - 60, 240, 280); x.restore();
    x.fillStyle = mix(C().ivory, C().ink, 0.25); x.save(); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 18; x.shadowOffsetY = 8; x.beginPath(); x.roundRect(KH.x - 330, KH.y - 330, 380, 56, 28); x.fill(); x.beginPath(); x.arc(KH.x + 20, KH.y - 302, 50, 0, 7); x.fill(); x.restore();
  }, 200, 200);
  plane(ctx, cam, 1, () => put(ctx, surf));
  footShade(ctx, 0.72);
  const KS = 2.3;
  plane(ctx, cam, 1, () => {
    KEYS.forEach((k, i) => {
      const c0 = cue(k.cue[0], k.cue[1]), quick = i === 2, e1 = quick ? 0.4 : 0.6, e2 = quick ? 0.35 : 0.5, e3 = quick ? 0.55 : 0.6;
      const pe = eio(pr(t, c0 - 0.15, c0 - 0.15 + e1)), pt = pr(t, c0 - 0.15 + e1, c0 - 0.15 + e1 + e2), pw = eio(pr(t, c0 - 0.15 + e1 + e2, c0 - 0.15 + e1 + e2 + e3));
      if (pe <= 0) return;
      const ins = [KH.x + 42 * KS + 30, KH.y + 6], start = [1320, ins[1] - 220 + i * 120];
      let x = lerp(start[0], ins[0], pe), y = lerp(start[1], ins[1], pe), rot = 0;
      if (pt > 0) rot = Math.sin(pt * Math.PI * 3) * 0.13 * (1 - pt);
      if (pw > 0) { x = lerp(ins[0], k.hang[0], pw); y = lerp(ins[1], k.hang[1], pw); rot = lerp(0, -0.25 + i * 0.18, pw); }
      if (pw >= 1) { y += Math.sin(t * 1.2 + i * 2) * 6; rot += Math.sin(t * 0.9 + i) * 0.02; }
      const sp = lay(`kh.key${i}`, (q) => { q.translate(220, 120); q.scale(-1, 1); q.translate(-220, -120); dayObject(q, 'key', 220, 120, KS, 0, [-1, -0.3], 0.3); }, 0, 0, 440, 240);
      sprite(ctx, sp, x, y, rot, 1, 1);
    });
  });
  KEYS.forEach((k, i) => {
    const c0 = cue(k.cue[0], k.cue[1]), quick = i === 2, settle = c0 - 0.15 + (quick ? 1.3 : 1.7);
    const a = ss(c0 - 0.1, c0 + 0.25, t);
    const y0 = [KH.y - 200, KH.y - 60, KH.y + 70][i];   // staggered start heights: the tag paths never cross
    const pos = t < settle ? [lerp(KH.x + 140, k.tagAt[0], ss(settle - 0.6, settle, t)), lerp(y0, k.tagAt[1], ss(settle - 0.6, settle, t))] : k.tagAt;
    fade(ctx, a * (1 - ss(48.5, 48.78, t)), (x) => labelChip(x, k.tag, pos[0], pos[1], { px: SIZE.keyTag }));
  });
  fade(ctx, ss(45.0, 45.4, t) * (1 - ss(48.5, 48.78, t)), (x) => sourceId(x, 'Tsunematsu 2023 · Picard-Deland et al. 2023'));
};

/** S16 — the whole world, lit around one dark door (49.0 – 54.0 s). */
const HZM = 760, DOORM = { x: 470, y: HZM + 56, w: 22 }, HEADM = { x: 250, y: 1580, s: 360, r: -0.46 };
const sceneWide: Scene = (ctx, t, xf) => {
  const un = cue('L9', 'understand'), sl = cue('L9', 'sleeping'), br = cue('L9', 'brain'), ev = cue('L9', 'ever');
  const cam = xf(keyCam(t, [[48.8, { fx: 540, fy: 1100, z: 1.18, r: 0 }], [52.2, C0]], (x) => eio(x)));
  const L = unit(840 - HEADM.x, 720 - HEADM.y);
  const back = lay('wd.back', (x) => {
    skyBig(x, 300, 300, HZM, 801, 380); moon(x, 840, 722, 46, 803, { glow: 1.1 });
    water(x, HZM, 805);
    const shore = K.shape([{ x: -300, y: 1380 }, { x: 260, y: 1400, torn: true, amp: 8 }, { x: 700, y: 1560, torn: true, amp: 8 }, { x: 1380, y: 1760, torn: true, amp: 8 }, { x: 1380, y: 2300 }, { x: -300, y: 2300 }], 807); K.piece(x, shore, { kind: 'ink', lift: 0.5 }); rim(x, shore.pts, L, 4, C().ivory, 0.25);
    const pil = K.shape([{ x: 30, y: 1700, torn: true, amp: 8 }, { x: 220, y: 1675, torn: true, amp: 8 }, { x: 430, y: 1735, torn: true, amp: 8 }, { x: 450, y: 1820 }, { x: 10, y: 1820 }], 809); K.piece(x, pil, { kind: 'ivory', lift: 0.5 }); night(x, pil, 0.82);
    sleeperHead(x, HEADM.x, HEADM.y, HEADM.s, HEADM.r, L, { rimA: 0.6, eyeLine: false });
    cloud(x, 330, 1300, 58, 811, { dark: 0.55, light: L, rimA: 0.5 });
    door(x, DOORM.x, DOORM.y - DOORM.w * 1.85, DOORM.w, { dark: 0.75, light: 0.6, seed: 813 });
  }, 300, 300);
  plane(ctx, cam, 1, () => put(ctx, back));
  const a1 = ss(un, un + 0.6, t), a2 = ss(sl, sl + 0.6, t), a3 = ss(br, br + 0.6, t), a4 = ss(ev, ev + 0.6, t);
  plane(ctx, cam, 1, () => {
    // the sleeper's head glows softly from within (a plain glow, not a diagram)
    const hp = headPts(HEADM.x, HEADM.y, HEADM.s, HEADM.r).pts;
    if (a1 > 0) { ctx.save(); trace(ctx, hp); ctx.clip(); glow(ctx, HEADM.x + 40, HEADM.y - 80, 260, mix(C().ivory, C().signal, 0.3), 0.28 * a1); ctx.restore(); }
    // the constellations brighten
    const cs = [[[110, 300], [150, 260], [210, 250], [260, 230], [300, 260], [330, 300], [110, 300]], [[430, 210], [540, 200], [550, 290], [440, 300], [430, 210]], [[640, 260], [690, 230], [740, 270], [790, 240], [840, 280]]];
    for (const c of cs) { ink(ctx, 1.8, () => { ctx.globalAlpha = 0.3 + 0.35 * a2; ctx.beginPath(); c.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }, C().ivory, [6, 7]); c.forEach(([x, y]) => paperStar(ctx, x, y, 3.5 + a2 * 1.5, C().ivory, 0.55 + 0.45 * a2)); }
    // the lake catches the light
    if (a3 > 0) { ctx.save(); ctx.globalAlpha = a3; lightColumn(ctx, 840, HZM, 90, C().ivory, 0.55, 815, 900); ctx.restore(); }
    // everything lit except the door
    if (a4 > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(C().ivory, 0.05 * a4); ctx.fillRect(-200, -200, W + 400, H + 400); ctx.restore(); ctx.save(); ctx.fillStyle = rgba('#000000', 0.55 * a4); ctx.fillRect(DOORM.x - 6, DOORM.y - DOORM.w * 1.85 - 6, DOORM.w + 12, DOORM.w * 1.85 + 4); ctx.restore(); ctx.save(); ctx.fillStyle = rgba(C().signal, 0.9); ctx.fillRect(DOORM.x + 1, DOORM.y - 2, DOORM.w - 2, 2); ctx.restore(); }
  });
};

/** S18 — home to the closed eye (57.7 – 61.5 s). Matches the approved still at 61.0 s. */
const sceneEyeHome: Scene = (ctx, t, xf) => {
  const cam = xf(keyCam(t, [[57.7, { fx: 600, fy: 1040, z: 0.9, r: 0 }], [60.0, { fx: 560, fy: 990, z: 0.955, r: 0 }], [61.5, C0]], (x) => eo(x)));
  const HZ = 930, MOON = [836, 852, 128];
  const back = lay('eh.back', (x) => { skyBig(x, 700, 400, HZ, 601, 260); moon(x, MOON[0], MOON[1], MOON[2], 507, { glow: 1.3 }); water(x, HZ, 603); x.fillStyle = mix(C().ink, '#000000', 0.3); x.fillRect(-700, H, W + 1400, 400); lightColumn(x, MOON[0], HZ, 140, C().ivory, 0.5, 605, 400); door(x, 1004, HZ - 30, 15, { dark: 0.7, light: 0, seed: 617 }); }, 700, 400);
  plane(ctx, cam, 0.4, () => put(ctx, back));
  plane(ctx, cam, 0.7, () => {
    const st = bell(t, 60.1, 60.9), r = rng(621);
    for (let i = 0; i < 9; i++) { const x = 120 + r() * 620, y = 330 + r() * 360, sz = 4 + r() * 6; sprite(ctx, scrapSprite(40 + i, Math.round(sz), r() < 0.1, 0.45), x + st * Math.sin(i * 2.1) * 14, y - st * (8 + i % 3 * 5), st * Math.sin(i) * 0.4); }
  });
  const cx = 391, cy = 1449, s = 1500, rot = -0.5, L = unit(MOON[0] - 600, MOON[1] - 1000);
  const head = lay('eh.head', (x) => {
    sleeperHead(x, cx, cy, s, rot, L, { rimA: 0.75, eyeLine: false });
    const { map } = headPts(cx, cy, s, rot), [ex, ey] = map([0.835, 0.405]), lr = s * 0.026, warm = mix(C().ivory, C().signal, 0.3);
    const norm2 = smooth(HEAD, { x: 0, y: 0, w: 1, h: 1 }, 10), hp = headPts(cx, cy, s, rot).pts, brow = hp.filter((_, i) => norm2[i][0] > 0.8 && norm2[i][1] > 0.18 && norm2[i][1] < 0.47);
    x.save(); trace(x, hp); x.clip(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = rgba(warm, 0.5); x.lineWidth = 7; x.filter = 'blur(3px)'; trace2(x, brow); x.filter = 'none'; x.strokeStyle = rgba(warm, 0.45); x.lineWidth = 2; trace2(x, brow); x.restore();
    x.save(); x.translate(ex, ey); x.rotate(rot + 0.35); x.lineCap = 'round'; x.strokeStyle = rgba(warm, 0.42); x.lineWidth = 2.6; x.shadowColor = rgba(warm, 0.55); x.shadowBlur = 8;
    x.beginPath(); x.moveTo(-lr * 1.25, -lr * 0.05); x.bezierCurveTo(-lr * 0.6, lr * 0.45, lr * 0.55, lr * 0.42, lr * 1.15, -lr * 0.12); x.stroke();
    x.shadowBlur = 0; x.strokeStyle = rgba(warm, 0.15); x.lineWidth = 1.8; x.beginPath(); x.moveTo(-lr * 1.0, -lr * 0.55); x.bezierCurveTo(-lr * 0.3, -lr * 0.25, lr * 0.5, -lr * 0.28, lr * 1.0, -lr * 0.62); x.stroke(); x.restore();
    glow(x, ex + lr, ey - lr * 0.5, lr * 4, warm, 0.035);
  }, 900, 500);
  plane(ctx, cam, 1, () => put(ctx, head));
};

// ======================================================================= transitions and the frame
const SCENES: Record<string, Scene> = { open: sceneOpen, fly: sceneFly, room: sceneRoom, stairs: sceneStairs, shore: sceneShore, eye: sceneEye, brain: sceneBrain, chart: sceneChart, lake: sceneLake, door: sceneDoor, keyhole: sceneKeyhole, wide: sceneWide, home: sceneEyeHome };
type Seg = { a: number; b: number; scene?: string; tr?: { kind: string; A: string; B: string; R?: { x: number; y: number; w: number; h: number }; Rk?: number } };
export const TIMELINE: Seg[] = [
  { a: 0, b: 2.69, scene: 'open' },
  { a: 2.69, b: 3.70, tr: { kind: 'crane', A: 'open', B: 'fly' } },
  { a: 3.70, b: 4.88, scene: 'fly' },
  { a: 4.88, b: 5.30, tr: { kind: 'portal', A: 'fly', B: 'room', R: PHOTO } },
  { a: 5.30, b: 6.40, scene: 'room' },
  { a: 6.40, b: 6.60, tr: { kind: 'portal', A: 'room', B: 'stairs', R: WINDOW3 } },
  { a: 6.60, b: 7.85, scene: 'stairs' },
  { a: 7.85, b: 9.20, tr: { kind: 'foldaway', A: 'stairs', B: 'shore' } },
  { a: 9.20, b: 10.40, scene: 'shore' },
  { a: 10.40, b: 11.75, tr: { kind: 'portal', A: 'shore', B: 'eye', R: (() => { const [x, y] = eye5(); return { x: x - 30, y: y - 17, w: 60, h: 34 }; })() } },
  { a: 11.75, b: 13.60, scene: 'eye' },
  { a: 13.60, b: 14.40, tr: { kind: 'peel', A: 'eye', B: 'brain' } },
  { a: 14.40, b: 22.90, scene: 'brain' },
  { a: 22.90, b: 24.00, tr: { kind: 'brainToChart', A: 'brain', B: 'chart' } },
  { a: 24.00, b: 29.00, scene: 'chart' },
  { a: 29.00, b: 30.60, tr: { kind: 'iris', A: 'chart', B: 'lake' } },
  { a: 30.60, b: 40.40, scene: 'lake' },
  { a: 40.40, b: 42.20, tr: { kind: 'portal', A: 'lake', B: 'door', R: DOOR_L } },
  { a: 42.20, b: 43.90, scene: 'door' },
  { a: 43.90, b: 44.80, tr: { kind: 'portal', A: 'door', B: 'keyhole', R: KEYHOLE } },
  { a: 44.80, b: 48.80, scene: 'keyhole' },
  { a: 48.80, b: 50.40, tr: { kind: 'pullback', A: 'keyhole', B: 'wide', R: { x: DOORM.x, y: DOORM.y - DOORM.w * 1.85, w: DOORM.w, h: DOORM.w * 1.85 } } },
  { a: 50.40, b: 52.98, scene: 'wide' },
  { a: 52.98, b: 54.00, tr: { kind: 'portal', A: 'wide', B: 'door', R: { x: DOORM.x, y: DOORM.y - DOORM.w * 1.85, w: DOORM.w, h: DOORM.w * 1.85 } } },
  { a: 54.00, b: 57.70, scene: 'door' },
  { a: 57.70, b: 60.00, tr: { kind: 'glide', A: 'door', B: 'home' } },
  { a: 60.00, b: END, scene: 'home' },
];
let BUF_A: HTMLCanvasElement | null = null, BUF_B: HTMLCanvasElement | null = null;
function buffer(which: 'A' | 'B', like: CanvasRenderingContext2D) {
  const w = like.canvas.width, h = like.canvas.height;
  let c = which === 'A' ? BUF_A : BUF_B; if (!c || c.width !== w) { c = layer(w, h); if (which === 'A') BUF_A = c; else BUF_B = c; }
  const x = c.getContext('2d', { willReadFrequently: true })!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(like.getTransform()); return { c, x };
}
const devBlit = (ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, fn?: () => void) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (fn) fn(); ctx.drawImage(c, 0, 0); ctx.restore(); };
export const STATE = { segment: '', settled: true, brainVisible: false };

function transition(ctx: CanvasRenderingContext2D, t: number, s: Seg) {
  const tr = s.tr!, p = pr(t, s.a, s.b), e = eio(p), A = SCENES[tr.A], B = SCENES[tr.B], sc = ctx.getTransform().a;
  if (tr.kind === 'crane') {
    const b = buffer('B', ctx); B(b.x, t, (c) => ({ ...c, fy: c.fy - (1 - e) * 1400 })); devBlit(ctx, b.c);
    const a = buffer('A', ctx); A(a.x, t, (c) => ({ ...c, fy: c.fy - e * 1400 })); devBlit(ctx, a.c, () => { ctx.globalAlpha = 1 - ss(0.2, 0.85, p); });
  } else if (tr.kind === 'portal' || tr.kind === 'pullback') {
    // push through a rectangle R of the outer scene (portal: A outer; pullback: B outer, reversed)
    const outer = tr.kind === 'portal' ? A : B, inner = tr.kind === 'portal' ? B : A, q = tr.kind === 'portal' ? e : 1 - e, R = tr.R!;
    const Z = Math.max(W / R.w, H / R.h) * 1.02, rcx = R.x + R.w / 2, rcy = R.y + R.h / 2;
    const zx = (c: Cam): Cam => { const z = Math.exp(lerp(Math.log(c.z), Math.log(Z), q)); return { fx: lerp(c.fx, rcx, ss(0, 0.6, q)), fy: lerp(c.fy, rcy, ss(0, 0.6, q)), z, r: lerp(c.r, 0, q) }; };
    const o = buffer('A', ctx); let oc: Cam = C0; outer(o.x, t, (c) => { oc = zx(c); return oc; }); devBlit(ctx, o.c);
    const p0 = proj(oc, R.x, R.y), p1 = proj(oc, R.x + R.w, R.y + R.h), mx = Math.min(p0[0], p1[0]), my = Math.min(p0[1], p1[1]), mw = Math.abs(p1[0] - p0[0]), mh = Math.abs(p1[1] - p0[1]);
    const ia = ss(0.05, 0.35, q);
    if (ia > 0) { const i = buffer('B', ctx); inner(i.x, t, ID);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = ia; ctx.beginPath(); ctx.rect(mx * sc, my * sc, mw * sc, mh * sc); ctx.clip();
      const s2 = Math.max(mw / W, mh / H); ctx.drawImage(i.c, (mx + mw / 2 - W * s2 / 2) * sc, (my + mh / 2 - H * s2 / 2) * sc, W * s2 * sc, H * s2 * sc); ctx.restore(); }
  } else if (tr.kind === 'foldaway') {
    // the folded dream shrinks into the small cloud above the sleeper while the camera rolls back upright
    const b = buffer('B', ctx); B(b.x, t, ID); devBlit(ctx, b.c, () => { ctx.globalAlpha = ss(0.05, 0.5, p); });
    const a = buffer('A', ctx); A(a.x, t, (c) => ({ ...c, r: c.r + Math.PI * e }));
    const s2 = lerp(1, (CLOUD5.s * 2.6) / W, e), cx = lerp(W / 2, CLOUD5.x, e), cy = lerp(H / 2, CLOUD5.y, e);
    const mk = a.x; mk.save(); mk.setTransform(1, 0, 0, 1, 0, 0); mk.globalCompositeOperation = 'destination-in';
    const rx = a.c.width * lerp(1.2, 0.5, e), ry = a.c.height * lerp(1.2, 0.32, e), gm = mk.createRadialGradient(a.c.width / 2, a.c.height / 2, 0, a.c.width / 2, a.c.height / 2, 1);
    gm.addColorStop(0, 'rgba(0,0,0,1)'); gm.addColorStop(lerp(0.85, 0.55, e), 'rgba(0,0,0,1)'); gm.addColorStop(1, 'rgba(0,0,0,0)');
    mk.translate(a.c.width / 2, a.c.height / 2); mk.scale(rx, ry); mk.translate(-a.c.width / 2, -a.c.height / 2); mk.fillStyle = gm; mk.fillRect(a.c.width / 2 - 1, a.c.height / 2 - 1, 2, 2); mk.restore();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - ss(0.75, 1, p); ctx.translate(cx * sc, cy * sc); ctx.scale(s2, s2); ctx.translate(-W / 2 * sc, -H / 2 * sc); ctx.drawImage(a.c, 0, 0); ctx.restore();
  } else if (tr.kind === 'peel') {
    // the eyelid's layers part along the closed seam and open into the chamber behind the eye
    const b = buffer('B', ctx); B(b.x, t, ID); devBlit(ctx, b.c);
    const a = buffer('A', ctx); A(a.x, t, ID);
    for (const top of [true, false]) { const off = (top ? -1 : 1) * e * 1100; ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, off * sc); ctx.translate(540, 955); ctx.scale(1.12, 1.12); ctx.translate(-540, -955); seamPath(ctx, t, top); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, off * sc); ctx.drawImage(a.c, 0, 0); ctx.restore(); }
  } else if (tr.kind === 'brainToChart') {
    const b = buffer('B', ctx); B(b.x, t, ID); devBlit(ctx, b.c);
    // the in-focus brain moves up and back to its place above the chart, softening as it goes
    const k = 460 / 860, tgt: Cam = { fx: 110 + 110 / k, fy: 440 + (960 - 252) / k, z: k, r: 0.035 };
    const a = buffer('A', ctx); sceneBrainOnly(a.x, t, lerpCam(brainCam(22.9), tgt, e)); devBlit(ctx, a.c, () => { ctx.globalAlpha = 1 - ss(0.75, 1, p); ctx.filter = `blur(${e * 9 * sc}px)`; });
  } else if (tr.kind === 'iris') {
    // the camera rises out through the crown: the chamber drops away, the night sky opens in a widening aperture
    const a = buffer('A', ctx); A(a.x, t, (c) => ({ ...c, fy: c.fy - e * 900 })); devBlit(ctx, a.c);
    const rr = lerp(0, 1500, ss(0.15, 1, p)), cy = lerp(-200, 900, ss(0, 0.8, p));
    if (rr > 0) { const b = buffer('B', ctx); B(b.x, t, ID);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.arc(540 * sc, cy * sc, rr * sc, 0, 7); ctx.clip(); ctx.drawImage(b.c, 0, 0); ctx.restore();
      ctx.save(); ctx.strokeStyle = rgba(C().ivory, 0.45 * (1 - ss(0.7, 1, p))); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(540, cy, rr, 0, 7); ctx.stroke(); ctx.restore(); }
  } else if (tr.kind === 'glide') {
    // the door shuts; the camera turns and glides back across the water to the sleeper on the shore
    const b = buffer('B', ctx); B(b.x, t, (c) => ({ ...c, fx: c.fx + (1 - e) * 900, z: c.z * lerp(0.85, 1, e) })); devBlit(ctx, b.c);
    const a = buffer('A', ctx); A(a.x, t, (c) => ({ ...c, fx: c.fx - e * 1100, z: c.z * lerp(1, 0.75, e) })); devBlit(ctx, a.c, () => { ctx.globalAlpha = 1 - ss(0.25, 0.8, p); });
  }
}
function sceneBrainOnly(ctx: CanvasRenderingContext2D, t: number, cam: Cam) { drawBrain(ctx, Math.min(t, 22.9), cam); }

let SUBS: Subtitle[] | null = null;
export function subtitlesList(ctx: CanvasRenderingContext2D) {
  if (!SUBS) { ctx.save(); ctx.font = '600 44px "Inter"'; SUBS = buildSubtitles(timing as any, (reel as any).subtitles, (s: string) => ctx.measureText(s).width <= 936 - 56 - 40); ctx.restore(); }
  return SUBS;
}
export type Assets = { wordmark: HTMLImageElement; wordmarkReverse: HTMLImageElement; portraits: Record<string, HTMLCanvasElement> };
/** One frame at time t into ctx (whose transform maps the 1080x1920 design space to the device). */
export function renderFrame(ctx: CanvasRenderingContext2D, t: number, A: Assets) {
  V1_LOG.length = 0; STATE.brainVisible = false;
  ctx.save(); ctx.fillStyle = C().ink; ctx.fillRect(0, 0, W, H);
  if (t >= HIT) {
    // the approved OFFPAGE outro, unchanged (music-only)
    (window as any).OFFPAGE_BUMPERS.outro.draw(ctx, A, t - HIT, { seconds: END - HIT });
    K.piece(ctx, K.shape([{ x: -40, y: 1556, torn: true, amp: 12, core: 12, seed: 205 }, { x: 1120, y: 1538 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
    STATE.segment = 'outro'; STATE.settled = true; ctx.restore(); return;
  }
  const s = TIMELINE.find((x) => t >= x.a && t < x.b)!;
  STATE.segment = s.scene ?? `${s.tr!.kind}:${s.tr!.A}->${s.tr!.B}`; STATE.settled = !!s.scene;
  if (s.scene) SCENES[s.scene](ctx, t, ID); else transition(ctx, t, s);
  STATE.brainVisible = V1_LOG.length > 0;
  grade(ctx, t, s.scene === 'brain' || s.scene === 'chart' ? 0.35 : 0.5, s.scene === 'brain' || s.scene === 'chart' ? 0.035 : 0.055);
  // subtitles: the approved typography and position; translucent plate 55 % / 70 % (rev 5)
  const tu = pr(t, HIT - 0.3, HIT);
  if (t < HIT - 0.3) { const si = subtitlesList(ctx).findIndex((x) => t >= x.start && t < x.end); if (si >= 0) { const sb = SUBS![si]; fade(ctx, Math.min(1, (t - sb.start) / 0.08), (x) => subtitle(x, sb.text, sb.hl)); } }
  // the approved paper tear into the outro
  if (tu > 0) { const y = lerp(H + 80, -120, eio(tu)); K.piece(ctx, K.shape([{ x: -40, y: y + 60, torn: true, amp: 26, core: 18, seed: 151 }, { x: 1120, y }, { x: 1120, y: H + 200 }, { x: -40, y: H + 200 }]), { kind: 'ink', lift: 0.9, texSeed: 43 }); }
  ctx.restore();
}
void tornCircle; void reflect; void SAFE_UNUSED;
function SAFE_UNUSED() { return [W, H]; }
