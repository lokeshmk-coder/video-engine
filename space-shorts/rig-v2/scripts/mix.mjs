/*
 * FINAL MIX for a rig-v2 episode. The VO stem (audio/<id>/vo.wav) is never
 * modified; everything is written alongside it:
 *   audio/<id>/sfx.wav     the SFX cues alone (VO length)
 *   audio/<id>/bed.wav     the music bed after ducking (if audio/<id>/music_bed.mp3 exists)
 *   audio/<id>/mix.wav     VO + SFX + bed, two-pass loudnorm to the series target
 *   audio/<id>/mix.report.json   loudness readings (integrated, LRA, true peak, bed-under-VO)
 *
 *   node rig-v2/scripts/mix.mjs [--video phone-02-upi]
 *
 * Cues: CONFIG.sfx(B) -> [{ name, at, gain (dB), dur?, fade? }] — word-anchored in the config.
 * Bed: static level so its loudness sits >= 12 dB under the VO, plus a sidechain
 * duck keyed by the VO (extra ~6 dB while she speaks).
 * Target: PHONE2.loudness (-14 LUFS integrated, true peak <= -1 dBFS).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, FFMPEG, sh, loadConfig, probeDuration, sha256File } from '../../scripts/lib/common.mjs';
import { PHONE2 } from '../ui/series-v2.js';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-upi');
const AUD = join(ROOT, 'audio', VIDEO);
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const timing = JSON.parse(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.timing.json`), 'utf8'));
const B = timing.beats;
Object.defineProperty(B, '_lines', { value: timing.lines || [], enumerable: false });
const VO = join(AUD, 'vo.wav');

// sha256 guard: a frozen VO must be the exact take every timing was derived from
if (CONFIG.vo && CONFIG.vo.frozen && CONFIG.vo.frozenSha256) {
  const actual = sha256File(VO);
  if (actual !== CONFIG.vo.frozenSha256) { console.error(`[GUARD] REFUSING: ${VO} sha256 ${actual} != vo.frozenSha256 ${CONFIG.vo.frozenSha256}`); process.exit(1); }
}
const dur = probeDuration(VO);
const ff = (args, opt) => sh(FFMPEG, ['-hide_banner', '-nostats', '-y', ...args], opt);

function measure(file) {
  const r = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true });
  const s = r.stderr.split('Summary:').pop();
  const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/), truePeak: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}

// ---- SFX stem ----
const cues = CONFIG.sfx(B).filter((c) => fs.existsSync(join(AUD, 'sfx', `${c.name}.mp3`)));
const missing = CONFIG.sfx(B).filter((c) => !fs.existsSync(join(AUD, 'sfx', `${c.name}.mp3`)));
if (missing.length) console.warn(`[mix] missing SFX files (skipped): ${[...new Set(missing.map((c) => c.name))].join(', ')}`);
const sfxWav = join(AUD, 'sfx.wav');
{
  const inputs = ['-f', 'lavfi', '-t', dur.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo'];
  const chains = [];
  cues.forEach((c, i) => {
    inputs.push('-i', join(AUD, 'sfx', `${c.name}.mp3`));
    const ms = Math.max(0, Math.round(c.at * 1000));
    const d = c.dur ? `atrim=0:${c.dur},` : '';
    const fade = c.fade ? `afade=t=out:st=${Math.max(0, (c.dur || 2) - c.fade)}:d=${c.fade},` : '';
    chains.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,${d}${fade}volume=${c.gain}dB,adelay=${ms}|${ms}[c${i}]`);
  });
  const mixIn = ['[0:a]', ...cues.map((_, i) => `[c${i}]`)].join('');
  chains.push(`${mixIn}amix=inputs=${cues.length + 1}:normalize=0:duration=first[out]`);
  ff([...inputs, '-filter_complex', chains.join(';'), '-map', '[out]', '-c:a', 'pcm_s16le', '-ar', '48000', sfxWav]);
}

// ---- music bed (optional) ----
const bedSrc = join(AUD, 'music_bed.mp3');
const bedWav = join(AUD, 'bed.wav');
let bed = null;
if (fs.existsSync(bedSrc)) {
  const voL = measure(VO).integrated;
  const raw = join(AUD, '_bed_raw.wav');
  // a bed within 3 s of the VO length is padded, not looped (-stream_loop can hang ffmpeg at the seam); the fade-out hides the pad
  const fits = probeDuration(bedSrc) >= dur - 3;
  ff([...(fits ? [] : ['-stream_loop', '-1']), '-i', bedSrc, '-t', dur.toFixed(3), '-af', `aresample=48000,aformat=channel_layouts=stereo${fits ? `,apad=whole_dur=${dur.toFixed(3)}` : ''}`, '-c:a', 'pcm_s16le', raw]);
  const bedL = measure(raw).integrated;
  const UNDER = (CONFIG.mix && CONFIG.mix.bedUnderDb) || 15;
  const gain = (voL - UNDER) - bedL;        // static: UNDER dB under the VO (default 15), the duck adds more under speech
  ff(['-i', raw, '-i', VO, '-filter_complex',
    `[0:a]volume=${gain.toFixed(2)}dB,afade=t=in:d=2,afade=t=out:st=${(dur - 3).toFixed(2)}:d=3[b];[b][1:a]sidechaincompress=threshold=0.02:ratio=4:attack=60:release=500:makeup=1[out]`,
    '-map', '[out]', '-c:a', 'pcm_s16le', bedWav]);
  fs.unlinkSync(raw);
  bed = { voIntegrated: voL, bedIntegrated: measure(bedWav).integrated };
  bed.underVoDb = +(bed.voIntegrated - bed.bedIntegrated).toFixed(1);
}

// ---- mix + two-pass loudnorm ----
const pre = join(AUD, '_premix.wav');
const ins = ['-i', VO, '-i', sfxWav, ...(bed ? ['-i', bedWav] : [])];
ff([...ins, '-filter_complex', `amix=inputs=${bed ? 3 : 2}:normalize=0:duration=first[m]`, '-map', '[m]', '-c:a', 'pcm_f32le', pre]);
const { integratedLufs: I, truePeakDb: TP } = PHONE2.loudness;
const p1 = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', pre, '-af', `loudnorm=I=${I}:TP=${TP - 0.5}:LRA=11:print_format=json`, '-f', 'null', '-'], { allowFail: true });
const j = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
const mixWav = join(AUD, 'mix.wav');
ff(['-i', pre, '-af', `loudnorm=I=${I}:TP=${TP - 0.5}:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000,aformat=channel_layouts=stereo`, '-c:a', 'pcm_s16le', '-ar', '48000', mixWav]);
fs.unlinkSync(pre);
const report = { target: { integrated: I, truePeakMax: TP }, mix: measure(mixWav), vo: measure(VO), sfxCues: cues.length, bed };
report.ok = report.mix.integrated != null && Math.abs(report.mix.integrated - I) <= 0.5 && report.mix.truePeak <= TP && (!bed || bed.underVoDb >= ((CONFIG.mix && CONFIG.mix.bedUnderMin) || 12));
fs.writeFileSync(join(AUD, 'mix.report.json'), JSON.stringify(report, null, 2));
console.log(`[mix] ${JSON.stringify(report)}`);
