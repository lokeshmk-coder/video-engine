/*
 * Frame capture for the "Coffee at 2AM" music video (same contract as the
 * other space-shorts rigs: SR_ready + SR_renderFrame(i)).
 *
 *   node scripts/capture.mjs                       full render → frames/
 *   node scripts/capture.mjs --scale 0.5           half-res preview → frames-preview/
 *   node scripts/capture.mjs --times 3,8.2,37      review stills → review/<tag>/
 *   node scripts/capture.mjs --thumb               thumbnail still → out/
 *   --workers N   parallel browser pages (frames are independent; default 4)
 *   --from/--to   frame range (inclusive)
 *   --tag NAME    subfolder for --times stills (default "stills")
 */
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './lib/server.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const SCALE = parseFloat(arg('--scale', '1'));
const W = Math.round(1920 * SCALE), H = Math.round(1080 * SCALE);
const WORKERS = Math.max(1, parseInt(arg('--workers', String(Math.min(4, Math.max(1, os.cpus().length - 2)))), 10));
const TIMES = (arg('--times', '') || '').split(',').map((s) => s.trim()).filter(Boolean).map(Number);
const THUMB = has('--thumb');
const OUT_DIR = THUMB ? join(ROOT, 'out')
  : TIMES.length ? join(ROOT, 'review', arg('--tag', 'stills'))
  : join(ROOT, SCALE === 1 ? 'frames' : 'frames-preview');
fs.mkdirSync(OUT_DIR, { recursive: true });

const srv = await startServer(0);
const url = `${srv.url}/001-coffee-at-2am/index.html?mode=render&w=${W}&h=${H}`;
const browser = await chromium.launch({
  // software (Skia CPU) 2D canvas: ~10x faster here than GPU-emulated canvas
  // via SwiftShader, and deterministic
  args: ['--disable-accelerated-2d-canvas', '--disable-gpu', '--disable-lcd-text', '--force-color-profile=srgb', '--font-render-hinting=none'],
});

async function openPage() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`  [page:${m.type()}] ${m.text()}`); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.SR_ready, null, { timeout: 60000 });
  return page;
}

// the canvas itself, PNG-encoded in the page (no compositor round-trip)
async function savePng(page, file) {
  const b64 = await page.evaluate(() => document.getElementById('film').toDataURL('image/png').slice(22));
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
}

const first = await openPage();
const meta = await first.evaluate(() => window.SR_ready);
console.log(`[capture] ${meta.width}x${meta.height} @ ${meta.fps}fps, ${meta.frames} frames (${meta.duration.toFixed(3)} s), title font loaded: ${meta.fonts}`);
if (!meta.fonts) console.warn('[capture] WARNING: Cormorant Garamond did not load — title would fall back to Georgia');

if (THUMB) {
  await first.evaluate(() => window.SR_renderThumb());
  const file = join(OUT_DIR, `001-coffee-at-2am-thumbnail${SCALE === 1 ? '' : '-preview'}.png`);
  await savePng(first, file);
  console.log(`[capture] thumbnail → ${file}`);
} else {
  const FPS = meta.fps, total = meta.frames;
  let list;
  if (TIMES.length) list = TIMES.map((s) => ({ i: Math.min(total - 1, Math.round(s * FPS)), name: `t${s.toFixed(2).padStart(6, '0')}.png` }));
  else {
    const from = parseInt(arg('--from', '0'), 10), to = Math.min(parseInt(arg('--to', String(total - 1)), 10), total - 1);
    if (from === 0 && to === total - 1) for (const f of fs.readdirSync(OUT_DIR)) if (f.endsWith('.png')) fs.unlinkSync(join(OUT_DIR, f));
    list = [];
    for (let i = from; i <= to; i++) list.push({ i, name: `f${String(i).padStart(6, '0')}.png` });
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
      if (done === 1 || done % 24 === 0 || done === list.length) {
        const rate = done / ((Date.now() - t0) / 1000);
        process.stdout.write(`\r  ${done}/${list.length}  ${rate.toFixed(2)} fps  ETA ${Math.round((list.length - done) / (rate || 1))}s     `);
      }
    }
  }));
  process.stdout.write('\n');
  console.log(`[capture] done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();
await srv.close();
