/*
 * Pacing for the WEEKLY 001 voice audition, measured the same way for every sample (including the
 * reference take): speech-to-text word timestamps give each sentence's start and end; the pace is the
 * SCRIPT's word count for that sentence over its spoken duration (STT writes "ninety per cent" as
 * "90%", so heard-token counts would be unfair). No text-to-speech requests.
 *   ELEVENLABS_API_KEY in the environment;  node scripts/weekly/audition-pacing.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'voice-audition');
const H = { 'xi-api-key': process.env.ELEVENLABS_API_KEY };
const A = JSON.parse(fs.readFileSync(join(DIR, 'audition.json'), 'utf8'));
const sentencesOf = (t) => t.match(/[^.]+\./g).map((s) => s.trim());

for (const s of A.samples) {
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('timestamps_granularity', 'word');
  fd.append('file', new Blob([fs.readFileSync(join(DIR, s.file))]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: H, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status}`);
  const words = (await r.json()).words.filter((w) => w.type === 'word');
  // heard sentence ends = words ending in "." (in order); must match the script's sentence count
  const ends = words.map((w, i) => (/\.$/.test(w.text) ? i : -1)).filter((i) => i >= 0);
  const script = sentencesOf(s.text.replace(/—/g, ','));
  if (ends.length !== script.length) { console.log(`${s.id}: heard ${ends.length} sentences vs script ${script.length}; pacing per sentence skipped`); s.pace = null; continue; }
  let from = 0; const sent = [];
  for (const [k, e] of ends.entries()) {
    const n = script[k].split(/\s+/).length, start = words[from].start, end = words[e].end;
    sent.push({ text: script[k].slice(0, 50), words: n, seconds: +(end - start).toFixed(2), wpm: Math.round(n / ((end - start) / 60)), gapAfter: k < ends.length - 1 ? +(words[e + 1].start - end).toFixed(2) : null });
    from = e + 1;
  }
  const total = script.join(' ').split(/\s+/).length, span = words.at(-1).end - words[0].start;
  s.pace = { method: 'STT word timestamps, script word counts', speechSeconds: +span.toFixed(2), wpm: Math.round(total / (span / 60)), sentences: sent };
  delete s.sentences; delete s.gapsAfterSentence; delete s.wpm; delete s.speechSeconds;   // superseded (unit error in the first measurement)
  console.log(`== ${s.id}: ${s.pace.wpm} wpm over ${s.pace.speechSeconds}s`); for (const x of sent) console.log(`   ${String(x.wpm).padStart(3)} wpm  ${x.seconds}s  gap ${x.gapAfter ?? '-'}  ${x.text}`);
}
A.pacingNote = 'Per-sentence pace recomputed from STT word timestamps (first pass had a unit error and was discarded).';
fs.writeFileSync(join(DIR, 'audition.json'), JSON.stringify(A, null, 1));
