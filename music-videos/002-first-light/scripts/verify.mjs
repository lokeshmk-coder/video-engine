/*
 * Verify the finished renders. Adapted from 001-coffee-at-2am/scripts/verify.mjs.
 *
 *   node scripts/verify.mjs
 *
 *  1. timing model: every cut on a bar line (whole frame), every label
 *     change exactly on the bar line's frame, sections = analysis.json
 *  2. full film .mp4/.master.mov: 1920×1080, 30 fps, frame count, durations,
 *     AAC 320k 48 kHz; master PCM bit-identical to the WAV; the AAC's level
 *     matches the WAV (nothing re-normalised)
 *  3. Short: 1080×1920, 30 fps, 1200 frames / 40 s; audio = the WAV window
 *     with ~1 s fades (silent at both ends, untouched in the middle)
 *  4. determinism: sample frames re-rendered in a fresh browser are
 *     byte-identical to the ones in frames/
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, ID, WAV, FFMPEG, FFPROBE, loadConfig, checkWav, sha256, sha256File } from './lib/common.mjs';
import { chordAt } from '../js/timing.mjs';

checkWav();
const R = await loadConfig();
const fps = R.fps, S = R.outputs.short;
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  PASS' : '  FAIL'}  ${msg}`); if (!cond) fails++; };
const probe = (f) => JSON.parse(spawnSync(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-count_frames', '-of', 'json', f], { encoding: 'utf8' }).stdout);
const pcm = (f, extra = []) => spawnSync(FFMPEG, ['-v', 'error', '-i', f, ...extra, '-map', '0:a:0', '-f', 's24le', '-c:a', 'pcm_s24le', '-'], { maxBuffer: 1 << 30 }).stdout;
function rmsDb(f, ss, t) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'info', ...(ss != null ? ['-ss', String(ss), '-t', String(t)] : []), '-i', f, '-map', '0:a:0', '-af', 'astats=measure_perchannel=none', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = r.stderr.match(/RMS level dB: (-?[\d.]+|-inf)/);
  return m ? parseFloat(m[1]) : NaN;
}

console.log('\ntiming model');
ok(R.framesPerBar === 100 && Math.abs(R.bar * fps - 100) < 1e-9, `1 bar = ${(R.bar * fps).toFixed(6)} frames`);
ok(R.shots.every((s) => Math.abs(s.t0 * fps - Math.round(s.t0 * fps)) < 1e-6 && Math.round(s.t0 * fps) % 100 === 0), `all ${R.shots.length} cuts on bar lines (frames ${R.shots.map((s) => Math.round(s.t0 * fps)).join(', ')})`);
let labelOk = true;
for (let b = 1; b * 100 < R.frames && b <= 32; b++) {
  const before = chordAt(R, (b * 100 - 1) / fps), at = chordAt(R, (b * 100) / fps);
  if (b < 32 && (at.bar !== b || before.bar !== b - 1)) { labelOk = false; console.log(`    bar ${b}: frame ${b * 100} shows bar ${at.bar}`); }
}
ok(labelOk, 'section · chord label changes exactly on frame 100·n for every bar');
const eng = JSON.parse(fs.readFileSync(join(ROOT, 'music', 'analysis.json'), 'utf8'));
ok(eng.sections.every((s) => Math.abs(R.sections.find((x) => x.label === s.label).t0 - s.start) < 0.001), 'section starts match the engine analysis.json (±1 ms)');

console.log('\nfull film');
const MP4 = join(ROOT, 'out', `${ID}.mp4`), MOV = join(ROOT, 'out', `${ID}.master.mov`);
const wavDur = parseFloat(probe(WAV).format.duration);
for (const file of [MP4, MOV]) {
  console.log(` ${file}`);
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
  ok(v.width === 1920 && v.height === 1080 && v.codec_name === 'h264', `video ${v.width}x${v.height} ${v.codec_name} ${v.pix_fmt}`);
  ok(v.r_frame_rate === `${fps}/1`, `frame rate ${v.r_frame_rate}`);
  ok(parseInt(v.nb_read_frames, 10) === R.frames, `frames ${v.nb_read_frames} (expected ${R.frames})`);
  ok(Math.abs(parseFloat(v.duration) - R.frames / fps) < 0.001, `video ${parseFloat(v.duration).toFixed(3)} s`);
  ok(Math.abs(parseFloat(a.duration) - wavDur) < 0.03, `audio ${parseFloat(a.duration).toFixed(3)} s (WAV ${wavDur.toFixed(4)} s)`);
  if (file === MP4) ok(a.codec_name === 'aac' && a.sample_rate === '48000' && Math.abs(parseInt(a.bit_rate, 10) / 1000 - 320) < 25, `audio ${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch ${Math.round(a.bit_rate / 1000)} kb/s`);
  else ok(a.codec_name === 'pcm_s24le', `audio ${a.codec_name}`);
}
ok(sha256(pcm(MOV)) === sha256(pcm(WAV)), 'master.mov PCM bit-identical to the release WAV');
const lw = rmsDb(WAV), lm = rmsDb(MP4);
ok(Math.abs(lw - lm) < 0.1, `MP4 audio RMS ${lm.toFixed(2)} dB vs WAV ${lw.toFixed(2)} dB — not re-normalised`);

console.log('\nShort');
const SH = join(ROOT, 'out', `${ID}-short.mp4`);
const want = Math.round((S.to - S.from) * fps);
{
  const p = probe(SH);
  const v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
  ok(v.width === 1080 && v.height === 1920, `video ${v.width}x${v.height} ${v.codec_name}`);
  ok(v.r_frame_rate === `${fps}/1` && parseInt(v.nb_read_frames, 10) === want, `${v.nb_read_frames} frames @ ${v.r_frame_rate} (expected ${want} = ${S.from}–${S.to} s)`);
  ok(Math.abs(parseFloat(a.duration) - want / fps) < 0.03, `audio ${parseFloat(a.duration).toFixed(3)} s, ${a.codec_name} ${Math.round(a.bit_rate / 1000)} kb/s`);
  const head = rmsDb(SH, 0, 0.05), tail = rmsDb(SH, want / fps - 0.05, 0.05);
  const mid = rmsDb(SH, 10, 20), src = rmsDb(WAV, S.from + 10, 20);
  ok(head < -45 && tail < -45, `fades: first/last 50 ms at ${head.toFixed(1)} / ${tail.toFixed(1)} dB`);
  ok(Math.abs(mid - src) < 0.1, `middle 20 s ${mid.toFixed(2)} dB vs WAV ${src.toFixed(2)} dB — untouched between the fades`);
}

console.log('\ndeterminism (fresh re-render of sample frames)');
for (const [layout, sample] of [['land', [0, 150, 412, 1000, 1700, 2000, 2200, 2700, 3150, 3290]], ['vert', [0, 300, 500, 900, 1199]]]) {
  const f0 = layout === 'vert' ? Math.round(S.from * fps) : 0;
  const tag = `_determinism-${layout}`, dir = join(ROOT, 'review', tag);
  fs.rmSync(dir, { recursive: true, force: true });
  const times = sample.map((i) => ((f0 + i) / fps).toFixed(6)).join(',');
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'capture.mjs'), '--layout', layout, '--times', times, '--tag', tag, '--workers', '3'], { encoding: 'utf8' });
  if (r.status !== 0) { console.log(r.stdout, r.stderr); ok(false, `${layout} capture`); continue; }
  let same = 0;
  for (const i of sample) {
    const f = join(dir, `t${((f0 + i) / fps).toFixed(2).padStart(6, '0')}.png`);
    if (fs.existsSync(f) && sha256File(f) === sha256File(join(ROOT, 'frames', layout, `f${String(i).padStart(6, '0')}.png`))) same++;
    else console.log(`    differs: ${layout} frame ${i}`);
  }
  ok(same === sample.length, `${layout}: ${same}/${sample.length} frames byte-identical to the full render`);
}

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
