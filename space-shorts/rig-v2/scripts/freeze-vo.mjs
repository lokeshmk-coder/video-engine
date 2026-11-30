/*
 * FREEZE THE VO for a rig-v2 episode (one-shot; refuses if already frozen).
 *
 *   node rig-v2/scripts/freeze-vo.mjs [--video phone-02-upi] [--force]
 *
 * - every vo.lines entry is synthesized with ElevenLabs /with-timestamps
 *   (narrator voice/settings from CONFIG.vo); a line with `voice: 'soundbox'`
 *   instead uses CONFIG.vo.soundbox.file (an existing processed take) and
 *   gets word times from ElevenLabs speech-to-text
 * - assembled into audio/<id>/vo.wav (48 kHz stereo PCM): `pre` hold, each
 *   clip, then its gapAfter (last line: tail). This file is the pristine VO
 *   stem — mixes are written elsewhere and never touch it.
 * - every clip is transcribed back (scribe_v1) as a check
 * - config/<id>.timing.json: beats {start,end} = first/last spoken character,
 *   lines[] with word timestamps (absolute s), duration, sha256 of vo.wav
 * The config is then marked `frozen: true, frozenSha256` by hand / by caller.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, FFMPEG, ensureDir, sh, probeDuration, sha256File, loadConfig } from '../../scripts/lib/common.mjs';
import { compareText } from './stt-compare.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-upi');
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const VO = CONFIG.vo;
const TIMING = join(ROOT, 'config', `${VIDEO}.timing.json`);
if ((VO.frozen || fs.existsSync(TIMING)) && !argv.includes('--force')) {
  console.error(`[freeze-vo] REFUSING: ${VIDEO} is already frozen (vo.frozen or ${TIMING} exists). --force to regenerate (re-derives every timing).`);
  process.exit(1);
}
const KEY = (() => {
  for (const f of [join(ROOT, '.env'), join(ROOT, '..', 'sciensmith-video-engine', '.env')]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.ELEVENLABS_API_KEY;
})();
const AUD = ensureDir(join(ROOT, 'audio', VIDEO));
// --only p1,p7: re-take just those lines; every other line reuses its frozen clip (audio/<id>/<beat>.wav)
// and its word timings from the current timing.json (clip-relative), then everything is re-assembled
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const OLD = ONLY.length ? JSON.parse(fs.readFileSync(TIMING, 'utf8')) : null;
const OLD_REPORT = ONLY.length && fs.existsSync(join(AUD, 'stt-check.json')) ? JSON.parse(fs.readFileSync(join(AUD, 'stt-check.json'), 'utf8')) : [];
const ff = (args) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const toWav = (inp, out) => ff(['-i', inp, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out]);
const silence = (s, out) => ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', s.toFixed(3), '-c:a', 'pcm_s16le', out]);

async function stt(file) {
  const fd = new FormData();
  fd.append('model_id', 'scribe_v1');
  fd.append('timestamps_granularity', 'word');
  fd.append('file', new Blob([fs.readFileSync(file)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
  if (!r.ok) throw new Error('STT ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}

function wordsFromAlignment(al) {
  const out = []; let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } return; }
    if (!cur) cur = { w: '', start: al.character_start_times_seconds[i] };
    cur.w += ch; cur.end = al.character_end_times_seconds[i];
  });
  if (cur) out.push(cur);
  return out;
}

// ---- STT word-for-word check (CONFIG.vo.verifyStt; lines carry `script` = the unedited wording) ----
// (rig-v2/scripts/stt-compare.mjs)
const sttReport = [];
async function verifiedTake(L, wav) {
  const tries = VO.maxTakes || 4;
  let best = null;
  for (let k = 1; k <= tries; k++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VO.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: L.text, model_id: VO.modelId, voice_settings: VO.voiceSettings }),
    });
    if (!r.ok) throw new Error(`TTS ${L.beat}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    const j = await r.json();
    const mp3 = join(AUD, `${L.beat}.take${k}.mp3`), tw = join(AUD, `${L.beat}.take${k}.wav`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
    toWav(mp3, tw);
    const s = await stt(tw);
    const c = compareText(L.script || L.text, s.text);
    console.log(`[freeze-vo] ${L.beat.padEnd(5)} take ${k}: ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}${c.numbersOk ? '' : `  [numbers: script "${c.numbersScript}" / heard "${c.numbersHeard}"]`}`);
    const cand = { take: k, mp3, tw, words: wordsFromAlignment(j.alignment), stt: s.text, ...c };
    if (!best || (cand.wordsOk && !best.wordsOk)) best = cand;
    if (c.wordsOk) break;
  }
  fs.copyFileSync(best.mp3, join(AUD, `${L.beat}.mp3`));
  fs.copyFileSync(best.tw, wav);
  for (let k = 1; k <= tries; k++) for (const e of ['mp3', 'wav']) { const f = join(AUD, `${L.beat}.take${k}.${e}`); if (fs.existsSync(f)) fs.unlinkSync(f); }
  const { mp3, tw, words, ...rep } = best;
  sttReport.push({ beat: L.beat, ...rep });
  return words;
}

const parts = [], lines = [], beats = {};
let t = 0;
for (const [idx, L] of VO.lines.entries()) {
  if (!L.text) {                                   // silent hold
    const f = join(AUD, `_hold${idx}.wav`); silence(L.holdSeconds || 0, f); parts.push(f); t += L.holdSeconds || 0; continue;
  }
  const wav = join(AUD, `${L.beat}.wav`);
  let words;
  const prev = OLD && !ONLY.includes(L.beat) ? OLD.lines.find((l) => l.beat === L.beat) : null;
  if (OLD && !ONLY.includes(L.beat) && !prev) throw new Error(`--only: no frozen line for ${L.beat}`);
  if (prev) {
    if (!fs.existsSync(wav)) throw new Error(`--only: missing frozen clip ${wav}`);
    words = prev.words.map((w) => ({ w: w.w, start: w.start - prev.clipStart, end: w.end - prev.clipStart }));
    const r = OLD_REPORT.find((x) => x.beat === L.beat); if (r) sttReport.push(r);
  } else if (L.voice === 'soundbox') {
    toWav(join(ROOT, VO.soundbox.file), wav);
    const s = await stt(wav);
    words = (s.words || []).filter((w) => w.type === 'word').map((w) => ({ w: w.text, start: w.start, end: w.end }));
    console.log(`[freeze-vo] ${L.beat.padEnd(10)} soundbox take  "${s.text}"`);
    if (VO.verifyStt) sttReport.push({ beat: L.beat, take: 'soundbox', ...compareText(L.script || L.text, s.text), stt: s.text });
  } else if (VO.verifyStt) {
    words = await verifiedTake(L, wav);
  } else {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VO.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: L.text, model_id: VO.modelId, voice_settings: VO.voiceSettings }),
    });
    if (!r.ok) throw new Error(`TTS ${L.beat}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    const j = await r.json();
    const mp3 = join(AUD, `${L.beat}.mp3`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
    toWav(mp3, wav);
    words = wordsFromAlignment(j.alignment);
    const s = await stt(wav);
    console.log(`[freeze-vo] ${L.beat.padEnd(10)} STT: ${s.text}`);
  }
  const dur = probeDuration(wav);
  const start = t;
  const abs = words.map((w) => ({ w: w.w, start: +(start + w.start).toFixed(3), end: +(start + w.end).toFixed(3) }));
  beats[L.beat] = { start: abs[0].start, end: abs[abs.length - 1].end };
  lines.push({ beat: L.beat, text: L.text, ...(L.script ? { script: L.script, chapter: L.chapter } : {}), clipStart: +start.toFixed(3), clipDuration: +dur.toFixed(3), start: beats[L.beat].start, end: beats[L.beat].end, spoken: +(beats[L.beat].end - beats[L.beat].start).toFixed(3), words: abs });
  parts.push(wav); t += dur;
  const gap = idx === VO.lines.length - 1 ? (L.tail || 0.6) : (L.gapAfter != null ? L.gapAfter : 0.35);
  if (gap > 0) { const g = join(AUD, `_gap${idx}.wav`); silence(gap, g); parts.push(g); t += gap; }
}

const list = join(AUD, '_concat.txt');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
const vo = join(AUD, 'vo.wav');
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', vo]);
for (const p of parts) if (/[\\/]_(hold|gap)\d+\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);
const duration = probeDuration(vo);
const sha = sha256File(vo);
const timing = {
  fps: CONFIG.render.fps, duration: +duration.toFixed(3), placeholder: false, frozenAt: new Date().toISOString(),
  voice: { name: VO.voice, voiceId: VO.voiceId, modelId: VO.modelId, settings: VO.voiceSettings, soundbox: VO.soundbox },
  sha256: sha, beats, lines,
};
fs.writeFileSync(TIMING, JSON.stringify(timing, null, 1));
if (sttReport.length) fs.writeFileSync(join(AUD, 'stt-check.json'), JSON.stringify(sttReport, null, 1));
console.log(`[freeze-vo] vo.wav ${duration.toFixed(2)} s  sha256 ${sha}`);
for (const l of lines) console.log(`  ${l.beat.padEnd(10)} ${l.start.toFixed(2)}-${l.end.toFixed(2)}  spoken ${l.spoken.toFixed(2)} s  clip ${l.clipDuration.toFixed(2)} s`);
