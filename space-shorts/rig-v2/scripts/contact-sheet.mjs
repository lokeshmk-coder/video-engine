// node rig-v2/scripts/contact-sheet.mjs <out.png> <cols> <tileW> file...  — tiled review sheet
// (rows via hstack, then vstack: ffmpeg 6.0's xstack crashes with many inputs on Windows)
import { spawnSync } from 'node:child_process';
import { FFMPEG } from '../../scripts/lib/common.mjs';
const [out, colsS, wS, ...files] = process.argv.slice(2);
const cols = +colsS, W = +wS, H = 2 * Math.round(W * 8 / 9), n = files.length, rows = Math.ceil(n / cols);
const args = ['-hide_banner', '-loglevel', 'error', '-y'];
let fl = '';
files.forEach((f, i) => { args.push('-i', f); fl += `[${i}:v]scale=${W}:${H},setsar=1[v${i}];`; });
for (let i = n; i < rows * cols; i++) { args.push('-f', 'lavfi', '-i', `color=c=black:s=${W}x${H}:d=1`); fl += `[${i}:v]setsar=1[v${i}];`; }
for (let r = 0; r < rows; r++) {
  fl += Array.from({ length: cols }, (_, c) => `[v${r * cols + c}]`).join('') + `hstack=inputs=${cols}[r${r}];`;
}
fl += rows > 1 ? Array.from({ length: rows }, (_, r) => `[r${r}]`).join('') + `vstack=inputs=${rows}[o]` : '[r0]null[o]';
args.push('-filter_complex', fl, '-map', '[o]', '-frames:v', '1', out);
const r = spawnSync(FFMPEG, args, { encoding: 'utf8' });
if (r.status !== 0) { console.error('ffmpeg failed', r.status, (r.stderr || '').slice(-800)); process.exit(1); }
console.log('wrote', out);
