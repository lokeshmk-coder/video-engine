/*
 * Copy and derive everything the Remotion page loads into public/ (git-ignored, regenerable).
 *
 *   node scripts/prepare-assets.mjs [--reel 2026-11-19-shenzhen]
 *
 * - brand fonts and the traced wordmark, from offpage/brand (never modified)
 * - portrait crops: each source is checked against the sha256 in the reel file, then cropped
 *   with ffmpeg (no other change; the monochrome treatment happens at render time)
 * - the music: every candidate, and the selected take as music.wav once one is chosen
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT as OFFPAGE, FFMPEG, sh, sha256File, ensureDir } from '../../tools/lib/common.mjs';

const REEL_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', '2026-11-19-shenzhen');
const reel = JSON.parse(fs.readFileSync(join(REEL_DIR, 'reels', `${id}.json`), 'utf8'));
const PUB = ensureDir(join(REEL_DIR, 'public'));
const fail = (m) => { console.error('[assets] ' + m); process.exit(1); };
const copy = (from, to) => { if (!fs.existsSync(from)) fail('missing ' + from); ensureDir(dirname(to)); fs.copyFileSync(from, to); };

// fonts (file names as published by google/fonts, see brand/fonts/README.md)
const FONTS = {
  'SpaceGrotesk.ttf': 'SpaceGrotesk/SpaceGrotesk[wght].ttf',
  'BarlowCondensed-ExtraBold.ttf': 'BarlowCondensed/BarlowCondensed-ExtraBold.ttf',
  'Inter.ttf': 'Inter/Inter[opsz,wght].ttf',
  'IBMPlexMono-Regular.ttf': 'IBMPlexMono/IBMPlexMono-Regular.ttf',
  'IBMPlexMono-Medium.ttf': 'IBMPlexMono/IBMPlexMono-Medium.ttf',
  'IBMPlexMono-SemiBold.ttf': 'IBMPlexMono/IBMPlexMono-SemiBold.ttf',
  'PlayfairDisplay.ttf': 'PlayfairDisplay/PlayfairDisplay[wght].ttf',
  'PlayfairDisplay-Italic.ttf': 'PlayfairDisplay/PlayfairDisplay-Italic[wght].ttf',
};
for (const [to, from] of Object.entries(FONTS)) copy(join(OFFPAGE, 'brand', 'fonts', from), join(PUB, 'fonts', to));
for (const f of ['offpage-wordmark.svg', 'offpage-wordmark-reverse.svg']) copy(join(OFFPAGE, 'brand', 'logo', f), join(PUB, 'logo', f));

// portraits
for (const p of reel.portraits) {
  const src = join(OFFPAGE, p.source);
  if (!fs.existsSync(src)) fail(`portrait source missing: ${p.source}`);
  const got = sha256File(src);
  if (got !== p.sha256) fail(`portrait ${p.key}: sha256 ${got} does not match the reel file (${p.sha256})`);
  const [x, y, w, h] = p.crop, out = join(ensureDir(join(PUB, 'photos')), `${p.key}.png`);
  // p.width: output width for full-bleed photo plates (NOW 004); portraits keep the original 640 px
  sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', src, '-vf', `crop=${w}:${h}:${x}:${y},scale=${p.width ?? 640}:-1:flags=lanczos`, '-frames:v', '1', '-update', '1', out]);
  console.log(`[assets] photos/${p.key}.png  crop ${w}x${h}+${x}+${y}`);
}

// narration timing, music plan and mixes: every audition that has them, plus the frozen final
const NAR = join(REEL_DIR, 'narration'), voices = [];
for (const v of fs.existsSync(join(NAR, 'auditions', id)) ? fs.readdirSync(join(NAR, 'auditions', id)) : []) voices.push([v, join(NAR, 'auditions', id, v)]);
if (fs.existsSync(join(NAR, 'final', id, 'timing.json'))) voices.push(['final', join(NAR, 'final', id)]);
for (const [v, dir] of voices) {
  const plan = join(REEL_DIR, 'music', 'plans', `${id}-${v === 'final' ? JSON.parse(fs.readFileSync(join(NAR, 'voices.json'), 'utf8')).primary : v}.json`);
  if (!fs.existsSync(join(dir, 'timing.json')) || !fs.existsSync(plan)) { console.log(`[assets] ${v}: no timing or music plan yet, skipped`); continue; }
  copy(join(dir, 'timing.json'), join(PUB, id, 'narration', v, 'timing.json'));
  copy(plan, join(PUB, id, 'plans', `${v}.json`));
  const mixes = join(REEL_DIR, 'out', 'audio', id, v === 'final' ? JSON.parse(fs.readFileSync(join(NAR, 'voices.json'), 'utf8')).primary : v);   // mix.mjs --final writes under the primary voice's name
  for (const p of fs.existsSync(mixes) ? fs.readdirSync(mixes) : []) if (fs.existsSync(join(mixes, p, 'mix.wav'))) copy(join(mixes, p, 'mix.wav'), join(PUB, id, 'audio', v, p, 'mix.wav'));
  console.log(`[assets] ${v}: timing, plan, mixes`);
}
// map outlines (map scenes)
const MAP = join(OFFPAGE, 'assets', 'maps', 'land-110m.rings.json');
if (fs.existsSync(MAP)) copy(MAP, join(PUB, 'maps', 'land-110m.rings.json'));
console.log(`[assets] ready: ${PUB.replace(OFFPAGE, 'offpage')}`);
