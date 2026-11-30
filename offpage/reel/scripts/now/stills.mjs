/*
 * Review stills for an Explainer reel (OFFPAGE NOW 004 onwards): bundle once from a minimal public
 * folder (only what this reel loads, not the 6+ GB of FILES footage), render one frame near the end of
 * every scene plus any --at times, then tile a contact sheet.
 *   node scripts/now/stills.mjs --reel now-004-ai-borrowed-money --out out/now-004/stills [--at 1.2,25.9] [--scale 0.5]
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { selectComposition, renderStill } from '@remotion/renderer';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel'), OUT = ensureDir(join(REEL, arg('--out'))), scale = Number(arg('--scale', '1'));
export function minimalPublic(reelId) {
  const P = join(REEL, 'out', '_public', reelId), reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${reelId}.json`), 'utf8'));
  fs.rmSync(P, { recursive: true, force: true });
  const cp = (rel) => { const s = join(REEL, 'public', rel); if (fs.existsSync(s)) fs.cpSync(s, join(P, rel), { recursive: true }); };
  ['fonts', 'logo', 'maps', reelId].forEach(cp);
  for (const p of reel.portraits) cp(`photos/${p.key}.png`);
  return P;
}
const nt = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'narration', 'final', 'timing.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'plans', 'final.json'), 'utf8'));
const scenes = [];
nt.lines.forEach((l, i) => { const p = nt.lines[i - 1]; if (p && p.scene === l.scene) { scenes.at(-1).last = l; return; } scenes.push({ name: l.scene, start: i ? l.clipStart : 0, last: l }); });
scenes.forEach((s, i) => { s.end = i + 1 < scenes.length ? scenes[i + 1].start : plan.hit; });
const shots = scenes.map((s, i) => [`${String(i + 1).padStart(2, '0')}-${s.name}`, Math.max(s.start + 0.6, Math.min(s.end - 0.3, s.last.end + 0.2))]);
for (const a of (arg('--at') ?? '').split(',').filter(Boolean)) shots.push([`at-${Number(a).toFixed(2)}`, Number(a)]);
shots.push(['99-outro', plan.hit + 0.9]);
const serveUrl = await bundle({ entryPoint: join(REEL, 'src', 'index.ts'), publicDir: minimalPublic(id) });
const inputProps = { reel: id, voice: 'final', palette: null, preview: false };
const composition = await selectComposition({ serveUrl, id: 'Explainer', inputProps });
const files = [];
for (const [name, t] of shots) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * 30)), f = join(OUT, `${name}.png`);
  await renderStill({ composition, serveUrl, output: f, frame, inputProps, scale, timeoutInMilliseconds: 240000 });
  files.push(f); console.log(`${name} @ ${t.toFixed(2)} s (frame ${frame})`);
}
// contact sheet, 6 per row at 270x480
const rows = Math.ceil(files.length / 6);
sh(FFMPEG, ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=270:480[t${i}]`).join(';') + ';' + files.map((_, i) => `[t${i}]`).join('') + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % 6) * 270}_${Math.floor(i / 6) * 480}`).join('|')}:fill=black`, '-frames:v', '1', join(OUT, 'sheet.png')]);
console.log(`[stills] ${files.length} frames, ${rows} row(s): ${join(OUT, 'sheet.png')}`);
