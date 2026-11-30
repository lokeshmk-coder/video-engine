/**
 * DISCOVER 002 v2: procedural elements. Two visual languages (storyboard rev 5):
 *  - DREAM realm: torn paper, halftone, moonlight, night tints, warm dream light (no labels);
 *  - SCIENCE chamber: clean-cut ivory plates on ink black, precise linework, labels, sources.
 * Nothing here loads an image: the moon, the sky and every object are drawn in code.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, C, W, H, M, SG, BARLOW, INTER, SIZE, SAFE, RENDER, hexRgb, rgba, mix, clamp, lerp, rng, layer, withLayer, trace, smooth, shapeOf, tornCircle, night, rim, glow, text, textW, BOXES } from './kit';

// ======================================================================= noise
export function noise2(seed: number) {
  const h = (i: number, j: number) => { const x = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return x - Math.floor(x); };
  const s = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), fx = s(x - i), fy = s(y - j); return lerp(lerp(h(i, j), h(i + 1, j), fx), lerp(h(i, j + 1), h(i + 1, j + 1), fx), fy); };
}
export const fbm = (n: (x: number, y: number) => number) => (x: number, y: number) => 0.55 * n(x, y) + 0.3 * n(x * 2.1, y * 2.1) + 0.15 * n(x * 4.3, y * 4.3);

// ======================================================================= DREAM REALM
/** Night sky down to a horizon: ink with a faint warm lift near the horizon, stars, a few cut-paper stars. */
export function sky(ctx: CanvasRenderingContext2D, o: { horizon: number; seed: number; stars?: number; paperStars?: number; top?: number }) {
  const g = ctx.createLinearGradient(0, o.top ?? 0, 0, o.horizon);
  g.addColorStop(0, mix(C().ink, '#000000', 0.35)); g.addColorStop(0.55, C().ink); g.addColorStop(1, mix(C().ink, C().ivory, 0.13));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, o.horizon + 2);
  ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(K.texture(W, Math.ceil(o.horizon) + 2, 'ink', o.seed), 0, 0); ctx.restore();
  const r = rng(o.seed + 11);
  for (let i = 0; i < (o.stars ?? 260); i++) {
    const x = r() * W, y = r() * (o.horizon - 30), s = 0.6 + r() * r() * 2.2, a = 0.25 + r() * 0.6 * (1 - y / o.horizon * 0.5);
    ctx.fillStyle = rgba(C().ivory, a); ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
  }
  for (let i = 0; i < (o.paperStars ?? 7); i++) { const x = 60 + r() * (W - 120), y = 140 + r() * (o.horizon * 0.6); paperStar(ctx, x, y, 5 + r() * 6, i % 3 === 0 ? C().signal : C().ivory, 0.9); }
  // haze over the horizon
  const hz = ctx.createLinearGradient(0, o.horizon - 140, 0, o.horizon + 4); hz.addColorStop(0, rgba(C().ivory, 0)); hz.addColorStop(1, rgba(C().ivory, 0.09));
  ctx.fillStyle = hz; ctx.fillRect(0, o.horizon - 140, W, 144);
}
export function paperStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.28 : r; ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
  ctx.closePath(); ctx.shadowColor = rgba(color, 0.8); ctx.shadowBlur = r * 1.5; ctx.fill(); ctx.restore();
}
/** The procedural moon: torn ivory disc, halftone craters, a soft terminator, layered glow. */
export function moon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed = 501, o: { glow?: number } = {}) {
  const g = o.glow ?? 1;
  glow(ctx, cx, cy, r * 5, C().ivory, 0.05 * g); glow(ctx, cx, cy, r * 2.4, C().ivory, 0.12 * g); glow(ctx, cx, cy, r * 1.35, C().ivory, 0.2 * g);
  // a cut-paper disc: smooth, with only a faint torn rim
  const sh = K.shape(Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, torn: i % 9 === 0, amp: 0.8, core: 2 }; }), seed);
  K.piece(ctx, sh, { kind: 'ivory', lift: 0.1, texSeed: seed });
  ctx.save(); K.trace(ctx, sh.pts); ctx.clip();
  // maria: soft darker patches, then a fine halftone inside them
  const n = fbm(noise2(seed)), step = Math.max(3.5, r / 26);
  for (let y = cy - r; y < cy + r; y += step) for (let x = cx - r + ((Math.round((y - cy) / step) % 2) * step) / 2; x < cx + r; x += step) {
    const v = n((x - cx) / r * 1.6 + 3, (y - cy) / r * 1.6 + 7);
    if (v > 0.5) { ctx.fillStyle = rgba(mix(C().ivory, C().ink, 0.5), 0.22 + (v - 0.5) * 0.9); ctx.beginPath(); ctx.arc(x, y, Math.min(step * 0.55, (v - 0.48) * step * 2.4), 0, 7); ctx.fill(); }
  }
  // limb darkening and a soft terminator on the side away from the light
  const lg = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.2, cx, cy, r * 1.02); lg.addColorStop(0, rgba(C().ink, 0)); lg.addColorStop(0.75, rgba(C().ink, 0.05)); lg.addColorStop(1, rgba(C().ink, 0.28));
  ctx.fillStyle = lg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(C().paperLight, 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, r - 1, Math.PI * 0.95, Math.PI * 1.75); ctx.stroke(); ctx.restore();
}
/** Torn-paper cloud bank, tinted for night and distance, rim-lit from `light`. */
export function cloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, seed: number, o: { dark: number; light?: number[]; rimA?: number; flat?: boolean }) {
  const r = rng(seed), discs: number[][] = [];
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const t = i / (n - 1); discs.push([lerp(-1, 1, t) + (r() - 0.5) * 0.25, -Math.sin(t * Math.PI) * (0.35 + r() * 0.25) + (r() - 0.5) * 0.1, 0.32 + Math.sin(t * Math.PI) * 0.3 + r() * 0.12]); }
  for (const [dx, dy, rr] of discs) {
    const sh = tornCircle(cx + dx * s, cy + dy * s, rr * s, seed + Math.round(dx * 100), 18, 3, 1, o.flat ? 0.62 : 0.9);
    K.piece(ctx, sh, { kind: 'ivory', lift: 0.35, texSeed: seed + 3 });
    night(ctx, sh, o.dark);
    if (o.light) rim(ctx, sh.pts, o.light, Math.max(2, s * 0.03), C().ivory, o.rimA ?? 0.35);
  }
  // flat underside
  if (o.flat) { ctx.save(); ctx.fillStyle = rgba(C().ink, o.dark * 0.6); ctx.fillRect(cx - s * 1.4, cy + s * 0.12, s * 2.8, 0); ctx.restore(); }
}
/** The sleeper's head in profile (normalised, facing +x). */
export const HEAD = [[0.16, 0.12], [0.45, 0.0], [0.72, 0.06], [0.88, 0.25], [0.9, 0.38], [1.0, 0.5], [0.91, 0.56], [0.93, 0.64], [0.88, 0.68], [0.9, 0.76], [0.8, 0.84], [0.63, 0.86], [0.63, 1.04], [0.24, 1.04], [0.22, 0.82], [0.05, 0.56], [0.05, 0.3]];
export const EYE = [0.74, 0.37];
/** Points of the head mapped through translate / rotate / scale (screen space). */
export function headPts(x: number, y: number, s: number, rot: number) {
  const pts = smooth(HEAD, { x: 0, y: 0, w: 1, h: 1 }, 10), c = Math.cos(rot), sn = Math.sin(rot);
  const map = ([u, v]: number[]) => { const px = (u - 0.5) * s, py = (v - 0.5) * s * 1.15; return [x + px * c - py * sn, y + px * sn + py * c]; };
  return { pts: pts.map(map), map };
}
export function sleeperHead(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, light: number[], o: { rimA?: number; eyeLine?: boolean } = {}) {
  const { pts, map } = headPts(x, y, s, rot);
  const sh = shapeOf(pts, 701);
  K.piece(ctx, sh, { kind: 'ink', lift: 0.7, texSeed: 702 });
  ctx.save(); trace(ctx, pts); ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fill(); ctx.restore();
  rim(ctx, pts, light, Math.max(2.5, Math.min(7, s * 0.0055)), C().ivory, o.rimA ?? 0.55);
  if (o.eyeLine !== false) {   // the closed lid: a quiet curve on the silhouette
    const [ex, ey] = map(EYE);
    ctx.save(); ctx.strokeStyle = rgba(C().ivory, 0.35); ctx.lineWidth = Math.max(2, s * 0.006); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(ex, ey - s * 0.01, s * 0.028, 0.15 * Math.PI + rot, 0.85 * Math.PI + rot); ctx.stroke(); ctx.restore();
  }
  return { pts, map };
}
/** A plain ivory door with a thin line of yellow light under it (C7: one constant size in world units). */
export function door(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, o: { dark: number; light: number; lit?: number[]; seed?: number }) {
  const h = w * 1.85, sd = o.seed ?? 611;
  if (o.light > 0) { glow(ctx, x + w / 2, y + h, w * 1.6, C().signal, 0.35 * o.light); }
  const frame = K.rect(x - w * 0.08, y - w * 0.08, w * 1.16, h + w * 0.08, { seed: sd });
  K.piece(ctx, frame, { kind: 'ivory', lift: 0.6, texSeed: sd + 1 }); night(ctx, frame, o.dark + 0.08);
  const leaf = K.rect(x, y, w, h, { seed: sd + 2 });
  K.piece(ctx, leaf, { kind: 'ivory', lift: 0.2, texSeed: sd + 3 }); night(ctx, leaf, o.dark);
  if (o.lit) rim(ctx, leaf.pts, o.lit, Math.max(2, w * 0.03), C().ivory, 0.4);
  ctx.save(); ctx.fillStyle = rgba(C().ink, 0.55); ctx.beginPath(); ctx.arc(x + w * 0.82, y + h * 0.53, Math.max(1.5, w * 0.04), 0, 7); ctx.fill(); ctx.restore();
  if (o.light > 0) { ctx.save(); ctx.fillStyle = rgba(C().signal, Math.min(1, 0.9 * o.light)); ctx.shadowColor = rgba(C().signal, 0.9); ctx.shadowBlur = w * 0.25; ctx.fillRect(x + w * 0.02, y + h - Math.max(1.5, w * 0.025), w * 0.96, Math.max(1.5, w * 0.025)); ctx.restore(); }
  return { x, y, w, h };
}

