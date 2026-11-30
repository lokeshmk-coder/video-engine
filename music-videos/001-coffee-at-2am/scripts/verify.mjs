/*
 * Verify the finished render.
 *
 *   node scripts/verify.mjs
 *
 *  1. duration / resolution / fps / frame count of out/*.mp4 and *.master.mov
 *  2. audio present, both streams start at 0 and last as long as the WAV
 *  3. the master's PCM decodes bit-identical to the release WAV
 *  4. determinism: re-renders sample frames in a fresh browser and compares
 *     their PNG bytes with the ones in frames/
 *  5. git: nothing outside this folder is modified
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = require('ffmpeg-static');
const FFPROBE = require('ffprobe-static').path;
const tl = JSON.parse(fs.readFileSync(join(ROOT, 'music', 'timeline.json'), 'utf8'));
const WAV = join(ROOT, 'audio', '001-coffee-at-2am.wav');
const MP4 = join(ROOT, 'out', '001-coffee-at-2am.mp4');
const MOV = join(ROOT, 'out', '001-coffee-at-2am.master.mov');
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  PASS' : '  FAIL'}  ${msg}`); if (!cond) fails++; };

function probe(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' });
  return JSON.parse(r.stdout);
}
function pcmHash(file) {
  const r = spawnSync(FFMPEG, ['-v', 'error', '-i', file, '-map', '0:a:0', '-f', 's24le', '-c:a', 'pcm_s24le', '-'], { maxBuffer: 1 << 30 });
  return crypto.createHash('sha256').update(r.stdout).digest('hex');
}

for (const file of [MP4, MOV]) {
  console.log(`\n${file}`);
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
  ok(v && v.width === 1920 && v.height === 1080, `video ${v && v.width}x${v && v.height} (${v && v.codec_name})`);
  ok(v && v.r_frame_rate === `${tl.fps}/1`, `frame rate ${v && v.r_frame_rate}`);
  ok(v && parseInt(v.nb_frames, 10) === tl.frames, `frames ${v && v.nb_frames} (expected ${tl.frames})`);
  ok(!!a, `audio stream present (${a && a.codec_name}, ${a && a.sample_rate} Hz, ${a && a.channels} ch)`);
  const vd = parseFloat(v.duration), ad = parseFloat(a.duration);
  ok(Math.abs(vd - tl.audioSeconds) < 1 / tl.fps, `video duration ${vd.toFixed(3)} s vs audio ${tl.audioSeconds.toFixed(3)} s`);
  ok(Math.abs(ad - tl.audioSeconds) < 0.03, `audio duration ${ad.toFixed(3)} s`);
  ok(Math.abs(parseFloat(v.start_time)) < 0.001 && Math.abs(parseFloat(a.start_time)) < 0.03, `streams start together (v ${v.start_time}, a ${a.start_time})`);
}

console.log('\naudio fidelity');
const ref = pcmHash(WAV), mov = pcmHash(MOV);
ok(ref === mov, `master.mov PCM bit-identical to release WAV (${mov.slice(0, 16)}…)`);

console.log('\ndeterminism (fresh re-render of sample frames)');
const sample = [0, 180, 523, 700, 880, 1000, 1222, 1400, 1760, 1900];
const dir = join(ROOT, 'review', '_determinism');
fs.rmSync(dir, { recursive: true, force: true });
const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'capture.mjs'), '--times', sample.map((i) => (i / tl.fps).toFixed(6)).join(','), '--tag', '_determinism', '--workers', '3'], { encoding: 'utf8' });
if (r.status !== 0) { console.log(r.stdout, r.stderr); ok(false, 'capture for determinism check'); }
const shots = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
let same = 0;
for (const [k, f] of shots.entries()) {
  const i = Math.round(parseFloat(f.slice(1, -4)) * tl.fps);
  const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  const eq = h(join(dir, f)) === h(join(ROOT, 'frames', `f${String(i).padStart(6, '0')}.png`));
  if (eq) same++; else console.log(`    differs: frame ${i}`);
}
ok(same === sample.length, `${same}/${sample.length} frames byte-identical to the full render`);

console.log('\ngit');
const g = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
const outside = g.filter((l) => !l.includes('music-videos/') && !l.includes('_corrupted-vo-backup-20260926'));
ok(outside.length === 0, `no changes outside music-videos/ ${outside.length ? outside.join('; ') : ''}`);
ok(!g.some((l) => /^( M|M |MM| D|D )/.test(l)), 'no tracked file modified or deleted');

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
