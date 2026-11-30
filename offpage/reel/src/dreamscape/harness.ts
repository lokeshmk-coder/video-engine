/**
 * Browser entry for the style-frame harness (scripts/styleframes.mjs). Renders one frame and returns the
 * PNG plus machine checks: safe zone, text size, WCAG contrast of every label against what is behind it
 * (measured on a second pass drawn without glyphs), and the log of raised brain regions (C12).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { BOXES, RENDER, SAFE, W, H, hexRgb } from './kit';
import { RAISED_LOG } from './elements';
import { FRAMES } from './styleframes';

const FACES = ['500 40px "Space Grotesk"', '700 40px "Space Grotesk"', '800 40px "Barlow Condensed"', '600 40px "Inter"', '400 40px "Inter"'];
const lum = (r: number, g: number, b: number) => { const f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };

(window as any).frameIds = () => FRAMES.map((f) => ({ id: f.id, shot: f.shot, time: f.time }));
(window as any).renderFrame = async (id: string, qa: { noPulses?: boolean } = {}) => {
  RENDER.noPulses = !!qa.noPulses;
  await Promise.all(FACES.map((f) => document.fonts.load(f)));
  const fr = FRAMES.find((f) => f.id === id)!;
  const draw = (noText: boolean) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true })!; BOXES.length = 0; RAISED_LOG.length = 0; RENDER.noText = noText; fr.draw(x); RENDER.noText = false; return { c, x, boxes: [...BOXES], raised: [...RAISED_LOG] }; };
  const full = draw(false), bare = draw(true);
  const img = bare.x.getImageData(0, 0, W, H).data;
  const checks = full.boxes.map((b) => {
    const safe = b.x >= SAFE.left && b.x + b.w <= SAFE.right && b.y >= SAFE.top && b.y + b.h <= SAFE.bottom && !(b.y + b.h > SAFE.railY && b.x + b.w > SAFE.rail);
    let contrast: number | null = null;
    if (!/^title/.test(b.id)) {
      const [fr2, fg, fb] = hexRgb(b.fg), cs: number[] = [];
      for (let y = Math.max(0, Math.round(b.y)); y < Math.min(H, b.y + b.h); y += 2) for (let x = Math.max(0, Math.round(b.x)); x < Math.min(W, b.x + b.w); x += 2) {
        const i = (y * W + x) * 4, br = img[i], bg = img[i + 1], bb = img[i + 2];
        const L1 = lum(br * (1 - b.alpha) + fr2 * b.alpha, bg * (1 - b.alpha) + fg * b.alpha, bb * (1 - b.alpha) + fb * b.alpha), L2 = lum(br, bg, bb);
        cs.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
      }
      cs.sort((a, b2) => a - b2); contrast = cs.length ? +cs[Math.floor(cs.length * 0.05)].toFixed(2) : null;   // 5th percentile: the worst 5 % of the background
    }
    return { id: b.id, px: b.px, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h), safe, minSize: b.px >= 28, contrast };
  });
  // raised regions: one entry per plate and region, with how many signal-yellow pixels are actually visible there
  const fin = full.x.getImageData(0, 0, W, H).data, seen = new Set<string>(), raised: any[] = [];
  for (const e of full.raised as any[]) {
    const key = `${e.plate}|${e.region}`; if (seen.has(key)) continue; seen.add(key);
    let n = 0, yel = 0; const rx = e.rx * 1.5, ry = e.ry * 1.5;
    for (let y = Math.max(0, Math.floor(e.y - ry)); y <= Math.min(H - 1, e.y + ry); y++) for (let x = Math.max(0, Math.floor(e.x - rx)); x <= Math.min(W - 1, e.x + rx); x++) {
      if (((x - e.x) / rx) ** 2 + ((y - e.y) / ry) ** 2 > 1) continue; n++; const i = (y * W + x) * 4, R = fin[i], G = fin[i + 1], B = fin[i + 2]; if (R > 150 && G > 125 && B < 110 && R - B > 60) yel++; }
    raised.push({ plate: e.plate, region: e.region, drawn: true, visibleYellowPx: yel, sampledPx: n, visible: yel >= 40 });
  }
  return { png: full.c.toDataURL('image/png'), checks, raised };
};