// ----------------------------------------------------------------------- scrap-letter title
/**
 * Letters made of torn paper scraps (risk R7 fallback, as planned: each glyph is drawn to a bitmap and
 * torn into pieces). `assembled` = 1 means every scrap is in place (C1: complete at frame 0).
 */
export function scrapLine(ctx: CanvasRenderingContext2D, s: string, x: number, baseline: number, px: number, o: { kinds: ('ivory' | 'signal')[]; seed: number; dark?: number; id?: string }) {
  const f = BARLOW(px), r = rng(o.seed); let pen = x;
  const total = textW(ctx, s, f);
  BOXES.push({ id: o.id ?? s, x, y: baseline - px * 0.74, w: total, h: px * 0.74, px, fg: C().ivory, alpha: 1 });
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], cw = textW(ctx, ch, f); if (ch === ' ') { pen += cw; continue; }
    const pad = 14, gw = Math.ceil(cw + pad * 2), gh = Math.ceil(px + pad * 2), kind = o.kinds[i] ?? o.kinds[o.kinds.length - 1];
    const mask = layer(gw, gh), mx = mask.getContext('2d')!; mx.font = f; mx.fillStyle = '#000'; mx.fillText(ch, pad, pad + px * 0.8);
    const tex = K.texture(gw, gh, kind, o.seed + i * 7);
    const out = layer(gw, gh), ox = out.getContext('2d')!;
    // a jittered lattice over the glyph, torn along every internal edge
    const cols = Math.max(1, Math.round(cw / (px * 0.34))), rows = 3, P: number[][][] = [];
    for (let j = 0; j <= rows; j++) { P[j] = []; for (let k = 0; k <= cols; k++) { const edge = j === 0 || j === rows || k === 0 || k === cols; P[j][k] = [pad - 4 + k * (cw + 8) / cols + (edge ? 0 : (r() - 0.5) * cw / cols * 0.5), pad - 2 + j * (px * 0.86) / rows + (edge ? 0 : (r() - 0.5) * px * 0.12)]; } }
    for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) {
      const a = P[j][k], b = P[j][k + 1], c = P[j + 1][k + 1], d = P[j + 1][k];
      const piece = K.shape([{ x: a[0], y: a[1], torn: j > 0, amp: 2 }, { x: b[0], y: b[1], torn: k + 1 < cols, amp: 2 }, { x: c[0], y: c[1], torn: j + 1 < rows, amp: 2 }, { x: d[0], y: d[1], torn: k > 0, amp: 2 }], o.seed + i * 31 + j * 7 + k);
      const pc = layer(gw, gh), px2 = pc.getContext('2d')!;
      K.trace(px2, piece.pts); px2.save(); px2.clip(); px2.drawImage(tex, 0, 0); px2.restore();
      px2.globalCompositeOperation = 'destination-in'; px2.drawImage(mask, 0, 0); px2.globalCompositeOperation = 'source-atop';
      px2.strokeStyle = rgba(C().paperLight, 0.9); px2.lineWidth = 2.2; K.trace(px2, piece.pts); px2.stroke();
      if (o.dark) { px2.fillStyle = rgba(C().ink, o.dark); px2.fillRect(0, 0, gw, gh); }
      ox.save(); ox.translate(gw / 2, gh / 2); ox.rotate((r() - 0.5) * 0.035); ox.translate(-gw / 2 + (r() - 0.5) * 2.4, -gh / 2 + (r() - 0.5) * 2.4); ox.drawImage(pc, 0, 0); ox.restore();
    }
    ctx.save(); ctx.shadowColor = rgba(C().ink, 0.8); ctx.shadowBlur = px * 0.12; ctx.shadowOffsetX = px * 0.03; ctx.shadowOffsetY = px * 0.05;
    ctx.translate(pen + cw / 2, baseline - px * 0.4); ctx.rotate((r() - 0.5) * 0.03); ctx.translate(-(pen + cw / 2), -(baseline - px * 0.4));
    ctx.drawImage(out, pen - pad, baseline - px * 0.8 - pad); ctx.restore();
    pen += cw;
  }
  return pen - x;
}
/** Loose paper scraps drifting in the air (dream realm). */
export function scraps(ctx: CanvasRenderingContext2D, seed: number, n: number, area: { x: number; y: number; w: number; h: number }, o: { size: [number, number]; dark: number; signal?: number; light?: number[] }) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = area.x + r() * area.w, y = area.y + r() * area.h, s = lerp(o.size[0], o.size[1], r() * r()), a = r() * Math.PI;
    const pts = [0, 1, 2, 3].map((k) => { const ang = a + k * Math.PI / 2 + (r() - 0.5) * 0.6, rr = s * (0.6 + r() * 0.5); return [x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.7]; });
    const sh = K.shape(pts.map(([px, py]) => ({ x: px, y: py, torn: true, amp: Math.max(1, s * 0.08), core: 2 })), seed + i);
    const sig = r() < (o.signal ?? 0.12);
    K.piece(ctx, sh, { kind: sig ? 'signal' : 'ivory', lift: 0.4, texSeed: seed + i });
    if (!sig) night(ctx, sh, o.dark);
    if (o.light) rim(ctx, sh.pts, o.light, Math.max(1.2, s * 0.08), C().ivory, 0.4);
  }
}

