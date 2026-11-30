/**
 * Browser entry for the animatic renderer (scripts/animatic.mjs): renders frame i at a device scale, and
 * runs per-frame QA (safe zone, size, WCAG contrast of every fully visible label, V1 check on brain frames).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { BOXES, RENDER, SAFE, W, H, hexRgb } from './kit';   // first: loads and initialises the paper kit
import * as BUMPER_CONFIG from '../../../brand/bumpers.mjs';
import '../../../paper/js/bumpers.js';
import { RAISED_LOG } from './elements';
import { renderFrame, FPS, FRAMES, STATE, V1_LOG, subtitlesList, TIMELINE, type Assets } from './film';

(window as any).OFFPAGE_BUMPER_CONFIG = BUMPER_CONFIG;
const FACES = ['500 40px "Space Grotesk"', '700 40px "Space Grotesk"', '800 40px "Barlow Condensed"', '600 40px "Inter"', '400 40px "Inter"'];
let A: Assets | null = null, CANVAS: HTMLCanvasElement | null = null, SCALE = 0.5;
const img = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image ' + src)); i.src = src; });
const lum = (r: number, g: number, b: number) => { const f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };

(window as any).filmInit = async (o: { wordmark: string; wordmarkReverse: string; scale: number }) => {
  await Promise.all(FACES.map((f) => document.fonts.load(f, 'AZaz09.:')));
  const [wordmark, wordmarkReverse] = await Promise.all([img(o.wordmark), img(o.wordmarkReverse)]);
  A = { wordmark, wordmarkReverse, portraits: {} }; SCALE = o.scale;
  CANVAS = document.createElement('canvas'); CANVAS.width = Math.round(W * SCALE); CANVAS.height = Math.round(H * SCALE);
  const ctx = CANVAS.getContext('2d', { willReadFrequently: true })!; ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  const subs = subtitlesList(ctx).map((s) => ({ text: s.text, start: +s.start.toFixed(3), end: +s.end.toFixed(3), hl: s.hl }));
  return { frames: FRAMES, fps: FPS, width: CANVAS.width, height: CANVAS.height, subs, timeline: TIMELINE.map((s) => ({ a: s.a, b: s.b, what: s.scene ?? `${s.tr!.kind}: ${s.tr!.A} -> ${s.tr!.B}` })) };
};
function draw(i: number) {
  const ctx = CANVAS!.getContext('2d', { willReadFrequently: true })!; ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  BOXES.length = 0; RAISED_LOG.length = 0; renderFrame(ctx, i / FPS, A!); return ctx;
}
(window as any).filmFrame = (i: number, q = 0.93) => { draw(i); return CANVAS!.toDataURL('image/jpeg', q); };
/** QA for one frame: labels (fully visible only) against what is behind them, and the V1 region on brain frames. */
(window as any).filmQA = (i: number) => {
  const ctx = draw(i), boxes = [...BOXES], seg = STATE.segment, settled = STATE.settled, v1 = V1_LOG.map((p) => p.map((q) => [...q]));
  const raised = [...new Set(RAISED_LOG.map((r: any) => r.region))];
  const full = ctx.getImageData(0, 0, CANVAS!.width, CANVAS!.height).data.slice();
  RENDER.noText = true; const bctx = draw(i); RENDER.noText = false; const bare = bctx.getImageData(0, 0, CANVAS!.width, CANVAS!.height).data.slice();
  const cw = CANVAS!.width, chh = CANVAS!.height;
  const labels = boxes.filter((b) => (b.fade ?? 1) >= 0.98).map((b) => {   // fully faded in (intrinsic opacity, e.g. 85 % identifiers, is kept in the contrast maths)
    const safe = b.x >= SAFE.left && b.x + b.w <= SAFE.right && b.y >= SAFE.top && b.y + b.h <= SAFE.bottom && !(b.y + b.h > SAFE.railY && b.x + b.w > SAFE.rail);
    const [fr, fg, fb] = hexRgb(b.fg), cs: number[] = [];
    for (let y = Math.max(0, Math.round(b.y * SCALE)); y < Math.min(chh, (b.y + b.h) * SCALE); y++) for (let x = Math.max(0, Math.round(b.x * SCALE)); x < Math.min(cw, (b.x + b.w) * SCALE); x++) {
      const k = (y * cw + x) * 4, br = bare[k], bg = bare[k + 1], bb = bare[k + 2];
      const L1 = lum(br * (1 - b.alpha) + fr * b.alpha, bg * (1 - b.alpha) + fg * b.alpha, bb * (1 - b.alpha) + fb * b.alpha), L2 = lum(br, bg, bb);
      cs.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
    }
    cs.sort((a, c) => a - c);
    return { id: b.id, px: b.px, safe, minSize: b.px >= 28, contrast: cs.length ? +cs[Math.floor(cs.length * 0.05)].toFixed(2) : null };
  });
  let v1Check: any = null;
  if (v1.length) {
    RENDER.noPulses = true; const nctx = draw(i); RENDER.noPulses = false; const np = nctx.getImageData(0, 0, cw, chh).data;
    let n = 0, changed = 0, yellow = 0;
    for (const poly of v1) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const inside = (x: number, y: number) => { let c = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) if ((poly[a][1] > y) !== (poly[b][1] > y) && x < ((poly[b][0] - poly[a][0]) * (y - poly[a][1])) / (poly[b][1] - poly[a][1]) + poly[a][0]) c = !c; return c; };
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(chh - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(cw - 1, x1); x++) {
        if (!inside(x, y)) continue; n++; const k = (y * cw + x) * 4;
        if (Math.abs(full[k] - np[k]) > 8 || Math.abs(full[k + 1] - np[k + 1]) > 8 || Math.abs(full[k + 2] - np[k + 2]) > 8) changed++;
        if (full[k] > 150 && full[k + 1] > 125 && full[k + 2] < 110 && full[k] - full[k + 2] > 60) yellow++;
      }
    }
    v1Check = { pixels: n, changedByLightPoints: changed, yellow };
  }
  return { frame: i, t: +(i / FPS).toFixed(3), segment: seg, settled, labels, raised, v1: v1Check };
};
