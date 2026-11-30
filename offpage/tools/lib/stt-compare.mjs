/*
 * STT word-for-word check for the frozen VO (freeze-vo.mjs, vo.verifyStt).
 *   node rig-v2/scripts/stt-compare.mjs --video phone-02-long
 *     re-checks audio/<id>/stt-check.json with the current rules (no API calls)
 *
 * Normalised compare: case, punctuation and hyphens ignored; spelled-out letters joined
 * ("N P C I" = "NPCI"); UK/US spellings folded; STT's symbol forms expanded ("₹20" =
 * "20 rupees", "murugan.t@bank" = "murugan dot tea at bank"). Number tokens (digits /
 * number words) are compared separately and reported — STT writes "twenty" as "20".
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SPELL = { fiber: 'fibre', organizations: 'organisations', organization: 'organisation', meters: 'metres' };
const NUMW = new Set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million crore lakh'.split(' '));
const sttForms = (s) => String(s)
  .replace(/₹\s?([\d,]+)/g, '$1 rupees')
  .replace(/([a-z])\.([a-z])/gi, '$1 dot $2')
  .replace(/@/g, ' at ')
  .replace(/\bdot t\b/gi, 'dot tea')
  .replace(/\bfast[\s-]*tags?\b/gi, 'fastag')
  .replace(/\bonto\b/gi, 'on to');   // same sound: STT writes "on to" as "onto"

function toks(s) {
  const raw = sttForms(s).toLowerCase().replace(/[‘’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const out = [];
  for (const w of raw) {
    const single = w.length === 1 && w !== 'a' && !/[0-9]/.test(w), prev = out[out.length - 1];
    if (single && prev && prev.letters) { prev.w += w; continue; }
    out.push({ w: SPELL[w] || w, letters: single });
  }
  return out.map((x) => x.w);
}
const isNum = (w) => /\d/.test(w) || NUMW.has(w);

export function compareText(script, heard) {
  const a = toks(script), b = toks(heard);
  const wa = a.filter((w) => !isNum(w)), wb = b.filter((w) => !isNum(w));
  const nums = (x) => x.filter(isNum).join(' ');
  const diff = [];
  for (let i = 0; i < Math.max(wa.length, wb.length) && diff.length < 5; i++) if (wa[i] !== wb[i]) diff.push(`#${i}: "${wa[i] || ''}" vs "${wb[i] || ''}"`);
  return { wordsOk: diff.length === 0, diff, numbersScript: nums(a), numbersHeard: nums(b), numbersOk: nums(a) === nums(b) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const i = process.argv.indexOf('--video'), video = i >= 0 ? process.argv[i + 1] : 'phone-02-long';
  const ROOT = join(fileURLToPath(import.meta.url), '..', '..', '..');
  const tim = JSON.parse(fs.readFileSync(join(ROOT, 'config', `${video}.timing.json`), 'utf8'));
  const rep = JSON.parse(fs.readFileSync(join(ROOT, 'audio', video, 'stt-check.json'), 'utf8'));
  let bad = 0;
  for (const r of rep) {
    const L = tim.lines.find((l) => l.beat === r.beat);
    const c = compareText(L.script || L.text, r.stt);
    if (!c.wordsOk) bad++;
    console.log(`${r.beat.padEnd(5)} ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}${c.numbersOk ? '' : `   (numbers: "${c.numbersScript}" / "${c.numbersHeard}")`}`);
  }
  console.log(`[stt-compare] ${rep.length} paragraphs, ${bad} word mismatches`);
}