// ----------------------------------------------------------------------- water
export function water(ctx: CanvasRenderingContext2D, horizon: number, seed: number) {
  const g = ctx.createLinearGradient(0, horizon, 0, H); g.addColorStop(0, mix(C().ink, C().ivory, 0.09)); g.addColorStop(0.18, mix(C().ink, C().ivory, 0.03)); g.addColorStop(1, mix(C().ink, '#000000', 0.35));
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.save(); ctx.globalAlpha = 0.35; ctx.drawImage(K.texture(W, Math.ceil(H - horizon), 'ink', seed), 0, horizon); ctx.restore();
  // fine, irregular ripple lines: dense and faint near the horizon, sparser and longer toward us
  const r = rng(seed);
  for (let y = horizon + 2; y < H; ) {
    const d = (y - horizon) / (H - horizon);
    for (let k = 0; k < 2 + Math.floor(r() * 3); k++) {
      const len = 40 + r() * (120 + d * 500), x = r() * W, a = (0.05 + r() * 0.07) * (1 - d * 0.6);
      ctx.save(); ctx.strokeStyle = rgba(C().ivory, a); ctx.lineWidth = 0.8 + d * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y + (r() - 0.5) * 2 * (1 + d * 4), x + len, y); ctx.stroke(); ctx.restore();
    }
    y += 2 + d * d * 34 * (0.6 + r() * 0.8);
  }
}
/** A column of light on the water under a light source: a soft glow with sparse broken glints. */
export function lightColumn(ctx: CanvasRenderingContext2D, cx: number, horizon: number, w: number, color: string, a: number, seed: number, len = 700) {
  const g = ctx.createLinearGradient(0, horizon, 0, horizon + len); g.addColorStop(0, rgba(color, a * 0.35)); g.addColorStop(1, rgba(color, 0));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - w * 0.3, horizon); ctx.lineTo(cx + w * 0.3, horizon); ctx.lineTo(cx + w * 0.9, horizon + len); ctx.lineTo(cx - w * 0.9, horizon + len); ctx.closePath(); ctx.filter = 'blur(10px)'; ctx.fill(); ctx.restore();
  const r = rng(seed);
  for (let y = horizon + 3; y < horizon + len; ) {
    const d = (y - horizon) / len, n = 1 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) {
      const hw = w * (0.08 + r() * 0.3) * (0.6 + d), x = cx + (r() - 0.5) * w * (0.5 + d * 1.2), h = 1 + d * 3.5;
      ctx.save(); ctx.globalAlpha = a * (1 - d) * (0.35 + r() * 0.65); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.ellipse(x, y, hw / 2, h / 2, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    y += 3 + d * 16 * (0.6 + r());
  }
}
/** Reflect an already drawn region (src y-range) into the water with ripple slicing and ink tint. */
export function reflect(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, horizon: number, o: { depth: number; alpha: number; tint: number; seed: number; amp?: number; x0?: number; w?: number }) {
  const r = rng(o.seed), x0 = o.x0 ?? 0, w = o.w ?? W;
  for (let y = 0; y < o.depth; y += 3) {
    const sy = horizon - y - 3, dy = horizon + y, d = y / o.depth, off = Math.sin(y * 0.09 + r() * 0.6) * (o.amp ?? 6) * (0.3 + d);
    ctx.save(); ctx.globalAlpha = o.alpha * (1 - d * 0.85); ctx.drawImage(src, x0, sy, w, 3, x0 + off, dy, w, 3); ctx.restore();
  }
}

