/*
 * Contact sheet of PNGs: node doodle/scripts/sheet.mjs <out.png> <cols> <cellW> <cellH> <file|dir> [...]
 * (a directory contributes its *.png in name order). Used for review sheets and the 180x320 legibility sheet.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { FFMPEG, sh } from '../../scripts/lib/common.mjs';

const [out, cols, cw, ch, ...src] = process.argv.slice(2);
const files = src.flatMap((p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => /^f_.*\.png$/.test(f)).sort().map((f) => join(p, f)) : [p]));
const n = files.length, c = Math.min(+cols, n), rows = Math.ceil(n / c);
const ins = files.flatMap((f) => ['-i', f]);
const sc = files.map((_, i) => `[${i}:v]scale=${cw}:${ch}:flags=lanczos[s${i}]`).join(';');
const layout = files.map((_, i) => `${(i % c) * +cw}_${Math.floor(i / c) * +ch}`).join('|');
const fc = n === 1 ? `[0:v]scale=${cw}:${ch}:flags=lanczos[o]` : `${sc};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${n}:layout=${layout}:fill=white[o]`;
sh(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', out]);
console.log(`[sheet] ${n} images, ${c}x${rows} -> ${out}`);
