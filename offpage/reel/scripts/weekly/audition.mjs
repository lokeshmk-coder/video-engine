/*
 * WEEKLY 001 — controlled voice audition (editor gate, 28 Nov 2026). NOT the narration pipeline:
 * writes only to offpage/episodes/weekly/001-week-of-28-nov-2026/reel/voice-audition/, never to
 * narration/final, and freezes nothing.
 *
 * Identical conditions for every sample: same model (eleven_multilingual_v2), same request format
 * (with-timestamps, mp3_44100_128 = the pipeline's), same excerpt text, same post-processing
 * (48 kHz stereo PCM, then one loudness pass to −16 LUFS / −1.5 dBTP for fair listening).
 * Each sample is checked by speech-to-text and its character cost is read from the subscription
 * counter before and after the request.
 *   ELEVENLABS_API_KEY in the environment;  node scripts/weekly/audition.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OFF = join(REEL, '..');
const EP = join(OFF, 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel');
const OUT = ensureDir(join(EP, 'voice-audition'));
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { console.error('[audition] ELEVENLABS_API_KEY not set'); process.exit(1); }
const H = { 'xi-api-key': KEY };
const draft = JSON.parse(fs.readFileSync(join(EP, 'narration.draft.json'), 'utf8'));
const line = (k) => draft.lines.find((l) => l.key === k).text;
const MODEL = 'eleven_multilingual_v2';
const HOUSE = { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.95 };   // voices.json settings
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);

// comparison folds for THIS report only (the shared narrate.mjs is not changed)
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\bper cent\b/gi, 'percent').replace(/(\d)\s?%/g, '$1 percent')
  .replace(/\bCOP\s?31\b/g, 'COP thirty-one').replace(/\bCOP\s?32\b/g, 'COP thirty-two')
  .replace(/\boff[\s-]?page\b/gi, 'offpage');

async function used() { return (await (await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: H })).json()).character_count; }
async function tts(voiceId, text, settings, ctx = {}) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: settings, ...ctx }),
  });
  if (!r.ok) throw new Error(`TTS ${r.status} ${(await r.text()).slice(0, 300)}`);
  return { requestId: r.headers.get('request-id'), ...(await r.json()) };
}
async function stt(file) {
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(file)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: H, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status}`); return (await r.json()).text;
}
function words(al, offset = 0) {
  const out = []; let cur = null;
  al.characters.forEach((ch, i) => { if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } return; } if (!cur) cur = { w: '', start: al.character_start_times_seconds[i] + offset }; cur.w += ch; cur.end = al.character_end_times_seconds[i] + offset; });
  if (cur) out.push(cur); return out;
}
/** pace per sentence (words per minute from word timestamps) and the pauses between sentences */
function pacing(ws) {
  const sent = []; let cur = [];
  for (const w of ws) { cur.push(w); if (/[.?!]$/.test(w.w)) { sent.push(cur); cur = []; } }
  if (cur.length) sent.push(cur);
  return {
    seconds: +(ws.at(-1).end - ws[0].start).toFixed(2), wpm: Math.round(ws.length / ((ws.at(-1).end - ws[0].start) / 60)),
    sentences: sent.map((s) => ({ text: s.map((w) => w.w).join(' ').slice(0, 48), wpm: Math.round(s.length / Math.max(0.3, (s.at(-1).end - s[0].start) / 60)) })),
    gapsAfterSentence: sent.slice(0, -1).map((s, i) => +(sent[i + 1][0].start - s.at(-1).end).toFixed(2)),
  };
}
const process48 = (inp, raw48, norm) => {
  ff(['-i', inp, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', raw48]);
  ff(['-i', raw48, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', norm]);
};

const EXCERPT = line('L2'), L4 = line('L4');
const samples = [
  { id: 'A-alistair-adjusted', test: 'A', voice: 'Alistair – Clear, Neutral & Informative', voiceId: 'l30f87tf05uxyknGdDw6', category: 'professional (account library)', settings: { ...HOUSE, stability: 0.4, style: 0.25 }, text: EXCERPT },
  { id: 'B-george', test: 'B', voice: 'George - Warm, Captivating Storyteller', voiceId: 'JBFqnCBsd6RMkjVDRZzb', category: 'premade', settings: HOUSE, text: EXCERPT },
  { id: 'C-chris', test: 'C', voice: 'Chris - Charming, Down-to-Earth', voiceId: 'iP95p4xoKVk53GoZ742B', category: 'premade', settings: HOUSE, text: EXCERPT },
  // RBI line (L4): three line-level fixes, Alistair house settings; the words never change
  { id: 'R1-rbi-punctuation', test: 'RBI', voice: 'Alistair – Clear, Neutral & Informative', voiceId: 'l30f87tf05uxyknGdDw6', category: 'professional (account library)', settings: HOUSE,
    text: L4.replace(', down from ninety-nine, if', ' — down from ninety-nine — if').replace(' ratio, and does', ' ratio — and does'), note: 'punctuation only: dashes around "down from ninety-nine" and before "and does not"' },
  { id: 'R2-rbi-sentence-by-sentence', test: 'RBI', voice: 'Alistair – Clear, Neutral & Informative', voiceId: 'l30f87tf05uxyknGdDw6', category: 'professional (account library)', settings: HOUSE, text: L4, split: true, gap: 0.45,
    note: 'each sentence generated separately with previous/next text for continuous intonation, joined with 0.45 s breaths' },
  { id: 'R3-rbi-line-speed', test: 'RBI', voice: 'Alistair – Clear, Neutral & Informative', voiceId: 'l30f87tf05uxyknGdDw6', category: 'professional (account library)', settings: { ...HOUSE, speed: 0.88 }, text: L4, note: 'L4 alone at speed 0.88 (the rest of the narration would stay at 0.95)' },
];

const report = [];
for (const s of samples) {
  const before = await used();
  let ws = [], raw = join(OUT, `${s.id}.raw.mp3`), requestIds = [];
  if (!s.split) {
    const j = await tts(s.voiceId, s.text, s.settings); requestIds.push(j.requestId);
    fs.writeFileSync(raw, Buffer.from(j.audio_base64, 'base64')); ws = words(j.alignment);
  } else {
    const sents = s.text.match(/[^.]+\./g).map((x) => x.trim()), parts = []; let t = 0;
    for (const [i, sen] of sents.entries()) {
      const j = await tts(s.voiceId, sen, s.settings, { previous_text: sents.slice(0, i).join(' ') || undefined, next_text: sents.slice(i + 1).join(' ') || undefined });
      requestIds.push(j.requestId);
      const p = join(OUT, `_${s.id}.${i}.mp3`), pw = join(OUT, `_${s.id}.${i}.wav`); fs.writeFileSync(p, Buffer.from(j.audio_base64, 'base64'));
      ff(['-i', p, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', pw]); parts.push(pw);
      ws.push(...words(j.alignment, t)); t += probeDuration(pw);
      if (i < sents.length - 1) { const g = join(OUT, `_${s.id}.g${i}.wav`); ff(['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(s.gap), '-c:a', 'pcm_s16le', g]); parts.push(g); t += s.gap; }
      fs.unlinkSync(p);
    }
    const list = join(OUT, `_${s.id}.txt`); fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
    const joined = join(OUT, `_${s.id}.joined.wav`); ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', joined]);
    ff(['-i', joined, '-codec:a', 'libmp3lame', '-b:a', '128k', raw]);
    for (const p of [...parts, list, joined]) fs.unlinkSync(p);
  }
  const after = await used();
  const raw48 = join(OUT, `_${s.id}.48k.wav`), norm = join(OUT, `${s.id}.wav`); process48(raw, raw48, norm);
  const heard = await stt(raw48), c = compareText(fold(s.text), fold(heard)); fs.unlinkSync(raw48);
  const p = pacing(ws);
  report.push({ ...s, model: MODEL, file: `${s.id}.wav`, rawFile: `${s.id}.raw.mp3`, seconds: +probeDuration(norm).toFixed(2), speechSeconds: p.seconds, wpm: p.wpm, sentences: p.sentences, gapsAfterSentence: p.gapsAfterSentence, heard, wordsOk: c.wordsOk, diff: c.diff, characters: after - before, requestIds });
  console.log(`[audition] ${s.id}: ${p.wpm} wpm, ${p.seconds}s speech, STT ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}, ${after - before} characters`);
}
// reference: the existing Alistair preview take of the same excerpt (house settings), processed identically; no new request
{
  const src = join(REEL, 'narration', 'auditions', 'weekly-001-reel', 'alistair'), T = JSON.parse(fs.readFileSync(join(src, 'timing.json'), 'utf8'));
  const raw48 = join(OUT, '_ref.48k.wav'), norm = join(OUT, '0-reference-alistair-current.wav');
  for (const [k, id] of [['L2', '0-reference-alistair-current'], ['L4', '0-reference-alistair-current-rbi']]) {
    const L = T.lines.find((l) => l.key === k), ws = L.words.map((w) => ({ ...w })), p = pacing(ws);
    process48(join(src, `${k}.wav`), raw48, join(OUT, `${id}.wav`));
    report.unshift({ id, test: 'reference', voice: T.voice.name, voiceId: T.voice.voiceId, model: T.model, settings: T.settings, text: L.text, file: `${id}.wav`, seconds: +probeDuration(join(OUT, `${id}.wav`)).toFixed(2), speechSeconds: p.seconds, wpm: p.wpm, sentences: p.sentences, gapsAfterSentence: p.gapsAfterSentence, characters: 0, note: 'existing preview take (28 Nov), no new request' });
  }
  fs.unlinkSync(raw48); void norm;
}
fs.writeFileSync(join(OUT, 'audition.json'), JSON.stringify({ createdUtc: new Date().toISOString(), model: MODEL, outputFormat: 'mp3_44100_128 → 48 kHz stereo PCM → loudnorm −16 LUFS / −1.5 dBTP', excerpt: 'L2 (verbatim from narration.draft.json rev 2)', samples: report }, null, 1));
console.log(`[audition] ${report.length} samples → ${OUT}`);
