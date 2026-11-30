/*
 * Frame-accurate capture for the goosebumps-2d rig — copied from
 * deep-blue-2d/scripts/capture.mjs (same contract as the main project's
 * scripts/capture.mjs), standalone here since this video's folder is
 * self-contained (no shared pipeline scripts).
 *
 *   node scripts/capture.mjs                    full render
 *   node scripts/capture.mjs --times 2,8,14      render exactly those seconds
 *   node scripts/capture.mjs --scale 0.5         half-res proof
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './lib/server.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FRAMES_DIR = join(ROOT, 'frames');

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const SCALE = parseFloat(arg('--scale', '1'));

fs.mkdirSync(FRAMES_DIR, { recursive: true });

const srv = await startServer(0);
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-lcd-text', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: Math.round(1080 * SCALE), height: Math.round(1920 * SCALE) }, deviceScaleFactor: 1 });
page.on('console', (m) => console.log(`  [page:${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => console.log('  [pageerror]', e.message, e.stack || ''));

const W = Math.round(1080 * SCALE), H = Math.round(1920 * SCALE);
const url = `${srv.url}/goosebumps-2d/index.html?mode=render&w=${W}&h=${H}`;
console.log(`[capture] ${url}`);
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.SR_ready, null, { timeout: 20000 }).catch(async () => {
  const dbg = await page.evaluate(() => ({ SR: typeof window.SR, gsap: typeof window.gsap }));
  console.error('[capture] SR_ready never appeared. globals:', dbg);
  throw new Error('rig failed to boot');
});
const meta = await page.evaluate(() => window.SR_ready);
const FPS = meta.fps;
const total = meta.frames;
console.log(`[capture] rig ready: ${meta.width}x${meta.height} @ ${FPS}fps  duration ${meta.duration.toFixed(2)}s`);

const FROM = parseInt(arg('--from', '0'), 10);
const TO = Math.min(parseInt(arg('--to', String(total - 1)), 10), total - 1);
const TIMES = (arg('--times', '') || '').split(',').map((s) => s.trim()).filter(Boolean)
  .map((s) => Math.round(parseFloat(s) * FPS)).filter((f) => Number.isFinite(f) && f >= 0 && f < total);
const frameList = TIMES.length ? TIMES : null;

if (!frameList && FROM === 0 && TO === total - 1) {
  for (const f of fs.readdirSync(FRAMES_DIR)) if (f.endsWith('.png')) fs.unlinkSync(join(FRAMES_DIR, f));
}

const iters = frameList || [];
if (!frameList) for (let i = FROM; i <= TO; i++) iters.push(i);
console.log(`[capture] ${frameList ? `${iters.length} frames at times ${arg('--times')}` : `frames ${FROM}..${TO} of ${total}`}${SCALE !== 1 ? `  (scale ${SCALE})` : ''}`);

const t0 = Date.now();
let n = 0;
for (const i of iters) {
  await page.evaluate((k) => window.SR_renderFrame(k), i);
  const name = `f${String(i).padStart(6, '0')}.png`;
  await page.screenshot({ path: join(FRAMES_DIR, name), clip: { x: 0, y: 0, width: W, height: H } });
  n++;
  if (n === 1 || n % 30 === 0 || n === iters.length) {
    const rate = n / ((Date.now() - t0) / 1000);
    process.stdout.write(`\r  ${n}/${iters.length}  frame ${i}  ${rate.toFixed(1)} fps  ETA ${Math.round((iters.length - n) / (rate || 1))}s   `);
  }
}
process.stdout.write('\n');
await browser.close();
await srv.close();
console.log(`[capture] wrote ${n} frames to ./frames  in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
