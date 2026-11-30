/*
 * Mux captured frames + the reused VO into the final MP4. Copied from
 * deep-blue-2d/scripts/mux.mjs (standalone mirror of the main project's
 * scripts/mux.mjs), self-contained here.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = require('ffmpeg-static');
const FFPROBE = require('ffprobe-static').path;

const FRAMES_DIR = join(ROOT, 'frames');
const OUT_FILE = join(ROOT, 'out', 'goosebumps-2d.mp4');
const VO_FILE = join(ROOT, 'audio', 'vo.wav');

function sh(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`command failed (${r.status}): ${cmd} ${args.join(' ')}`);
}
function probeDuration(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' });
  return parseFloat(r.stdout.trim());
}

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const CRF = arg('--crf', '18');
const FPS = 30;

fs.mkdirSync(join(ROOT, 'out'), { recursive: true });
console.log(`[mux] ${FRAMES_DIR} + ${VO_FILE} -> ${OUT_FILE}`);
sh(FFMPEG, [
  '-y', '-r', String(FPS), '-i', join(FRAMES_DIR, 'f%06d.png'),
  '-i', VO_FILE,
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-crf', CRF, '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '256k',
  '-shortest',
  OUT_FILE,
]);
const dur = probeDuration(OUT_FILE);
console.log(`[mux] done: ${dur.toFixed(2)}s, ${(fs.statSync(OUT_FILE).size / 1e6).toFixed(1)} MB`);
