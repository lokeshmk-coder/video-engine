/*
 * Download a NOW episode's licensed photo plates (Pexels) and record their hashes.
 *   node scripts/now/fetch-photos.mjs --list scripts/now/photos-now-004.json
 * Downloads https://images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg?auto=compress&cs=tinysrgb&w=2000
 * (no API key needed), keeps existing files, and writes <dir>/manifest.json (source page, photographer,
 * licence, download URL, pixel size, sha256). The reel JSON's "portraits" carry the same sha256.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT as OFFPAGE, FFPROBE, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const L = JSON.parse(fs.readFileSync(join(REEL, arg('--list')), 'utf8'));
const DIR = ensureDir(join(OFFPAGE, L.dir)), out = [];
for (const p of L.photos) {
  const url = `https://images.pexels.com/photos/${p.pexels}/pexels-photo-${p.pexels}.jpeg?auto=compress&cs=tinysrgb&w=2000`;
  const file = join(DIR, `${p.key}-pexels-${p.pexels}.jpg`);
  if (!fs.existsSync(file)) {
    const r = await fetch(url);
    if (!r.ok || !/image\//.test(r.headers.get('content-type') || '')) throw new Error(`${p.key}: ${r.status} ${r.headers.get('content-type')}`);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  const s = JSON.parse(sh(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', file]).stdout).streams[0];
  const rec = { ...p, source: `https://www.pexels.com/photo/${p.pexels}/`, licence: 'Pexels License (free to use, attribution not required)', download: url, file: `${L.dir}/${p.key}-pexels-${p.pexels}.jpg`, width: s.width, height: s.height, sha256: sha256File(file) };
  out.push(rec);
  console.log(`[photos] ${p.key.padEnd(11)} ${s.width}x${s.height}  ${rec.sha256.slice(0, 12)}  ${p.photographer}`);
}
fs.writeFileSync(join(DIR, 'manifest.json'), JSON.stringify({ downloadedUtc: new Date().toISOString(), note: L.note, photos: out }, null, 1) + '\n');
