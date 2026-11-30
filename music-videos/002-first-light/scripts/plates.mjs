/*
 * Plates: each shot's footage, cut, re-timed and scaled into a cached JPEG
 * sequence the browser renderer reads frame-by-frame (Playwright's Chromium
 * has no H.264 decoder, and stills make every frame seek exact and free).
 *
 *   node scripts/plates.mjs              full-size plates → plates/
 *   node scripts/plates.mjs --scale 0.5  half-size plates → plates-preview/ (fast drafts)
 *   --only C1,C2   rebuild just these shots   --jobs N   parallel ffmpeg (default 2)
 *
 * Plate frame k of a shot is film frame f0+k, and shows source time
 *   in + ((f0+k)/fps − t0) · speed
 * (t0 = the shot's bar line). Speed ≠ 1 is re-timed with ffmpeg's
 * frame-blending `framerate` filter, so half-speed timelapses stay smooth.
 *
 * landscape: cover-scaled to 1920×1080 × plates.margin (motion headroom).
 * vertical (only shots inside the Short's window): scaled to 1920·margin
 *   high, then a horizontal band is kept that covers a "smart centre"
 *   track: the brightness-weighted centroid of each frame (the sun / the
 *   brightest sky), smoothed over smartCrop.smoothSec, pulled toward the
 *   middle by (1 − smartCrop.strength). The renderer pans along it per frame.
 *
 * Cached per shot+orientation by a hash of everything that shapes the
 * pixels; unchanged shots are skipped. Writes <dir>/manifest.json.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { ROOT, FFMPEG, loadConfig, sha256 } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const SCALE = parseFloat(arg('--scale', '1'));
const JOBS = parseInt(arg('--jobs', '2'), 10);
const ONLY = arg('--only', '') ? arg('--only').split(',') : null;
const DIR = join(ROOT, SCALE === 1 ? 'plates' : 'plates-preview');
const VERSION = 4; // bump when the filter chain changes
fs.mkdirSync(DIR, { recursive: true });

const R = await loadConfig();
const man = JSON.parse(fs.readFileSync(join(ROOT, 'footage', 'footage.json'), 'utf8'));
const fps = R.fps, M = R.plates.margin;
const even = (x) => 2 * Math.round(x / 2);
const LW = even(1920 * M * SCALE), LH = even(1080 * M * SCALE);
const VH = even(1920 * M * SCALE), VW = even(1080 * M * SCALE);
const short = R.outputs.short;

function probeDuration(file) {
  const m = spawnSync(FFMPEG, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
}

function run(args, { capture = false } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: ['ignore', capture ? 'pipe' : 'ignore', 'pipe'] });
    const chunks = []; let err = '';
    if (capture) p.stdout.on('data', (d) => chunks.push(d));
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error(`ffmpeg ${code}: ${err.slice(-800)}`))));
  });
}

/** -ss/-t + re-time chain shared by every extraction of a shot. */
function timing(shot, f0, n) {
  const src = shot.in + (f0 / fps - shot.t0) * shot.speed;
  const srcLen = (n / fps) * shot.speed + 0.5;
  const pre = ['-ss', src.toFixed(4), '-t', srcLen.toFixed(4), '-i', join(ROOT, man[shot.clip].file)];
  const retime = `setpts=(PTS-STARTPTS)/${shot.speed}`;
  const rate = shot.speed < 1 || Math.abs(man[shot.clip].fps - fps) > 0.01 ? `framerate=fps=${fps}:interp_start=0:interp_end=255` : `fps=${fps}`;
  return { src, pre, retime, rate };
}

async function focusTrack(shot, f0, n) {
  const { pre, retime, rate } = timing(shot, f0, n);
  const w = 192, h = 108;
  const buf = await run([...pre, '-vf', `${retime},scale=${w}:${h},${rate},format=gray`, '-frames:v', String(n), '-f', 'rawvideo', '-'], { capture: true });
  const got = Math.floor(buf.length / (w * h));
  const xs = [];
  for (let k = 0; k < got; k++) {
    let sw = 0, sx = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = buf[k * w * h + y * w + x] / 255; const p = v ** 6; sw += p; sx += p * (x + 0.5);
    }
    xs.push(sw > 0 ? sx / sw / w : 0.5);
  }
  while (xs.length < n) xs.push(xs[xs.length - 1] ?? 0.5);
  // gaussian smoothing (edge-clamped), then pull toward centre
  const sig = R.smartCrop.smoothSec * fps, rad = Math.ceil(sig * 3);
  return xs.map((_, k) => {
    let a = 0, ws = 0;
    for (let d = -rad; d <= rad; d++) { const g = Math.exp(-(d * d) / (2 * sig * sig)); a += g * xs[Math.max(0, Math.min(n - 1, k + d))]; ws += g; }
    return 0.5 + (shot.cropStrength ?? R.smartCrop.strength) * (a / ws - 0.5);
  });
}

