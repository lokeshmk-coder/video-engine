/*
 * OFFPAGE WEEKLY 001 review render 2: Pixabay assets (videos and images), added to asset-manifest.json.
 *   PIXABAY_API_KEY in the environment;  node scripts/weekly/fetch-pixabay.mjs
 * Licence: Pixabay Content License (https://pixabay.com/service/license-summary/): free for commercial and
 * non-commercial use, no attribution required; not allowed: selling unaltered copies, misleading use of
 * identifiable people, trademarks or brands. Videos are graded to the same brand duotone as the Pexels clips;
 * images are copied to public/photos/<key>.png for the reel's duotone loader. public/ is git-ignored.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, FFPROBE, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';
import { PALETTE } from '../../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EPR = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'review-render-2');
const PUB = join(REEL, 'public'), FOOT = ensureDir(join(PUB, 'weekly-001-reel', 'footage')), RAW = ensureDir(join(FOOT, 'raw')), PHOTOS = ensureDir(join(PUB, 'photos'));
const K = process.env.PIXABAY_API_KEY; if (!K) throw new Error('PIXABAY_API_KEY not set');
const PICKS = [
  { key: 'pb-eu-flags-brussels', kind: 'video', id: 276971, story: 'eu', use: 'EU flags waving, Brussels (European Parliament area)' },
  { key: 'pb-india-construction', kind: 'video', id: 116693, story: 'equipment', use: 'construction work, Gurugram, India' },
  { key: 'pb-nepal-himalaya', kind: 'video', id: 258656, story: 'nepal', use: 'Nepal Himalayas, village valley' },
  { key: 'pb-berlaymont', kind: 'image', id: 1232430, story: 'eu', use: 'Berlaymont (European Commission HQ), Brussels, with EU flag', caption: 'EUROPEAN COMMISSION, BRUSSELS · FILE PHOTO' },
  { key: 'pb-hydro-turbine', kind: 'image', id: 75110, story: 'nepal', use: 'hydropower turbine (generic energy)', caption: 'HYDROPOWER TURBINE · ILLUSTRATIVE' },
];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const [a, b] = [rgb(PALETTE.ink), rgb(PALETTE.ivory)];
const LUT = ['r', 'g', 'b'].map((c, i) => `${c}='${a[i]}+val*${b[i] - a[i]}/255'`).join(':');
const GRADE = (portrait) => `${portrait ? 'scale=1080:1920' : 'scale=1920:1080'}:force_original_aspect_ratio=increase:flags=lanczos,${portrait ? 'crop=1080:1920' : 'crop=1920:1080'},fps=30,format=gray,eq=contrast=1.15:gamma=0.97,format=rgb24,lutrgb=${LUT},noise=alls=6:allf=t,format=yuv420p`;
const LICENCE = 'Pixabay Content License (https://pixabay.com/service/license-summary/): free commercial use, no attribution required; no misleading use of identifiable people, trademarks or brands';
const manFile = join(EPR, 'asset-manifest.json'), man = JSON.parse(fs.readFileSync(manFile, 'utf8'));
man.pixabay = [];
for (const p of PICKS) {
  const api = p.kind === 'video' ? `https://pixabay.com/api/videos/?key=${K}&id=${p.id}` : `https://pixabay.com/api/?key=${K}&id=${p.id}`;
  const h = (await (await fetch(api)).json()).hits?.[0]; if (!h) throw new Error(`pixabay ${p.id} not found`);
  if (p.kind === 'video') {
    const v = h.videos.large?.url ? h.videos.large : h.videos.medium, portrait = v.height > v.width;
    const raw = join(RAW, `${p.key}-pixabay-${p.id}.mp4`), gr = join(FOOT, `${p.key}.mp4`);
    if (!fs.existsSync(raw)) fs.writeFileSync(raw, Buffer.from(await (await fetch(v.url)).arrayBuffer()));
    sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', raw, '-t', '14', '-an', '-vf', GRADE(portrait), '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-movflags', '+faststart', gr]);
    const dur = Number(JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_format', '-of', 'json', gr]).stdout).format.duration);
    man.pixabay.push({ ...p, page: h.pageURL, owner: h.user, ownerId: h.user_id, licence: LICENCE, attributionRequired: false, source: { width: v.width, height: v.height }, portrait, gradedSeconds: +dur.toFixed(2), rawSha256: sha256File(raw), graded: gr.replace(REEL, 'reel').replaceAll('\\', '/'), gradedSha256: sha256File(gr) });
    console.log(`[pixabay] video ${p.key.padEnd(22)} ${v.width}x${v.height} ${dur.toFixed(1)} s  ${h.user}`);
  } else {
    const raw = join(RAW, `${p.key}-pixabay-${p.id}.jpg`), png = join(PHOTOS, `${p.key}.png`);
    if (!fs.existsSync(raw)) fs.writeFileSync(raw, Buffer.from(await (await fetch(h.largeImageURL)).arrayBuffer()));
    sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', raw, png]);
    man.pixabay.push({ ...p, page: h.pageURL, owner: h.user, ownerId: h.user_id, licence: LICENCE, attributionRequired: false, size: `${h.imageWidth}x${h.imageHeight} (downloaded ${h.webformatWidth ? 'largeImageURL 1280px' : ''})`, rawSha256: sha256File(raw), used: png.replace(REEL, 'reel').replaceAll('\\', '/'), usedSha256: sha256File(png) });
    console.log(`[pixabay] image ${p.key.padEnd(22)} ${h.user}`);
  }
}
fs.writeFileSync(manFile, JSON.stringify(man, null, 1));
console.log(`[pixabay] ${man.pixabay.length} assets added to asset-manifest.json`);
