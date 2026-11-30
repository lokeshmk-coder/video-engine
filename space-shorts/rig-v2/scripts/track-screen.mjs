/*
 * Screen-quad tracker for hybrid push-ins: finds a lit phone screen (the largest
 * bright blob) in every frame of a CONFORMED plate sequence and writes its four
 * corners as keys in plate pixels, ready for a footage layer's pushIn.quad.
 *
 *   node rig-v2/scripts/track-screen.mjs --ep phone-03 --clip A2 [--every 2] [--thresh 0.62]
 *        [--grow 0.015] [--smooth 2] [--start 0] [--dark] [--roi x0,y0,x1,y1] [--name screen]
 *        -> assets/footage/<ep>/tracks/<clip>.<name>.json
 *
 * Per frame (analysed at 1/4 plate size): luma > thresh -> largest 4-connected blob
 * -> corners as extreme points (TL = min x+y, TR = max x-y, BR = max x+y, BL = min x-y),
 * so a finger over one edge or the notch does not move a corner. Corners are
 * gaussian-smoothed over time (sigma = --smooth frames) and pushed out from the quad
 * centre by --grow (covers the rounded corners / inner bezel edge). Keys are data:
 * they go into the config, so a render never runs the tracker.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG, ensureDir } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--ep'), CLIP = arg('--clip');
const EVERY = parseInt(arg('--every', '2'), 10), TH = parseFloat(arg('--thresh', '0.62'));
const GROW = parseFloat(arg('--grow', '0.015')), SIG = parseFloat(arg('--smooth', '2')), START = parseFloat(arg('--start', '0'));
// --dark: the screen is the largest DARK blob (luma < thresh), e.g. a dark-mode screen on a white desk
// --roi x0,y0,x1,y1 (0..1 of the plate): only pixels inside are considered (keeps hair / shadows out)
const DARK = argv.includes('--dark');
const ROI = (arg('--roi', '0,0,1,1')).split(',').map(Number);
const OUT_NAME = arg('--name', 'screen');
const dir = join(ROOT, 'assets', 'footage', EP, 'conformed', CLIP);
const meta = JSON.parse(fs.readFileSync(join(dir, 'meta.json'), 'utf8'));
const S = 4, w = Math.round(meta.w / S), h = Math.round(meta.h / S);

const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-start_number', '0', '-i', join(dir, 'f%05d.jpg'), '-vf', `scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
if (r.status !== 0) throw new Error(String(r.stderr));
const buf = r.stdout, n = Math.floor(buf.length / (w * h));

const raw = [];
const lab = new Int32Array(w * h);
const rx0 = Math.floor(ROI[0] * w), ry0 = Math.floor(ROI[1] * h), rx1 = Math.ceil(ROI[2] * w), ry1 = Math.ceil(ROI[3] * h);
const hit = (off, i) => { const x = i % w, y = (i - x) / w; if (x < rx0 || x >= rx1 || y < ry0 || y >= ry1) return false; return DARK ? buf[off + i] < TH * 255 : buf[off + i] >= TH * 255; };
for (let f = 0; f < n; f++) {
  const off = f * w * h, thr = TH * 255;
  lab.fill(0);
  let best = null, id = 0;
  for (let i = 0; i < w * h; i++) {
    if (lab[i] || !hit(off, i)) continue;
    id++;
    const st = [i]; lab[i] = id;
    const blob = { n: 0, tl: [0, 0, 1e9], tr: [0, 0, -1e9], br: [0, 0, -1e9], bl: [0, 0, 1e9] };
    while (st.length) {
      const p = st.pop(), x = p % w, y = (p - x) / w;
      blob.n++;
      if (x + y < blob.tl[2]) blob.tl = [x, y, x + y];
      if (x + y > blob.br[2]) blob.br = [x, y, x + y];
      if (x - y > blob.tr[2]) blob.tr = [x, y, x - y];
      if (x - y < blob.bl[2]) blob.bl = [x, y, x - y];
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q >= 0 && !lab[q] && hit(off, q)) { lab[q] = id; st.push(q); }
      }
    }
    if (!best || blob.n > best.n) best = blob;
  }
  if (!best || best.n < 200) throw new Error(`frame ${f}: no screen found (largest bright blob ${best ? best.n : 0} px) — lower --thresh`);
  raw.push([best.tl, best.tr, best.br, best.bl].map(([x, y]) => [(x + 0.5) * S, (y + 0.5) * S]));
}
// temporal gaussian smoothing per coordinate, then grow from the centre
const rad = Math.ceil(SIG * 3);
const sm = raw.map((_, f) => raw[0].map((_, c) => [0, 1].map((a) => {
  let s = 0, ws = 0;
  for (let d = -rad; d <= rad; d++) { const g = SIG > 0 ? Math.exp(-(d * d) / (2 * SIG * SIG)) : d === 0 ? 1 : 0; s += g * raw[Math.max(0, Math.min(n - 1, f + d))][c][a]; ws += g; }
  return s / ws;
})));
const keys = [];
for (let f = 0; f < n; f += EVERY) {
  const q = sm[f], cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4;
  keys.push({ t: +(START + f / meta.fps).toFixed(4), q: q.map(([x, y]) => [+(x + (x - cx) * GROW).toFixed(1), +(y + (y - cy) * GROW).toFixed(1)]) });
}
if ((n - 1) % EVERY) { const q = sm[n - 1]; keys.push({ t: +(START + (n - 1) / meta.fps).toFixed(4), q: q.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]) }); }
const out = join(ensureDir(join(ROOT, 'assets', 'footage', EP, 'tracks')), `${CLIP}.${OUT_NAME}.json`);
fs.writeFileSync(out, JSON.stringify({ clip: CLIP, plate: [meta.w, meta.h], fps: meta.fps, start: START, thresh: TH, dark: DARK, roi: ROI, grow: GROW, smooth: SIG, keys }, null, 0) + '\n');
console.log(`[track-screen] ${CLIP}: ${n} frames -> ${keys.length} keys -> ${out.replace(ROOT, '.')}`);
console.log('  first', JSON.stringify(keys[0].q), ' last', JSON.stringify(keys[keys.length - 1].q));
