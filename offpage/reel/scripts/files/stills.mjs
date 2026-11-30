/*
 * OFFPAGE FILES review stills: bundle once, render one frame near the end of every scene (all its
 * elements on screen), plus the intro, each chapter card, mid-transition frames and the outro;
 * then tile them into contact sheets.
 *   node scripts/files/stills.mjs --reel files-001-electricity --out <dir> [--preview] [--only scene,scene]
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { selectComposition, renderStill } from '@remotion/renderer';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'files-001-electricity'), OUT = ensureDir(arg('--out')), only = arg('--only')?.split(',');
const nt = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'narration', 'final', 'timing.json'), 'utf8'));
const si = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'script.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'public', id, 'plans', 'final.json'), 'utf8'));
const chOf = (k) => si.lines.find((l) => l.key === k).chapter;
const scenes = [];
nt.lines.forEach((l, i) => { const p = nt.lines[i - 1]; if (p && p.scene === l.scene) { scenes.at(-1).last = l; return; } const cs = !p || chOf(p.key) !== chOf(l.key); scenes.push({ name: l.scene, start: !p ? si.intro : cs ? p.end + 0.25 : l.clipStart, first: l, last: l, cs }); });
scenes.forEach((s, i) => { s.end = i + 1 < scenes.length ? scenes[i + 1].start : plan.hit; });
const shots = [];
if (!only) { shots.push(['00-intro-a', 1.0], ['00-intro-b', 2.3], ['00-intro-tear', si.intro + 0.2]); }
scenes.forEach((s, i) => {
  if (only && !only.includes(s.name)) return;
  const n = String(i + 1).padStart(2, '0');
  shots.push([`${n}-${s.name}`, Math.max(s.start + 0.6, Math.min(s.end - 0.35, s.last.end + 0.2))]);
  if (s.cs && !only) shots.push([`${n}-${s.name}-chapter`, s.start + 0.9]);
  if (i && !only && i % 4 === 0) shots.push([`${n}-${s.name}-wipe`, s.start + 0.22]);
});
if (!only) shots.push(['99-outro', plan.hit + 1.0], ['99-outro-end', plan.end - 0.04]);
const serveUrl = await bundle({ entryPoint: join(REEL, 'src', 'index.ts'), publicDir: join(REEL, 'public') });
const inputProps = { reel: id, voice: 'final', audio: null, preview: argv.includes('--preview') };
const composition = await selectComposition({ serveUrl, id: 'Documentary', inputProps });
for (const [name, t] of shots) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * 30));
  await renderStill({ composition, serveUrl, output: join(OUT, `${name}.png`), frame, inputProps, timeoutInMilliseconds: 240000 });
  console.log(`${name} @ ${t.toFixed(2)} s (frame ${frame})`);
}
fs.rmSync(serveUrl, { recursive: true, force: true }); // the bundle holds a full copy of public/ (several GB)
// contact sheets of 9 (3x3), 640 px wide tiles
const files = fs.readdirSync(OUT).filter((f) => /^\d\d-.*\.png$/.test(f)).sort();
for (let k = 0; k < files.length; k += 9) {
  const g = files.slice(k, k + 9), n = g.length;
  sh(FFMPEG, ['-y', '-loglevel', 'error', ...g.flatMap((f) => ['-i', join(OUT, f)]), '-filter_complex', n === 1 ? '[0]scale=640:360' : g.map((_, i) => `[${i}]scale=640:360[s${i}]`).join(';') + ';' + g.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${n}:layout=${g.map((_, i) => `${(i % 3) * 640}_${Math.floor(i / 3) * 360}`).join('|')}:fill=black`, '-frames:v', '1', join(OUT, `sheet-${String(k / 9 + 1).padStart(2, '0')}.jpg`)]);
}
console.log(`[stills] ${shots.length} stills, ${Math.ceil(files.length / 9)} sheets in ${OUT}`);
