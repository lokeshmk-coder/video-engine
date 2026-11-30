/*
 * Mux captured frames with the release WAV. Adapted from
 * 001-coffee-at-2am/scripts/mux.mjs (adds the Short).
 *
 *   node scripts/mux.mjs                     frames/land → out/002-first-light.mp4
 *                                              + out/002-first-light.master.mov
 *   node scripts/mux.mjs --short             frames/vert → out/002-first-light-short.mp4
 *   node scripts/mux.mjs --preview [--short] frames-preview/<layout> → out/*.preview.mp4
 *
 * Full film: the audio is NEVER normalised, filtered or resampled (the
 * track is mastered at −16 LUFS / −1.3 dBTP). The .mp4 carries AAC-LC
 * 320 kb/s @ 48 kHz (its only lossy step); the .master.mov carries the
 * same video stream (copied) + the WAV's 24-bit PCM, bit-identical.
 * Short: the exact sample window [from, to] (frame-aligned) with a
 * outputs.short.audioFade s fade-in/out, AAC-LC 320 kb/s. Nothing else.
 * The WAV is checked against music/release.json before anything runs.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, ID, WAV, FFMPEG, loadConfig, checkWav, sh } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const PREVIEW = argv.includes('--preview'), SHORT = argv.includes('--short');
checkWav();
const R = await loadConfig();
const fps = R.fps, S = R.outputs.short;

const layout = SHORT ? 'vert' : 'land';
const FRAMES = join(ROOT, PREVIEW ? 'frames-preview' : 'frames', layout);
const want = SHORT ? Math.round((S.to - S.from) * fps) : R.frames;
const n = fs.existsSync(FRAMES) ? fs.readdirSync(FRAMES).filter((f) => /^f\d{6}\.png$/.test(f)).length : 0;
if (n !== want) throw new Error(`${FRAMES} has ${n} frames, expected ${want} — run capture.mjs${SHORT ? ' --layout vert' : ''}${PREVIEW ? ' --scale 0.5' : ''} (it resumes)`);
fs.mkdirSync(join(ROOT, 'out'), { recursive: true });

const ff = (args) => sh(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args]);
const video = ['-framerate', String(fps), '-i', join(FRAMES, 'f%06d.png')];
const x264 = ['-c:v', 'libx264', '-preset', PREVIEW ? 'medium' : 'slow', '-crf', arg('--crf', PREVIEW ? '22' : '16'),
  '-tune', 'film', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-x264-params', `keyint=${fps * 2}:min-keyint=${fps}`];
const aac = ['-c:a', 'aac', '-b:a', PREVIEW ? '192k' : '320k', '-ar', '48000'];
const name = `${ID}${SHORT ? '-short' : ''}${PREVIEW ? '.preview' : ''}`;
const mp4 = join(ROOT, 'out', `${name}.mp4`);
const t0 = Date.now();

if (SHORT) {
  // frame-aligned sample window: film frames [f0, f0+want) ↔ samples [f0·sr/fps, …)
  const sr = 48000, f0 = Math.round(S.from * fps);
  const s0 = Math.round((f0 * sr) / fps), s1 = s0 + Math.round((want * sr) / fps), d = (s1 - s0) / sr;
  const af = `atrim=start_sample=${s0}:end_sample=${s1},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${S.audioFade},afade=t=out:st=${(d - S.audioFade).toFixed(6)}:d=${S.audioFade}`;
  ff([...video, '-i', WAV, '-map', '0:v:0', '-map', '1:a:0', ...x264, '-af', af, ...aac, '-movflags', '+faststart', mp4]);
  console.log(`[mux] ${mp4}  (${want} frames, audio samples ${s0}–${s1} = ${(s0 / sr).toFixed(4)}–${(s1 / sr).toFixed(4)} s, ${S.audioFade} s fades)`);
} else {
  // frames cover ceil(audio·fps)/fps = 110.000 s; the WAV is 109.9735 s — no -shortest, nothing trimmed
  ff([...video, '-i', WAV, '-map', '0:v:0', '-map', '1:a:0', ...x264, ...aac, '-movflags', '+faststart', mp4]);
  console.log(`[mux] ${mp4}`);
  if (!PREVIEW) {
    const mov = join(ROOT, 'out', `${ID}.master.mov`);
    ff(['-i', mp4, '-i', WAV, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'pcm_s24le', mov]);
    console.log(`[mux] ${mov}`);
  }
}
console.log(`[mux] done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
