/*
 * SRT sidecar from the FROZEN VO word timestamps (rig-v2 episodes; for upload as
 * YouTube subtitles — long-form has no burned-in captions).
 *
 *   node rig-v2/scripts/srt-v2.mjs --video phone-02-long [--out out/phone-02-long/phone-02-long.en.srt]
 *
 * Text = the SCRIPT wording (lines[].script, e.g. "NPCI", "UPI"), not the TTS respellings
 * ("N P C I"): each script word is matched to one or more timing words by normalised text.
 * Cues: <= 2 lines x 42 chars, 1.0-6.5 s, broken preferably at sentence / clause punctuation,
 * never across paragraphs. A line voiced by another speaker gets a label ([Soundbox]).
 * Cue start = first word start; end = last word end + 0.25 s (clamped before the next cue).
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { ROOT, ensureDir, loadConfig } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-long');
const OUT = join(ROOT, arg('--out', join('out', VIDEO, `${VIDEO}.en.srt`)));
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const T = JSON.parse(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.timing.json`), 'utf8'));
if (CONFIG.vo.frozen && CONFIG.vo.frozenSha256 && T.sha256 !== CONFIG.vo.frozenSha256) {
  console.error(`[srt-v2] REFUSING: timing.json sha256 ${T.sha256} != vo.frozenSha256`); process.exit(1);
}
const MAXC = 42, MAXL = 2, MIN = 1.0, MAX = 6.5;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// script words -> timing words
const words = [];   // { w, start, end, para, brk } brk: 2 = sentence end, 1 = clause
for (const L of T.lines) {
  const script = (L.script || L.text).replace(/\s+/g, ' ').trim();
  const sw = script.split(' ');
  let j = 0;
  for (const w of sw) {
    const target = norm(w);
    let acc = '', a = j;
    while (j < L.words.length && acc.length < target.length) { acc += norm(L.words[j].w); j++; }
    if (acc !== target) throw new Error(`[srt-v2] ${L.beat}: cannot align "${w}" (got "${acc}")`);
    words.push({ w, start: L.words[a].start, end: L.words[j - 1].end, para: L.beat, brk: /[.?!]["”]?$/.test(w) ? 2 : /[,;:]$/.test(w) ? 1 : 0 });
  }
  if (j !== L.words.length) throw new Error(`[srt-v2] ${L.beat}: ${L.words.length - j} timing words left over`);
}
const label = Object.fromEntries((CONFIG.vo.lines || []).filter((l) => l.voice === 'soundbox').map((l) => [l.beat, '[Soundbox] ']));

// greedy chunking inside each paragraph
const cues = [];
const fits = (ws) => { const s = ws.map((x) => x.w).join(' '); return wrap(s).length <= MAXL; };
function wrap(s) {
  const out = []; let cur = '';
  for (const w of s.split(' ')) { if (!cur) cur = w; else if ((cur + ' ' + w).length <= MAXC) cur += ' ' + w; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  return out;
}
for (const para of [...new Set(words.map((w) => w.para))]) {
  const ws = words.filter((w) => w.para === para);
  let i = 0;
  while (i < ws.length) {
    // grow while it fits; remember the best break (sentence > clause > any)
    let k = i, best = -1, bestScore = -1;
    while (k < ws.length && fits(ws.slice(i, k + 1)) && ws[k].end - ws[i].start <= MAX) {
      const score = ws[k].brk * 10 + (k - i) / 100;
      if (k === ws.length - 1) { best = k; bestScore = 1e9; }
      else if (score >= bestScore || ws[k].brk >= 1) { if (ws[k].brk * 10 >= Math.floor(bestScore / 10) * 10) { best = k; bestScore = score; } }
      k++;
    }
    if (best < i) best = Math.max(i, k - 1);
    // avoid a dangling tiny tail: if the rest is 1-2 words and fits, take it
    if (ws.length - (best + 1) <= 2 && fits(ws.slice(i)) && ws[ws.length - 1].end - ws[i].start <= MAX + 1) best = ws.length - 1;
    const chunk = ws.slice(i, best + 1);
    cues.push({ start: chunk[0].start, end: chunk[chunk.length - 1].end, text: (label[para] || '') + chunk.map((x) => x.w).join(' ') });
    i = best + 1;
  }
}
// timing: min duration, small tail, no overlap
for (let c = 0; c < cues.length; c++) {
  const next = cues[c + 1];
  let end = Math.max(cues[c].end + 0.25, cues[c].start + MIN);
  if (next) end = Math.min(end, next.start - 0.04);
  cues[c].end = end;
}
const ts = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
const body = cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${wrap(c.text).join('\n')}\n`).join('\n');
ensureDir(dirname(OUT));
fs.writeFileSync(OUT, body, 'utf8');
const lines = body.split('\n').length;
const durs = cues.map((c) => c.end - c.start);
console.log(`[srt-v2] ${OUT.replace(ROOT, '.')}  ${cues.length} cues, ${lines} lines; cue length ${Math.min(...durs).toFixed(2)}-${Math.max(...durs).toFixed(2)} s; ${words.length} words`);
