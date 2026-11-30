/*
 * OFFPAGE FILES: narration/<id>.script.json from the parsed approved script (<id>.lines.json).
 * Text is copied unchanged; this only adds the scene key for each paragraph and the pauses.
 *   pre   = intro (2.5 s, brand/bumpers.mjs) + 0.6 s: narration.wav starts with the intro's silence,
 *           so every timestamp in it is already a timestamp of the finished video.
 *   pause = 0.5 s between paragraphs, 1.6 s at a chapter break (the chapter card), 0.45 s tail.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUMPERS } from '../../../brand/bumpers.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const id = 'files-001-electricity';
const P = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${id}.lines.json`), 'utf8'));
const SCENES = ['open', 'switch', 'rooms', 'system', 'steps', 'title',
  'source', 'sources', 'sources', 'travel', 'travel',
  'stepup', 'why', 'losses', 'transmission', 'carriers', 'notone', 'network',
  'substation', 'distribution', 'home', 'chain', 'chain',
  'demand', 'demand', 'balance', 'frequency', 'control', 'india', 'operation', 'operation',
  'dark', 'iberia', 'report', 'factors', 'cascade', 'cascade', 'lesson', 'lesson',
  'resilience', 'protect', 'blackstart', 'recovery', 'contain', 'contain', 'switch2', 'montage', 'light', 'citylights', 'close'];
if (SCENES.length !== P.lines.length) throw new Error(`${SCENES.length} scene keys for ${P.lines.length} paragraphs`);
const lines = P.lines.map((l, i) => {
  const next = P.lines[i + 1];
  return { key: l.key, scene: SCENES[i], chapter: l.chapter, pauseAfter: !next ? 0 : next.chapter !== l.chapter ? 1.6 : 0.5, text: l.text };
});
const out = {
  reel: id, status: 'final', category: 'files',
  approved: '2026-11-17 (editor: "OFFPAGE FILES 001 Script Draft 01", approved and locked; production source of truth)',
  source: { file: P.script.file, sha256: P.script.sha256, narratedSha256: P.narration.sha256 },
  intro: BUMPERS.intro.seconds, pre: +(BUMPERS.intro.seconds + 0.6).toFixed(2), tail: 0.45,
  chapters: P.chapters, lines,
};
fs.writeFileSync(join(REEL, 'narration', `${id}.script.json`), JSON.stringify(out, null, 1) + '\n');
console.log(`${lines.length} lines, pre ${out.pre} s; scenes ${new Set(SCENES).size}`);
