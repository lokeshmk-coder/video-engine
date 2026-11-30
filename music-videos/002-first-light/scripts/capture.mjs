/*
 * Frame capture for the "First Light" music video (same contract as the
 * other space-shorts rigs: SR_ready + SR_renderFrame(i)). Adapted from
 * 001-coffee-at-2am/scripts/capture.mjs: adds layouts, plate choice and
 * resumable renders.
 *
 *   node scripts/capture.mjs                         full film 1920×1080 → frames/land/
 *   node scripts/capture.mjs --layout vert           the Short 1080×1920 → frames/vert/
 *   node scripts/capture.mjs --scale 0.5             half-res preview → frames-preview/<layout>/
 *   node scripts/capture.mjs --times 3,41.2,67       review stills (FILM seconds) → review/<tag>/
 *   --workers N    parallel browser pages (default: cores − 2, max 6)
 *   --from/--to    output frame range (inclusive)
 *   --plates full|preview   default: preview plates for --scale < 1 if built
 *   --fresh        discard frames already on disk
 *   --clean        picture only: no type, no melody line, no end card (thumbnails)
 *
 * Resumable: frames are written atomically and a .stamp.json records a hash
 * of everything that shapes the pixels (config, renderer, features, plates,
 * size). Same stamp → existing frames are kept and only missing ones are
 * rendered; different stamp → the folder is cleared and rendered again.
 */
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './lib/server.mjs';
import { ROOT, sha256 } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const LAYOUT = arg('--layout', 'land') === 'vert' ? 'vert' : 'land';
const SCALE = parseFloat(arg('--scale', '1'));
const [BW, BH] = LAYOUT === 'vert' ? [1080, 1920] : [1920, 1080];
const W = Math.round(BW * SCALE / 2) * 2, H = Math.round(BH * SCALE / 2) * 2;
const PLATES = arg('--plates', SCALE < 1 && fs.existsSync(join(ROOT, 'plates-preview', 'manifest.json')) ? 'preview' : 'full');
const WORKERS = Math.max(1, parseInt(arg('--workers', String(Math.min(6, Math.max(1, os.cpus().length - 2)))), 10));
const CLEAN = has('--clean');
const TIMES = (arg('--times', '') || '').split(',').map((s) => s.trim()).filter(Boolean).map(Number);
const OUT_DIR = TIMES.length ? join(ROOT, 'review', arg('--tag', 'stills'))
  : join(ROOT, SCALE === 1 ? 'frames' : 'frames-preview', LAYOUT);
fs.mkdirSync(OUT_DIR, { recursive: true });

// ---- stamp: everything that shapes the pixels --------------------------------
function stamp() {
  const h = [];
  const add = (f) => h.push(f, sha256(fs.readFileSync(join(ROOT, f))));
  add('config.mjs'); add('index.html'); add('music/features.json'); add('music/first-light.wav.metadata.json'); add('../artist.mjs');
  for (const f of fs.readdirSync(join(ROOT, 'js')).sort()) add(`js/${f}`);
  const pdir = PLATES === 'preview' ? 'plates-preview' : 'plates';
  add(`${pdir}/manifest.json`);
  for (const id of fs.readdirSync(join(ROOT, pdir)).sort()) {
    for (const o of ['land', 'vert']) { const m = join(ROOT, pdir, id, o, 'meta.json'); if (fs.existsSync(m)) h.push(m, JSON.parse(fs.readFileSync(m, 'utf8')).hash); }
  }
  h.push(W, H, LAYOUT, PLATES, CLEAN);
  return sha256(h.join('|')).slice(0, 24);
}

const srv = await startServer(0);
const url = `${srv.url}/002-first-light/index.html?mode=render&layout=${LAYOUT}&w=${W}&h=${H}&plates=${PLATES}${CLEAN ? "&overlays=0" : ""}`;
const browser = await chromium.launch({
  // software (Skia CPU) 2D canvas: faster here than GPU-emulated canvas via SwiftShader, and deterministic
  args: ['--disable-accelerated-2d-canvas', '--disable-gpu', '--disable-lcd-text', '--force-color-profile=srgb', '--font-render-hinting=none'],
});

async function openPage() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`  [page:${m.type()}] ${m.text()}`); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.SR_ready, null, { timeout: 120000 });
  return page;
}
async function savePng(page, file) {
  const b64 = await page.evaluate(() => document.getElementById('film').toDataURL('image/png').slice(22));
  fs.writeFileSync(file + '.part', Buffer.from(b64, 'base64'));
  fs.renameSync(file + '.part', file);
}

const first = await openPage();
const meta = await first.evaluate(() => window.SR_ready);
console.log(`[capture] ${LAYOUT} ${meta.width}x${meta.height} @ ${meta.fps}fps, ${meta.frames} frames from film frame ${meta.f0} (${meta.duration.toFixed(3)} s), plates=${PLATES}, Inter loaded: ${meta.fonts}`);
if (!meta.fonts) console.warn('[capture] WARNING: Inter did not load — type would fall back to the system sans-serif');

const total = meta.frames;
let list;
if (TIMES.length) {
  list = TIMES.map((s) => ({ i: Math.max(0, Math.min(total - 1, Math.round(s * meta.fps) - meta.f0)), name: `t${s.toFixed(2).padStart(6, '0')}.png` }));
} else {
  const st = stamp(), stFile = join(OUT_DIR, '.stamp.json');
  const old = fs.existsSync(stFile) ? JSON.parse(fs.readFileSync(stFile, 'utf8')).stamp : null;
  if (has('--fresh') || old !== st) {
    const n = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.png')).length;
    if (n) console.log(`[capture] ${has('--fresh') ? '--fresh' : 'inputs changed since these frames were rendered'}: clearing ${n} frames`);
    for (const f of fs.readdirSync(OUT_DIR)) if (/\.png(\.part)?$/.test(f)) fs.unlinkSync(join(OUT_DIR, f));
    fs.writeFileSync(stFile, JSON.stringify({ stamp: st, at: new Date().toISOString() }));
  }
  const from = parseInt(arg('--from', '0'), 10), to = Math.min(parseInt(arg('--to', String(total - 1)), 10), total - 1);
  list = [];
  let kept = 0;
  for (let i = from; i <= to; i++) {
    const name = `f${String(i).padStart(6, '0')}.png`;
    if (fs.existsSync(join(OUT_DIR, name))) { kept++; continue; }
    list.push({ i, name });
  }
  if (kept) console.log(`[capture] resuming: ${kept} frames already rendered with the same inputs`);
}

const pages = [first];
for (let k = 1; k < Math.min(WORKERS, list.length); k++) pages.push(await openPage());
console.log(`[capture] ${list.length} frames → ${OUT_DIR}  (${pages.length} workers)`);
const t0 = Date.now();
let next = 0, done = 0;
await Promise.all(pages.map(async (page) => {
  while (next < list.length) {
    const job = list[next++];
    await page.evaluate((k) => window.SR_renderFrame(k), job.i);
    await savePng(page, join(OUT_DIR, job.name));
    done++;
    if (done === 1 || done % 30 === 0 || done === list.length) {
      const rate = done / ((Date.now() - t0) / 1000);
      process.stdout.write(`\r  ${done}/${list.length}  ${rate.toFixed(2)} fps  ETA ${Math.round((list.length - done) / (rate || 1))}s     `);
    }
  }
}));
if (list.length) process.stdout.write('\n');
console.log(`[capture] done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await browser.close();
await srv.close();
