/**
 * OFFPAGE DISCOVER 002 v2 ("Dreamscape"): shared drawing kit.
 * Loads the OFFPAGE paper kit and brand tokens without Remotion, so the same drawing code runs in the
 * style-frame harness (scripts/styleframes.mjs) and, later, in the Remotion composition.
 * Everything is seeded and pure: the same call draws the same pixels.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as BRAND from '../../../brand/brand.mjs';
import '../../../paper/js/paperkit.js';

export const K: any = (window as any).PAPER;
K.init(BRAND);
export { BRAND };

export const W = 1080, H = 1920;
export const C = () => K.C as { ivory: string; ink: string; signal: string; shade1: string; shade2: string; shade3: string; paperLight: string };
export const SAFE = { top: 130, bottom: 1498, left: 40, right: 1040, rail: 936, railY: 900 };
export const M = 56;                                   // left text margin (as the OFFPAGE explainers)

// ---------- type (storyboard revision 5, "Type sizes on screen") ----------
export const SG = (px: number, w = 500) => `${w} ${px}px "Space Grotesk"`;
export const BARLOW = (px: number) => `800 ${px}px "Barlow Condensed"`;
export const INTER = (px: number, w = 600) => `${w} ${px}px "Inter"`;
export const SIZE = { title: 150, coverTitle: 120, subtitle: 44, keyTag: 38, label: 36, claimTag: 34, source: 32, mark: 32, disclaimer: 32 };

// ---------- colour ----------
export const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgba = (h: string, a: number) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
export const mix = (a: string, b: string, t: number) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rng = (seed: number) => K.rng(seed) as () => number;

// ---------- canvases ----------
export function layer(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** Draw fn into an offscreen layer, then composite it with blur / alpha (depth of field, haze). */
export function withLayer(ctx: CanvasRenderingContext2D, fn: (x: CanvasRenderingContext2D) => void, o: { blur?: number; alpha?: number; op?: GlobalCompositeOperation } = {}) {
  const c = layer(), x = c.getContext('2d')!; fn(x);
  ctx.save(); if (o.blur) ctx.filter = `blur(${o.blur}px)`; if (o.alpha != null) ctx.globalAlpha = o.alpha; if (o.op) ctx.globalCompositeOperation = o.op;
  ctx.drawImage(c, 0, 0); ctx.restore();
}
export function trace(ctx: CanvasRenderingContext2D, pts: number[][]) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
/** Smooth closed outline through normalised points (Catmull-Rom), mapped into a box. */
export function smooth(pts: number[][], box: { x: number; y: number; w: number; h: number }, steps = 8, closed = true) {
  const P = pts.map(([u, v]) => [box.x + u * box.w, box.y + v * box.h]), out: number[][] = [], n = P.length;
  const at = (i: number) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  if (!closed) out.push(P[n - 1]);
  return out;
}
export const shapeOf = (pts: number[][], seed = 1, torn = false, amp = 4) => K.shape(pts.map(([x, y]) => ({ x, y, torn, amp, core: torn ? 5 : 0 })), seed);
export function tornCircle(cx: number, cy: number, r: number, seed: number, sides = 22, amp = 3, rx = 1, ry = 1) {
  return K.shape(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2, k = 0.94 + 0.06 * Math.sin(seed + i * 1.7); return { x: cx + Math.cos(a) * r * rx * k, y: cy + Math.sin(a) * r * ry * k, torn: true, amp, core: 4 }; }), seed);
}

// ---------- light ----------
/** Darken a paper piece for night and distance: fill its outline with ink at `a`. */
export function night(ctx: CanvasRenderingContext2D, sh: any, a: number) { ctx.save(); K.trace(ctx, sh.pts); ctx.fillStyle = rgba(C().ink, a); ctx.fill(); ctx.restore(); }
/** Rim light: a lit sliver along the edge facing the light (dir = unit vector toward the light). */
export function rim(ctx: CanvasRenderingContext2D, pts: number[][], dir: number[], w: number, color: string, a: number, soft = 0.6) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const pad = Math.ceil(w * 2 + 4), lw = Math.ceil(x1 - x0 + pad * 2), lh = Math.ceil(y1 - y0 + pad * 2); if (lw < 2 || lh < 2 || lw > 6000 || lh > 6000) return;
  const c = layer(lw, lh), x = c.getContext('2d')!, P = pts.map(([px, py]) => [px - x0 + pad, py - y0 + pad]);
  x.fillStyle = rgba(color, 1); trace(x, P); x.fill();
  x.globalCompositeOperation = 'destination-out'; x.save(); x.translate(-dir[0] * w, -dir[1] * w); trace(x, P); x.fill(); x.restore();
  x.globalCompositeOperation = 'destination-in'; trace(x, P); x.fill();          // keep the sliver inside the outline
  ctx.save(); ctx.globalAlpha = a; if (soft) ctx.filter = `blur(${Math.max(0.5, w * soft * 0.35)}px)`; ctx.drawImage(c, x0 - pad, y0 - pad); ctx.restore();
}
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

// ---------- finishing ----------
let grainCanvas: HTMLCanvasElement | null = null;
export function finish(ctx: CanvasRenderingContext2D, o: { vignette?: number; grain?: number } = {}) {
  const v = o.vignette ?? 0.55;
  if (v > 0) { const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.75); g.addColorStop(0, rgba(C().ink, 0)); g.addColorStop(1, rgba(C().ink, v)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (!grainCanvas) {
    grainCanvas = layer(512, 512); const x = grainCanvas.getContext('2d')!, d = x.createImageData(512, 512), r = rng(9091);
    for (let i = 0; i < d.data.length; i += 4) { const v2 = Math.floor(r() * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v2; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
  }
  ctx.save(); ctx.globalAlpha = o.grain ?? 0.06; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat')!; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// ---------- text ----------
export function textW(ctx: CanvasRenderingContext2D, s: string, font: string, tracking = 0) { ctx.save(); ctx.font = font; (ctx as any).letterSpacing = `${tracking}px`; const w = ctx.measureText(s).width; ctx.restore(); return w; }
export type TextBox = { id: string; x: number; y: number; w: number; h: number; px: number; fg: string; alpha: number; fade?: number };
export const BOXES: TextBox[] = [];
/** noText: draw everything except the glyphs of text() (used to measure what is behind each label). */
export const RENDER = { noText: false, noPulses: false, alphaMul: 1 };   // noPulses: QA only (V1 diff check); alphaMul: fade factor recorded with text boxes
export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: { font: string; px: number; color: string; alpha?: number; tracking?: number; align?: CanvasTextAlign; id?: string; shadow?: number }) {
  const w = textW(ctx, s, o.font, o.tracking ?? 0), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  ctx.save(); ctx.font = o.font; const tm = ctx.measureText(s); ctx.restore();
  BOXES.push({ id: o.id ?? s, x: x0, y: y - tm.actualBoundingBoxAscent, w, h: tm.actualBoundingBoxAscent + tm.actualBoundingBoxDescent, px: o.px, fg: o.color, alpha: (o.alpha ?? 1) * RENDER.alphaMul, fade: RENDER.alphaMul });
  ctx.save(); ctx.font = o.font; (ctx as any).letterSpacing = `${o.tracking ?? 0}px`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (o.shadow) { ctx.shadowColor = rgba(C().ink, 0.75); ctx.shadowBlur = o.shadow; ctx.shadowOffsetY = o.shadow * 0.3; }
  ctx.globalAlpha = o.alpha ?? 1; ctx.fillStyle = o.color; if (!RENDER.noText) ctx.fillText(s, x0, y); ctx.restore();
  return w;
}
