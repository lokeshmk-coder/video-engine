/*
 * Review helper: tile the PNG stills in a folder into one contact sheet.
 *   node scripts/contact.mjs review/v1 [cols=3] [tileWidth=640] [vert]
 * (copied from 001-coffee-at-2am; adds the 9:16 tile option)
 */
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const FFMPEG = require('ffmpeg-static');

const dir = resolve(process.argv[2]);
const cols = parseInt(process.argv[3] || '3', 10), tw = parseInt(process.argv[4] || '640', 10);
const files = fs.readdirSync(dir).filter((f) => /^t.*\.png$/.test(f)).sort();
const rows = Math.ceil(files.length / cols);
const inputs = files.flatMap((f) => ['-i', join(dir, f)]);
const th = process.argv[5] === 'vert' ? Math.round((tw * 16) / 9) : Math.round((tw * 9) / 16);
const parts = files.map((f, i) => `[${i}:v]scale=${tw}:${th},drawtext=text='${f.slice(1, -4)}s':x=8:y=8:fontcolor=white:fontsize=20:box=1:boxcolor=black@0.5:fontfile='C\\:/Windows/Fonts/arial.ttf'[v${i}]`);
const layout = files.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join('|');
const filter = `${parts.join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=black[out]`;
const out = join(dir, '_sheet.jpg');
const r = spawnSync(FFMPEG, ['-y', '-v', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]', '-q:v', '3', out], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status);
console.log(`${out}  (${cols}x${rows})`);
