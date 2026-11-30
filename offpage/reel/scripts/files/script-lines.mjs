/*
 * OFFPAGE FILES: parse the approved script (offpage/episodes/files/<slug>/script.md) into the
 * narration line list. Nothing is reworded: every narrated paragraph is copied byte for byte.
 *
 *   node scripts/files/script-lines.mjs --slug <slug> --id <reel id> [--write]
 *
 * Narrated   = every paragraph under a "### CHAPTER" heading, except the closing bold tagline.
 * On screen  = title (#), subtitle (##), tagline line (*...*), chapter headings, the closing
 *              "**OFFPAGE. — Beyond the Obvious.**" (it is the outro lock-up, drawn, not spoken).
 * Prints the script's sha256, word counts and the narrated text's sha256.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OFFPAGE = join(REEL, '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const slug = arg('--slug', '001-how-electricity-reaches-your-home'), id = arg('--id', 'files-001-electricity');
const file = join(OFFPAGE, 'episodes', 'files', slug, 'script.md');
const buf = fs.readFileSync(file), md = buf.toString('utf8');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const words = (s) => s.replace(/[—–]/g, ' ').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

const chapters = [], onScreen = [];
let cur = null;
for (const raw of md.split(/\r?\n/)) {
  const l = raw.trimEnd();
  if (!l) continue;
  let m;
  if ((m = l.match(/^### CHAPTER (\d+) — (.+)$/))) { cur = { n: Number(m[1]), title: m[2], paras: [] }; chapters.push(cur); onScreen.push(l); continue; }
  if (/^#{1,3} /.test(l) || /^\*[^*].*\*$/.test(l) || /^\*\*.*\*\*$/.test(l)) { onScreen.push(l); continue; }
  if (!cur) throw new Error(`narration before the first chapter: "${l}"`);
  cur.paras.push(l);
}
const lines = []; let k = 0;
for (const c of chapters) c.paras.forEach((t, i) => lines.push({ key: `L${++k}`, chapter: c.n, para: i + 1, text: t }));
const narrated = lines.map((l) => l.text).join('\n');
const report = {
  script: { file: `offpage/episodes/files/${slug}/script.md`, bytes: buf.length, sha256: sha(buf), wordsTotal: words(md.replace(/[#*]/g, ' ')) },
  narration: { paragraphs: lines.length, words: words(narrated), characters: lines.reduce((s, l) => s + l.text.length, 0), sha256: sha(narrated) },
  chapters: chapters.map((c) => ({ n: c.n, title: c.title, paragraphs: c.paras.length, words: words(c.paras.join(' ')) })),
  onScreen,
};
console.log(JSON.stringify(report, null, 1));
if (argv.includes('--write')) fs.writeFileSync(join(REEL, 'narration', `${id}.lines.json`), JSON.stringify({ ...report, lines }, null, 1) + '\n');
