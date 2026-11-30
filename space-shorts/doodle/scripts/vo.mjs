/*
 * Doodle pipeline: generate + STT-check + FREEZE the VO (one shot; refuses if already frozen).
 *
 *   node doodle/scripts/vo.mjs [--episode hidden-n01] [--force] [--speed 1.0]
 *
 * Each line: ElevenLabs /with-timestamps -> wav (48 kHz stereo) -> scribe_v1 transcript,
 * compared word for word with the script (up to MAX_TAKES takes).
 * Output:
 *   audio/<id>/<L>.wav, vo.wav (pristine stem, never modified), stt-check.json
 *   doodle/episodes/<episode>.timing.json  (+ .timing.js for the page: window.DOODLE_TIMING)
 *     duration, sha256 of vo.wav, lines[] with word timestamps (absolute seconds)
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, FFMPEG, ensureDir, sh, probeDuration, sha256File } from '../../scripts/lib/common.mjs';
import { compareText } from '../../rig-v2/scripts/stt-compare.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--episode', 'hidden-n01');
const E = await import(`../episodes/${EP}.vo.mjs`);
const TIMING = join(ROOT, 'doodle', 'episodes', `${EP}.timing.json`);
if (fs.existsSync(TIMING) && !argv.includes('--force')) {
  console.error(`[vo] REFUSING: ${EP} is frozen (${TIMING} exists). --force regenerates and re-derives every timing.`);
  process.exit(1);
}
const settings = { ...E.VOICE.settings, ...(arg('--speed') ? { speed: parseFloat(arg('--speed')) } : {}) };
const KEY = (() => {
  for (const f of [join(ROOT, '.env'), join(ROOT, '..', 'sciensmith-video-engine', '.env')]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.ELEVENLABS_API_KEY;
})();
if (!KEY) { console.error('[vo] ELEVENLABS_API_KEY not found'); process.exit(1); }
const AUD = ensureDir(join(ROOT, 'audio', E.ID));
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const toWav = (i, o) => ff(['-i', i, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', o]);
const silence = (s, o) => ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', s.toFixed(3), '-c:a', 'pcm_s16le', o]);

// same-sound spellings the STT may choose
const fold = (s) => s.replace(/\bOK\b/gi, 'okay').replace(/\bwi[\s-]?fi\b/gi, 'wifi').replace(/\be-mail/gi, 'email');

async function stt(file) {
  const fd = new FormData();
  fd.append('model_id', 'scribe_v1');
  fd.append('file', new Blob([fs.readFileSync(file)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
  if (!r.ok) throw new Error('STT ' + r.status + ' ' + (await r.text()).slice(0, 200));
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

const report = [], parts = [], lines = [];
let t = 0;
{ const f = join(AUD, '_pre.wav'); silence(E.PRE, f); parts.push(f); t += E.PRE; }
for (const [idx, [key, text]] of E.LINES.entries()) {
  let best = null;
  for (let k = 1; k <= E.MAX_TAKES; k++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${E.VOICE.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: E.VOICE.modelId, voice_settings: settings }),
    });
    if (!r.ok) throw new Error(`TTS ${key}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    const j = await r.json();
    const mp3 = join(AUD, `${key}.take${k}.mp3`), wav = join(AUD, `${key}.take${k}.wav`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
    toWav(mp3, wav);
    const heard = await stt(wav);
    const c = compareText(fold(text), fold(heard));
    console.log(`[vo] ${key.padEnd(4)} take ${k}: ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}${c.numbersOk ? '' : `  [numbers: "${c.numbersScript}" / "${c.numbersHeard}"]`}`);
    const cand = { take: k, wav, words: words(j.alignment), stt: heard, ...c };
    if (!best || (cand.wordsOk && !best.wordsOk)) best = cand;
    if (c.wordsOk) break;
  }
  const wav = join(AUD, `${key}.wav`);
  fs.copyFileSync(best.wav, wav);
  for (let k = 1; k <= E.MAX_TAKES; k++) for (const e of ['mp3', 'wav']) { const f = join(AUD, `${key}.take${k}.${e}`); if (fs.existsSync(f)) fs.unlinkSync(f); }
  report.push({ line: key, take: best.take, wordsOk: best.wordsOk, diff: best.diff, numbersScript: best.numbersScript, numbersHeard: best.numbersHeard, stt: best.stt });
  const dur = probeDuration(wav);
  const abs = best.words.map((w) => ({ w: w.w, start: +(t + w.start).toFixed(3), end: +(t + w.end).toFixed(3) }));
  lines.push({ key, text, clipStart: +t.toFixed(3), clipDuration: +dur.toFixed(3), start: abs[0].start, end: abs[abs.length - 1].end, words: abs });
  parts.push(wav); t += dur;
  const g = join(AUD, `_gap${idx}.wav`); const gs = idx === E.LINES.length - 1 ? E.TAIL : E.GAP;
  silence(gs, g); parts.push(g); t += gs;
}
const list = join(AUD, '_concat.txt');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
const vo = join(AUD, 'vo.wav');
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', vo]);
for (const p of parts) if (/[\\/]_(pre|gap\d+)\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);
const duration = +probeDuration(vo).toFixed(3), sha256 = sha256File(vo);
const timing = { id: E.ID, fps: E.FPS, duration, frames: Math.ceil(duration * E.FPS), frozenAt: new Date().toISOString(), voice: { ...E.VOICE, settings }, sha256, lines };
fs.writeFileSync(TIMING, JSON.stringify(timing, null, 1));
fs.writeFileSync(TIMING.replace(/\.json$/, '.js'), `/* generated by doodle/scripts/vo.mjs from the frozen VO; do not edit */\nwindow.DOODLE_TIMING = ${JSON.stringify(timing)};\n`);
fs.writeFileSync(join(AUD, 'stt-check.json'), JSON.stringify(report, null, 1));
console.log(`[vo] vo.wav ${duration.toFixed(2)} s  sha256 ${sha256}`);
for (const l of lines) console.log(`  ${l.key.padEnd(4)} ${l.start.toFixed(2)}-${l.end.toFixed(2)}`);
console.log(`[vo] STT: ${report.filter((r) => r.wordsOk).length}/${report.length} lines word for word`);
