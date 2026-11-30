/*
 * Review stills for the WEEKLY reel: one frame near the end of every scene (fully built), plus
 * mid-animation frames (--at), then a contact sheet. Rendering runs the Explainer's own checks first:
 * the layout check (safe zone, 28 px minimum) and the subtitle-width check throw if anything breaks.
 *   node scripts/weekly/stills.mjs --voice test --out out/weekly-001/review [--at 15.2,48] [--scale 1]
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { selectComposition, renderStill } from '@remotion/renderer';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'weekly-001-reel'), voice = arg('--voice', 'test'), OUT = ensureDir(join(REEL, arg('--out', 'out/weekly-001/review'))), scale = Number(arg('--scale', '1'));
// only what this reel loads (same as scripts/now/stills.mjs; that module runs on import, so it is not imported)
function minimalPublic(reelId) {
  const Pp = join(REEL, 'out', '_public', reelId), r = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${reelId}.json`), 'utf8'));
  fs.rmSync(Pp, { recursive: true, force: true });
  const cp = (rel) => { const s = join(REEL, 'public', rel); if (fs.existsSync(s)) fs.cpSync(s, join(Pp, rel), { recursive: true }); };
  ['fonts', 'logo', 'maps', reelId].forEach(cp);
  for (const p of r.portraits) cp(`photos/${p.key}.png`);
  return Pp;
}
const nt = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'narration', voice, 'timing.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'plans', `${voice}.json`), 'utf8'));
const shots = nt.lines.map((l, i) => [`${String(i + 1).padStart(2, '0')}-${l.scene}`, Math.min((nt.lines[i + 1]?.clipStart ?? plan.hit) - 0.15, l.end + 0.5)]);
for (const a of (arg('--at') ?? '').split(',').filter(Boolean)) shots.push([`at-${Number(a).toFixed(2)}`, Number(a)]);
shots.push(['99-outro', plan.hit + 0.9]);
const serveUrl = await bundle({ entryPoint: join(REEL, 'src', 'index.ts'), publicDir: minimalPublic(id) });
const inputProps = { reel: id, voice, palette: null, preview: voice !== 'final' };
const composition = await selectComposition({ serveUrl, id: 'Explainer', inputProps });
const files = [];
for (const [name, t] of shots) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * 30)), f = join(OUT, `${name}.png`);
  await renderStill({ composition, serveUrl, output: f, frame, inputProps, scale, timeoutInMilliseconds: 240000 });
  files.push(f); console.log(`${name} @ ${t.toFixed(2)} s (frame ${frame})`);
}
const cols = Math.min(5, files.length), tw = 216, th = 384;
sh(FFMPEG, ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${tw}:${th}[t${i}]`).join(';') + ';' + files.map((_, i) => `[t${i}]`).join('') + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join('|')}:fill=black`, '-frames:v', '1', join(OUT, 'sheet.png')]);
console.log(`[stills] ${files.length} frames → ${join(OUT, 'sheet.png')}`);
