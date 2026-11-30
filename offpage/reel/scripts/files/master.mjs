/*
 * OFFPAGE FILES audio master: narration alone; music only under the OFFPAGE outro (the DISCOVER 001
 * revision 2 rule, scripts/audio-revision.mjs), built before the picture is muxed.
 *
 *   node scripts/files/master.mjs --reel <id> [--palette pulse] [--gain-db auto|<dB>] [--fade-in 0.25] [--fade-out 0.8]
 *
 *   0 .. first word      silence (the OFFPAGE FILES intro; music is reserved for the outro)
 *   .. narration end     the frozen narration.wav, sample for sample, times one static gain
 *   narration end .. hit silence (the paper tears into the outro)
 *   hit .. end           the fitted music render's own outro segment, faded in/out, level-matched to the
 *                        narration's integrated loudness and held at or below -2 dBTP
 * --gain-db auto: the largest static gain that keeps the master's true peak at or below -1.5 dBTP
 * (AAC adds up to ~1 dB), capped at the gain that would reach the brand's -14 LUFS. No compression,
 * no limiting: the narration's dynamics are unchanged.
 * Writes out/audio/<id>/<voice>/<palette>-outro-only<-gain>/master.wav and master.report.json.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';
import { STANDARDS } from '../../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'files-001-electricity'), palette = arg('--palette', 'pulse'), FADE_IN = +arg('--fade-in', '0.25'), FADE_OUT = +arg('--fade-out', '0.8');
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const NAR = join(REEL, 'narration', 'final', id), nt = JSON.parse(fs.readFileSync(join(NAR, 'timing.json'), 'utf8')), narWav = join(NAR, 'narration.wav');
if (sha256File(narWav) !== nt.sha256) { console.error('[master] REFUSING: narration.wav does not match its frozen timing sha256'); process.exit(1); }
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
if (plan.narration.sha256 !== nt.sha256) { console.error('[master] REFUSING: music plan fitted to a different narration'); process.exit(1); }
const music = join(REEL, plan.renders[palette].wav.replace(/^reel\//, ''));
if (sha256File(music) !== plan.renders[palette].sha256) { console.error('[master] REFUSING: music render does not match the plan'); process.exit(1); }
const D = plan.end, HIT = plan.hit;
const measure = (file, extra = []) => {
  const s = sh(FFMPEG, ['-hide_banner', '-nostats', ...extra, '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr.split('Summary:').pop().replace(/\r/g, '');
  const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), truePeak: num(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/) };
};
const pcm = (file, extra = []) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...extra, '-i', file, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 2 ** 31 - 1 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4); };
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-nostats', '-loglevel', 'error', '-y', ...a]);
const tmp = ensureDir(join(REEL, 'out', 'audio', id, voices.primary, '_tmp'));

// 1. outro music segment, level-matched to the narration, faded
const narL = measure(narWav), segRaw = join(tmp, 'seg-raw.wav');
ff(['-ss', String(HIT), '-t', (D - HIT).toFixed(3), '-i', music, '-c:a', 'pcm_f32le', segRaw]);
const segL = measure(segRaw); let match = narL.integrated - segL.integrated;
const seg = join(tmp, 'outro-music.wav'), mkSeg = (g) => ff(['-i', segRaw, '-af', `volume=${g.toFixed(2)}dB,afade=t=in:st=0:d=${FADE_IN},afade=t=out:st=${(D - HIT - FADE_OUT).toFixed(3)}:d=${FADE_OUT}`, '-c:a', 'pcm_f32le', seg]);
mkSeg(match); let segTP = measure(seg).truePeak;

// 2. the static gain (and the music held at or below -2 dBTP after it)
const g0 = arg('--gain-db', 'auto');
let gain = g0 === 'auto' ? Math.min(STANDARDS.loudness.integratedLufs - narL.integrated, -1.5 - narL.truePeak) : Number(g0);
gain = Math.floor(gain * 10) / 10;
if (segTP + gain > -2) { match -= segTP + gain + 2; mkSeg(match); segTP = measure(seg).truePeak; }
const tag = gain ? `-gain${gain > 0 ? '+' : ''}${gain}` : '';
const MD = ensureDir(join(REEL, 'out', 'audio', id, voices.primary, `${palette}-outro-only${tag}`));
const master = join(MD, 'master.wav'), hitMs = Math.round(HIT * 1000);
ff(['-i', narWav, '-i', seg, '-filter_complex', `[0:a]apad=whole_dur=${D}[n];[1:a]adelay=${hitMs}|${hitMs},apad=whole_dur=${D}[m];[n][m]amix=inputs=2:normalize=0:duration=longest,atrim=0:${D},volume=${gain}dB[o]`, '-map', '[o]', '-c:a', 'pcm_s24le', '-ar', '48000', master]);
fs.copyFileSync(seg, join(MD, 'outro-music.wav'));
fs.rmSync(tmp, { recursive: true, force: true });

// 3. checks: no music before the hit; the narration region equals narration x gain (24-bit rounding only)
const M = pcm(master), N = pcm(narWav), g = Math.pow(10, gain / 20), hitN = Math.floor(HIT * 48000) * 2;
let maxRes = 0, maxN = 0; for (let i = 0; i < Math.min(hitN, N.length); i++) { maxRes = Math.max(maxRes, Math.abs(M[i] - N[i] * g)); maxN = Math.max(maxN, Math.abs(N[i] * g)); }
let musicBefore = 0; for (let i = N.length; i < hitN; i++) musicBefore = Math.max(musicBefore, Math.abs(M[i]));
let introPeak = 0; for (let i = 0; i < Math.floor(nt.lines[0].start * 48000) * 2; i++) introPeak = Math.max(introPeak, Math.abs(M[i]));
const mL = measure(master);
const report = {
  createdUtc: new Date().toISOString(), rule: 'narration alone; music only under the OFFPAGE outro (no music under the intro or the narration)',
  narration: { file: `narration/final/${id}/narration.wav`, sha256: nt.sha256, ...narL },
  gainDb: gain, gainRule: g0 === 'auto' ? 'auto: largest static gain with master true peak <= -1.5 dBTP, capped at -14 LUFS' : 'manual',
  narrationMaxResidual: maxRes, narrationMaxResidualDb: +(20 * Math.log10(maxRes / maxN + 1e-12)).toFixed(1), musicPeakBeforeHit: musicBefore, introPeak,
  outro: { music: plan.renders[palette].wav, musicSha256: plan.renders[palette].sha256, from: HIT, to: D, fadeIn: FADE_IN, fadeOut: FADE_OUT, levelMatchDb: +match.toFixed(2), segmentTruePeakBeforeGain: segTP },
  master: { file: master.replace(REEL, '').replace(/^[\\/]/, '').replaceAll('\\', '/'), sha256: sha256File(master), ...mL, seconds: D },
};
fs.writeFileSync(join(MD, 'master.report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`[master] gain ${gain} dB -> ${report.master.file}: ${mL.integrated} LUFS, TP ${mL.truePeak} dBTP; music before hit ${musicBefore}; narration residual ${report.narrationMaxResidualDb} dB re peak`);
