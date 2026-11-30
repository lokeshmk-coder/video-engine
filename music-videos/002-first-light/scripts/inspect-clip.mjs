/*
 * Review helper: one strip of N evenly spaced frames per cached clip, each
 * labelled with its source time, stacked into footage/candidates/_inspect-<tag>.jpg.
 *
 *   node scripts/inspect-clip.mjs pexels:123 pixabay:456 … [--n 6] [--tag picks]
 *   node scripts/inspect-clip.mjs pexels:123 --from 30 --to 44 --n 8   (zoom into a range)
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const N = parseInt(arg('--n', '6'), 10), TW = 320, TH = 180;
const man = JSON.parse(fs.readFileSync(join(ROOT, 'footage', 'footage.json'), 'utf8'));
const keys = argv.filter((a) => /^(pexels|pixabay):\d+$/.test(a));
const tmp = join(ROOT, 'footage', 'candidates', '_inspect');
fs.mkdirSync(tmp, { recursive: true });

const inputs = [], parts = [], layout = [];
let k = 0;
keys.forEach((key, r) => {
  const m = man[key];
  if (!m) throw new Error(`${key} not downloaded`);
  const src = join(ROOT, m.file);
  const probe = spawnSync(FFMPEG, ['-hide_banner', '-i', src], { encoding: 'utf8' }).stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const dur = +probe[1] * 3600 + +probe[2] * 60 + +probe[3];
  const a = parseFloat(arg('--from', '0')), b = Math.min(dur - 0.1, parseFloat(arg('--to', String(dur - 0.1))));
  for (let i = 0; i < N; i++) {
    const t = a + ((b - a) * i) / (N - 1);
    const f = join(tmp, `${m.source}-${m.id}-${t.toFixed(2)}.jpg`);
    if (!fs.existsSync(f)) spawnSync(FFMPEG, ['-y', '-v', 'error', '-ss', t.toFixed(3), '-i', src, '-frames:v', '1', '-vf', `scale=${TW}:${TH}`, '-q:v', '3', f]);
    inputs.push('-i', f);
    const label = `${i === 0 ? key + ' ' : ''}${t.toFixed(1)}s`;
    parts.push(`[${k}:v]drawtext=text='${label}':x=4:y=4:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6:fontfile='C\\:/Windows/Fonts/arial.ttf'[v${k}]`);
    layout.push(`${i * TW}_${r * TH}`);
    k++;
  }
});
const out = join(ROOT, 'footage', 'candidates', `_inspect-${arg('--tag', 'clips')}.jpg`);
const filter = `${parts.join(';')};${Array.from({ length: k }, (_, i) => `[v${i}]`).join('')}xstack=inputs=${k}:layout=${layout.join('|')}[out]`;
const r = spawnSync(FFMPEG, ['-y', '-v', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]', '-q:v', '3', out], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);
console.log(out);
