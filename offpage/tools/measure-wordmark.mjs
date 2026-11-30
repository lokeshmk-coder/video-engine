/* Measure the reference wordmark: per-letter ink runs along scanlines (units: 10 per source px, origin = letter box top-left). Read-only. */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, chromium } from './lib/common.mjs';
const SRC = join(ROOT, 'brand/reference/16-logo-horizontal.png'), K = 8;
const browser = await chromium.launch(); const page = await browser.newPage();
await page.setContent(`<img id="i" src="data:image/png;base64,${fs.readFileSync(SRC).toString('base64')}">`);
await page.waitForFunction(() => document.getElementById('i').complete);
const out = await page.evaluate((K) => {
  const img = document.getElementById('i'), W = img.naturalWidth * K, H = img.naturalHeight * K;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
  const ink = (xx, yy) => { const p = (yy * W + xx) * 4, r = d[p], g = d[p + 1], b = d[p + 2]; return (0.299 * r + 0.587 * g + 0.114 * b) < 128 && (r - b) < 60; };
  const yel = (xx, yy) => { const p = (yy * W + xx) * 4; return d[p] - d[p + 2] > 95; };
  // band
  let rows = []; for (let yy = 0; yy < H; yy++) { let n = 0; for (let xx = 0; xx < W; xx += 2) if (ink(xx, yy)) n++; rows.push(n > W * 0.01); }
  let best = [0, 0], s = -1; for (let yy = 0; yy <= H; yy++) { if (yy < H && rows[yy]) { if (s < 0) s = yy; } else if (s >= 0) { if (yy - s > best[1] - best[0]) best = [s, yy]; s = -1; } }
  const [y0, y1] = best;
  // letters by column gaps
  const cols = []; for (let xx = 0; xx < W; xx++) { let n = 0; for (let yy = y0; yy < y1; yy++) if (ink(xx, yy)) n++; cols.push(n > 2); }
  const letters = []; s = -1; for (let xx = 0; xx <= W; xx++) { if (xx < W && cols[xx]) { if (s < 0) s = xx; } else if (s >= 0) { if (xx - s > K * 4) letters.push([s, xx]); s = -1; } }
  const u = (v) => +(v * 10 / K).toFixed(0);
  const res = { capH: u(y1 - y0), originPx: [letters[0][0] / K, y0 / K], letters: [] };
  for (const [a, b] of letters) {
    // tight vertical box
    let ty = y1, by = y0; for (let yy = y0; yy < y1; yy++) for (let xx = a; xx < b; xx++) if (ink(xx, yy)) { ty = Math.min(ty, yy); by = Math.max(by, yy); }
    const L = { x: u(a - letters[0][0]), w: u(b - a), top: u(ty - y0), h: u(by - ty + 1), rows: [], cols: [] };
    for (let f = 0.02; f < 1; f += 0.04) { const yy = Math.round(y0 + (y1 - y0) * f), runs = []; let st = -1; for (let xx = a - 2; xx <= b + 2; xx++) { const v = xx >= a && xx < b && ink(xx, yy); if (v && st < 0) st = xx; if (!v && st >= 0) { runs.push(`${u(st - a)}-${u(xx - a)}`); st = -1; } } L.rows.push(`y${u(yy - y0)}: ${runs.join(' ')}`); }
    for (let f = 0.04; f < 1; f += 0.08) { const xx = Math.round(a + (b - a) * f), runs = []; let st = -1; for (let yy = y0 - 2; yy <= y1 + 2; yy++) { const v = yy >= y0 && yy < y1 && ink(xx, yy); if (v && st < 0) st = yy; if (!v && st >= 0) { runs.push(`${u(st - y0)}-${u(yy - y0)}`); st = -1; } } L.cols.push(`x${u(xx - a)}: ${runs.join(' ')}`); }
    res.letters.push(L);
  }
  // dot
  let sx = 0, sy = 0, n = 0, mnx = W, mxx = 0, mny = H, mxy = 0; for (let yy = 0; yy < H; yy += 2) for (let xx = 0; xx < W; xx += 2) if (yel(xx, yy)) { sx += xx; sy += yy; n++; mnx = Math.min(mnx, xx); mxx = Math.max(mxx, xx); mny = Math.min(mny, yy); mxy = Math.max(mxy, yy); }
  res.dot = { cx: u(sx / n - letters[0][0]), cy: u(sy / n - y0), rFromArea: u(Math.sqrt(n * 4 / Math.PI)), boxW: u(mxx - mnx), boxH: u(mxy - mny) };
  return res;
}, K);
await browser.close();
console.log("capH", out.capH, "originPx", JSON.stringify(out.originPx), "dot", JSON.stringify(out.dot));
for (const [i, L] of out.letters.entries()) { console.log(`\n== letter ${i}: x=${L.x} w=${L.w} top=${L.top} h=${L.h}`); console.log(' rows: ' + L.rows.join(' | ')); console.log(' cols: ' + L.cols.join(' | ')); }
