/*
 * OFFPAGE FILES footage scout (Pexels API): candidates per shot, with licence metadata and a
 * thumbnail sheet per shot for visual inspection (logos, readable screens, identifiable people).
 *   node scripts/files/footage-scout.mjs --out <scratch dir>     PEXELS_API_KEY from the environment
 * Writes <out>/candidates.json and <out>/<slot>.jpg (4 thumbnails each). Downloads nothing else.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const OUT = ensureDir(arg('--out')), KEY = process.env.PEXELS_API_KEY;
export const SLOTS = {
  'city-night': 'city at night aerial lights',
  'switch': 'hand turning on light switch',
  'pylons': 'electricity pylons landscape aerial',
  'power-station': 'power plant cooling towers',
  'thermal': 'power plant chimney smoke',
  'hydro': 'dam spillway water',
  'wind': 'wind turbines rotating',
  'solar': 'solar panels farm aerial',
  'lines-distance': 'high voltage power lines sunset',
  'substation': 'electrical substation',
  'pole-transformer': 'utility pole transformer',
  'control-room': 'control room monitors operators',
  'lineworkers': 'electrical lineman working power line',
  'bulb': 'light bulb turning on',
  'citylights': 'city lights dusk timelapse',
};
const only = arg('--only'), cands = {};
for (const [slot, q] of Object.entries(SLOTS)) {
  if (only && !only.split(',').includes(slot)) continue;
  const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(arg(`--q-${slot}`, q))}&orientation=landscape&size=large&per_page=12`, { headers: { Authorization: KEY } });
  if (!r.ok) throw new Error(`${slot}: ${r.status}`);
  const j = await r.json();
  const list = j.videos.filter((v) => v.duration >= 6 && v.video_files.some((f) => f.width >= 1920 && f.height >= 1080)).slice(0, 4).map((v) => {
    const f = v.video_files.filter((x) => x.width >= 1920 && x.height >= 1080 && x.file_type === 'video/mp4').sort((a, b) => a.width - b.width)[0];
    return { id: v.id, url: v.url, user: v.user.name, userUrl: v.user.url, duration: v.duration, width: v.width, height: v.height, file: f && { link: f.link, width: f.width, height: f.height, fps: f.fps, quality: f.quality }, thumbs: v.video_pictures.map((p) => p.picture) };
  });
  cands[slot] = { query: q, list };
  const tiles = [];
  for (const [i, c] of list.entries()) for (const k of [0, Math.floor(c.thumbs.length / 2)]) {
    const p = join(OUT, `_${slot}-${i}-${k}.jpg`); fs.writeFileSync(p, Buffer.from(await (await fetch(c.thumbs[k])).arrayBuffer())); tiles.push(p);
  }
  if (tiles.length) sh(FFMPEG, ['-y', '-loglevel', 'error', ...tiles.flatMap((t) => ['-i', t]), '-filter_complex', tiles.map((_, i) => `[${i}]scale=480:270:force_original_aspect_ratio=increase,crop=480:270[t${i}]`).join(';') + ';' + tiles.map((_, i) => `[t${i}]`).join('') + `xstack=inputs=${tiles.length}:layout=${tiles.map((_, i) => `${(i % 2) * 480}_${Math.floor(i / 2) * 270}`).join('|')}`, '-frames:v', '1', join(OUT, `${slot}.jpg`)]);
  for (const t of tiles) fs.unlinkSync(t);
  console.log(slot, list.map((c, i) => `#${i} ${c.id} ${c.duration}s ${c.user}`).join(' | '));
}
fs.writeFileSync(join(OUT, 'candidates.json'), JSON.stringify(cands, null, 1));
