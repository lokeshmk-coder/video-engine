/*
 * Mux the captured frames with the release's final WAV.
 *
 *   node scripts/mux.mjs              frames/ → out/001-coffee-at-2am.mp4
 *                                       + out/001-coffee-at-2am.master.mov
 *   node scripts/mux.mjs --preview    frames-preview/ → out/001-coffee-at-2am.preview.mp4
 *
 * Audio is never normalised, filtered or resampled:
 *   - .mp4        H.264 + AAC-LC 320 kb/s @ 48 kHz (MP4 needs a lossy codec
 *                 for universal playback; this is its only processing step)
 *   - .master.mov the same video stream (copied, not re-encoded) + the WAV's
 *                 24-bit PCM, bit-identical to the release (verified by
 *                 scripts/verify.mjs). Upload this one to YouTube.
 * The WAV is checked against the release's SHA-256 before anything runs.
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
const PREVIEW = process.argv.includes('--preview');
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };

const release = JSON.parse(fs.readFileSync(join(ROOT, 'music', 'release.json'), 'utf8'));
const timeline = JSON.parse(fs.readFileSync(join(ROOT, 'music', 'timeline.json'), 'utf8'));
const WAV = join(ROOT, 'audio', '001-coffee-at-2am.wav');
const want = release.outputs['001-coffee-at-2am.wav'].sha256;
if (!fs.existsSync(WAV)) throw new Error(`missing ${WAV} — copy it from the release folder`);
const got = crypto.createHash('sha256').update(fs.readFileSync(WAV)).digest('hex');
if (got !== want) throw new Error(`WAV sha256 ${got} != release ${want}`);

const FRAMES = join(ROOT, PREVIEW ? 'frames-preview' : 'frames');
const n = fs.readdirSync(FRAMES).filter((f) => /^f\d{6}\.png$/.test(f)).length;
if (n !== timeline.frames) throw new Error(`${FRAMES} has ${n} frames, expected ${timeline.frames}`);
fs.mkdirSync(join(ROOT, 'out'), { recursive: true });

function sh(args) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`ffmpeg failed (${r.status})`);
}
const video = ['-framerate', String(timeline.fps), '-i', join(FRAMES, 'f%06d.png')];
const x264 = ['-c:v', 'libx264', '-preset', PREVIEW ? 'medium' : 'slow', '-crf', arg('--crf', PREVIEW ? '22' : '16'),
  '-tune', 'grain', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-x264-params', 'keyint=48:min-keyint=24'];

if (PREVIEW) {
  const out = join(ROOT, 'out', '001-coffee-at-2am.preview.mp4');
  sh([...video, '-i', WAV, '-map', '0:v:0', '-map', '1:a:0', ...x264, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]);
  console.log(`[mux] ${out}`);
} else {
  const mp4 = join(ROOT, 'out', '001-coffee-at-2am.mp4');
  const mov = join(ROOT, 'out', '001-coffee-at-2am.master.mov');
  // frames == audio length exactly (1992 frames @ 24 = 83.000 s), so no -shortest
  sh([...video, '-i', WAV, '-map', '0:v:0', '-map', '1:a:0', ...x264, '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', mp4]);
  sh(['-i', mp4, '-i', WAV, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'pcm_s24le', mov]);
  console.log(`[mux] ${mp4}\n[mux] ${mov}`);
}
