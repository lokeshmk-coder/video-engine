/*
 * Loudness-target production copy of a narration (OFFPAGE NOW 005): one static gain to reach the target
 * integrated loudness, then a peak limiter at 4x oversampling that only acts on the samples that would
 * otherwise exceed the ceiling (true-peak safe), then padding with digital silence to the picture length.
 * The input file is only read. Dynamics: no compression, no EQ, no normalisation filter (loudnorm is not used).
 *
 *   node scripts/now/master-loudness.mjs --in <wav> --out <wav> [--target -14] [--ceiling -1.5] [--pad-to 84.1]
 * Writes <out> and <out>.report.json (gain, limiter activity, loudness/true peak before and after, hashes).
 */
import fs from 'node:fs';
import { dirname, resolve } from 'node:path';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File } from '../../../tools/lib/common.mjs';

const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const IN = resolve(arg('--in')), OUT = resolve(arg('--out')), TARGET = Number(arg('--target', '-14')), CEIL = Number(arg('--ceiling', '-1.5')), PAD = Number(arg('--pad-to', '0'));
if (!fs.existsSync(IN)) { console.error('missing --in'); process.exit(2); }
if (fs.existsSync(OUT) && !argv.includes('--force')) { console.error(`[master] REFUSING: ${OUT} exists`); process.exit(1); }
ensureDir(dirname(OUT));
const inSha = sha256File(IN);
function measure(f) {
  const e = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', f, '-filter_complex', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']).stderr;
  const g = (re) => +e.match(re).pop().match(/-?[\d.]+/)[0];
  return { I: g(/I:\s+(-?[\d.]+) LUFS/g), LRA: g(/LRA:\s+(-?[\d.]+) LU/g), TP: g(/Peak:\s+(-?[\d.]+) dBFS/g) };
}
const pcm = (f, extra = []) => { const b = sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, ...extra, '-f', 'f32le', '-acodec', 'pcm_f32le', '-'], { encoding: 'buffer' }).stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const before = measure(IN);
const lin = Math.pow(10, CEIL / 20);
let gain = TARGET - before.I, after = null, tmp = OUT + '.tmp.wav';
for (let k = 0; k < 5; k++) {
  const pad = PAD > 0 ? `,apad=whole_dur=${PAD}` : '';
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', IN, '-af', `aresample=192000,volume=${gain.toFixed(3)}dB,alimiter=limit=${lin.toFixed(5)}:attack=3:release=60:level=false:asc=false,aresample=48000${pad}`, '-c:a', 'pcm_s24le', '-ar', '48000', tmp]);
  after = measure(tmp);
  if (Math.abs(after.I - TARGET) <= 0.1) break;
  gain += TARGET - after.I;
}
fs.renameSync(tmp, OUT);
// limiter activity: oversampled samples whose gained level exceeded the ceiling (what the limiter had to touch)
const x = pcm(IN, ['-af', 'aresample=192000']), g = Math.pow(10, gain / 20);
let over = 0, maxOver = 0; for (const v of x) { const a = Math.abs(v * g); if (a > lin) { over++; maxOver = Math.max(maxOver, 20 * Math.log10(a / lin)); } }
const y = pcm(OUT); let clip = 0; for (const v of y) if (Math.abs(v) >= 0.99997) clip++;
const report = {
  input: { file: IN, sha256: inSha, ...before }, output: { file: OUT, sha256: sha256File(OUT), duration: +probeDuration(OUT).toFixed(3), format: 'PCM 24-bit 48 kHz stereo', ...after, clippedSamples: clip },
  processing: { staticGainDb: +gain.toFixed(2), limiter: { ceilingDbfs: CEIL, oversampling: '4x (192 kHz)', attackMs: 3, releaseMs: 60, samplesOverCeilingBeforeLimiting: over, shareOfSamples: +(over / x.length * 100).toFixed(4) + '%', maxReductionDb: +maxOver.toFixed(2) }, padTo: PAD || null, notUsed: 'no compression, no EQ, no loudnorm' },
  target: { integratedLUFS: TARGET, truePeakMax: -1.0 }, inputUnchanged: sha256File(IN) === inSha,
};
fs.writeFileSync(OUT.replace(/\.wav$/, '') + '.report.json', JSON.stringify(report, null, 1) + '\n');
console.log(`[master] ${before.I} LUFS / ${before.TP} dBTP -> ${after.I} LUFS / ${after.TP} dBTP (LRA ${before.LRA} -> ${after.LRA}); gain ${gain.toFixed(2)} dB; limiter touched ${report.processing.limiter.shareOfSamples} of samples, max ${maxOver.toFixed(2)} dB; clipped ${clip}; input unchanged ${report.inputUnchanged}`);
