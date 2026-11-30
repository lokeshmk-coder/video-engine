/*
 * OFFPAGE FILES footage: download the chosen Pexels clips and grade them to the brand duotone.
 *   node scripts/files/fetch-footage.mjs            PEXELS_API_KEY from the environment
 * raw/    the clip as Pexels serves it (1920x1080 file), never modified      offpage/assets/footage/files-001/raw/
 * graded/ 1920x1080, 30 fps, at most 20 s, no audio, monochrome mapped onto ink -> ivory only, light grain
 * manifest.json: Pexels id, page, author, licence, file, sha256 of raw and graded, grade filter.
 * Licence: Pexels License (pexels.com/license): free to use and modify, attribution not required;
 * not allowed: selling unaltered copies, implying endorsement by people or brands shown.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';
import { PALETTE } from '../../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = join(REEL, '..', 'assets', 'footage', 'files-001'), RAW = ensureDir(join(DIR, 'raw')), GR = ensureDir(join(DIR, 'graded'));
export const PICKS = {
  'city-night': 33637800, 'lamp': 25951436, 'pylons-fields': 14050340, 'pylons-aerial': 33109865,
  'power-station': 6468642, 'thermal': 19950813, 'hydro': 32540253, 'wind': 7047314, 'solar': 33153964,
  'lines-distance': 27427299, 'substation': 27844418, 'pole-transformer': 6769890,
  'lineworkers': 30567541, 'lineworkers-2': 4334561, 'bulb': 7593543, 'citylights': 14563249,
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const [a, b] = [rgb(PALETTE.ink), rgb(PALETTE.ivory)];
const lut = ['r', 'g', 'b'].map((c, i) => `${c}='${a[i]}+val*${b[i] - a[i]}/255'`).join(':');
export const GRADE = `scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,fps=30,format=gray,eq=contrast=1.18:gamma=0.95,format=rgb24,lutrgb=${lut},noise=alls=7:allf=t,format=yuv420p`;
const KEY = process.env.PEXELS_API_KEY, man = fs.existsSync(join(DIR, 'manifest.json')) ? JSON.parse(fs.readFileSync(join(DIR, 'manifest.json'), 'utf8')) : {};
for (const [slot, id] of Object.entries(PICKS)) {
  const raw = join(RAW, `${slot}-pexels-${id}.mp4`), gr = join(GR, `${slot}.mp4`);
  let meta = man[slot];
  if (meta && meta.pexelsId === id && meta.graded && fs.existsSync(gr) && sha256File(gr) === meta.graded.sha256 && meta.graded.filter === GRADE) { console.log(`${slot.padEnd(16)} up to date`); continue; }
  if (!meta || meta.pexelsId !== id) {
    const v = await (await fetch(`https://api.pexels.com/videos/videos/${id}`, { headers: { Authorization: KEY } })).json();
    const f = v.video_files.filter((x) => x.width === 1920 && x.height === 1080 && x.file_type === 'video/mp4')[0] || v.video_files.filter((x) => x.width >= 1920).sort((p, q) => p.width - q.width)[0];
    if (!fs.existsSync(raw)) fs.writeFileSync(raw, Buffer.from(await (await fetch(f.link)).arrayBuffer()));
    meta = { slot, pexelsId: id, page: v.url, author: v.user.name, authorPage: v.user.url, licence: 'Pexels License (pexels.com/license), attribution not required', duration: v.duration, file: { width: f.width, height: f.height, fps: f.fps }, downloadedUtc: new Date().toISOString() };
  }
  meta.raw = { path: `assets/footage/files-001/raw/${slot}-pexels-${id}.mp4`, sha256: sha256File(raw) };
  sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', raw, '-t', '20', '-an', '-vf', GRADE, '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-movflags', '+faststart', gr]);
  meta.graded = { path: `assets/footage/files-001/graded/${slot}.mp4`, sha256: sha256File(gr), filter: GRADE, encoder: 'libx264 crf 12 medium' };
  man[slot] = meta;
  fs.writeFileSync(join(DIR, 'manifest.json'), JSON.stringify(man, null, 1) + '\n');
  console.log(`${slot.padEnd(16)} ${id} ${meta.author} (${meta.duration}s)`);
}
