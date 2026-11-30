/*
 * WEEKLY 001 Reel — timing estimate and provisional subtitles from narration.draft.json.
 * Spoken duration per line = spoken words / measured pace (Alistair 161 wpm at speed 0.95).
 * Writes timing.estimate.json and weekly-001-reel.provisional.srt (display text, one line ≤ 36 chars per cue). The final .srt is regenerated from the frozen narration's word timestamps.
 *   node reel/build/estimate.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const N = JSON.parse(fs.readFileSync(join(DIR, 'narration.draft.json'), 'utf8'));
const wps = N.paceWpm / 60;
const count = (s) => s.split(/\s+/).filter(Boolean).length;

let t = N.pre; const lines = []; let words = 0;
for (const l of N.lines) {
  const w = count(l.text), dur = w / wps;
  lines.push({ key: l.key, scene: l.scene, words: w, start: +t.toFixed(2), end: +(t + dur).toFixed(2), seconds: +dur.toFixed(1) });
  words += w; t += dur + l.pauseAfter;
}
const speechEnd = t, total = t + N.outro;

// subtitle cues: one line per cue, ≤ 36 characters, sentences split into balanced parts (no orphan words);
// cue time is proportional to spoken weight (a token with digits, e.g. "₹15,000", counts as 3 spoken words)
const srt = []; const fmt = (s) => { const ms = Math.round(s * 1000); const h = String(Math.floor(ms / 3600000)).padStart(2, '0'), m = String(Math.floor(ms / 60000) % 60).padStart(2, '0'), sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0'), r = String(ms % 1000).padStart(3, '0'); return `${h}:${m}:${sec},${r}`; };
const MAXC = 36, weight = (w) => (/\d/.test(w) ? 3 : 1);
N.lines.forEach((l, i) => {
  const L = lines[i], chunks = [];
  for (const sent of l.display.match(/[^.:!?]+[.:!?]+/g) || [l.display]) {
    const ws = sent.trim().split(/\s+/), len = sent.trim().length, n = Math.ceil(len / MAXC), target = len / n;
    let row = [];
    for (const w of ws) {
      const cur = row.join(' ');
      if (row.length && (cur.length + 1 + w.length > MAXC || (cur.length >= target * 0.92 && chunks.length < 1e9 && n > 1 && ws.indexOf(w) < ws.length - 1))) { chunks.push(cur); row = [w]; } else row.push(w);
    }
    if (row.length) { const last = row.join(' '); if (row.length === 1 && chunks.length && (chunks.at(-1) + ' ' + last).length <= MAXC + 6) chunks[chunks.length - 1] += ' ' + last; else chunks.push(last); }
  }
  const W = (c) => c.split(' ').reduce((s, w) => s + weight(w), 0), tw = chunks.reduce((s, c) => s + W(c), 0); let ct = L.start;
  for (const c of chunks) { const d = (L.end - L.start) * W(c) / tw; srt.push({ a: ct, b: ct + d - 0.04, c }); ct += d; }
});
fs.writeFileSync(join(DIR, 'weekly-001-reel.provisional.srt'), srt.map((s, i) => `${i + 1}\n${fmt(s.a)} --> ${fmt(s.b)}\n${s.c}\n`).join('\n'));
const out = { pace: `${N.paceWpm} wpm`, spokenWords: words, pre: N.pre, speechEnd: +speechEnd.toFixed(1), outro: N.outro, estimatedTotal: +total.toFixed(1), lines, cues: srt.length };
fs.writeFileSync(join(DIR, 'timing.estimate.json'), JSON.stringify(out, null, 1));
console.table(lines); console.log(`spoken words ${words}; estimated total ${total.toFixed(1)} s (target 100–130 s); ${srt.length} subtitle cues`);