// ======================================================================= SCIENCE CHAMBER
/** Brain plate geometry: a lateral (side) view, front to the left, in normalised box units. Clean-cut paper, no tears. */
export const CEREBRUM = [[0.02, 0.5], [0.035, 0.36], [0.1, 0.22], [0.21, 0.11], [0.35, 0.045], [0.5, 0.025], [0.63, 0.045], [0.75, 0.1], [0.85, 0.19], [0.93, 0.3], [0.98, 0.42], [0.995, 0.52], [0.97, 0.6], [0.9, 0.655], [0.8, 0.685], [0.72, 0.69], [0.66, 0.73], [0.54, 0.785], [0.42, 0.8], [0.31, 0.775], [0.24, 0.71], [0.215, 0.635], [0.18, 0.615], [0.11, 0.615], [0.05, 0.585]];
/** Temporal lobe: below the lateral fissure, its pole pointing forward and down. */
export const TEMPORAL = [[0.215, 0.635], [0.26, 0.585], [0.36, 0.54], [0.48, 0.505], [0.6, 0.47], [0.66, 0.5], [0.71, 0.58], [0.72, 0.69], [0.66, 0.73], [0.54, 0.785], [0.42, 0.8], [0.31, 0.775], [0.24, 0.71]];
/** Cerebellum tucked under the occipital lobe; brainstem descending between it and the temporal lobe. */
export const CEREBELLUM = [[0.64, 0.75], [0.74, 0.7], [0.86, 0.69], [0.945, 0.735], [0.94, 0.83], [0.85, 0.895], [0.73, 0.89], [0.65, 0.83]];
export const STEM = [[0.555, 0.75], [0.655, 0.745], [0.66, 0.86], [0.64, 1.05], [0.59, 1.05], [0.57, 0.87]];
/** Major landmarks only: the lateral fissure and the central sulcus. */
const LATERAL = [[0.2, 0.62], [0.3, 0.57], [0.42, 0.53], [0.54, 0.495], [0.62, 0.465], [0.66, 0.43]];
const CENTRAL = [[0.535, 0.03], [0.515, 0.12], [0.525, 0.2], [0.495, 0.29], [0.5, 0.37], [0.47, 0.44], [0.465, 0.49]];
/** Lobe areas used for quiet tonal steps and fold direction (clipped to the cerebrum). */
const LOBE = {
  frontal: [[-0.1, -0.1], [0.46, -0.1], [0.42, 0.5], [0.22, 0.64], [-0.1, 0.7]],
  central: [[0.46, -0.1], [0.64, -0.1], [0.55, 0.47], [0.42, 0.5]],
  parietal: [[0.64, -0.1], [0.84, -0.1], [0.8, 0.44], [0.62, 0.47], [0.55, 0.47]],
  occipital: [[0.84, -0.1], [1.2, -0.1], [1.2, 1.2], [0.72, 0.72], [0.72, 0.56], [0.8, 0.44]],
};
const TONE = { frontal: 0, central: 0.025, parietal: 0.045, occipital: 0.075, temporal: 0.06 };
/** Regions (normalised centre, radii). V1 = occipital pole: flat and neutral, never pulsed (C12). */
export const REGION = {
  visual: { c: [0.8, 0.615], r: [0.095, 0.05] },      // visual association areas: lower occipito-temporal (not the pole)
  amygdala: { c: [0.31, 0.665], r: [0.036, 0.026] },  // deep in the anterior temporal lobe, shown through the cutaway window
  prefrontal: { c: [0.18, 0.3], r: [0.12, 0.13] },    // dorsolateral prefrontal
  v1: { c: [0.97, 0.5], r: [0.055, 0.12] },           // occipital pole: excluded from every activity cue
};
/** The clean-cut window in the temporal lobe (S8 cutaway): a flap folds down to show the amygdala. */
const WINDOW = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [0.31 + Math.cos(a) * 0.068, 0.665 + Math.sin(a) * 0.052]; });
/** t / pulseAmt are optional (animatic): t animates the neutral light points, pulseAmt fades them; omitted = the approved stills. */
export type BrainState = { pulses: boolean; visual: number; amygdala: number; prefrontalDim: number; cutaway: number; t?: number; pulseAmt?: number; engaged?: number };
export function inV1(u: number, v: number) { const R = REGION.v1; return ((u - R.c[0]) / (R.r[0] * 1.6)) ** 2 + ((v - R.c[1]) / (R.r[1] * 1.4)) ** 2 < 1; }
/** Every raised region drawn, with its plate and its screen position (for the checks' visibility measurement). */
export const RAISED_LOG: { plate: string; region: string; x: number; y: number; rx: number; ry: number }[] = [];
const inPoly = (x: number, y: number, P: number[][]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
/** Gyri as embossed relief: bands of a field f(x, y) (they never cross), lit from the top left. */
const GYRI_CACHE = new Map<string, { c: HTMLCanvasElement; x0: number; y0: number }>();
function gyri(ctx: CanvasRenderingContext2D, P: number[][], clip: number[][][], sc: number, field: (x: number, y: number) => number, a = 1, key?: string) {
  const hit = key ? GYRI_CACHE.get(key) : undefined;
  if (hit) { ctx.save(); for (const q of clip) { trace(ctx, q); ctx.clip(); } ctx.filter = `blur(${0.6 * sc}px)`; ctx.drawImage(hit.c, hit.x0, hit.y0); ctx.restore(); return; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; const w = Math.ceil(x1 - x0) + 4, h = Math.ceil(y1 - y0) + 4;
  const H = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const b = Math.cos(field(x + x0, y + y0) * Math.PI * 2); H[y * w + x] = Math.max(0, Math.min(1, (b + 0.6) / 0.42)); }
  const c = layer(w, h), cx2 = c.getContext('2d')!, img = cx2.createImageData(w, h), d = img.data, [ir, ig, ib] = hexRgb(C().ink), [lr, lg, lb] = hexRgb(C().paperLight);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, sh = (H[i - w - 1] - H[i + w + 1]) * 2.2, groove = 1 - H[i], k = i * 4;
    if (sh > 0.02 && groove < 0.5) { d[k] = lr; d[k + 1] = lg; d[k + 2] = lb; d[k + 3] = Math.min(255, sh * 210 * a); }
    else { d[k] = ir; d[k + 1] = ig; d[k + 2] = ib; d[k + 3] = Math.min(255, (groove * 0.3 + Math.max(0, -sh) * 0.45) * 255 * a); }
  }
  cx2.putImageData(img, 0, 0);
  if (key) GYRI_CACHE.set(key, { c, x0, y0 });
  ctx.save(); for (const q of clip) { trace(ctx, q); ctx.clip(); } ctx.filter = `blur(${0.6 * sc}px)`; ctx.drawImage(c, x0, y0); ctx.restore();
}
/** A cut through the paper (a fissure): a dark groove with a lit lower lip. */
function fissure(ctx: CanvasRenderingContext2D, pts: number[][], w: number, clip: number[][]) {
  ctx.save(); trace(ctx, clip); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = rgba(C().ink, 0.62); ctx.lineWidth = w; trace2(ctx, pts);
  ctx.translate(0, w * 0.55); ctx.strokeStyle = rgba(C().paperLight, 0.7); ctx.lineWidth = w * 0.35; trace2(ctx, pts);
  ctx.restore();
}
/** Raised paper (more active): an organic shape lifted off the plate with a deeper shadow, yellow, clean edge. */
function raised(ctx: CanvasRenderingContext2D, plate: string, key: 'visual' | 'amygdala', u: number, bp: (p: number[]) => number[], box: { w: number; h: number }, sd: number, tilt = 0) {
  if (u <= 0) return;
  const R = REGION[key], [x, y] = bp(R.c), rx = R.r[0] * box.w, ry = R.r[1] * box.h;
  const m = ctx.getTransform(), sx = Math.hypot(m.a, m.b);
  RAISED_LOG.push({ plate, region: key, x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, rx: rx * sx, ry: ry * sx });
  const pts = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, k = 1 + 0.07 * Math.sin(i * 0.9 + sd) + 0.04 * Math.sin(i * 2.3); const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; return [x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt)]; });
  ctx.save(); ctx.translate(-5 * u, -8 * u);
  if (RAISE_BUMP.v) { ctx.translate(x, y); ctx.scale(1 + RAISE_BUMP.v * 0.06, 1 + RAISE_BUMP.v * 0.06); ctx.translate(-x, -y); }
  K.piece(ctx, shapeOf(pts, sd), { kind: 'signal', lift: 0.7 + 0.5 * u, texSeed: sd });
  ctx.save(); trace(ctx, pts); ctx.clip(); const g = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry); g.addColorStop(0, rgba(C().paperLight, 0.35)); g.addColorStop(1, rgba(C().ink, 0.12)); ctx.fillStyle = g; ctx.fillRect(x - rx * 1.2, y - ry * 1.2, rx * 2.4, ry * 2.4); ctx.restore();
  ink(ctx, 2, () => { ctx.globalAlpha = 0.45; trace(ctx, pts); ctx.stroke(); });
  ctx.restore();
}
export const RAISE_BUMP = { v: 0 };
/** The brain plate (lateral view): layered clean-cut paper with the three-state activity legend (neutral / more / less). */
export function brainPlate(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, st: BrainState, seed = 31, plate = 'brain plate') {
  RAISE_BUMP.v = st.engaged ?? 0;
  const bp = ([u, v]: number[]) => [box.x + u * box.w, box.y + v * box.h], sc = box.w / 860;
  const cer = smooth(CEREBRUM, box, 10), cb = smooth(CEREBELLUM, box, 8), stem = smooth(STEM, box, 6), tPoly = smooth(TEMPORAL, box, 8), cut = st.cutaway;
  const L = Object.fromEntries(Object.entries(LOBE).map(([k, p]) => [k, p.map(bp)])) as Record<keyof typeof LOBE, number[][]>;
  const board = (pts: number[][], tone: number, dx = 7, dy = 9) => { ctx.save(); ctx.translate(dx * sc, dy * sc); trace(ctx, pts); ctx.fillStyle = mix(C().ivory, C().ink, tone); ctx.fill(); ctx.restore(); };
  // brainstem, then cerebellum (behind the cerebrum)
  board(stem, 0.55); K.piece(ctx, shapeOf(stem, seed), { kind: 'shade', lift: 0.8, texSeed: seed });
  ctx.save(); trace(ctx, stem); ctx.clip(); ctx.strokeStyle = rgba(C().ink, 0.22); ctx.lineWidth = 2 * sc; for (const v of [0.8, 0.86, 0.92]) trace2(ctx, smooth([[0.57, v], [0.61, v + 0.012], [0.66, v]], box, 4, false)); ctx.restore();
  board(cb, 0.5); K.piece(ctx, shapeOf(cb, seed + 1), { kind: 'shade', lift: 0.8, texSeed: seed + 1 });
  ctx.save(); trace(ctx, cb); ctx.clip();                                   // folia: fine parallel folds
  for (let k = 0; k < 13; k++) { const t = k / 12, pts = smooth([[0.62, 0.72 + t * 0.2], [0.74, 0.69 + t * 0.22], [0.88, 0.69 + t * 0.2], [0.97, 0.74 + t * 0.12]], box, 6, false);
    ctx.strokeStyle = rgba(C().ink, 0.28); ctx.lineWidth = 2.2 * sc; trace2(ctx, pts); ctx.save(); ctx.translate(0, 2 * sc); ctx.strokeStyle = rgba(C().paperLight, 0.5); ctx.lineWidth = 1.2 * sc; trace2(ctx, pts); ctx.restore(); }
  ctx.restore();
  // cerebrum: board edge, base sheet, lobe tones, soft underside shading
  board(cer, 0.48); K.piece(ctx, shapeOf(cer, seed + 2), { kind: 'ivory', lift: 0.9, texSeed: seed + 2 });
  ctx.save(); trace(ctx, cer); ctx.clip();
  ctx.filter = `blur(${28 * sc}px)`; for (const k of ['central', 'parietal', 'occipital'] as const) { trace(ctx, L[k]); ctx.fillStyle = rgba(C().ink, TONE[k]); ctx.fill(); } ctx.filter = 'none';
  const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h * 0.8); g.addColorStop(0, rgba(C().paperLight, 0.18)); g.addColorStop(0.55, rgba(C().ink, 0)); g.addColorStop(1, rgba(C().ink, 0.16)); ctx.fillStyle = g; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.restore();
  // folds that follow the anatomy: frontal and temporal folds run front to back; beside the central sulcus they run
  // parallel to it; parietal and occipital folds wind. A generic texture, not a map of named gyri.
  const n = fbm(noise2(seed + 5)), wn = noise2(seed + 6), S = 230 * sc, P = 62 * sc;
  const warp = (x: number, y: number) => wn(x / S, y / S) - 0.5;
  const [A, B] = [bp(CENTRAL[0]), bp(CENTRAL[CENTRAL.length - 1])], cl = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (B[1] - A[1]) / cl, ny = -(B[0] - A[0]) / cl;
  const notT = (pts: number[][]) => [pts];
  const maze = (x: number, y: number) => n(x / S, y / S) * 8.8;
  const fFront = (x: number, y: number) => y / P + x / (P * 7) + (n(x / S + 5, y / S) - 0.5) * 2.6 + warp(x, y) * 1.6;
  const fCentral = (x: number, y: number) => ((x - A[0]) * nx + (y - A[1]) * ny) / (P * 0.95) + warp(x, y) * 0.7;
  const anchor = (u: number, v: number, r: number) => { const [ax, ay] = bp([u, v]); return (x: number, y: number) => Math.exp(-(((x - ax) ** 2 + (y - ay) ** 2) / (r * box.w) ** 2)); };
  const wF = anchor(0.17, 0.3, 0.22), wP = anchor(0.7, 0.25, 0.2), wO = anchor(0.9, 0.45, 0.16);
  const wC = (x: number, y: number) => { const d = (x - A[0]) * nx + (y - A[1]) * ny; return Math.exp(-((d / (0.075 * box.w)) ** 2)) * 1.4; };
  const cosT = (f: number) => Math.cos(f * Math.PI * 2);   // blend the fold heights (not the fields), so regions cross-fade without compressing
  const gk = `${seed}|${box.x}|${box.y}|${box.w}|${box.h}`;
  gyri(ctx, cer, [cer], sc, (x, y) => { const a1 = wF(x, y) + 1e-4, a2 = wC(x, y), a3 = wP(x, y) + wO(x, y); const bb = (a1 * cosT(fFront(x, y)) + a2 * cosT(fCentral(x, y)) + a3 * cosT(maze(x, y))) / (a1 + a2 + a3); return Math.acos(Math.max(-1, Math.min(1, bb))) / (Math.PI * 2); }, 1, gk + '|cer');
  void notT;
  fissure(ctx, smooth(CENTRAL, box, 8, false), 7 * sc, cer);
  // less active: the prefrontal area goes dark, drops flat, graphite hatch
  if (st.prefrontalDim > 0) {
    const R = REGION.prefrontal, [x, y] = bp(R.c), rx = R.r[0] * box.w, ry = R.r[1] * box.h;
    ctx.save(); trace(ctx, cer); ctx.clip(); ctx.globalAlpha = st.prefrontalDim;
    ctx.fillStyle = rgba(C().ink, 0.42); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = rgba(C().ink, 0.4); ctx.lineWidth = 1.6 * sc; ctx.beginPath(); for (let d = -rx * 2; d < rx * 2; d += 11 * sc) { ctx.moveTo(x + d - ry, y + ry); ctx.lineTo(x + d + ry, y - ry); } ctx.stroke(); ctx.restore();
  }
  // neutral activity: a small fixed set of soft light points; never on V1 or a dimmed area
  const win = WINDOW.map(bp);
  const lights = (Pg: number[][], sd: number, k0: number, skip?: (x: number, y: number) => boolean) => {
    if (!st.pulses || RENDER.noPulses) return; const r = rng(sd); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of Pg) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let k = 0, tries = 0; k < k0 && tries < 400; tries++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), u = (x - box.x) / box.w, v = (y - box.y) / box.h;
      if (!inPoly(x, y, Pg) || (skip && skip(x, y)) || inV1(u, v)) continue;
      if (st.prefrontalDim > 0.5 && ((u - REGION.prefrontal.c[0]) / 0.14) ** 2 + ((v - REGION.prefrontal.c[1]) / 0.15) ** 2 < 1) continue;
      const a0 = 0.6 + r() * 0.4, ph = ((x * 12.9898 + y * 78.233) % 6.283 + 6.283) % 6.283;   // phase from position: the random sequence is untouched
      if (st.t == null) pulse(ctx, x, y, 3.4 * sc, a0);
      else { const amt = st.pulseAmt ?? 1, dx = Math.cos(ph) * 14 * sc * Math.sin(st.t * 0.9 + ph), dy = Math.sin(ph) * 10 * sc * Math.sin(st.t * 0.9 + ph); const nx2 = x + dx, ny2 = y + dy;
        if (amt > 0 && !inV1((nx2 - box.x) / box.w, (ny2 - box.y) / box.h)) pulse(ctx, nx2, ny2, 3.4 * sc, a0 * amt * (0.55 + 0.45 * Math.sin(st.t * 2.4 + ph * 3))); }
      k++; }
  };
  lights(cer, seed + 9, 14, (x, y) => inPoly(x, y, tPoly));
  // temporal lobe: its own raised paper piece below the lateral fissure, folds running front to back
  board(tPoly, 0.5, 5, 7); K.piece(ctx, shapeOf(tPoly, seed + 3), { kind: 'ivory', lift: 0.7, texSeed: seed + 3 });
  ctx.save(); trace(ctx, tPoly); ctx.clip(); ctx.fillStyle = rgba(C().ink, TONE.temporal); ctx.fill(); ctx.restore();
  gyri(ctx, tPoly, [tPoly], sc, (x, y) => y / (P * 0.95) - x / (P * 6) + (n(x / S + 9, y / S) - 0.5) * 2.2 + warp(x, y) * 1.3, 1, gk + '|tmp');
  lights(tPoly, seed + 19, 4, (x, y) => cut > 0 && inPoly(x, y, win));
  ink(ctx, 2.2 * sc, () => { ctx.globalAlpha = 0.5; trace(ctx, tPoly); ctx.stroke(); });
  fissure(ctx, smooth(LATERAL, box, 6, false), 7 * sc, cer);
  // the cutaway: a clean-cut window in the temporal lobe, its flap folded down, the amygdala raised inside
  if (cut > 0) {
    ctx.save(); trace(ctx, win); ctx.fillStyle = mix(C().ivory, C().ink, 0.6); ctx.fill(); ctx.clip();
    ctx.shadowColor = rgba('#000000', 0.65); ctx.shadowBlur = 18 * sc; ctx.strokeStyle = rgba('#000000', 0.55); ctx.lineWidth = 12 * sc; trace(ctx, win); ctx.stroke(); ctx.restore();
    raised(ctx, plate, 'amygdala', st.amygdala, bp, box, seed + 41, -0.3);
    // the flap: the same cut shape, hinged along the window's lower edge and folded down toward us
    let hy = -Infinity; for (const [, y] of win) hy = Math.max(hy, y);
    const flap = win.map(([x, y]) => [x + (x - win[0][0]) * 0.04, hy + (hy - y) * 0.42 * cut + 4 * sc]);
    board(flap, 0.5, 4, 6); K.piece(ctx, shapeOf(flap, seed + 50), { kind: 'ivory', lift: 0.6, texSeed: seed + 3 });
    ctx.save(); trace(ctx, flap); ctx.fillStyle = rgba(C().ink, 0.16); ctx.fill(); ctx.restore();
    ink(ctx, 2 * sc, () => { ctx.globalAlpha = 0.55; trace(ctx, win); ctx.stroke(); trace(ctx, flap); ctx.stroke(); });
  }
  // more active: the visual association areas (the amygdala is raised inside the cutaway above)
  raised(ctx, plate, 'visual', st.visual, bp, box, seed + 40, 0.1);
  ink(ctx, 3 * sc, () => { ctx.globalAlpha = 0.75; trace(ctx, cer); ctx.stroke(); });
  return { bp };
}
/** Neutral activity: a soft point of light on the paper (no ring, no colour). */
export function pulse(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  glow(ctx, x, y, r * 6, C().paperLight, 0.3 * a);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C().paperLight; ctx.shadowColor = C().paperLight; ctx.shadowBlur = r * 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}
export function ink(ctx: CanvasRenderingContext2D, w: number, fn: () => void, color = C().ink, dash: number[] = []) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(dash); fn(); ctx.restore(); }
export function trace2(ctx: CanvasRenderingContext2D, pts: number[][]) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
/** The science chamber: ink black, a soft lift where the plates hang (no texture, no tears). */
export function chamber(ctx: CanvasRenderingContext2D, spot: { x: number; y: number; r: number }) {
  ctx.fillStyle = mix(C().ink, '#000000', 0.25); ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r); g.addColorStop(0, rgba(C().ivory, 0.09)); g.addColorStop(1, rgba(C().ivory, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ======================================================================= TEXT STYLES (rev 5)
/** Clean ivory label chip with ink text (science chamber), 36 px. Returns its box. */
export function labelChip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: { px?: number; kind?: 'ivory' | 'signal'; align?: 'left' | 'right' } = {}) {
  const px = o.px ?? SIZE.label, f = SG(px, 500), tw = textW(ctx, s, f, 1.5), padX = 16, h = Math.round(px * 1.6), x0 = o.align === 'right' ? x - tw - padX * 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed: 77 }), { kind: o.kind ?? 'ivory', lift: 0.35 });
  text(ctx, s, x0 + padX, y + h / 2 + px * 0.36, { font: f, px, color: C().ink, tracking: 1.5, id: `label ${s}` });
  return { x: x0, y, w: tw + padX * 2, h };
}
export function disclaimer(ctx: CanvasRenderingContext2D, s: string, y = 232) {
  text(ctx, s, M, y, { font: SG(SIZE.disclaimer, 500), px: SIZE.disclaimer, color: C().ivory, alpha: 0.85, tracking: 1, id: `disclaimer ${s}` });
}
export function sourceId(ctx: CanvasRenderingContext2D, s: string, dark = true) {
  text(ctx, s, M, 1392, { font: INTER(SIZE.source, 600), px: SIZE.source, color: dark ? C().ivory : C().ink, alpha: dark ? 0.85 : 0.8, id: `source ${s}` });
}
/** OFFPAGE subtitles, unchanged typography and position (Inter 600 44 px, centred at x 496, baseline 1480);
 *  translucent ink plate fitted to the text: 55 % over dark, 70 % where light or yellow sits behind (rev 5). */
