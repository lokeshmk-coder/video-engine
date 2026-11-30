/*
 * OFFPAGE WEEKLY 001 review render 2: download the picked assets and record provenance.
 *   PEXELS_API_KEY in the environment;  node scripts/weekly/fetch-assets.mjs
 * Commons: licence, author, credit and description are read from the Commons API (extmetadata) at download
 *   time; files whose licence is not PD / CC0 / CC BY / GODL-India / EU "Attribution" are REFUSED (no CC BY-SA).
 *   Raster images -> public/photos/<key>.png (used by the reel's duotone loader); SVG flags -> public/weekly-001-reel/<key>.svg
 * Pexels: video metadata from the Pexels API; the HD file (<= 1920 on its long side) is downloaded unchanged to
 *   public/weekly-001-reel/footage/raw/, then graded to the brand duotone (ink -> ivory, light grain), 30 fps,
 *   at most 14 s, no audio -> public/weekly-001-reel/footage/<key>.mp4.
 * Writes episodes/.../reel/review-render-2/asset-manifest.json (source, owner, licence, attribution, sha256 of raw and graded).
 * public/ is git-ignored: the media are not added to the repository.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, FFPROBE, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';
import { PALETTE } from '../../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EPR = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'review-render-2');
const PICKS = JSON.parse(fs.readFileSync(join(EPR, 'asset-picks.json'), 'utf8'));
const PUB = join(REEL, 'public'), FOOT = ensureDir(join(PUB, 'weekly-001-reel', 'footage')), RAW = ensureDir(join(FOOT, 'raw')), PHOTOS = ensureDir(join(PUB, 'photos'));
const UA = { 'User-Agent': 'OFFPAGE-production/1.0 (licensed editorial asset download)' };
const OK_LICENCES = [/^public domain$/i, /^cc0/i, /^cc by (2\.0|3\.0|4\.0)$/i, /^godl-india$/i, /^attribution$/i, /^pd/i];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const [a, b] = [rgb(PALETTE.ink), rgb(PALETTE.ivory)];
const LUT = ['r', 'g', 'b'].map((c, i) => `${c}='${a[i]}+val*${b[i] - a[i]}/255'`).join(':');
const GRADE = (portrait) => `${portrait ? 'scale=1080:1920' : 'scale=1920:1080'}:force_original_aspect_ratio=increase:flags=lanczos,${portrait ? 'crop=1080:1920' : 'crop=1920:1080'},fps=30,format=gray,eq=contrast=1.15:gamma=0.97,format=rgb24,lutrgb=${LUT},noise=alls=6:allf=t,format=yuv420p`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s) => (s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const man = { createdUtc: new Date().toISOString(), commons: [], pexels: [] };

for (const p of PICKS.commons) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(p.title)}&prop=imageinfo&iiprop=url|size|sha1|mime|extmetadata&iiurlwidth=2000`;
  let api;
  for (let k = 0; ; k++) {
    const r = await fetch(u, { headers: UA }), txt = await r.text();
    if ((r.status === 429 || /too many requests/i.test(txt)) && k < 8) { const w = Number(r.headers.get('retry-after')) || 20 * (k + 1); console.log(`[assets] API rate limit, waiting ${w} s`); await sleep(w * 1000); continue; }
    api = JSON.parse(txt); break;
  }
  await sleep(2500);
  const pg = Object.values(api.query.pages)[0], ii = pg.imageinfo?.[0];
  if (!ii) throw new Error(`not on Commons: ${p.title}`);
  const m = ii.extmetadata, lic = strip(m.LicenseShortName?.value);
  if (!OK_LICENCES.some((re) => re.test(lic))) throw new Error(`${p.key}: licence "${lic}" not accepted`);
  const ext = ii.mime === 'image/svg+xml' ? 'svg' : 'jpg', raw = join(RAW, `${p.key}.${ext}`);
  // rasters: Commons' 2000 px rendition (thumburl) is enough for a 1080-wide Reel; SVG flags: the original
  const dl = ext === 'svg' ? ii.url : (ii.thumburl ?? ii.url);
  if (!fs.existsSync(raw)) {
    for (let k = 0; ; k++) {
      const r = await fetch(dl, { headers: UA });
      if (r.status === 429 && k < 6) { const w = Number(r.headers.get('retry-after')) || 15 * (k + 1); console.log(`[assets] 429, waiting ${w} s`); await sleep(w * 1000); continue; }
      if (!r.ok) throw new Error(`${p.key}: ${r.status}`);
      fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer())); break;
    }
    await sleep(4000);   // be polite to upload.wikimedia.org
  }
  let used;
  if (ext === 'svg') { used = join(FOOT, '..', `${p.key}.svg`); fs.copyFileSync(raw, used); }
  else { used = join(PHOTOS, `${p.key}.png`); sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', raw, '-vf', 'scale=min(2000\\,iw):-2', used]); }
  man.commons.push({ key: p.key, story: p.story, caption: p.caption, title: p.title, page: `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`, fileUrl: ii.url, downloadedFrom: ext === 'svg' ? ii.url : (ii.thumburl ?? ii.url),
    owner: strip(m.Artist?.value), credit: strip(m.Credit?.value), licence: lic, licenceUrl: strip(m.LicenseUrl?.value), attributionRequired: strip(m.AttributionRequired?.value) !== 'false', usageTerms: strip(m.UsageTerms?.value),
    date: strip(m.DateTimeOriginal?.value), description: strip(m.ImageDescription?.value).slice(0, 300), size: `${ii.width}x${ii.height}`, commonsSha1: ii.sha1, rawSha256: sha256File(raw), used: used.replace(REEL, 'reel').replaceAll('\\', '/'), usedSha256: sha256File(used) });
  console.log(`[assets] commons ${p.key.padEnd(16)} ${lic.padEnd(14)} ${strip(m.Artist?.value).slice(0, 40)}`);
}

const K = process.env.PEXELS_API_KEY; if (!K) throw new Error('PEXELS_API_KEY not set');
for (const p of PICKS.pexels) {
  const v = await (await fetch(`https://api.pexels.com/videos/videos/${p.id}`, { headers: { Authorization: K } })).json();
  const portrait = v.height > v.width;
  const files = v.video_files.filter((f) => f.file_type === 'video/mp4' && Math.max(f.width, f.height) <= 1920).sort((x, y) => Math.max(y.width, y.height) - Math.max(x.width, x.height));
  const f = files[0] ?? v.video_files.filter((x) => x.file_type === 'video/mp4').sort((x, y) => x.width - y.width).at(-1);
  const raw = join(RAW, `${p.key}-pexels-${p.id}.mp4`), gr = join(FOOT, `${p.key}.mp4`);
  if (!fs.existsSync(raw)) fs.writeFileSync(raw, Buffer.from(await (await fetch(f.link)).arrayBuffer()));
  sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', raw, '-t', '14', '-an', '-vf', GRADE(portrait), '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-movflags', '+faststart', gr]);
  const dur = Number(JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_format', '-of', 'json', gr]).stdout).format.duration);
  man.pexels.push({ key: p.key, story: p.story, use: p.use, pexelsId: p.id, page: v.url, owner: v.user.name, ownerPage: v.user.url, licence: 'Pexels License (https://www.pexels.com/license/): free to use and modify, commercial use allowed, attribution not required; do not imply endorsement by people or brands shown',
    attributionRequired: false, source: { width: f.width, height: f.height, fps: f.fps }, portrait, gradedSeconds: +dur.toFixed(2), rawSha256: sha256File(raw), graded: gr.replace(REEL, 'reel').replaceAll('\\', '/'), gradedSha256: sha256File(gr), grade: GRADE(portrait) });
  console.log(`[assets] pexels  ${p.key.padEnd(18)} ${String(p.id).padEnd(9)} ${f.width}x${f.height} -> ${portrait ? '1080x1920' : '1920x1080'} ${dur.toFixed(1)} s  ${v.user.name}`);
}
fs.writeFileSync(join(EPR, 'asset-manifest.json'), JSON.stringify(man, null, 1));
console.log(`[assets] ${man.commons.length} Commons files, ${man.pexels.length} Pexels clips -> asset-manifest.json`);
