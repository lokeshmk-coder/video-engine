/*
 * WEEKLY 001 — RBI line (L4) revision preview: V1 (editor's wording) and V2 (verified corrections),
 * voices C (Chris) and B (George), house settings. Same conditions as audition.mjs. Writes only to
 * episodes/.../reel/voice-audition/rbi-v2/. Freezes nothing.
 *   ELEVENLABS_API_KEY in the environment;  node scripts/weekly/rbi-preview.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
// --only V3 --voice B-george --out rbi-v3   (defaults reproduce the V1/V2 run)
const OUT = ensureDir(join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'voice-audition', arg('--out', 'rbi-v2')));
const H = { 'xi-api-key': process.env.ELEVENLABS_API_KEY };
if (!process.env.ELEVENLABS_API_KEY) { console.error('key not set'); process.exit(1); }
const MODEL = 'eleven_multilingual_v2', HOUSE = { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.95 };
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\bper cent\b/gi, 'percent').replace(/(\d)\s?%/g, '$1 percent')
  .replace(/\b1st\b/gi, 'first').replace(/\bC\.?R\.?R\b/g, 'CRR');

const TEXT = {
  V1: "Banks can now let their daily balances fall to ninety per cent of the required amount, down from ninety-nine per cent, provided the two-week average is met. The change affects the daily maintenance requirement, not the prescribed CRR rate. And it does not automatically mean lower loan rates.",
  V2: "The RBI has eased a daily rule for banks. Banks can let their daily CRR balances fall to ninety per cent of the required amount, down from ninety-nine per cent, provided the two-week average is met. This takes effect from the fortnight beginning the first of December, twenty twenty-six. The change affects the daily maintenance requirement, not the prescribed CRR rate. And it does not automatically mean lower loan rates.",
  // V3 = the editor-approved final wording (28 Nov), read from narration.draft.json L4 so the preview cannot drift from it
  V3: JSON.parse(fs.readFileSync(join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'narration.draft.json'), 'utf8')).lines.find((l) => l.key === 'L4').text,
};
const ONLY = arg('--only'), VOICE = arg('--voice');
const VOICES = [
  { key: 'C-chris', name: 'Chris - Charming, Down-to-Earth', id: 'iP95p4xoKVk53GoZ742B' },
  { key: 'B-george', name: 'George - Warm, Captivating Storyteller', id: 'JBFqnCBsd6RMkjVDRZzb' },
];

async function stt(file) {
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('timestamps_granularity', 'word'); fd.append('file', new Blob([fs.readFileSync(file)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: H, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status}`); return r.json();
}
const out = [];
for (const [ver, text] of Object.entries(TEXT)) for (const v of VOICES) {
  if (ONLY ? ver !== ONLY : ver === 'V3') continue;
  if (VOICE && v.key !== VOICE) continue;
  const id = `${ver}-${v.key}`;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.id}/with-timestamps?output_format=mp3_44100_128`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ text, model_id: MODEL, voice_settings: HOUSE }) });
  if (!r.ok) throw new Error(`TTS ${id} ${r.status} ${(await r.text()).slice(0, 200)}`);
  const j = await r.json(), raw = join(OUT, `${id}.raw.mp3`), w48 = join(OUT, `_${id}.48k.wav`), norm = join(OUT, `${id}.wav`);
  fs.writeFileSync(raw, Buffer.from(j.audio_base64, 'base64'));
  ff(['-i', raw, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', w48]);
  ff(['-i', w48, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', norm]);
  const s = await stt(w48); fs.unlinkSync(w48);
  const c = compareText(fold(text), fold(s.text));
  // pacing: script words per heard sentence (STT word timestamps), sentences matched in order
  // pacing: each script sentence located in the transcript by its first three words (in order), so the
  // transcript's punctuation does not matter; pace = script words / spoken seconds
  const words = s.words.filter((x) => x.type === 'word'), nw = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const script = text.match(/[^.]+\./g).map((x) => x.trim()), starts = []; let from = 0, pace = null;
  for (const sen of script) { const key = sen.split(' ').slice(0, 3).map(nw); let i = from; while (i + 2 < words.length && !key.every((k, j) => nw(words[i + j].text) === k)) i++; starts.push(i + 2 < words.length ? i : -1); from = i + 1; }
  if (starts.every((i) => i >= 0)) pace = script.map((sen, k) => {
    const a = words[starts[k]].start, e = (k + 1 < script.length ? starts[k + 1] : words.length) - 1, b = words[e].end, n = sen.split(/\s+/).length;
    return { sentence: sen.slice(0, 60), words: n, seconds: +(b - a).toFixed(2), wpm: Math.round(n / ((b - a) / 60)), gapAfter: k + 1 < script.length ? +(words[starts[k + 1]].start - b).toFixed(2) : null };
  });
  const total = text.split(/\s+/).length, span = words.at(-1).end - words[0].start;
  out.push({ id, version: ver, voice: v.name, voiceId: v.id, model: MODEL, settings: HOUSE, text, characters: text.length, file: `${id}.wav`, seconds: +probeDuration(norm).toFixed(2), speechSeconds: +span.toFixed(2), wpm: Math.round(total / (span / 60)), sentences: pace, heard: s.text, wordsOk: c.wordsOk, diff: c.diff, requestId: r.headers.get('request-id') });
  console.log(`== ${id}: ${probeDuration(norm).toFixed(1)}s, ${Math.round(total / (span / 60))} wpm, STT ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}`);
  if (pace) for (const p of pace) console.log(`   ${String(p.wpm).padStart(3)} wpm ${p.seconds}s gap ${p.gapAfter ?? '-'}  ${p.sentence}`); else console.log('   (sentence count differs; per-sentence pace skipped)   heard:', s.text);
}
fs.writeFileSync(join(OUT, 'rbi-preview.json'), JSON.stringify({ createdUtc: new Date().toISOString(), processing: 'mp3_44100_128 → 48 kHz stereo → loudnorm −16 LUFS / −1.5 dBTP (same as audition.mjs)', samples: out }, null, 1));
