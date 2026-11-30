/*
 * Frame-accurate capture. Boots the rig in render mode in headless
 * Chromium and, for each frame i, calls window.SR_renderFrame(i) (which
 * sets t = i/fps and draws deterministically) then screenshots.
 *
 *   node scripts/capture.mjs                 full render at config res
 *   node scripts/capture.mjs --scale 0.5     half-res proof
 *   node scripts/capture.mjs --from 0 --to 90    frames 0..90 only
 *   node scripts/capture.mjs --times 1,3.5,13.5  render exactly those seconds (review)
 *   node scripts/capture.mjs --fps 30        override fps
 *   node scripts/capture.mjs --lowres        half-res preview with the FINAL layout:
 *        page laid out at full res, WebGL at half (?glscale=0.5), screenshot
 *        at deviceScaleFactor 0.5 -> 540x960 frames (unlike --scale, captions
 *        and every px-sized overlay keep their final size and position)
 *
 * Which video: SR_VIDEO=<config id> (default why-space-is-silent).
 * Platform variant (opt-in): --platform instagram (or SR_PLATFORM) -> frames/<id>-ig/,
 * page gets ?platform=instagram (see rig.js CONFIG.platforms).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import {
  ROOT, FRAMES_DIR, TIMING_FILE, CONFIG_ID, PLATFORM, loadConfig, ensureDir,
} from './lib/common.mjs';
import { startServer } from './lib/server.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => {
  const i = argv.indexOf(k);
  return i >= 0 ? argv[i + 1] : d;
};
const SCALE = parseFloat(arg('--scale', '1'));
const LOWRES = argv.includes('--lowres');
const CONFIG = loadConfig();
let timing = null;
try { timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8')); } catch (e) {}
if (!timing) {
  console.error('No timing.json — run `npm run tts` (or `npm run build`) first.');
  process.exit(1);
}
const FPS = parseInt(arg('--fps', String(timing.fps || CONFIG.render.fps)), 10);
const W = Math.round(CONFIG.render.width * SCALE);
const H = Math.round(CONFIG.render.height * SCALE);
// extendDurationTo: OPTIONAL, NON-BREAKING ADDITIVE CONFIG FIELD (absolute
// seconds). Undefined for every existing config -> Math.max(timing.duration,
// 0) is a no-op, identical total/duration to before. For a config that
// mixes in extra audio AFTER the frozen main VO's own last word (e.g. a
// separately-generated, separately-frozen spoken CTA — see CONFIG.cta) and
// needs more frames than the frozen VO's own timing.json implies, without
// re-running tts.mjs against that frozen VO (which would desync every
// word-sync constant keyed to it).
const EFFECTIVE_DURATION = Math.max(timing.duration, CONFIG.extendDurationTo || 0);
const total = Math.round(EFFECTIVE_DURATION * FPS);
const FROM = parseInt(arg('--from', '0'), 10);
const TO = Math.min(parseInt(arg('--to', String(total - 1)), 10), total - 1);
const EVERY = Math.max(1, parseInt(arg('--every', '1'), 10)); // sample stride (review only)
// --times "1,3.5,13.5" → render exactly those seconds (as frame indices)
const TIMES = (arg('--times', '') || '')
  .split(',').map((s) => s.trim()).filter(Boolean)
  .map((s) => Math.round(parseFloat(s) * FPS))
  .filter((f) => Number.isFinite(f) && f >= 0 && f < total);
const frameList = TIMES.length ? TIMES : null;

const outDir = ensureDir(FRAMES_DIR);

// CONCURRENT-CAPTURE LOCK: a second capture.mjs against the SAME config's
// frames dir is not just wasted work — a full render (see the "clear stale
// frames" block below) WIPES every existing PNG in outDir on startup, so a
// second full-render invocation deletes the first one's progress out from
// under it while it keeps writing, producing a silently-corrupt, sparse
// frame set that mux.mjs will still happily mux into a garbage MP4 (this
// exact failure happened 2026-09-26: a stray `node scripts/build.mjs`
// launched to test something else collided with an in-progress real
// render). One process id per lock file (not per machine/config) — a lock
// for a DEAD pid (crashed capture, no cleanup ran) is stale and safe to
// take over; only a LIVE pid blocks.
const LOCK_FILE = join(outDir, '.lock');
function pidAlive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}
if (fs.existsSync(LOCK_FILE)) {
  const heldBy = parseInt(fs.readFileSync(LOCK_FILE, 'utf8').trim(), 10);
  if (Number.isFinite(heldBy) && pidAlive(heldBy)) {
    console.error(
      `\n[capture] REFUSING: another capture.mjs (pid ${heldBy}) is already ` +
      `writing to ${outDir} — a second full render would wipe its progress ` +
      `mid-run and produce a corrupt frame set. Wait for it to finish (or ` +
      `kill it deliberately) before starting another.\n`
    );
    process.exit(1);
  }
  console.warn(`[capture] stale lock (pid ${heldBy || '?'} not running) — removing and continuing.`);
  fs.unlinkSync(LOCK_FILE);
}
fs.writeFileSync(LOCK_FILE, String(process.pid));
let lockReleased = false;
function releaseLock() {
  if (lockReleased) return;
  lockReleased = true;
  try {
    if (fs.readFileSync(LOCK_FILE, 'utf8').trim() === String(process.pid)) fs.unlinkSync(LOCK_FILE);
  } catch { /* already gone, or never ours — nothing to do */ }
}
process.on('exit', releaseLock);
process.on('SIGINT', () => { releaseLock(); process.exit(130); });
process.on('SIGTERM', () => { releaseLock(); process.exit(143); });
process.on('uncaughtException', (e) => { releaseLock(); console.error(e); process.exit(1); });

