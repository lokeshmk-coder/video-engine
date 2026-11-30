/*
 * Mux a rig-v2 frame set with the episode audio.
 *   node rig-v2/scripts/mux-v2.mjs --frames frames/phone-02-upi-lowres --out out/phone-02/phone-02_preview_lowres.mp4
 * Audio: audio/<id>/mix.wav, else audio/<id>/vo.wav (warns), else silence (--allow-silent).
 * H.264 High yuv420p, CRF --crf (18), AAC --abr (192k) 48 kHz, +faststart, length = audio length.
 * Final delivery: --crf 16 --abr 320k.
 */
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, FFMPEG, sh, probeDuration, sha256File, loadConfig } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-upi');
const frames = resolve(ROOT, arg('--frames', `frames/${VIDEO}`));
const out = resolve(ROOT, arg('--out', `out/phone-02/${VIDEO}.mp4`));
const fps = parseInt(arg('--fps', '30'), 10);
const CRF = arg('--crf', '18'), ABR = arg('--abr', '192k');
const mix = join(ROOT, 'audio', VIDEO, 'mix.wav'), vo = join(ROOT, 'audio', VIDEO, 'vo.wav');
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));

// sha256 guard: a frozen VO must be the exact take every timing was derived from
if (fs.existsSync(vo) && CONFIG.vo && CONFIG.vo.frozen && CONFIG.vo.frozenSha256) {
  const actual = sha256File(vo);
  if (actual !== CONFIG.vo.frozenSha256) { console.error(`[GUARD] REFUSING: ${vo} sha256 ${actual} != vo.frozenSha256 ${CONFIG.vo.frozenSha256}`); process.exit(1); }
}
let audio = fs.existsSync(mix) ? mix : fs.existsSync(vo) ? vo : null;
if (audio === vo) console.warn('[mux-v2] no mix.wav — using the bare VO stem');
if (!audio && !argv.includes('--allow-silent')) { console.error('[mux-v2] no audio (mix.wav / vo.wav). --allow-silent to mux picture only.'); process.exit(1); }
const n = fs.readdirSync(frames).filter((f) => /^f\d{6}\.png$/.test(f)).length;
const args = ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(frames, 'f%06d.png')];
if (audio) args.push('-i', audio);
else args.push('-f', 'lavfi', '-t', (n / fps).toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo');
args.push('-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', CRF, '-preset', 'slow',
  '-c:a', 'aac', '-b:a', ABR, '-ar', '48000', '-shortest', '-movflags', '+faststart', out);
sh(FFMPEG, args);
console.log(`[mux-v2] ${out.replace(ROOT, '.')}  ${n} frames, ${probeDuration(out).toFixed(2)} s, audio: ${audio ? audio.replace(ROOT, '.') : 'silent'}`);