export function subtitle(ctx: CanvasRenderingContext2D, s: string, hl: string[] = []) {
  const px = SIZE.subtitle, f = INTER(px, 600), tw = textW(ctx, s, f), padX = 22, h = px * 1.5, cx = Math.round((M + SAFE.rail) / 2), y = SAFE.bottom - Math.round(px * 0.42), x0 = cx - tw / 2;
  const plate = { x: x0 - padX, y: y - px * 1.08, w: tw + padX * 2, h };
  // measure what is behind the plate
  const m = ctx.getTransform(), dx0 = m.a * plate.x + m.e, dy0 = m.d * plate.y + m.f;
  const d = ctx.getImageData(Math.round(dx0), Math.round(dy0), Math.max(1, Math.round(plate.w * m.a)), Math.max(1, Math.round(plate.h * m.d))).data; let light = 0;
  for (let i = 0; i < d.length; i += 16) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; if (l > 0.35) light++; }
  const opacity = light > (d.length / 16) * 0.02 ? 0.7 : 0.55;
  const sh = K.rect(plate.x, plate.y, plate.w, plate.h, { left: true, right: true, amp: 4, seed: 300 });
  ctx.save(); ctx.shadowColor = rgba(C().ink, 0.5); ctx.shadowBlur = 10; K.trace(ctx, sh.pts); ctx.fillStyle = rgba(C().ink, opacity); ctx.fill(); ctx.restore();
  let x = x0;
  const marks = hl.map((p) => { const k = s.toLowerCase().indexOf(p.toLowerCase()); let e2 = k + p.length; while (k >= 0 && /[.,?!:;]/.test(s[e2] ?? '')) e2++; return [k, e2]; }).filter(([k]) => k >= 0);
  for (const [a, b] of marks) { const px0 = x0 + textW(ctx, s.slice(0, a), f), pw = textW(ctx, s.slice(a, b), f); K.highlight(ctx, px0 - 5, y - px * 0.86, pw + 10, px * 1.06, 400); }
  for (let j = 0; j < s.length;) {
    const m = marks.find(([a]) => a === j), stop = m ? m[1] : Math.min(...marks.map(([a]) => a).filter((a) => a > j), s.length), run = s.slice(j, stop);
    text(ctx, run, x, y, { font: f, px, color: m ? C().ink : C().ivory, id: `subtitle "${run}"` }); x += textW(ctx, run, f); j = stop;
  }
  return { opacity };
}
export { clamp, withLayer };