// clear stale frames only on a full render
if (!frameList && FROM === 0 && TO === total - 1) {
  for (const f of fs.readdirSync(outDir)) if (f.endsWith('.png')) fs.unlinkSync(join(outDir, f));
}

const srv = await startServer();
const browser = await chromium.launch({
  args: [
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--disable-lcd-text', '--force-color-profile=srgb',
  ],
});
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: LOWRES ? 0.5 : 1,
});
page.on('console', (m) => console.log(`  [page:${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => console.log('  [pageerror]', e.message, e.stack || ''));

const url = `${srv.url}/index.html?mode=render&w=${W}&h=${H}&video=${encodeURIComponent(CONFIG_ID)}`
  + (PLATFORM ? `&platform=${encodeURIComponent(PLATFORM)}` : '')
  + (LOWRES ? '&glscale=0.5' : '');
console.log(`[capture] ${url}`);
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.SR_ready, null, { timeout: 20000 }).catch(async () => {
  const dbg = await page.evaluate(() => ({
    SR: typeof window.SR, cfg: typeof window.SR_CONFIG, rig: typeof (window.SR && window.SR.createRig),
    THREE: typeof window.THREE, gsap: typeof window.gsap,
  }));
  console.error('[capture] SR_ready never appeared. globals:', dbg);
  throw new Error('rig failed to boot');
});
const meta = await page.evaluate(() => window.SR_ready);
console.log(`[capture] rig ready: ${meta.width}x${meta.height} @ ${FPS}fps  duration ${timing.duration.toFixed(2)}s  (video: ${CONFIG_ID})`);
const iters = frameList || [];
if (!frameList) for (let i = FROM; i <= TO; i += EVERY) iters.push(i);
console.log(`[capture] ${frameList ? `${iters.length} frames at times ${arg('--times')}` : `frames ${FROM}..${TO} of ${total}`}${SCALE !== 1 ? `  (scale ${SCALE})` : ''}`);

const t0 = Date.now();
let n = 0;
for (const i of iters) {
  await page.evaluate((k) => window.SR_renderFrame(k), i);
  const name = `f${String(i).padStart(6, '0')}.png`;
  await page.screenshot({ path: join(outDir, name), clip: { x: 0, y: 0, width: W, height: H } });
  n++;
  if (n === 1 || n % 30 === 0 || n === iters.length) {
    const rate = n / ((Date.now() - t0) / 1000);
    process.stdout.write(`\r  ${n}/${iters.length}  frame ${i}  ${rate.toFixed(1)} fps  ETA ${Math.round((iters.length - n) / (rate || 1))}s   `);
  }
}
process.stdout.write('\n');
await browser.close();
await srv.close();
console.log(`[capture] wrote ${n} frames to ${outDir.replace(ROOT, '.')}  in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
