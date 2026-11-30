/*
 * Audio-only revision of a rendered reel: narration alone, music only under the OFFPAGE outro.
 * The picture is not re-rendered: the previous file's video stream is copied bit for bit, so the
 * visuals, animation timing and burned-in subtitles cannot change.
 *
 *   node scripts/audio-revision.mjs --reel <id> --from <previous.mp4> --out <dir> --name <file stem>
 *        [--palette pulse] [--fade-in 0.25] [--fade-out 0.8] [--gain-db 0]
 *
 * Master (out/audio/<id>/<voice>/<palette>-outro-only/master.wav, 24-bit 48 kHz):
 *   0 .. narration end     the frozen narration.wav, sample for sample (no gain, no processing)
 *   narration end .. hit   silence (the paper tears into the outro)
 *   hit .. end             the fitted music render's own outro segment, faded in and out, its loudness
 *                          matched to the narration's integrated loudness
 * --gain-db applies one static gain to the whole master (0 = narration untouched). Checks: the master's
 * narration region is compared with narration.wav sample for sample; music energy before the hit must be 0.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, FFPROBE, sh, ensureDir, sha256File } from '../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel'), FROM = arg('--from'), OUTD = ensureDir(join(REEL, arg('--out'))), NAME = arg('--name');
if (!id || !FROM || !NAME) { console.error('usage: --reel <id> --from <previous.mp4> --out <dir> --name <stem>'); process.exit(2); }
const palette = arg('--palette', 'pulse'), FADE_IN = Number(arg('--fade-in', '0.25')), FADE_OUT = Number(arg('--fade-out', '0.8')), GAIN = Number(arg('--gain-db', '0'));
// --bed <wav>: optional sound-effects bed (scripts/now/sfx-bed.mjs, NOW 004), mixed at unity gain; the
// checks then compare the master with narration + bed instead of the narration alone. Without it, unchanged.
const BED = arg('--bed') ? join(REEL, arg('--bed')) : null;
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const NAR = join(REEL, 'narration', 'final', id), nt = JSON.parse(fs.readFileSync(join(NAR, 'timing.json'), 'utf8'));
const narWav = join(NAR, 'narration.wav');
if (sha256File(narWav) !== nt.sha256) { console.error('[rev] REFUSING: narration.wav does not match its frozen timing sha256'); process.exit(1); }
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
const music = join(REEL, plan.renders[palette].wav.replace(/^reel\//, ''));
if (sha256File(music) !== plan.renders[palette].sha256) { console.error('[rev] REFUSING: music render does not match the plan sha256'); process.exit(1); }
const D = plan.end, HIT = plan.hit, FPS = 30;
const MD = ensureDir(join(REEL, 'out', 'audio', id, voices.primary, `${palette}-outro-only${BED ? '-sfx' : ''}${GAIN ? `-gain${GAIN > 0 ? '+' : ''}${GAIN}` : ''}`));
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-nostats', '-y', ...a]);
const measure = (file, extra = []) => {
  const s = sh(FFMPEG, ['-hide_banner', '-nostats', ...extra, '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr.split('Summary:').pop().replace(/\r/g, '');
  const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), truePeak: num(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/) };
};
const pcm = (file, extra = [], fmt = 's16le') => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...extra, '-i', file, '-f', fmt, '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 1 << 30 }); return r.stdout; };

// 1. outro segment: the music render's own audio from the hit to the end, faded, matched to the narration
const narL = measure(narWav), segRaw = join(MD, '_seg.wav');
ff(['-ss', String(HIT), '-t', (D - HIT).toFixed(3), '-i', music, '-c:a', 'pcm_s24le', segRaw]);
const segL = measure(segRaw), match = narL.integrated - segL.integrated;
const seg = join(MD, 'outro-music.wav');
ff(['-i', segRaw, '-af', `volume=${match.toFixed(2)}dB,afade=t=in:st=0:d=${FADE_IN},afade=t=out:st=${(D - HIT - FADE_OUT).toFixed(3)}:d=${FADE_OUT}`, '-c:a', 'pcm_s24le', seg]);
fs.unlinkSync(segRaw);

// 2. master: narration (unchanged) + silence + outro segment at the hit
const master = join(MD, 'master.wav'), hitMs = Math.round(HIT * 1000);
if (BED) ff(['-i', narWav, '-i', seg, '-i', BED, '-filter_complex', `[0:a]apad=whole_dur=${D}[n];[1:a]adelay=${hitMs}|${hitMs},apad=whole_dur=${D}[m];[2:a]apad=whole_dur=${D}[b];[n][m][b]amix=inputs=3:normalize=0:duration=longest,atrim=0:${D}${GAIN ? `,volume=${GAIN}dB` : ''}[o]`, '-map', '[o]', '-c:a', 'pcm_s24le', '-ar', '48000', master]);
else ff(['-i', narWav, '-i', seg, '-filter_complex', `[0:a]apad=whole_dur=${D}[n];[1:a]adelay=${hitMs}|${hitMs},apad=whole_dur=${D}[m];[n][m]amix=inputs=2:normalize=0:duration=longest,atrim=0:${D}${GAIN ? `,volume=${GAIN}dB` : ''}[o]`, '-map', '[o]', '-c:a', 'pcm_s24le', '-ar', '48000', master]);

// 3. checks on the master
const narPcm = pcm(narWav), mPcm = pcm(master).subarray(0, narPcm.length);   // the narration's exact sample count
const narIdentical = BED ? 'n/a (sfx bed mixed; see musicResidualBeforeHit, which subtracts narration + bed)' : !GAIN && narPcm.length === mPcm.length && narPcm.equals(mPcm);
const before = pcm(seg, [], 'f32le'), segStart = HIT;   // the segment only exists from the hit on, by construction
const masterL = measure(master);
// music under narration: master minus narration over 0..hit must be exactly zero (no gain case)
const res = (() => { if (GAIN) return null; const a = pcm(master, ['-t', String(HIT)], 'f32le'), b = pcm(narWav, ['-t', String(HIT)], 'f32le'), c = BED ? pcm(BED, ['-t', String(HIT)], 'f32le') : null; const n = Math.min(a.length, b.length, c ? c.length : Infinity) / 4; let mx = 0; const A = new Float32Array(a.buffer, a.byteOffset, n), B = new Float32Array(b.buffer, b.byteOffset, n), Cb = c ? new Float32Array(c.buffer, c.byteOffset, n) : null; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(A[i] - B[i] - (Cb ? Cb[i] : 0))); return mx; })();

// 4. mux: the previous picture, copied; the new master as AAC 320k
const prev = join(REEL, FROM), out = join(OUTD, `${NAME}.mp4`);
ff(['-i', prev, '-i', master, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', String(D), '-movflags', '+faststart', out]);

// 5. checks on the MP4
const vmd5 = (f) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-']).stdout.trim();
const pictureIdentical = vmd5(prev) === vmd5(out);
const mp4L = measure(out);
// residual of the encoded file against the narration, 0..hit (AAC noise only, if there is no music)
const enc = pcm(out, ['-t', String(HIT)], 'f32le'), ref = pcm(narWav, ['-t', String(HIT)], 'f32le');
const bedRef = BED ? pcm(BED, ['-t', String(HIT)], 'f32le') : null;
const n = Math.min(enc.length, ref.length, bedRef ? bedRef.length : Infinity) / 4, E = new Float32Array(enc.buffer, enc.byteOffset, n), R = new Float32Array(ref.buffer, ref.byteOffset, n), RB = bedRef ? new Float32Array(bedRef.buffer, bedRef.byteOffset, n) : null;
const g = Math.pow(10, GAIN / 20); let se = 0, sr = 0; for (let i = 0; i < n; i++) { const r = (R[i] + (RB ? RB[i] : 0)) * g, d = E[i] - r; se += d * d; sr += r * r; }
const residualDb = +(10 * Math.log10(se / sr)).toFixed(1);
// pauses between lines: RMS in the encoded file where the narration is silent (music would show here)
const words = nt.lines.flatMap((l) => l.words), gaps = [];
for (let i = 1; i < words.length; i++) if (words[i].start - words[i - 1].end > 0.35) gaps.push([words[i - 1].end + 0.08, words[i].start - 0.08]);
const rmsDb = (X, a, b) => { let s = 0, c = 0; for (let i = Math.floor(a * 96000); i < Math.min(X.length, b * 96000); i++) { s += X[i] * X[i]; c++; } return c ? +(10 * Math.log10(s / c + 1e-20)).toFixed(1) : null; };
const pauseRms = gaps.map(([a, b]) => ({ from: +a.toFixed(2), to: +b.toFixed(2), encodedDbfs: rmsDb(E, a, b) }));
const probe = JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', out]).stdout);
const v = probe.streams.find((s) => s.codec_type === 'video'), au = probe.streams.find((s) => s.codec_type === 'audio');
const outroL = measure(out, ['-ss', String(HIT)]);

const report = {
  revision: 'audio-only: narration alone; music only under the OFFPAGE outro', createdUtc: new Date().toISOString(),
  previous: { file: FROM, sha256: sha256File(prev) }, revised: { file: out.replace(REEL, '').replace(/^[\\/]/, '').replaceAll('\\', '/'), sha256: sha256File(out) },
  picture: { videoStreamIdenticalToPrevious: pictureIdentical, frames: Number(v.nb_frames), fps: v.r_frame_rate, seconds: D, expectedFrames: Math.round(D * FPS) },
  narration: { file: 'narration/final/' + id + '/narration.wav', sha256: nt.sha256, integratedLufs: narL.integrated, truePeak: narL.truePeak, samplesIdenticalInMaster: GAIN ? `n/a (static gain ${GAIN} dB)` : narIdentical, musicResidualBeforeHit: res },
  outro: { music: plan.renders[palette].wav, musicSha256: plan.renders[palette].sha256, from: HIT, to: D, fadeIn: FADE_IN, fadeOut: FADE_OUT, levelMatchDb: +match.toFixed(2), segmentLufs: outroL.integrated },
  ...(BED ? { sfxBed: { file: arg('--bed'), sha256: sha256File(BED) } } : {}),
  master: { file: master.replace(REEL, '').replace(/^[\\/]/, '').replaceAll('\\', '/'), sha256: sha256File(master), staticGainDb: GAIN, ...masterL },
  mp4Audio: { codec: au.codec_name, rate: Number(au.sample_rate), seconds: Number(au.duration), ...mp4L, residualVsNarrationDb: residualDb, pauses: pauseRms },
};
fs.writeFileSync(join(OUTD, `${NAME}.audio-qa.json`), JSON.stringify(report, null, 1) + '\n');
console.log(`[rev] ${report.revised.file}`);
console.log(`[rev] picture copied bit for bit: ${pictureIdentical}; ${v.nb_frames} frames (${D} s)`);
console.log(`[rev] narration samples identical in master: ${report.narration.samplesIdenticalInMaster}; master minus narration before the hit: ${res}`);
console.log(`[rev] encoded vs narration (0-${HIT} s): residual ${residualDb} dB (AAC noise; music would raise it); pauses: ${pauseRms.map((p) => p.encodedDbfs).join(' / ')} dBFS`);
console.log(`[rev] master ${masterL.integrated} LUFS, TP ${masterL.truePeak}; MP4 ${mp4L.integrated} LUFS, TP ${mp4L.truePeak}; outro segment ${outroL.integrated} LUFS (match ${match.toFixed(2)} dB, fades ${FADE_IN}/${FADE_OUT} s)`);
void before; void segStart;