async function buildShot(shot) {
  const m = man[shot.clip];
  if (!m) throw new Error(`${shot.id}: ${shot.clip} not downloaded (fetch-footage.mjs get ${shot.clip})`);
  const f0 = Math.ceil(shot.p0 * fps - 1e-6), f1 = Math.ceil(shot.p1 * fps - 1e-6) - 1, n = f1 - f0 + 1;
  const { src } = timing(shot, f0, n);
  const srcEnd = shot.in + (f1 / fps - shot.t0) * shot.speed;
  const dur = probeDuration(join(ROOT, m.file));
  if (src < 0) throw new Error(`${shot.id}: needs source from ${src.toFixed(2)} s — raise 'in' to ≥ ${(shot.in - src).toFixed(2)}`);
  if (srcEnd > dur - 0.05) throw new Error(`${shot.id}: needs source up to ${srcEnd.toFixed(2)} s but ${shot.clip} is ${dur.toFixed(2)} s — lower 'in' or 'speed'`);
  const entry = { id: shot.id, f0, f1, n, src: [+src.toFixed(3), +srcEnd.toFixed(3)] };
  const inShort = shot.p1 > short.from && shot.p0 < short.to;
  const srcW = m.width, srcH = m.height;

  for (const orient of inShort ? ['land', 'vert'] : ['land']) {
    const out = join(DIR, shot.id, orient);
    // cache key from the inputs alone, so a cached vertical plate skips the focus-track pass
    const hash = sha256(JSON.stringify({
      VERSION, orient, sha: m.sha256, src: entry.src, speed: shot.speed, n, q: R.plates.jpegQ,
      size: orient === 'land' ? [LW, LH] : [VW, VH, R.smartCrop, shot.cropStrength],
    })).slice(0, 16);
    const metaFile = join(out, 'meta.json');
    const cached = fs.existsSync(metaFile) && JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    const have = fs.existsSync(out) ? fs.readdirSync(out).filter((f) => f.endsWith('.jpg')).length : 0;
    if (cached && cached.hash === hash && have === n) {
      entry[orient] = cached.entry;
      console.log(`  ${shot.id}/${orient} cached (${n} frames ${cached.entry.w}x${cached.entry.h})`);
      continue;
    }
    let w, h, extra = {}, vf;
    const { pre, retime, rate } = timing(shot, f0, n);
    if (orient === 'land') {
      w = LW; h = LH;
      vf = `${retime},scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},${rate}`;
    } else {
      const fullW = even((srcW * VH) / srcH);
      const track = await focusTrack(shot, f0, n);
      const lefts = track.map((fx) => Math.max(0, Math.min(fullW - VW, fx * fullW - VW / 2)));
      const L = Math.floor(Math.min(...lefts) / 2) * 2, Rr = Math.min(fullW, even(Math.max(...lefts) + VW + 1));
      w = Rr - L; h = VH;
      extra = { cropW: VW, offsets: lefts.map((x) => +(x - L).toFixed(2)), focus: track.map((x) => +x.toFixed(4)) };
      vf = `${retime},scale=${fullW}:${VH}:flags=lanczos,crop=${w}:${h}:${L}:0,${rate}`;
    }
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    const t = Date.now();
    await run([...pre, '-vf', vf, '-frames:v', String(n), '-q:v', String(R.plates.jpegQ), '-start_number', '0', join(out, 'f%05d.jpg')]);
    let got = fs.readdirSync(out).filter((f) => f.endsWith('.jpg')).length;
    // the source can run a frame short after re-timing: pad with the last frame
    for (; got < n; got++) fs.copyFileSync(join(out, `f${String(got - 1).padStart(5, '0')}.jpg`), join(out, `f${String(got).padStart(5, '0')}.jpg`));
    if (got !== n) throw new Error(`${shot.id}/${orient}: ${got} frames, expected ${n}`);
    const e = { dir: `${shot.id}/${orient}`, w, h, ...extra };
    fs.writeFileSync(metaFile, JSON.stringify({ hash, entry: e }));
    entry[orient] = e;
    console.log(`  ${shot.id}/${orient} built: ${n} frames ${w}x${h}, src ${entry.src[0]}–${entry.src[1]} s (${((Date.now() - t) / 1000).toFixed(0)} s)`);
  }
  return entry;
}

const t0 = Date.now();
const prev = fs.existsSync(join(DIR, 'manifest.json')) ? JSON.parse(fs.readFileSync(join(DIR, 'manifest.json'), 'utf8')) : { shots: {} };
const todo = R.shots.filter((s) => !ONLY || ONLY.includes(s.id));
const results = { ...prev.shots };
let next = 0;
await Promise.all(Array.from({ length: Math.min(JOBS, todo.length) }, async () => {
  while (next < todo.length) { const s = todo[next++]; results[s.id] = await buildShot(s); }
}));
const shots = Object.fromEntries(R.shots.map((s) => [s.id, results[s.id]]).filter(([, v]) => v));
fs.writeFileSync(join(DIR, 'manifest.json'), JSON.stringify({ scale: SCALE, margin: M, fps, shots }));
console.log(`[plates] ${Object.keys(shots).length}/${R.shots.length} shots → ${DIR} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
