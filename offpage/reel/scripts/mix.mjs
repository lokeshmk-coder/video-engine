/*
 * OFFPAGE NOW audio mix: narration over the fitted music bed, ducked from the word timestamps.
 * The narration and music files are inputs only; nothing upstream is modified.
 *
 *   node scripts/mix.mjs --reel <id> (--audition <voice> | --final) --palette <clock|strings|pulse>
 *   -> out/audio/<id>/<voice>/<palette>/
 *        mix.wav            narration + ducked bed, two-pass loudnorm: -14 LUFS, true peak <= -2 dBTP
 *        bed.wav            the bed as it sits in the mix (gain envelope applied, before loudnorm)
 *        music-only.wav     the composed bed trimmed to the reel length, -14 LUFS (no ducking)
 *        narration-only.wav the narration, -14 LUFS
 *        mix.report.json    levels, envelope, bed-under-voice measured during speech
 *
 * Envelope (dB on the bed, after a static gain that puts it UNDER dB below the narration):
 *   speech (word spans merged across gaps < MERGE s, padded) -> DUCK; between sentences -> 0;
 *   after the last word -> rises to LIFT at the logo hit, for the outro.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, sh, ensureDir, sha256File } from '../../tools/lib/common.mjs';
import { STANDARDS } from '../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', '2026-11-19-shenzhen'), final = argv.includes('--final');
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const vkey = final ? voices.primary : arg('--audition'), palette = arg('--palette', 'clock');
if (!vkey) { console.error('[mix] --audition <voice> or --final'); process.exit(1); }
const NAR = final ? join(REEL, 'narration', 'final', id) : join(REEL, 'narration', 'auditions', id, vkey);
const timing = JSON.parse(fs.readFileSync(join(NAR, 'timing.json'), 'utf8'));
if (sha256File(join(NAR, 'narration.wav')) !== timing.sha256) { console.error('[mix] REFUSING: narration.wav does not match its timing.json sha256'); process.exit(1); }
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${vkey}.json`), 'utf8'));
if (plan.narration.sha256 !== timing.sha256) { console.error('[mix] REFUSING: the music plan was fitted to a different narration (run fit-music.mjs again)'); process.exit(1); }
const render = plan.renders[palette];
if (!render) { console.error(`[mix] no "${palette}" render in the plan`); process.exit(1); }
const MUSIC = join(REEL, render.wav.replace(/^reel\//, ''));
const OUT = ensureDir(join(REEL, 'out', 'audio', id, vkey, palette));
// --sfx <wav>: optional sound-effects bed (scripts/now/sfx-bed.mjs, NOW 004 revision 2), summed at unity gain
// with the narration and the ducked music before loudness normalisation; the pre-normalisation sum is kept as
// mix-prenorm.wav. Without it, this script behaves exactly as before.
const SFX = arg('--sfx') ? join(REEL, arg('--sfx')) : null;
const D = plan.end, UNDER = 12, DUCK = -6, VOICE_OVER_BED = 21, LIFT = 6, MERGE = 0.9, PAD_IN = 0.2, PAD_OUT = 0.3, RAMP = 0.25, TARGET = { I: STANDARDS.loudness.integratedLufs, TP: -2.0 };

const ff = (a) => sh(FFMPEG, ['-hide_banner', '-nostats', '-y', ...a]);
function measure(file) {
  const s = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr.split('Summary:').pop().replace(/\r/g, '');
  const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/), truePeak: num(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/) };
}
function loudnorm(input, output) {           // two-pass, linear: one gain, no dynamic processing
  const p1 = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', input, '-af', `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=20:print_format=json`, '-f', 'null', '-'], { allowFail: true }).stderr;
  const j = JSON.parse(p1.slice(p1.lastIndexOf('{'), p1.lastIndexOf('}') + 1));
  ff(['-i', input, '-af', `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=20:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, '-ar', '48000', '-c:a', 'pcm_s24le', output]);   // -ar, not an aresample filter: ffmpeg 6 fails to reinitialise after linear loudnorm
  return { ...j, linear: true };
}

// 1. inputs at the reel length
const nar = join(OUT, '_nar.wav'), mus = join(OUT, '_mus.wav');
ff(['-i', join(NAR, 'narration.wav'), '-af', `aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${D}`, '-t', String(D), '-c:a', 'pcm_s24le', nar]);
ff(['-i', MUSIC, '-af', `aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${D},afade=t=out:st=${(D - 0.4).toFixed(3)}:d=0.4`, '-t', String(D), '-c:a', 'pcm_s24le', mus]);

// 2. static bed gain: the bed's loudness UNDER dB below the narration's
const nL = measure(nar).integrated, mL = measure(mus).integrated, g = (nL - UNDER) - mL;

// 3. speech regions; each region's duck is set from the measured levels, so the bed sits at least
//    VOICE_OVER_BED dB under the narration however much the music has built (DUCK is the minimum dip)
const pcm = (file) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4); };
const rms = (x, a, b) => { let s = 0, n = 0; for (let i = Math.max(0, Math.floor(a * 8000)); i < Math.min(x.length, b * 8000); i++) { s += x[i] * x[i]; n++; } return Math.sqrt(s / Math.max(1, n)); };
const N0 = pcm(nar), M0 = pcm(mus), db = (x) => 20 * Math.log10(Math.max(1e-9, x));
// one region per line; its duck comes from that line's own levels
const regions = timing.lines.map((l) => [Math.max(0, l.start - PAD_IN), l.end + PAD_OUT]);
const ducks = timing.lines.map((l) => { const under = db(rms(N0, l.start, l.end)) - (db(rms(M0, l.start, l.end)) + g); return +Math.min(DUCK, under - VOICE_OVER_BED).toFixed(2); });
// envelope from the exact line times: each line sits at its own duck; inside a short pause the bed glides
// straight from one line's duck to the next (so a line always starts fully ducked); a pause of MERGE s or
// more lets the bed come back up, with PAD_OUT / PAD_IN of cover on either side
const L = timing.lines, pts = [[0, 0], [Math.max(0, L[0].start - PAD_IN - RAMP), 0], [Math.max(0, L[0].start - PAD_IN), ducks[0]]];
L.forEach((l, i) => {
  pts.push([l.start, ducks[i]], [l.end, ducks[i]]);
  const n = L[i + 1];
  if (n && n.start - l.end >= MERGE) pts.push([l.end + PAD_OUT, ducks[i]], [l.end + PAD_OUT + RAMP, 0], [n.start - PAD_IN - RAMP, 0], [n.start - PAD_IN, ducks[i + 1]]);
});
const last = L[L.length - 1];
pts.push([last.end + PAD_OUT, ducks[L.length - 1]], [Math.max(plan.hit, last.end + PAD_OUT + 0.05), LIFT], [D, LIFT]);   // after the last word: rise to the logo hit
const env = pts.sort((x, y) => x[0] - y[0]).filter((p, i, arr) => i === 0 || p[0] > arr[i - 1][0] + 1e-4);
let expr = `${env[env.length - 1][1]}`;
for (let i = env.length - 2; i >= 0; i--) {
  const [t0, g0] = env[i], [t1, g1] = env[i + 1];
  expr = `if(lt(t,${t1.toFixed(3)}),${g0}+(${(g1 - g0).toFixed(3)})*(t-${t0.toFixed(3)})/${(t1 - t0).toFixed(3)},${expr})`;
}
const bed = join(OUT, 'bed.wav');
ff(['-i', mus, '-af', `volume=${g.toFixed(2)}dB,volume=volume='pow(10,(${expr})/20)':eval=frame`, '-c:a', 'pcm_s24le', bed]);

// 4. sum and normalise
const sum = join(OUT, '_sum.wav');
if (SFX) ff(['-i', nar, '-i', bed, '-i', SFX, '-filter_complex', `[2:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${D},atrim=0:${D}[s];[0:a][1:a][s]amix=inputs=3:normalize=0:duration=first[o]`, '-map', '[o]', '-c:a', 'pcm_s24le', sum]);
else ff(['-i', nar, '-i', bed, '-filter_complex', '[0:a][1:a]amix=inputs=2:normalize=0:duration=first[o]', '-map', '[o]', '-c:a', 'pcm_s24le', sum]);
const ln = loudnorm(sum, join(OUT, 'mix.wav'));
loudnorm(nar, join(OUT, 'narration-only.wav'));
loudnorm(mus, join(OUT, 'music-only.wav'));
if (SFX) fs.copyFileSync(sum, join(OUT, 'mix-prenorm.wav'));
for (const f of [nar, mus, sum]) fs.unlinkSync(f);

// 5. bed under voice, measured on the files as mixed: RMS of narration vs bed inside each line (mono, 8 kHz)
const N = pcm(join(NAR, 'narration.wav')), B = pcm(bed);
const under = timing.lines.map((l) => ({ line: l.key, db: +(20 * Math.log10(rms(N, l.start, l.end) / Math.max(1e-9, rms(B, l.start, l.end)))).toFixed(1) }));
const minUnder = Math.min(...under.map((u) => u.db));
const m = measure(join(OUT, 'mix.wav'));
// with --sfx: the effects alone, and music + effects together, under the voice (same measure)
const S = SFX ? pcm(SFX) : null, both = S ? B.map((x, i) => x + (S[i] ?? 0)) : null;
const sfxUnder = S ? timing.lines.map((l) => ({ line: l.key, db: +(20 * Math.log10(rms(N, l.start, l.end) / Math.max(1e-9, rms(S, l.start, l.end)))).toFixed(1) })) : null;
const allUnder = both ? timing.lines.map((l) => ({ line: l.key, db: +(20 * Math.log10(rms(N, l.start, l.end) / Math.max(1e-9, rms(both, l.start, l.end)))).toFixed(1) })) : null;
const report = {
  reel: id, voice: vkey, palette, seconds: D, narration: { file: 'narration.wav', sha256: timing.sha256, integrated: nL }, music: { file: render.wav, sha256: render.sha256, integrated: mL },
  bed: { staticGainDb: +g.toFixed(2), underDb: UNDER, minDuckDb: DUCK, voiceOverBedTargetDb: VOICE_OVER_BED, regionDucksDb: ducks, liftDb: LIFT, regions: regions.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]) },
  bedUnderVoiceDb: under, minBedUnderVoiceDb: minUnder, bedUnderVoiceTarget: STANDARDS.loudness.bedUnderVoiceMinDb,
  ...(SFX ? { sfx: { file: arg('--sfx'), sha256: sha256File(SFX), sfxUnderVoiceDb: sfxUnder, minSfxUnderVoiceDb: Math.min(...sfxUnder.map((u) => u.db)), musicPlusSfxUnderVoiceDb: allUnder, minMusicPlusSfxUnderVoiceDb: Math.min(...allUnder.map((u) => u.db)), prenorm: { file: 'mix-prenorm.wav', sha256: sha256File(join(OUT, 'mix-prenorm.wav')), ...measure(join(OUT, 'mix-prenorm.wav')) } } } : {}),
  mix: { ...m, loudnormSecondPass: ln.normalization_type }, target: TARGET,
  pass: { loudness: Math.abs(m.integrated - TARGET.I) <= 0.5, truePeak: m.truePeak <= TARGET.TP + 0.1, bedUnderVoice: minUnder >= STANDARDS.loudness.bedUnderVoiceMinDb },
};
fs.writeFileSync(join(OUT, 'mix.report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`[mix] ${vkey}/${palette}: ${D.toFixed(2)} s, ${m.integrated} LUFS, TP ${m.truePeak} dBTP; bed under voice min ${minUnder} dB (${under.map((u) => u.db).join(' / ')}); ${Object.entries(report.pass).map(([k, v]) => `${k} ${v ? 'ok' : 'FAIL'}`).join(', ')}`);
