/*
 * OFFPAGE WEEKLY 001 review render 2: grade the still photos to the same brand duotone as the footage
 * (ink #171717 -> ivory #F1EDE2, light grain), and take still frames of footage for the close's thumbnails.
 *   node scripts/weekly/prepare-stills.mjs
 * In:  public/photos/<key>.png (downloaded by fetch-assets.mjs / fetch-pixabay.mjs, provenance in asset-manifest.json)
 * Out: public/weekly-001-reel/stills/<key>.png (max 1600 px wide); adds sha256 of each graded still to the manifest.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';
import { PALETTE } from '../../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EPR = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'review-render-2');
const PUB = join(REEL, 'public'), ST = ensureDir(join(PUB, 'weekly-001-reel', 'stills'));
const doc = JSON.parse(fs.readFileSync(join(REEL, 'reels', 'weekly-001-doc.json'), 'utf8'));
const manFile = join(EPR, 'asset-manifest.json'), man = JSON.parse(fs.readFileSync(manFile, 'utf8'));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const [a, b] = [rgb(PALETTE.ink), rgb(PALETTE.ivory)];
const LUT = ['r', 'g', 'b'].map((c, i) => `${c}='${a[i]}+val*${b[i] - a[i]}/255'`).join(':');
const GRADE = `scale='min(1600,iw)':-2:flags=lanczos,format=gray,eq=contrast=1.15:gamma=0.97,format=rgb24,lutrgb=${LUT},noise=alls=6:allf=u`;

const stills = new Set(Object.values(doc.shots).flat().filter((s) => s.kind === 'still').map((s) => s.key));
for (const [, k] of doc.thumbs) stills.add(k);
const graded = {};
for (const k of stills) {
  const out = join(ST, `${k}.png`), photo = join(PUB, 'photos', `${k}.png`), clip = join(PUB, 'weekly-001-reel', 'footage', `${k}.mp4`);
  if (fs.existsSync(photo)) sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', photo, '-vf', GRADE, '-frames:v', '1', out]);
  else if (fs.existsSync(clip)) sh(FFMPEG, ['-y', '-loglevel', 'error', '-ss', '6', '-i', clip, '-frames:v', '1', '-vf', "scale='min(1600,iw)':-2", out]);   // footage is graded already
  else throw new Error(`no source for still ${k}`);
  graded[k] = { file: out.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: sha256File(out) };
  console.log(`[stills] ${k}`);
}
man.stills = graded;
fs.writeFileSync(manFile, JSON.stringify(man, null, 1));
