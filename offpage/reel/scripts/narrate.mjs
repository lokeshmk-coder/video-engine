/*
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
 *   add --context (opt-in, added for NOW 005): each line's request also carries previous_text / next_text
 *                       (the script's other lines, joined by blank lines) so intonation carries across lines,
 *                       and NO silence is inserted (pre, pauseAfter and tail are ignored; the clips' own edge
 *                       silence forms the pauses). Without --context the behaviour is exactly as before.
 * A final narration is frozen: the script refuses to overwrite it without --force.
 * ELEVENLABS_API_KEY: offpage/.env or the environment.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File, elevenLabsKey } from '../../tools/lib/common.mjs';
import { compareText } from '../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', '2026-11-19-shenzhen');
const script = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${id}.script.json`), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const final = argv.includes('--final');
const context = argv.includes('--context');   // opt-in; default per-line + scripted silences unchanged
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
const fold = (s) => s.replace(/\bU\.?S\.?\b/g, 'US').replace(/\bAPEC\b/gi, 'apec')
  // same words, different spelling (added for NOW 004; script and STT are folded alike, so earlier reels compare as before)
  .replace(/\boff[\s-]?page\b/gi, 'offpage')                                          // STT hears the brand as "Off page"
  .replace(/\$\s?([\d.,]+)(\s*(?:billion|million|trillion))?/gi, (_, n, u) => `${n}${u ?? ''} dollars`)   // "$305 billion" = "305 billion dollars"
  .replace(/(\d)\s?%/g, '$1 percent')                                                 // "8%" = "8 percent"
  .replace(/\bcenters\b/gi, 'centres').replace(/\bcenter\b/gi, 'centre');             // UK spelling in the script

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
if (!context) { const f = join(OUT, '_pre.wav'); silence(script.pre, f); parts.push(f); t += script.pre; }
for (const [idx, line] of script.lines.entries()) {
  let best = null;
  const ctx = context ? {
    previous_text: script.lines.slice(0, idx).map((l) => l.text).join('\n\n') || undefined,
    next_text: script.lines.slice(idx + 1).map((l) => l.text).join('\n\n') || undefined,
  } : {};
  for (let k = 1; k <= MAX_TAKES; k++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: line.text, ...ctx, model_id: model, voice_settings: settings }),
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
  const gap = context ? 0 : idx === script.lines.length - 1 ? script.tail : line.pauseAfter;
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
  ...(context ? { generation: 'context: previous_text/next_text per line, no inserted silence (pre/pauseAfter/tail ignored)' } : {}),
  duration, sha256: sha256File(wav), lines,
};
fs.writeFileSync(join(OUT, 'timing.json'), JSON.stringify(timing, null, 1) + '\n');
fs.writeFileSync(join(OUT, 'stt-check.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`[narrate] ${vkey}: narration.wav ${duration.toFixed(2)} s; STT ${report.filter((r) => r.wordsOk).length}/${report.length} lines word for word`);
for (const l of lines) console.log(`  ${l.key} ${l.start.toFixed(2)}-${l.end.toFixed(2)}  ${l.scene}`);
