/*
 * OFFPAGE WEEKLY 001 — REVIEW RENDER 3 data: editorial chapter transitions over the render-2 documentary cut.
 *   node scripts/weekly/build-ch-data.mjs
 * Reads reels/weekly-001-doc.json (render 2, unchanged) and writes reels/weekly-001-ch.json = the same data plus
 * `chapters`. It also extracts three graded documentary frames (machining, counting, wind) from footage already in the render-2
 * asset manifest, and writes review-render-3/asset-manifest.json (a copy of render 2's manifest plus the new derived
 * stills and the chapter usage). Render 2's files are only read.
 *
 * Chapter timing comes from the frozen narration timing (never moved):
 *   from    = previous story's last word end      (the sheet starts after the last word)
 *   land    = from + 0.30                          (sheet fully up; the paper-slam lands here)
 *   outFrom = next story's first word + 0.55       (holds over the first words, then lifts off)
 *   to      = next story's first word + 0.90       (the first documentary shot of the story is underneath)
 *   sfx     = [from + 0.28, from + 0.58]           (must end >= 0.10 s before the next story's first word)
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OFF = join(REEL, '..');
const EP = join(OFF, 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel');
// --rev 3 (render 3, as delivered) or --rev 4 (final revision: COP31 title, logo crop, shorter/louder slam window)
const REV = Number((process.argv.find((a, i) => process.argv[i - 1] === '--rev')) ?? 3);
const R2 = join(EP, 'review-render-2'), OUT = join(EP, `review-render-${REV}`);
fs.mkdirSync(OUT, { recursive: true });
const doc = JSON.parse(fs.readFileSync(join(REEL, 'reels', 'weekly-001-doc.json'), 'utf8'));
const timing = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'final', 'weekly-001-reel', 'timing.json'), 'utf8'));
const man = JSON.parse(fs.readFileSync(join(R2, 'asset-manifest.json'), 'utf8'));
const fail = (m) => { console.error(`[ch-data] STOP: ${m}`); process.exit(1); };
const r3 = (n) => +n.toFixed(3);

// derived documentary frames: graded clip -> PNG (no new downloads; provenance = the clip's manifest entry)
const ST = join(REEL, 'public', 'weekly-001-reel', 'stills'), FRAMES = { 'machining-f5': ['machining', 5.0], 'counting-f5': ['counting', 5.0], 'wind-f5': ['wind', 5.0] };
const derived = {};
for (const [k, [clip, at]] of Object.entries(FRAMES)) {
  const src = [...man.pexels, ...man.pixabay].find((a) => a.key === clip);
  if (!src) fail(`clip ${clip} not in the render-2 manifest`);
  const f = join(REEL, 'public', 'weekly-001-reel', 'footage', `${clip}.mp4`);
  if (sha256File(f) !== src.gradedSha256) fail(`clip ${clip} differs from the manifest`);
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(at), '-i', f, '-frames:v', '1', join(ST, `${k}.png`)]);
  derived[k] = { file: `reel/public/weekly-001-reel/stills/${k}.png`, sha256: sha256File(join(ST, `${k}.png`)), derivedFrom: clip, atSeconds: at, note: 'frame of the graded clip (same licence and owner as the clip)' };
}

// shot caption/credit for a still, exactly as the documentary cut shows it
const shotOf = (key) => Object.values(doc.shots).flat().find((s) => s.key === key);
const ILLUS = ['FILE FOOTAGE · ILLUSTRATIVE'];
const DEF = [
  { scene: 'nepal', n: '01', title: ['INDIA & NEPAL'], still: 'nepal-reception', side: 'left' },
  { scene: 'equipment', n: '02', title: ['THE INDUSTRIAL', 'SHIFT'], still: 'machining-f5', side: 'right' },
  { scene: 'rbi', n: '03', title: ['THE BANKING', 'SHIFT'], still: 'counting-f5', side: 'left' },
  { scene: 'cop31', n: '04', title: REV >= 4 ? ['THE CLIMATE', 'TALKS'] : ['THE CLIMATE', 'DEADLOCK'], still: 'wind-f5', side: 'right' },
  { scene: 'eu', n: '05', title: ['EUROPE &', 'UKRAINE'], still: 'pb-berlaymont', side: 'left' },
];
const chapters = DEF.map((c, i) => {
  const li = timing.lines.findIndex((l) => l.scene === c.scene);
  if (li < 1) fail(`scene ${c.scene} not found`);
  const prevEnd = timing.lines[li - 1].end, next = timing.lines[li].clipStart, first = timing.lines[li].words?.[0]?.start ?? next;
  if (Math.abs(first - next) > 0.001) fail(`${c.scene}: first word ${first} != clip start ${next}`);
  const sh_ = shotOf(c.still), isFrame = !!derived[c.still] || (sh_?.kind === 'video');
  const caption = isFrame ? ILLUS : sh_?.caption ?? ILLUS, credit = isFrame ? null : sh_?.credit ?? null;
  const ch = { ...c, of: '05', caption, credit, from: r3(prevEnd), land: r3(prevEnd + 0.30), outFrom: r3(next + 0.55), to: r3(next + 0.90), seed: 1100 + i * 37,
    sfx: { from: r3(prevEnd + 0.28), to: r3(prevEnd + (REV >= 4 ? 0.54 : 0.58)) }, nextWord: r3(next), prevWordEnd: r3(prevEnd) };
  const dur = ch.to - ch.from;
  if (dur < 1.2 - 1e-6 || dur > 1.8 + 1e-6) fail(`${c.scene}: transition ${dur.toFixed(2)} s outside 1.2-1.8 s`);
  if (ch.sfx.to > next - (REV >= 4 ? 0.12 : 0.10)) fail(`${c.scene}: transition sound would reach the next story's opening words`);
  // the first documentary shot of the story is what the sheet lifts off to
  const firstShot = doc.shots[c.scene][0];
  if (Math.abs(firstShot.t - next) > 0.05 || firstShot.box !== 'full') fail(`${c.scene}: first shot is not the full-frame opener at the story start`);
  const firstTile = doc.shots[c.scene].find((s) => s.box === 'tile');
  if (firstTile && firstTile.t < ch.to + 1.0) fail(`${c.scene}: first tile at ${firstTile.t} too close to the end of the chapter sheet`);
  return { ...ch, opener: firstShot.key, seconds: r3(dur) };
});

// rev 4: the equipment tile of the excavator clip is cropped from the top (low-push) so the manufacturer's logo on
// the boom stays out of frame while the scheme figure is on screen (editor's XCMG check, 29 Nov)
const shots = structuredClone(doc.shots);
if (REV >= 4) { const s = shots.equipment.find((q) => q.key === 'excavator'); if (!s) fail('equipment excavator shot not found'); s.motion = 'low-push'; s.cropNote = 'top cropped: manufacturer logo kept out of frame'; }
const out = { ...doc, shots, revision: REV, id: 'weekly-001-ch', title: `${doc.title} · review render ${REV} (chapters)`, status: `review render ${REV} — not final, not locked`,
  images: [...doc.images, ...chapters.map((c) => ({ key: `chap-${c.n}`, src: `weekly-001-reel/stills/${c.still}.png`, from: null }))], chapters };
fs.writeFileSync(join(REEL, 'reels', 'weekly-001-ch.json'), JSON.stringify(out, null, 1));

// render-3 manifest: render 2's (read-only) + derived frames + chapter usage
const m3 = { ...structuredClone(man), createdUtc: new Date().toISOString(), basedOn: 'review-render-2/asset-manifest.json (unchanged)', stills: { ...man.stills, ...derived },
  chapters: chapters.map((c) => ({ n: c.n, scene: c.scene, still: c.still, onScreen: [c.from, c.to], caption: c.caption, credit: c.credit })) };
fs.writeFileSync(join(OUT, 'asset-manifest.json'), JSON.stringify(m3, null, 1));
fs.writeFileSync(join(OUT, 'chapters.json'), JSON.stringify(chapters, null, 1));
for (const c of chapters) console.log(`[ch-data] ${c.n} ${c.title.join(' ')} · ${c.from}-${c.to} (${c.seconds} s) · sfx ${c.sfx.from}-${c.sfx.to} · next word ${c.nextWord} · ${c.still}`);
