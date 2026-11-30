/*
 * OFFPAGE WEEKLY 001 review render 2: deliverables made from the finished render (run after render-review-2.mjs).
 *   node scripts/weekly/review2-deliverables.mjs
 * - contact-sheet-imagery.png: one frame from the middle of every shot (27), in order, 7 x 4
 * - before-after.png: render 1 (top) vs render 2 (bottom), one frame per story, same times
 * - before-after.mp4: render 1 | render 2 side by side, 3 s from each of the five stories (audio: the final mix)
 * - ASSET-REGISTER.md: every asset with source, owner, licence, attribution, story and on-screen times
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EP = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel'), OUT = join(EP, 'review-render-2');
const R1 = join(EP, 'review-render', 'weekly-001-review.mp4'), R2 = join(OUT, 'weekly-001-review-2.mp4');
const doc = JSON.parse(fs.readFileSync(join(REEL, 'reels', 'weekly-001-doc.json'), 'utf8'));
const man = JSON.parse(fs.readFileSync(join(OUT, 'asset-manifest.json'), 'utf8'));
const timing = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'final', 'weekly-001-reel', 'timing.json'), 'utf8'));
const HIT = 126.667, TMP = ensureDir(join(REEL, 'out', '_review2_tmp'));
const ff = (args) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const grab = (src, t, out, w = 360) => ff(['-ss', String(t), '-i', src, '-frames:v', '1', '-vf', `scale=${w}:-2`, out]);

// shot windows (same rule as w2.resolveShots)
const scenes = timing.lines.map((l, i) => ({ name: l.scene, start: i ? l.clipStart : 0, end: i + 1 < timing.lines.length ? timing.lines[i + 1].clipStart : HIT }));
const shots = [];
for (const sc of scenes) (doc.shots[sc.name] ?? []).forEach((s, i, L) => shots.push({ ...s, scene: sc.name, until: i + 1 < L.length ? L[i + 1].t : sc.end }));
const mmss = (t) => `${String(Math.floor(t / 60)).padStart(1, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// 1. contact sheet of the documentary imagery as it appears in the cut
fs.rmSync(join(TMP, 'cs'), { recursive: true, force: true }); ensureDir(join(TMP, 'cs'));
shots.forEach((s, i) => grab(R2, ((s.t + s.until) / 2).toFixed(3), join(TMP, 'cs', `${String(i + 1).padStart(3, '0')}.png`)));
ff(['-framerate', '1', '-i', join(TMP, 'cs', '%03d.png'), '-vf', 'tile=7x4:padding=6:color=0x333333', '-frames:v', '1', join(OUT, 'contact-sheet-imagery.png')]);

// 2. before / after: one frame per story from each render at the same time
const BA = [['nepal', 20.0], ['equipment', 44.0], ['rbi', 57.5], ['cop31', 87.0], ['eu', 111.0]];
fs.rmSync(join(TMP, 'ba'), { recursive: true, force: true }); ensureDir(join(TMP, 'ba'));
let n = 0;
for (const src of [R1, R2]) for (const [, t] of BA) grab(src, t, join(TMP, 'ba', `${String(++n).padStart(3, '0')}.png`));
ff(['-framerate', '1', '-i', join(TMP, 'ba', '%03d.png'), '-vf', 'tile=5x2:padding=8:color=0x333333', '-frames:v', '1', join(OUT, 'before-after.png')]);
// short side-by-side video: 3 s per story (render 1 left, render 2 right), audio from render 2 (the final mix)
const parts = BA.map(([, t], i) => { const p = join(TMP, `ba${i}.mp4`);
  ff(['-ss', String(t - 1.5), '-t', '3', '-i', R1, '-ss', String(t - 1.5), '-t', '3', '-i', R2, '-filter_complex', '[0:v]scale=540:960[a];[1:v]scale=540:960[b];[a][b]hstack=inputs=2,format=yuv420p[v]', '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', p]); return p; });
fs.writeFileSync(join(TMP, 'ba.txt'), parts.map((p) => `file '${p.replaceAll('\\', '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', join(TMP, 'ba.txt'), '-c', 'copy', '-movflags', '+faststart', join(OUT, 'before-after.mp4')]);

// 3. asset register
const all = [...man.commons.map((a) => ({ ...a, src: 'Wikimedia Commons' })), ...man.pexels.map((a) => ({ ...a, src: 'Pexels' })), ...man.pixabay.map((a) => ({ ...a, src: 'Pixabay' }))];
const usesOf = (k) => {
  const u = shots.filter((s) => s.key === k).map((s) => `${mmss(s.t)}–${mmss(s.until)} (${s.scene}, ${s.box})`);
  const th = doc.thumbs.findIndex(([, key]) => key === k); if (th >= 0) u.push(`${mmss(scenes.at(-1).start)}–${mmss(HIT)} (close, thumbnail)`);
  if (k === 'flag-india' || k === 'flag-nepal') u.push('0:10.4–0:13.6 (nepal, flags beside story label)');
  return u;
};
const esc = (s) => String(s ?? '').replaceAll('|', '/');
const rows = all.map((a) => {
  const u = usesOf(a.key), file = a.used ?? a.graded, page = a.page ?? '';
  return `| ${a.key} | ${esc(file?.split('/').pop())} | ${a.src}: ${page} | ${esc(a.owner).slice(0, 70)} | ${esc(a.licence).split(' (')[0]} | ${a.attributionRequired ? 'YES' : 'no'} | ${a.story} | ${u.length ? u.join('<br>') : '**not used — removed in cleanup**'} |`;
});
const credits = { 'nepal-meeting': 'on screen', 'nepal-reception': 'on screen', 'rbi-mumbai': 'on screen', 'cop31-plenary': 'on screen (courtesy)', 'costa-kyiv': 'on screen' };
fs.writeFileSync(join(OUT, 'ASSET-REGISTER.md'), `# OFFPAGE WEEKLY 001 · Reel review render 2 · Asset register

Every image and clip in \`weekly-001-review-2.mp4\`. Source data: \`asset-manifest.json\`. It records the page URL, the file URL, the owner and the licence as read from the source at download, plus the SHA-256 of the raw and graded files.
All media are graded to the OFFPAGE ink/ivory duotone. Licences that require attribution are credited on screen and marked "MODIFIED". Times are mm:ss in the Reel.

| Key | File | Source | Creator / owner | Licence | Attribution required | Story | On screen |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}

## Attribution as shown on screen
${Object.entries(credits).map(([k, v]) => `- **${k}**: ${v}. Text: "${[...(doc.shots[Object.keys(doc.shots).find((sc) => doc.shots[sc].some((s) => s.key === k))].find((s) => s.key === k).credit ?? [])].join(' / ')}"`).join('\n')}
- Generic Pexels and Pixabay footage: no attribution is required. Every clip is labelled **FILE FOOTAGE · ILLUSTRATIVE** and is never captioned with a place.
- CC BY 3.0 (rbi-mumbai) and CC BY 4.0 (costa-kyiv): the on-screen credit names the author, the licence and "MODIFIED". **Recommended for the post caption:** a credits line with the licence links (https://creativecommons.org/licenses/by/3.0/ and https://creativecommons.org/licenses/by/4.0/) and the Commons page URLs above.
- GODL-India (nepal-meeting, nepal-reception): the source is credited on screen as "Prime Minister's Office, India".

## Licence notes
- **Wikimedia Commons:** the licence was read from the Commons API at download. Only PD, CC0, CC BY, GODL-India and the EU "Attribution" licence were accepted. **CC BY-SA was refused**, because share-alike would attach to the adapted duotone images. That ruled out the CC BY-SA COP31 photos.
- **Pexels License:** free to use and modify, including commercially. Attribution is not required. It may not be used to imply endorsement by the people or brands shown.
- **Pixabay Content License:** free to use commercially. Attribution is not required. It may not be used misleadingly with identifiable people, trademarks or brands.
- **Not used:** news-agency footage, Getty or Shutterstock previews, social-media downloads, search-engine images, and AI-generated imagery.
`);
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`[deliverables] contact sheet (${shots.length} shots), before-after.png/.mp4, ASSET-REGISTER.md (${all.length} assets, ${all.filter((a) => !usesOf(a.key).length).length} unused)`);
