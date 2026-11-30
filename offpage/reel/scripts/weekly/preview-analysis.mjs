/*
 * Analysis of a WEEKLY 001 full-length preview (no API calls): sentence pacing and pauses from the
 * voice's own character timestamps, how names / figures / acronyms / dates were heard (from the saved
 * speech-to-text), and a rough loudness + duration proxy for chosen emphasis words.
 *   node scripts/weekly/preview-analysis.mjs --voice george
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG } from '../../../tools/lib/common.mjs';
import { spawnSync } from 'node:child_process';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argOf = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const vkey = argOf('--voice', 'george'), SRC = argOf('--src', `${vkey}-full`), OUTDIR = argOf('--out', `voice-preview-${vkey}`);
const DIR = join(REEL, 'narration', 'auditions', 'weekly-001-reel', SRC);
const T = JSON.parse(fs.readFileSync(join(DIR, 'timing.json'), 'utf8')), S = JSON.parse(fs.readFileSync(join(DIR, 'stt-check.json'), 'utf8'));
const nw = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '');

// ---- sentences (script tokens = alignment tokens, in order)
const sentences = [];
for (const l of T.lines) {
  let cur = [];
  l.words.forEach((w, i) => { cur.push(w); if (/[.?!]$/.test(w.w) || i === l.words.length - 1) { sentences.push({ line: l.key, words: cur }); cur = []; } });
}
const sent = sentences.map((s, i) => {
  const a = s.words[0].start, b = s.words.at(-1).end, n = s.words.length, next = sentences[i + 1];
  const inner = s.words.slice(1).map((w, k) => ({ after: s.words[k].w, gap: +(w.start - s.words[k].end).toFixed(2) })).filter((g) => g.gap >= 0.55);
  return { line: s.line, text: s.words.map((w) => w.w).join(' '), words: n, seconds: +(b - a).toFixed(2), wpm: Math.round(n / ((b - a) / 60)), gapAfter: next ? +(next.words[0].start - b).toFixed(2) : null, innerPauses: inner };
});
const flags = [];
for (const s of sent) {
  if (s.words >= 8 && s.wpm > 200) flags.push(`RUSHED? ${s.line} ${s.wpm} wpm: "${s.text.slice(0, 60)}"`);
  if (s.words >= 8 && s.wpm < 120) flags.push(`SLOW? ${s.line} ${s.wpm} wpm: "${s.text.slice(0, 60)}"`);
  for (const p of s.innerPauses) flags.push(`MID-SENTENCE PAUSE ${s.line} ${p.gap}s after "${p.after}" in "${s.text.slice(0, 50)}"`);
  if (s.gapAfter != null && s.gapAfter < 0.25 && sentences.find((x) => x.words.at(-1).end <= s.seconds) !== undefined) {}
}
for (let i = 0; i + 1 < sent.length; i++) if (sent[i].line === sent[i + 1].line && sent[i].gapAfter < 0.25) flags.push(`NO BEAT between sentences in ${sent[i].line}: "${sent[i].text.slice(-30)}" → "${sent[i + 1].text.slice(0, 30)}" (${sent[i].gapAfter}s)`);

// ---- how key terms were heard (substring search in each line's transcript)
const TERMS = [['L1', ['Off-Page', 'OFFPAGE', 'Offpage']], ['L2', ['15,000 crore', 'Balendra Shah', "Nepal's Prime Minister", '3,500 crore', '11,500 crore', 'post-disaster']], ['L3', ['Union Cabinet', '11,000 crore', 'eight years', '2028']], ['L4', ['RBI', 'CRR', '90%', '99%', 'two-week', 'fortnight', '1st of December 2026', 'prescribed CRR rate']], ['L5', ['COP31', 'Antalya', 'COP32', 'just transition']], ['L6', ['António Costa', 'Antonio Costa', '24', '27', '45 billion euros', '2027', 'December', 'will return to it', 'returned to it']], ['L7', ['Five decisions', 'Few are finished', 'not delivered']]];
const heard = TERMS.map(([k, terms]) => { const h = S.find((x) => x.line === k).heard; return { line: k, found: terms.filter((t) => h.includes(t)), missing: terms.filter((t) => !h.includes(t)) }; });

// ---- emphasis proxy: loudness (mean volume) and length of chosen words vs the line's median word
const ff = (a) => spawnSync(FFMPEG, ['-hide_banner', ...a], { encoding: 'utf8' }).stderr;
function vol(file, a, b) { const m = ff(['-ss', String(a), '-to', String(b), '-i', file, '-af', 'volumedetect', '-f', 'null', '-']).match(/mean_volume:\s*(-?[\d.]+)/); return m ? +m[1] : null; }
function emphasis(lineKey, targets) {
  const l = T.lines.find((x) => x.key === lineKey), file = join(DIR, `${lineKey}.wav`), off = l.clipStart;
  const all = l.words.map((w) => ({ w: w.w, len: w.end - w.start, vol: vol(file, w.start - off, w.end - off) }));
  const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  const mv = med(all.map((x) => x.vol)), ml = med(all.map((x) => x.len));
  return targets.map((t) => { const x = all.find((y) => nw(y.w) === nw(t)); return x ? { word: t, dBvsMedian: +(x.vol - mv).toFixed(1), lengthVsMedian: +(x.len / ml).toFixed(2) } : { word: t, missing: true }; });
}
const contrast = emphasis('L4', ['daily', 'maintenance', 'requirement,', 'prescribed', 'CRR', 'rate.']);

const out = { voice: T.voice.name, model: T.model, settings: T.settings, duration: T.duration, speech: +(T.lines.at(-1).end - T.lines[0].start).toFixed(2), wordsTotal: T.lines.reduce((a, l) => a + l.words.length, 0), lines: T.lines.map((l) => ({ key: l.key, take: l.take, seconds: +(l.end - l.start).toFixed(2), wpm: Math.round(l.words.length / ((l.end - l.start) / 60)) })), sentences: sent, flags, heard, contrast, stt: S.map((x) => ({ line: x.line, wordsOk: x.wordsOk, diff: x.diff, heard: x.heard })) };
const R = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', OUTDIR);
fs.writeFileSync(join(R, 'analysis.json'), JSON.stringify(out, null, 1));
console.log(`duration ${out.duration}s, speech ${out.speech}s, ${out.wordsTotal} words`);
for (const l of out.lines) console.log(`${l.key} take ${l.take}: ${l.seconds}s ${l.wpm} wpm`);
for (const s of sent) console.log(`  ${s.line} ${String(s.wpm).padStart(3)} wpm ${String(s.seconds).padStart(5)}s gap ${String(s.gapAfter ?? '-').padStart(5)}  ${s.text.slice(0, 70)}`);
console.log('FLAGS:'); flags.forEach((f) => console.log('  ' + f));
console.log('HEARD:'); heard.forEach((h) => console.log(`  ${h.line} found ${JSON.stringify(h.found)} missing ${JSON.stringify(h.missing)}`));
console.log('CONTRAST (L4):', JSON.stringify(contrast));
