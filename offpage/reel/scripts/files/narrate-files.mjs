/*
 * OFFPAGE FILES copy of scripts/narrate.mjs (unchanged otherwise): UK/US spelling folds for the STT
 * check, and a guard that refuses to narrate anything but the approved script.md paragraphs.
 *
 * OFFPAGE narration: ElevenLabs text-to-speech with character timestamps, checked word for word by
 * speech-to-text, assembled with the script's pauses into one narration track plus its timing.
 *
 *   node scripts/narrate.mjs --reel <id> --audition <voice>    -> narration/auditions/<id>/<voice>/
 *   node scripts/narrate.mjs --reel <id> --final [--force]     -> narration/final/<id>/  (uses voices.json "primary")
 *
 * Output folder:
 *   L<n>.mp3            the API's original audio for each line (kept unchanged)
 *   L<n>.wav            the same, 48 kHz stereo PCM
 *   narration.wav       pre + lines + pauses + tail (never modified after this script)
 *   timing.json         voice, model, settings, request ids, sha256 of narration.wav, per-line
 *                       start/end and per-word timestamps in seconds from the start of narration.wav
 *   stt-check.json      what the speech-to-text check heard, line by line
 * A final narration is frozen: the script refuses to overwrite it without --force.
 * ELEVENLABS_API_KEY: offpage/.env or the environment.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File, elevenLabsKey } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';
import crypto from 'node:crypto';
const sha256Text = (b) => crypto.createHash('sha256').update(b).digest('hex');

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'files-001-electricity');
const script = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${id}.script.json`), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const final = argv.includes('--final');
const vkey = final ? voices.primary : arg('--audition');
if (!vkey) { console.error(final ? '[narrate] voices.json has no approved "primary" voice yet' : '[narrate] --audition <voice> or --final'); process.exit(1); }
const voice = voices.candidates[vkey];
if (!voice) { console.error(`[narrate] unknown voice "${vkey}" (${Object.keys(voices.candidates).join(', ')})`); process.exit(1); }
const OUT = final ? join(REEL, 'narration', 'final', id) : join(REEL, 'narration', 'auditions', id, vkey);
if (final && fs.existsSync(join(OUT, 'timing.json')) && !argv.includes('--force')) { console.error(`[narrate] REFUSING: ${OUT} is frozen (--force to regenerate; every timing is then re-derived)`); process.exit(1); }
ensureDir(OUT);
const KEY = elevenLabsKey();
if (!KEY) { console.error('[narrate] ELEVENLABS_API_KEY not found (offpage/.env or environment)'); process.exit(1); }
const MAX_TAKES = 3, settings = voices.settings, model = voices.model;
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const silence = (s, o) => ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', s.toFixed(3), '-c:a', 'pcm_s16le', o]);
const UKUS = { despatch: 'dispatch', centre: 'center', centres: 'centers', neighbourhoods: 'neighborhoods', neighbourhood: 'neighborhood' };
const fold = (s) => s.replace(/[A-Za-z]+/g, (w) => { const r = UKUS[w.toLowerCase()]; return r ? r : w; });
// FILES guard: every line must be the approved script's paragraph, byte for byte
{ const P = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${id}.lines.json`), 'utf8')); const S = sha256Text(fs.readFileSync(join(REEL, '..', P.script.file.replace(/^offpage\//, '')))); if (S !== P.script.sha256 || script.source.sha256 !== S) { console.error('[narrate] REFUSING: script.md changed since it was parsed'); process.exit(1); } script.lines.forEach((l, i) => { if (l.text !== P.lines[i].text) { console.error(`[narrate] REFUSING: ${l.key} differs from the approved script`); process.exit(1); } }); console.log(`[narrate] script.md sha256 ${S.slice(0, 16)}… verified; ${script.lines.length} paragraphs = approved text`); }

async function stt(file) {
  const fd = new FormData();
  fd.append('model_id', 'scribe_v1');
  fd.append('file', new Blob([fs.readFileSync(file)]), 'line.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status} ${(await r.text()).slice(0, 200)}`);
  return (await r.json()).text;
}
function words(al) {
  const out = []; let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } return; }
    if (!cur) cur = { w: '', start: al.character_start_times_seconds[i] };
    cur.w += ch; cur.end = al.character_end_times_seconds[i];
  });
  if (cur) out.push(cur);
  return out;
}

const parts = [], lines = [], report = [];
let t = 0;
{ const f = join(OUT, '_pre.wav'); silence(script.pre, f); parts.push(f); t += script.pre; }
for (const [idx, line] of script.lines.entries()) {
  let best = null;
  for (let k = 1; k <= MAX_TAKES; k++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: line.text, model_id: model, voice_settings: settings }),
    });
    if (!r.ok) throw new Error(`TTS ${line.key}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    const requestId = r.headers.get('request-id');
    const j = await r.json();
    const mp3 = join(OUT, `${line.key}.take${k}.mp3`), wav = join(OUT, `${line.key}.take${k}.wav`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
    ff(['-i', mp3, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', wav]);
    const heard = await stt(wav), c = compareText(fold(line.text), fold(heard));
    console.log(`[narrate] ${vkey} ${line.key} take ${k}: ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}`);
    const cand = { take: k, mp3, wav, requestId, words: words(j.alignment), heard, ...c };
    if (!best || (cand.wordsOk && !best.wordsOk)) best = cand;
    if (c.wordsOk) break;
  }
  fs.copyFileSync(best.mp3, join(OUT, `${line.key}.mp3`));
  fs.copyFileSync(best.wav, join(OUT, `${line.key}.wav`));
  for (let k = 1; k <= MAX_TAKES; k++) for (const e of ['mp3', 'wav']) { const f = join(OUT, `${line.key}.take${k}.${e}`); if (fs.existsSync(f)) fs.unlinkSync(f); }
  const dur = probeDuration(join(OUT, `${line.key}.wav`));
  const abs = best.words.map((w) => ({ w: w.w, start: +(t + w.start).toFixed(3), end: +(t + w.end).toFixed(3) }));
  lines.push({ key: line.key, scene: line.scene, text: line.text, take: best.take, requestId: best.requestId, clipStart: +t.toFixed(3), clipDuration: +dur.toFixed(3), start: abs[0].start, end: abs[abs.length - 1].end, words: abs });
  report.push({ line: line.key, take: best.take, wordsOk: best.wordsOk, diff: best.diff, heard: best.heard });
  parts.push(join(OUT, `${line.key}.wav`)); t += dur;
  const gap = idx === script.lines.length - 1 ? script.tail : line.pauseAfter;
  if (gap > 0) { const g = join(OUT, `_gap${idx}.wav`); silence(gap, g); parts.push(g); t += gap; }
}
const list = join(OUT, '_concat.txt'), wav = join(OUT, 'narration.wav');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', wav]);
for (const p of parts) if (/[\\/]_(pre|gap\d+)\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);
const duration = +probeDuration(wav).toFixed(3);
const timing = {
  reel: id, mode: final ? 'final' : 'audition', createdUtc: new Date().toISOString(),
  voice: { key: vkey, ...voice }, model, settings, outputFormat: "mp3_44100_128 (Starter tier maximum) -> pcm 48 kHz stereo",
  script: { pre: script.pre, tail: script.tail, sha256: sha256File(join(REEL, 'narration', `${id}.script.json`)) },
  duration, sha256: sha256File(wav), lines,
};
fs.writeFileSync(join(OUT, 'timing.json'), JSON.stringify(timing, null, 1) + '\n');
fs.writeFileSync(join(OUT, 'stt-check.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`[narrate] ${vkey}: narration.wav ${duration.toFixed(2)} s; STT ${report.filter((r) => r.wordsOk).length}/${report.length} lines word for word`);
for (const l of lines) console.log(`  ${l.key} ${l.start.toFixed(2)}-${l.end.toFixed(2)}  ${l.scene}`);
