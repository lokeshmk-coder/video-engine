/*
 * Doodle pipeline: final mix. The frozen VO stem (audio/<id>/vo.wav) is never modified.
 *   audio/<id>/sfx.wav   cues alone      audio/<id>/bed.wav   ducked music bed
 *   audio/<id>/mix.wav   VO + SFX + bed, two-pass loudnorm to -14 LUFS, true peak <= -1 dBFS
 *   audio/<id>/mix.report.json
 *
 *   node doodle/scripts/mix.mjs [--episode hidden-n01]
 * Cues: EP.sfx in doodle/episodes/<episode>.js (word-anchored). Bed: static 12 dB under the VO
 * plus a VO-keyed duck -> about 20 dB under while the narrator speaks.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { join } from 'node:path';
import { ROOT, FFMPEG, sh, probeDuration, sha256File } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--episode', 'hidden-n01');
const timing = JSON.parse(fs.readFileSync(join(ROOT, 'doodle', 'episodes', `${EP}.timing.json`), 'utf8'));
const AUD = join(ROOT, 'audio', timing.id), VO = join(AUD, 'vo.wav');
const TARGET = { I: -14, TP: -1 }, UNDER = 12, UNDER_MIN = 18;

const actual = sha256File(VO);
if (actual !== timing.sha256) { console.error(`[GUARD] REFUSING: vo.wav sha256 ${actual} != frozen ${timing.sha256}`); process.exit(1); }
const sandbox = { DOODLE_TIMING: timing }; sandbox.window = sandbox; vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(join(ROOT, 'doodle', 'episodes', `${EP}.js`), 'utf8'), sandbox);
const all = sandbox.DOODLE_EP.sfx;

const dur = probeDuration(VO);
const ff = (a, o) => sh(FFMPEG, ['-hide_banner', '-nostats', '-y', ...a], o);
function measure(file) {
  const r = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true });
  const s = r.stderr.split('Summary:').pop(), num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/), truePeak: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}

// ---- SFX stem ----
const has = (c) => fs.existsSync(join(AUD, 'sfx', `${c.name}.mp3`));
const cues = all.filter(has), missing = [...new Set(all.filter((c) => !has(c)).map((c) => c.name))];
if (missing.length) console.warn(`[mix] missing SFX (skipped): ${missing.join(', ')}`);
const sfxWav = join(AUD, 'sfx.wav');
{
  const inputs = ['-f', 'lavfi', '-t', dur.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo'], chains = [];
  cues.forEach((c, i) => {
    inputs.push('-i', join(AUD, 'sfx', `${c.name}.mp3`));
    const ms = Math.round(c.at * 1000), d = c.dur ? `atrim=0:${c.dur},` : '', fade = c.fade ? `afade=t=out:st=${Math.max(0, (c.dur || 2) - c.fade)}:d=${c.fade},` : '';
    chains.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,${d}${fade}volume=${c.gain}dB,adelay=${ms}|${ms}[c${i}]`);
  });
  chains.push(`${['[0:a]', ...cues.map((_, i) => `[c${i}]`)].join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=first[out]`);
  ff([...inputs, '-filter_complex', chains.join(';'), '-map', '[out]', '-c:a', 'pcm_s16le', '-ar', '48000', sfxWav]);
}

// ---- music bed ----
const bedSrc = join(AUD, 'music_bed.mp3'), bedWav = join(AUD, 'bed.wav');
let bed = null;
if (fs.existsSync(bedSrc)) {
  const voL = measure(VO).integrated, raw = join(AUD, '_bed_raw.wav');
  const fits = probeDuration(bedSrc) >= dur - 3;
  ff([...(fits ? [] : ['-stream_loop', '-1']), '-i', bedSrc, '-t', dur.toFixed(3), '-af', `aresample=48000,aformat=channel_layouts=stereo${fits ? `,apad=whole_dur=${dur.toFixed(3)}` : ''}`, '-c:a', 'pcm_s16le', raw]);
  const gain = (voL - UNDER) - measure(raw).integrated;
  ff(['-i', raw, '-i', VO, '-filter_complex',
    `[0:a]volume=${gain.toFixed(2)}dB,afade=t=in:d=0.6,afade=t=out:st=${(dur - 2.5).toFixed(2)}:d=2.5[b];[b][1:a]sidechaincompress=threshold=0.02:ratio=4:attack=60:release=500:makeup=1[out]`,
    '-map', '[out]', '-c:a', 'pcm_s16le', bedWav]);
  fs.unlinkSync(raw);
  bed = { voIntegrated: voL, bedIntegrated: measure(bedWav).integrated };
  bed.underVoDb = +(bed.voIntegrated - bed.bedIntegrated).toFixed(1);
} else console.warn('[mix] no music_bed.mp3: VO + SFX only');

// ---- mix + two-pass loudnorm ----
const pre = join(AUD, '_premix.wav');
ff(['-i', VO, '-i', sfxWav, ...(bed ? ['-i', bedWav] : []), '-filter_complex', `amix=inputs=${bed ? 3 : 2}:normalize=0:duration=first[m]`, '-map', '[m]', '-c:a', 'pcm_f32le', pre]);
const ln = `loudnorm=I=${TARGET.I}:TP=${TARGET.TP - 0.5}:LRA=11`;
const p1 = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', pre, '-af', `${ln}:print_format=json`, '-f', 'null', '-'], { allowFail: true });
const j = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
const mixWav = join(AUD, 'mix.wav');
ff(['-i', pre, '-af', `${ln}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000,aformat=channel_layouts=stereo`, '-c:a', 'pcm_s16le', '-ar', '48000', mixWav]);
fs.unlinkSync(pre);
const report = { target: { integrated: TARGET.I, truePeakMax: TARGET.TP }, mix: measure(mixWav), vo: measure(VO), voSha256: actual, duration: +probeDuration(mixWav).toFixed(3), sfxCues: cues.length, missing, bed };
report.ok = Math.abs(report.mix.integrated - TARGET.I) <= 0.5 && report.mix.truePeak <= TARGET.TP && (!bed || bed.underVoDb >= UNDER_MIN) && !missing.length;
fs.writeFileSync(join(AUD, 'mix.report.json'), JSON.stringify(report, null, 2));
console.log(`[mix] ${JSON.stringify(report)}`);
