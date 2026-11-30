/*
 * WEEKLY 001 — set the editor's beats exactly, measured on the AUDIO (no text-to-speech).
 * For each requested boundary, the real silence (−40 dB, ffmpeg silencedetect) between the two words is
 * replaced by silence of the target length. Word timings after the boundary shift by the difference.
 * Then the full preview is re-assembled with the draft's line pauses and re-measured.
 * Input/output: narration/auditions/weekly-001-reel/george-full-r2/ (original line audio kept as L*.pre-beats.wav).
 *   node scripts/weekly/set-beats.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, sh, probeDuration, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = join(REEL, 'narration', 'auditions', 'weekly-001-reel', 'george-full-r2');
const EP = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel');
const T = JSON.parse(fs.readFileSync(join(DIR, 'timing.json'), 'utf8'));
const draft = JSON.parse(fs.readFileSync(join(EP, 'narration.draft.json'), 'utf8'));
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const silences = (file) => { const out = spawnSync(FFMPEG, ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-40dB:d=0.05', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; const L = [...out.matchAll(/silence_(start|end): ([\d.]+)/g)].map((m) => +m[2]); const S = []; for (let i = 0; i + 1 < L.length; i += 2) S.push([L[i], L[i + 1]]); return S; };
const BEATS = [['L1', 'Announced.', 'Approved.', 0.45], ['L1', 'Approved.', 'Deferred.', 0.45], ['L1', 'Deferred.', 'This', 0.55], ['L2', 'credit.', 'Three', 0.65], ['L4', 'rate.', 'It', 0.84], ['L7', 'finished.', 'Announced', 0.75]];

const log = [];
for (const key of [...new Set(BEATS.map((b) => b[0]))]) {
  const l = T.lines.find((x) => x.key === key), src = join(DIR, `${key}.pre-beats.wav`), cur = join(DIR, `${key}.wav`);
  if (!fs.existsSync(src)) fs.copyFileSync(cur, src);   // keep the generated audio untouched
  const S = silences(src), rel = l.words.map((w) => ({ ...w, s: w.start - l.clipStart, e: w.end - l.clipStart }));
  // cut points in the source file, in order
  const edits = BEATS.filter((b) => b[0] === key).map(([, a, b, target]) => {
    const i = rel.findIndex((w, j) => w.w === a && rel[j + 1]?.w === b); if (i < 0) throw new Error(`${key}: ${a} → ${b} not found`);
    const mid = (rel[i].e + rel[i + 1].s) / 2, sil = S.filter(([x, y]) => y >= mid - 0.4 && x <= mid + 0.4).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
    if (!sil) throw new Error(`${key}: no silence found between ${a} and ${b}`);
    return { a, b, target, from: sil[0], to: sil[1], was: +(sil[1] - sil[0]).toFixed(3), wordIndex: i + 1 };
  });
  const parts = []; let pos = 0, k = 0;
  for (const e of edits) {
    const seg = join(DIR, `_${key}.s${k}.wav`); ff(['-i', src, '-ss', pos.toFixed(4), '-to', e.from.toFixed(4), '-c:a', 'pcm_s16le', seg]); parts.push(seg);
    const g = join(DIR, `_${key}.g${k}.wav`); ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', e.target.toFixed(4), '-c:a', 'pcm_s16le', g]); parts.push(g);
    pos = e.to; k++;
  }
  const last = join(DIR, `_${key}.s${k}.wav`); ff(['-i', src, '-ss', pos.toFixed(4), '-c:a', 'pcm_s16le', last]); parts.push(last);
  const list = join(DIR, `_${key}.txt`); fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', cur]);
  for (const p of [...parts, list]) fs.unlinkSync(p);
  // shift word times (relative to the line) after each edited boundary
  let shift = 0; const shiftAt = new Map(edits.map((e) => [e.wordIndex, e.target - e.was]));
  l.relWords = rel.map((w, j) => { if (shiftAt.has(j)) shift += shiftAt.get(j); return { w: w.w, s: w.s + shift, e: w.e + shift }; });
  for (const e of edits) log.push({ line: key, between: `${e.a} → ${e.b}`, before: e.was, target: e.target });
}
// re-assemble with the draft's line pauses and rebuild absolute timings
const parts = []; let t = 0;
const pre = join(DIR, '_pre.wav'); ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', draft.pre.toFixed(3), '-c:a', 'pcm_s16le', pre]); parts.push(pre); t += draft.pre;
for (const [idx, l] of T.lines.entries()) {
  const f = join(DIR, `${l.key}.wav`), dur = probeDuration(f), rel = l.relWords ?? l.words.map((w) => ({ w: w.w, s: w.start - l.clipStart, e: w.end - l.clipStart }));
  l.words = rel.map((w) => ({ w: w.w, start: +(t + w.s).toFixed(3), end: +(t + w.e).toFixed(3) })); delete l.relWords;
  l.clipStart = +t.toFixed(3); l.clipDuration = +dur.toFixed(3); l.start = l.words[0].start; l.end = l.words.at(-1).end;
  parts.push(f); t += dur;
  const gap = idx === T.lines.length - 1 ? 0.4 : draft.lines[idx].pauseAfter, g = join(DIR, `_gap${idx}.wav`);
  ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', gap.toFixed(3), '-c:a', 'pcm_s16le', g]); parts.push(g); t += gap;
}
const list = join(DIR, '_concat.txt'), wav = join(DIR, 'narration.wav');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', wav]);
for (const p of parts) if (/[\\/]_(pre|gap\d+)\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);
// measure the result on the assembled audio
const S = silences(wav), measured = log.map((x) => {
  const l = T.lines.find((y) => y.key === x.line), [a, b] = x.between.split(' → '), i = l.words.findIndex((w, j) => w.w === a && l.words[j + 1]?.w === b), mid = (l.words[i].end + l.words[i + 1].start) / 2;
  const s = S.filter(([p, q]) => q >= mid - 0.4 && p <= mid + 0.4).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  return { ...x, after: s ? +(s[1] - s[0]).toFixed(3) : null };
});
T.duration = +probeDuration(wav).toFixed(3); T.sha256 = sha256File(wav); T.beatsSet = { method: 'silence at each requested boundary (−40 dB) replaced by the target length; no regeneration', measured };
fs.writeFileSync(join(DIR, 'timing.json'), JSON.stringify(T, null, 1) + '\n');
const R = join(EP, 'voice-preview-george-r2');
ff(['-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', join(R, 'weekly-001-full-preview-george-r2.mp3')]);
fs.copyFileSync(join(DIR, 'timing.json'), join(R, 'timing.json'));
console.log(`narration.wav ${T.duration} s`); for (const m of measured) console.log(`  ${m.line} ${m.between.padEnd(26)} was ${m.before.toFixed(2)}s → now ${m.after?.toFixed(2)}s (target ${m.target}s)`);
