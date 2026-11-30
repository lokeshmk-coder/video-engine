/*
 * OFFPAGE WEEKLY 001 review render 3: deliverables made from the finished render (run after render-review-3.mjs).
 *   node scripts/weekly/review3-deliverables.mjs
 * - contact-sheet-chapters.png: one row per chapter transition (01-05); columns = sheet sliding in, landed,
 *   holding over the first words, lifting off, first documentary shot of the story
 * - before-after.png: render 2 (top) vs render 3 (bottom) at the same moment of each chapter (holding)
 * - before-after.mp4: render 2 | render 3 side by side around every story change (audio: render 3's mix)
 * - audio-compare.json: integrated loudness / true peak of the approved final mix vs render 3's mix, and the
 *   momentary loudness inside each chapter-sound window
 * - ASSET-REGISTER.md: the chapter backgrounds (new uses of manifest assets) + render 2's register (unchanged)
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EP = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel'), OUT = join(EP, 'review-render-3');
const R2 = join(EP, 'review-render-2', 'weekly-001-review-2.mp4'), R3 = join(OUT, 'weekly-001-review-3.mp4');
const ORIG = join(EP, 'final-mix', 'weekly-001-final-mix.wav'), MIX3 = join(OUT, 'audio', 'weekly-001-review-3-mix.wav');
const chapters = JSON.parse(fs.readFileSync(join(OUT, 'chapters.json'), 'utf8'));
const man = JSON.parse(fs.readFileSync(join(OUT, 'asset-manifest.json'), 'utf8'));
const TMP = ensureDir(join(REEL, 'out', '_review3_tmp'));
const ff = (args) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const grab = (src, t, out, w = 300) => ff(['-ss', t.toFixed(3), '-i', src, '-frames:v', '1', '-vf', `scale=${w}:-2`, out]);
const mmss = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// 1. contact sheet of the chapter transitions
fs.rmSync(join(TMP, 'cs'), { recursive: true, force: true }); ensureDir(join(TMP, 'cs'));
let n = 0;
for (const c of chapters) for (const t of [c.from + 0.15, c.land + 0.1, c.nextWord + 0.2, c.outFrom + 0.18, c.to + 0.1]) grab(R3, t, join(TMP, 'cs', `${String(++n).padStart(3, '0')}.png`));
ff(['-framerate', '1', '-i', join(TMP, 'cs', '%03d.png'), '-vf', 'tile=5x5:padding=6:color=0x333333', '-frames:v', '1', join(OUT, 'contact-sheet-chapters.png')]);

// 2. before / after: the same moment (holding) in render 2 and render 3
fs.rmSync(join(TMP, 'ba'), { recursive: true, force: true }); ensureDir(join(TMP, 'ba'));
n = 0;
for (const src of [R2, R3]) for (const c of chapters) grab(src, c.nextWord + 0.2, join(TMP, 'ba', `${String(++n).padStart(3, '0')}.png`), 360);
ff(['-framerate', '1', '-i', join(TMP, 'ba', '%03d.png'), '-vf', 'tile=5x2:padding=8:color=0x333333', '-frames:v', '1', join(OUT, 'before-after.png')]);
// side by side around every story change: from 0.6 s before the sheet to 0.8 s after it lifts off
const parts = chapters.map((c, i) => {
  const p = join(TMP, `ba${i}.mp4`), a = c.from - 0.6, d = c.to + 0.8 - a;
  ff(['-ss', a.toFixed(3), '-t', d.toFixed(3), '-i', R2, '-ss', a.toFixed(3), '-t', d.toFixed(3), '-i', R3, '-filter_complex', '[0:v]scale=540:960[a];[1:v]scale=540:960[b];[a][b]hstack=inputs=2,format=yuv420p[v]', '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', p]);
  return p;
});
fs.writeFileSync(join(TMP, 'ba.txt'), parts.map((p) => `file '${p.replaceAll('\\', '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', join(TMP, 'ba.txt'), '-c', 'copy', '-movflags', '+faststart', join(OUT, 'before-after.mp4')]);

// 3. audio: approved final mix vs render 3 mix
const ebu = (f, extra = []) => sh(FFMPEG, ['-hide_banner', '-nostats', ...extra, '-i', f, '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], { allowFail: true }).stderr.replace(/\r/g, '');
const summary = (s) => { const x = s.split('Summary:').pop(); return { lufs: parseFloat(x.match(/I:\s+(-?[\d.]+) LUFS/)[1]), truePeakDbtp: parseFloat(x.match(/Peak:\s+(-?[\d.]+) dBFS/)[1]) }; };
const momentaryMax = (f, a, b) => { const s = ebu(f, ['-ss', Math.max(0, a - 0.4).toFixed(3), '-t', (b - a + 0.4).toFixed(3)]); const m = [...s.matchAll(/M:\s*(-?[\d.]+)/g)].map((q) => +q[1]).filter((v) => v > -120); return m.length ? Math.max(...m) : null; };
const audio = { finalMix: summary(ebu(ORIG)), render3Mix: summary(ebu(MIX3)), windows: chapters.map((c) => ({ chapter: c.n, window: [c.sfx.from, c.sfx.to],
  momentaryMaxLufs: { finalMix: momentaryMax(ORIG, c.sfx.from, c.sfx.to), render3Mix: momentaryMax(MIX3, c.sfx.from, c.sfx.to) } })) };
fs.writeFileSync(join(OUT, 'audio-compare.json'), JSON.stringify(audio, null, 1));

// 4. asset register: chapter backgrounds + render 2's register
const all = [...man.commons, ...man.pexels, ...man.pixabay];
const rows = chapters.map((c) => {
  const st = man.stills[c.still], key = st?.derivedFrom ?? c.still, a = all.find((x) => x.key === key);
  const src = man.pexels.includes(a) ? 'Pexels' : man.pixabay.includes(a) ? 'Pixabay' : 'Wikimedia Commons';
  return `| ${c.n} ${c.title.join(' ')} | ${c.still}.png${st?.derivedFrom ? ` (frame at ${st.atSeconds} s of the graded clip "${key}")` : ''} | ${src}: ${a.page} | ${String(a.owner).replaceAll('|', '/')} | ${String(a.licence).split(' (')[0]} | ${a.attributionRequired ? 'YES' : 'no'} | ${[...c.caption, ...(c.credit ?? [])].join(' / ')} | ${mmss(c.from)}–${mmss(c.to)} |`;
});
const r2reg = fs.readFileSync(join(EP, 'review-render-2', 'ASSET-REGISTER.md'), 'utf8').replace(/^# .*\n/, '');
fs.writeFileSync(join(OUT, 'ASSET-REGISTER.md'), `# OFFPAGE WEEKLY 001 · Reel review render 3 · Asset register

Render 3 is the render-2 documentary cut plus five chapter transitions. **No new media was downloaded.** Each chapter
background is either a still already in the render-2 manifest or a single frame taken from a clip already in it, so it has
the same owner and licence. Full provenance (source pages, licence text as read, SHA-256 of raw, graded and derived files):
\`asset-manifest.json\` in this folder (render 2's manifest, unchanged, plus the derived frames and the chapter usage).

## Chapter backgrounds (new uses in render 3)
| Chapter | File | Source | Creator / owner | Licence | Attribution required | Label on the card | On screen |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}

- Each card carries the same ink label as the documentary shots: the source caption and credit for sourced photos,
  "FILE FOOTAGE · ILLUSTRATIVE" for generic clip frames. No card background is captioned with a place it does not show.
- The chapter 02 background was changed from the excavator frame to precision machining because the excavator shows a
  manufacturer's logo prominently (see RENDER-REPORT.md).
- Chapter sound: synthesised (filtered noise + sine thump), no samples, no third-party audio.

## All other media (unchanged from render 2)
${r2reg}`);
fs.rmSync(TMP, { recursive: true, force: true });
console.log(JSON.stringify(audio, null, 1));
console.log('[deliverables] contact-sheet-chapters.png, before-after.png/.mp4, audio-compare.json, ASSET-REGISTER.md');
