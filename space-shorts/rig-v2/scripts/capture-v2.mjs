/*
 * RIG V2 CAPTURE — resumable, chunked, supersampled.
 *
 *   node rig-v2/scripts/capture-v2.mjs [--video phone-02-upi] [--ss 2] [--mb 1]
 *        [--from N --to M] [--chunk 90] [--clean]
 *   node rig-v2/scripts/capture-v2.mjs --times 0,51.2 --outdir out/phone-02/lookdev --names a,b
 *        stills at exact seconds (named PNGs, full quality)
 *   node rig-v2/scripts/capture-v2.mjs --bench 40.5 --seconds 2 [--ss 1 --mb 0]
 *        time a window (frames written to a scratch dir, not the frame set)
 *
 * Quality levers
 *   --ss K    page + WebGL at K x (deviceScaleFactor K, renderer pixel ratio K);
 *             each screenshot (1080K x 1920K) is downscaled to 1080x1920 with
 *             ffmpeg lanczos. DOM captions are supersampled too.
 *   --mb 0/1  motion blur sub-frames from CONFIG.quality.motionBlur (1 = on).
 *
 * Resumable
 *   Frames go to frames/<id>/f%06d.png via write-to-temp + rename, so a frame
 *   on disk is either complete or absent. On start every target frame is
 *   checked (PNG signature, IHDR = 1080x1920, IEND trailer) and valid ones
 *   are skipped; nothing is ever wiped unless --clean. The browser is
 *   relaunched per chunk (bounded memory; a lost GPU context after sleep
 *   costs at most one chunk), and a failed chunk is retried. A manifest pins
 *   the render settings + a hash of the config and rig-v2 code: resuming with
 *   different settings/code is refused (frames would not match) unless
 *   --clean or --allow-mixed. While it runs it holds a Windows "system
 *   required" request so the laptop does not idle-sleep (lid-close / reboot
 *   still stop it: just run the same command again).
 *   Progress: one line per frame on stdout + frames/<id>/render.log, and
 *   frames/<id>/progress.json (done, total, s/frame, ETA).
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { ROOT, FFMPEG, ensureDir, loadConfig } from '../../scripts/lib/common.mjs';
import { startServer } from '../../scripts/lib/server.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);

const VIDEO = arg('--video', process.env.SR_VIDEO || 'phone-02-upi');
// --lowres: preview at 540x960 with the FINAL layout (page laid out at 1080x1920,
// WebGL + screenshot at 0.5), no supersampling, no motion blur -> frames/<id>-lowres/
const LOWRES = has('--lowres');
const SS = LOWRES ? 0.5 : parseFloat(arg('--ss', '2'));
// --ssmode gpu (default): page + canvas at 1x, WebGL renders ss x internally and resolves
// on the GPU (Lanczos-2) -> 1080x1920 screenshot, no CPU downscale.
// --ssmode dom (legacy fallback): page at deviceScaleFactor ss, 4K screenshot, ffmpeg lanczos.
const SSMODE = arg('--ssmode', 'gpu');
const DSF = SSMODE === 'dom' || SS < 1 ? SS : 1;
const MB = LOWRES ? false : arg('--mb', '1') !== '0';
const CHUNK = parseInt(arg('--chunk', '90'), 10);
// --entry: the rig page under rig-v2/ (default index-v2.html)
const ENTRY = arg('--entry', 'index-v2.html');
// --footage p0.5: render with half-size preview plates (assets/footage/<ep>/conformed-p0.5/)
const FOOTAGE = arg('--footage', '');

const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
// page = the config's frame (1080x1920 portrait, 1920x1080 for 16:9 long-form); --lowres halves it
const PAGE_W = CONFIG.render.width || 1080, PAGE_H = CONFIG.render.height || 1920;
const OUT_W = LOWRES ? PAGE_W / 2 : PAGE_W, OUT_H = LOWRES ? PAGE_H / 2 : PAGE_H;
let timing = null;
try { timing = JSON.parse(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.timing.json`), 'utf8')); } catch {}
if (!timing) timing = CONFIG.estimatedTiming;
const FPS = timing.fps || CONFIG.render.fps;
const TOTAL = Math.round(timing.duration * FPS);

// ---- what to render ----
let mode = 'frames', frames = [], outDir, names = null;
if (arg('--times')) {
  mode = 'stills';
  frames = arg('--times').split(',').map((s) => Math.round(parseFloat(s) * FPS));
  names = (arg('--names', '') || '').split(',').filter(Boolean);
  outDir = ensureDir(join(ROOT, arg('--outdir', join('out', VIDEO, 'stills'))));
} else if (arg('--bench')) {
  mode = 'bench';
  const f0 = Math.round(parseFloat(arg('--bench')) * FPS), n = Math.round(parseFloat(arg('--seconds', '2')) * FPS);
  for (let i = 0; i < n; i++) frames.push(f0 + i);
  outDir = ensureDir(join(ROOT, 'frames', `_bench-${VIDEO}-ss${SS}${SSMODE === 'dom' ? 'dom' : ''}-mb${MB ? 1 : 0}`));
} else {
  const from = parseInt(arg('--from', '0'), 10), to = Math.min(parseInt(arg('--to', String(TOTAL - 1)), 10), TOTAL - 1);
  for (let i = from; i <= to; i++) frames.push(i);
  outDir = ensureDir(join(ROOT, 'frames', VIDEO + (LOWRES ? '-lowres' : '')));
}
const fname = (i, k) => (mode === 'stills' ? `${names && names[k] ? names[k] : 't' + (i / FPS).toFixed(2)}.png` : `f${String(i).padStart(6, '0')}.png`);

// ---- PNG validity (complete file at the final size) ----
function validPng(file) {
  try {
    const fd = fs.openSync(file, 'r'); const st = fs.fstatSync(fd);
    if (st.size < 100) { fs.closeSync(fd); return false; }
    const head = Buffer.alloc(24); fs.readSync(fd, head, 0, 24, 0);
    const tail = Buffer.alloc(12); fs.readSync(fd, tail, 0, 12, st.size - 12);
    fs.closeSync(fd);
    return head.readUInt32BE(0) === 0x89504e47 && head.toString('latin1', 12, 16) === 'IHDR'
      && head.readUInt32BE(16) === OUT_W && head.readUInt32BE(20) === OUT_H && tail.toString('latin1', 4, 8) === 'IEND';
  } catch { return false; }
}

// ---- manifest: settings + code hash (frames, not stills/bench) ----
function codeHash() {
  const h = crypto.createHash('sha256');
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!['vendor', 'scripts', 'fonts'].includes(e.name)) walk(p); }
      else if (/\.(js|html)$/.test(e.name)) h.update(e.name).update(fs.readFileSync(p));
    }
  };
  walk(join(ROOT, 'rig-v2'));
  h.update(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.js`)));
  try { h.update(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.timing.json`))); } catch {}
  // hybrid footage: the conformed plates are pixels too (each meta.json carries its input hash)
  if (CONFIG.footage) {
    const dir = join(ROOT, 'assets', 'footage', CONFIG.footage.episode, 'conformed' + (FOOTAGE ? '-' + FOOTAGE : ''));
    for (const name of Object.keys(CONFIG.footage.clips || {}).sort()) { try { h.update(name).update(fs.readFileSync(join(dir, name, 'meta.json'))); } catch {} }
  }
  return h.digest('hex').slice(0, 16);
}
const settings = { video: VIDEO, ...(ENTRY !== 'index-v2.html' ? { entry: ENTRY } : {}), ...(FOOTAGE ? { footage: FOOTAGE } : {}), ss: SS, ssMode: SSMODE, mb: MB, shutter: (CONFIG.quality || {}).shutter || 0.5, fps: FPS, size: [OUT_W, OUT_H], code: codeHash() };
if (mode === 'frames') {
  const mf = join(outDir, 'render-manifest.json');
  if (has('--clean')) for (const f of fs.readdirSync(outDir)) if (/^f\d{6}\.png$|\.tmp$/.test(f)) fs.unlinkSync(join(outDir, f));
  if (fs.existsSync(mf) && !has('--clean')) {
    const prev = JSON.parse(fs.readFileSync(mf, 'utf8'));
    const same = JSON.stringify({ ...prev, startedAt: 0 }) === JSON.stringify({ ...settings, startedAt: 0 });
    if (!same && !has('--allow-mixed')) {
      console.error(`[capture-v2] REFUSING to resume: frames in ${outDir} were rendered with different settings/code.\n  was: ${JSON.stringify(prev)}\n  now: ${JSON.stringify(settings)}\n  -> --clean to start over, or --allow-mixed if the change cannot affect pixels.`);
      process.exit(1);
    }
  }
  fs.writeFileSync(mf, JSON.stringify({ ...settings, startedAt: new Date().toISOString() }, null, 2));
}

// ---- lock (one writer per frames dir) ----
const LOCK = join(outDir, '.lock');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
if (fs.existsSync(LOCK)) {
  const pid = parseInt(fs.readFileSync(LOCK, 'utf8'), 10);
  if (alive(pid)) { console.error(`[capture-v2] REFUSING: pid ${pid} is already rendering into ${outDir}`); process.exit(1); }
}
fs.writeFileSync(LOCK, String(process.pid));

// ---- keep the machine awake (Windows; best effort) ----
let awake = null;
if (process.platform === 'win32' && mode === 'frames' && !has('--no-keep-awake')) {
  const ps = `Add-Type -Name P -Namespace W -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'; [W.P]::SetThreadExecutionState(0x80000001) | Out-Null; while ($true) { if (-not (Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue)) { break }; Start-Sleep -Seconds 20 }`;
  awake = spawn('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore', windowsHide: true });
  awake.unref();   // must not keep this process alive (the helper waits for us to exit)
}
const cleanup = () => { try { if (fs.readFileSync(LOCK, 'utf8') === String(process.pid)) fs.unlinkSync(LOCK); } catch {} if (awake) try { awake.kill(); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

// ---- work list (skip valid frames) ----
const todo = frames.map((i, k) => ({ i, k, file: join(outDir, fname(i, k)) })).filter((w) => mode !== 'frames' || !validPng(w.file));
const skipped = frames.length - todo.length;
const logFile = join(outDir, 'render.log');
const log = (s) => { fs.appendFileSync(logFile, `${new Date().toISOString()} ${s}\n`); };
console.log(`[capture-v2] ${VIDEO}: ${mode}, ${frames.length} frames (${skipped} already valid, ${todo.length} to render)  ss=${SS} mb=${MB ? 'on' : 'off'}  -> ${outDir.replace(ROOT, '.')}`);
log(`start ${mode} todo=${todo.length} skipped=${skipped} ${JSON.stringify(settings)}`);
if (!todo.length) { console.log('[capture-v2] nothing to do'); process.exit(0); }

function downscale(buf, outFile) {
  const tmp = outFile + '.tmp';
  if (DSF <= 1) fs.writeFileSync(tmp, buf);
  else {
    const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'png_pipe', '-i', '-',
      '-vf', `scale=${OUT_W}:${OUT_H}:flags=lanczos+accurate_rnd+full_chroma_int`, '-pix_fmt', 'rgb24', '-f', 'image2', '-c:v', 'png', tmp], { input: buf, maxBuffer: 1 << 30 });
    if (r.status !== 0) throw new Error('ffmpeg downscale failed: ' + r.stderr);
  }
  fs.renameSync(tmp, outFile);
  if (!validPng(outFile)) throw new Error('invalid PNG written: ' + outFile);
}

// every screenshot hang / failure is recorded (chunk, frame, time) in hangs.jsonl
const HANGS = join(outDir, 'hangs.jsonl');
let current = null, chunkNo = 0, hangCount = 0;
const hang = (o) => { hangCount++; const rec = { at: new Date().toISOString(), ...o }; fs.appendFileSync(HANGS, JSON.stringify(rec) + '\n'); log('HANG ' + JSON.stringify(rec)); };
const split = [];
const srv = await startServer();
const times = [];
let done = 0;
const t0 = Date.now();
const fmtT = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m` : s >= 60 ? `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s` : `${s.toFixed(0)}s`);

async function runChunk(list) {
  const browser = await chromium.launch({
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new', '--disable-gpu-watchdog',
      '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: PAGE_W, height: PAGE_H }, deviceScaleFactor: DSF });
    page.setDefaultTimeout(300000);   // first frames compile every shader (ANGLE/D3D11)
    // a fresh page's first screenshot occasionally never completes (headless compositor
    // stall); fail fast and let the chunk retry (new browser) pick it up
    const SHOT_TIMEOUT = 120000;
    page.on('pageerror', (e) => console.log('\n  [pageerror]', e.message));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`\n  [page:${m.type()}] ${m.text()}`); });
    await page.goto(`${srv.url}/rig-v2/${ENTRY}?mode=render&video=${encodeURIComponent(VIDEO)}&ss=${SS}&ssmode=${SSMODE}&mb=${MB ? 1 : 0}` + (FOOTAGE ? '&footage=' + FOOTAGE : '') + (arg('--hide') ? '&hide=' + encodeURIComponent(arg('--hide')) : ''), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.SR2_ready, null, { timeout: 120000 });
    await page.evaluate(() => window.SR2_ready);
    for (const [k, w] of list.entries()) {
      current = { frame: w.i, firstInChunk: k === 0 };
      const a = Date.now();
      const n = await page.evaluate((i) => window.SR2_renderFrame(i), w.i);
      const b = Date.now();
      const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: PAGE_W, height: PAGE_H }, scale: 'device', timeout: SHOT_TIMEOUT });
      const c2 = Date.now();
      if (c2 - b > 20000) hang({ kind: 'slow-screenshot', chunk: chunkNo, frame: w.i, firstInChunk: k === 0, sec: (c2 - b) / 1000 });
      downscale(buf, w.file);
      const dt = (Date.now() - a) / 1000;
      split.push([(b - a) / 1000, (c2 - b) / 1000, (Date.now() - c2) / 1000]);
      times.push(dt); done++;
      const recent = times.slice(-30), avg = recent.reduce((x, y) => x + y, 0) / recent.length;
      const eta = avg * (todo.length - done);
      const line = `${done}/${todo.length}  f${String(w.i).padStart(6, '0')}  ${n} sub  ${dt.toFixed(2)} s/frame (render ${((b - a) / 1000).toFixed(2)} shot ${((c2 - b) / 1000).toFixed(2)} write ${((Date.now() - c2) / 1000).toFixed(2)})  avg ${avg.toFixed(2)}  ETA ${fmtT(eta)}`;
      process.stdout.write(`\r  ${line}      `);
      log(line);
      if (mode === 'frames') fs.writeFileSync(join(outDir, 'progress.json'), JSON.stringify({ done: done + skipped, total: frames.length, secPerFrame: +avg.toFixed(3), etaSec: Math.round(eta), updated: new Date().toISOString() }));
    }
  } finally { await browser.close().catch(() => {}); }
}

for (let c = 0; c < todo.length; c += CHUNK) {
  const list = todo.slice(c, c + CHUNK);
  for (let attempt = 1; ; attempt++) {
    try { chunkNo = c / CHUNK; current = null; await runChunk(list.filter((w) => mode !== 'frames' || !validPng(w.file))); break; }
    catch (e) {
      hang({ kind: /screenshot/.test(e.message) ? 'screenshot-timeout' : 'chunk-error', chunk: c / CHUNK, frame: current && current.frame, firstInChunk: current && current.firstInChunk, attempt, error: e.message.split('\n')[0] });
      console.log(`\n[capture-v2] chunk ${c / CHUNK} failed (attempt ${attempt}): ${e.message}`);
      log(`chunk ${c / CHUNK} failed attempt ${attempt}: ${e.message}`);
      if (attempt >= 3) { await srv.close(); process.exit(1); }
    }
  }
}
process.stdout.write('\n');
await srv.close();
const wall = (Date.now() - t0) / 1000;
const sum = times.reduce((x, y) => x + y, 0);
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length / 2)].toFixed(3) : 0; };
const summary = { mode, frames: times.length, wallSec: +wall.toFixed(1), secPerFrame: +(sum / times.length).toFixed(3), median: med(times), min: +Math.min(...times).toFixed(3), max: +Math.max(...times).toFixed(3), ss: SS, ssMode: SSMODE, mb: MB,
  medianSplit: { render: med(split.map((x) => x[0])), screenshot: med(split.map((x) => x[1])), write: med(split.map((x) => x[2])) }, hangs: hangCount };
console.log(`[capture-v2] done: ${JSON.stringify(summary)}`);
log(`done ${JSON.stringify(summary)}`);
if (mode === 'bench') fs.writeFileSync(join(outDir, 'bench.json'), JSON.stringify(summary, null, 2));
process.exit(0);
