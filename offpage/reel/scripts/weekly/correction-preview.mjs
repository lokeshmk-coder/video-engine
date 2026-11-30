/*
 * WEEKLY 001 — corrected full-length PREVIEW (George), editor decisions of 28 Nov:
 *   L6 future tense ("will return"); controlled beats in L1, L2, L4, L7.
 * Regenerates only L1, L2, L4, L6, L7; L3 and L5 are reused unchanged from the george-full preview.
 * Beat lines are split ONLY at the requested boundaries; each piece is generated with previous/next text
 * as context (continuous intonation), trimmed to its first/last spoken word (+ small pads), and joined
 * with silence so the word-to-word gap equals the target. Script: narration.draft.json rev 4 only.
 * House model/settings from voices.json. Writes auditions/weekly-001-reel/george-full-r2/. Freezes nothing.
 *   ELEVENLABS_API_KEY in the environment;  node scripts/weekly/correction-preview.mjs
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EP = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel');
const H = { 'xi-api-key': process.env.ELEVENLABS_API_KEY }; if (!process.env.ELEVENLABS_API_KEY) { console.error('key not set'); process.exit(1); }
const draftFile = join(EP, 'narration.draft.json'), draft = JSON.parse(fs.readFileSync(draftFile, 'utf8'));
if (!/^rev 4/.test(draft.status)) throw new Error('draft is not rev 4');
if (!draft.lines.find((l) => l.key === 'L6').text.includes('Support is not approval. The summit did not approve it, and leaders will return to it in December.')) throw new Error('L6 is not the approved wording');
if (draft.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0) !== 291) throw new Error('draft is not 291 words');
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8')), voice = voices.candidates.george, MODEL = voices.model, SETTINGS = voices.settings;
const PREV = join(REEL, 'narration', 'auditions', 'weekly-001-reel', 'george-full'), OUT = ensureDir(join(REEL, 'narration', 'auditions', 'weekly-001-reel', 'george-full-r2'));
const prevT = JSON.parse(fs.readFileSync(join(PREV, 'timing.json'), 'utf8'));
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const silence = (s, o) => ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', Math.max(0, s).toFixed(3), '-c:a', 'pcm_s16le', o]);
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\bper cent\b/gi, 'percent').replace(/(\d)\s?%/g, '$1 percent').replace(/\b1st\b/gi, 'first')
  .replace(/\bCOP\s?31\b/g, 'COP thirty-one').replace(/\bCOP\s?32\b/g, 'COP thirty-two').replace(/\boff[\s-]?page\b/gi, 'offpage');
const PAD_IN = 0.04, PAD_OUT = 0.10;

// split plans: pieces of each line's text and the word-to-word gap after each piece (seconds)
const line = (k) => draft.lines.find((l) => l.key === k).text;
const cut = (k, marks) => { let rest = line(k); const pieces = []; for (const m of marks) { const i = rest.indexOf(m); if (i < 0) throw new Error(`${k}: "${m}" not found`); pieces.push(rest.slice(0, i + m.length).trim()); rest = rest.slice(i + m.length).trim(); } pieces.push(rest); return pieces; };
const PLAN = {
  L1: { pieces: cut('L1', ['Announced.', 'Approved.', 'Deferred.']), gaps: [0.45, 0.45, 0.55] },
  L2: { pieces: cut('L2', ['Most of it is credit.']), gaps: [0.65] },
  L4: { pieces: cut('L4', ['not the prescribed CRR rate.']), gaps: [0.84] },
  L6: { pieces: [line('L6')], gaps: [] },
  L7: { pieces: cut('L7', ['Few are finished.']), gaps: [0.75] },
};
for (const [k, p] of Object.entries(PLAN)) if (p.pieces.join(' ') !== line(k)) throw new Error(`${k}: pieces do not rebuild the approved text`);

async function tts(text, ctx) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ text, model_id: MODEL, voice_settings: SETTINGS, ...ctx }) });
  if (!r.ok) throw new Error(`TTS ${r.status} ${(await r.text()).slice(0, 300)}`);
  return { requestId: r.headers.get('request-id'), ...(await r.json()) };
}
async function stt(file) {
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('timestamps_granularity', 'word'); fd.append('file', new Blob([fs.readFileSync(file)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: H, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status}`); return r.json();
}
function words(al) { const out = []; let cur = null; al.characters.forEach((ch, i) => { if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } return; } if (!cur) cur = { w: '', start: al.character_start_times_seconds[i] }; cur.w += ch; cur.end = al.character_end_times_seconds[i]; }); if (cur) out.push(cur); return out; }

let chars = 0; const built = {};
for (const [k, plan] of Object.entries(PLAN)) {
  const parts = [], ws = [], reqs = []; let t = 0;
  for (const [i, piece] of plan.pieces.entries()) {
    const ctx = { previous_text: [draft.lines[draft.lines.findIndex((l) => l.key === k) - 1]?.text, ...plan.pieces.slice(0, i)].filter(Boolean).join(' ') || undefined, next_text: [...plan.pieces.slice(i + 1), draft.lines[draft.lines.findIndex((l) => l.key === k) + 1]?.text].filter(Boolean).join(' ') || undefined };
    const j = await tts(piece, ctx); chars += piece.length; reqs.push(j.requestId);
    const mp3 = join(OUT, `_${k}.${i}.mp3`), full = join(OUT, `_${k}.${i}.wav`), trimmed = join(OUT, `_${k}.${i}.t.wav`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64')); ff(['-i', mp3, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', full]);
    const pw = words(j.alignment), a = Math.max(0, pw[0].start - PAD_IN), b = Math.min(probeDuration(full), pw.at(-1).end + PAD_OUT);
    // single pieces (L6) keep their natural head/tail like every other line; split pieces are trimmed to their words
    const keepWhole = plan.pieces.length === 1;
    if (keepWhole) fs.copyFileSync(full, trimmed); else ff(['-ss', a.toFixed(3), '-to', b.toFixed(3), '-i', full, '-c:a', 'pcm_s16le', trimmed]);
    const shift = keepWhole ? 0 : a;
    ws.push(...pw.map((w) => ({ w: w.w, start: +(t + w.start - shift).toFixed(3), end: +(t + w.end - shift).toFixed(3) })));
    parts.push(trimmed); t += probeDuration(trimmed);
    if (i < plan.gaps.length) { const g = join(OUT, `_${k}.g${i}.wav`), want = plan.gaps[i] - PAD_OUT - PAD_IN; silence(want, g); parts.push(g); t += probeDuration(g); }
    fs.unlinkSync(mp3); fs.unlinkSync(full);
  }
  const list = join(OUT, `_${k}.txt`); fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', join(OUT, `${k}.wav`)]);
  for (const p of [...parts, list]) fs.unlinkSync(p);
  built[k] = { words: ws, requestIds: reqs, pieces: plan.pieces.length };
  console.log(`[correct] ${k}: ${plan.pieces.length} piece(s) → ${probeDuration(join(OUT, `${k}.wav`)).toFixed(2)} s`);
}
// reuse L3, L5 unchanged
for (const k of ['L3', 'L5']) fs.copyFileSync(join(PREV, `${k}.wav`), join(OUT, `${k}.wav`));

// assemble the full preview with the draft's line pauses (as the first preview)
const parts = [], lines = []; let t = 0;
{ const f = join(OUT, '_pre.wav'); silence(draft.pre, f); parts.push(f); t += draft.pre; }
for (const [idx, l] of draft.lines.entries()) {
  const f = join(OUT, `${l.key}.wav`), dur = probeDuration(f);
  const src = built[l.key] ? { words: built[l.key].words, take: `r2 (${built[l.key].pieces} piece${built[l.key].pieces > 1 ? 's' : ''})`, requestIds: built[l.key].requestIds } : (() => { const p = prevT.lines.find((x) => x.key === l.key); return { words: p.words.map((w) => ({ w: w.w, start: w.start - p.clipStart, end: w.end - p.clipStart })), take: 'reused from george-full', requestIds: [p.requestId] }; })();
  const abs = src.words.map((w) => ({ w: w.w, start: +(t + w.start).toFixed(3), end: +(t + w.end).toFixed(3) }));
  lines.push({ key: l.key, scene: l.scene, text: l.text, take: src.take, requestIds: src.requestIds, clipStart: +t.toFixed(3), clipDuration: +dur.toFixed(3), start: abs[0].start, end: abs.at(-1).end, words: abs });
  parts.push(f); t += dur;
  const gap = idx === draft.lines.length - 1 ? 0.4 : l.pauseAfter; const g = join(OUT, `_gap${idx}.wav`); silence(gap, g); parts.push(g); t += gap;
}
const list = join(OUT, '_concat.txt'), wav = join(OUT, 'narration.wav');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', wav]);
for (const p of parts) if (/[\\/]_(pre|gap\d+)\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);

// speech-to-text: every line, and the complete preview against the complete approved script
const report = [];
for (const l of draft.lines) { const s = await stt(join(OUT, `${l.key}.wav`)), c = compareText(fold(l.text), fold(s.text)); report.push({ line: l.key, wordsOk: c.wordsOk, diff: c.diff, heard: s.text }); console.log(`[stt] ${l.key}: ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}`); }
const fullS = await stt(wav), fullC = compareText(fold(draft.lines.map((l) => l.text).join(' ')), fold(fullS.text));
console.log(`[stt] COMPLETE PREVIEW vs complete script (${draft.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0)} words): ${fullC.wordsOk ? 'words OK' : 'MISMATCH ' + fullC.diff.join('; ')}`);
const timing = { reel: 'weekly-001-reel', mode: 'preview r2 (NOT final; not frozen)', createdUtc: new Date().toISOString(), voice: { key: 'george', ...voice }, model: MODEL, settings: SETTINGS, outputFormat: 'mp3_44100_128 -> pcm 48 kHz stereo',
  script: { source: 'offpage/episodes/weekly/001-week-of-28-nov-2026/reel/narration.draft.json', status: draft.status, sha256: crypto.createHash('sha256').update(fs.readFileSync(draftFile)).digest('hex'), pre: draft.pre, tail: 0.4 },
  beats: draft.beats, duration: +probeDuration(wav).toFixed(3), sha256: sha256File(wav), lines };
fs.writeFileSync(join(OUT, 'timing.json'), JSON.stringify(timing, null, 1) + '\n');
fs.writeFileSync(join(OUT, 'stt-check.json'), JSON.stringify([...report, { line: 'COMPLETE', wordsOk: fullC.wordsOk, diff: fullC.diff, heard: fullS.text }], null, 1) + '\n');
const R = ensureDir(join(EP, 'voice-preview-george-r2'));
ff(['-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', join(R, 'weekly-001-full-preview-george-r2.mp3')]);
fs.copyFileSync(join(OUT, 'timing.json'), join(R, 'timing.json')); fs.copyFileSync(join(OUT, 'stt-check.json'), join(R, 'stt-check.json'));
console.log(`[correct] narration.wav ${timing.duration.toFixed(2)} s; ${chars} characters sent`);
