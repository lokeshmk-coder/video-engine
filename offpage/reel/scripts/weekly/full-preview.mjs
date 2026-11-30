/*
 * WEEKLY 001 — full-length narration PREVIEW in one voice (never the final voiceover).
 *
 * Sole script source: episodes/.../reel/narration.draft.json (must be rev 3; L4 must be the approved
 * RBI wording). Model and settings: narration/voices.json (house). One take per line; a line is retaken
 * (max 2 more) only if speech-to-text finds a real word difference after this report's folds
 * ("per cent" = "percent", "1st" = "first", "COP31" = "COP thirty-one", accents).
 * Writes narration/auditions/weekly-001-reel/<voice>-full/ in the pipeline's timing.json format, plus
 * a review copy and report data in the episode folder. Freezes nothing; never touches narration/final.
 *   ELEVENLABS_API_KEY in the environment;  node scripts/weekly/full-preview.mjs --voice george
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EP = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const vkey = arg('--voice', 'george');
const KEY = process.env.ELEVENLABS_API_KEY; if (!KEY) { console.error('key not set'); process.exit(1); }
const H = { 'xi-api-key': KEY };
const draftFile = join(EP, 'narration.draft.json'), draft = JSON.parse(fs.readFileSync(draftFile, 'utf8'));
if (!/^rev 3/.test(draft.status)) throw new Error(`narration.draft.json is not rev 3 (${draft.status})`);
const L4 = draft.lines.find((l) => l.key === 'L4');
// the editor-approved RBI wording (28 Nov), spoken form; any drift stops the run before a request is made
const APPROVED_L4 = 'The RBI has eased a daily rule for banks. Banks can let their daily CRR balances fall to ninety per cent of the required amount, down from ninety-nine per cent, provided the two-week average is met. This takes effect from the fortnight beginning the first of December, twenty twenty-six. The change affects the daily maintenance requirement, not the prescribed CRR rate. It does not automatically mean lower loan rates.';
if (!L4.approved || L4.text !== APPROVED_L4) throw new Error('L4 is not the approved RBI wording');
if (draft.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0) !== 290) throw new Error('draft is not the approved 290-word narration');
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8')), voice = voices.candidates[vkey];
if (!voice) throw new Error(`unknown voice ${vkey}`);
const MODEL = voices.model, SETTINGS = voices.settings;
const OUT = ensureDir(join(REEL, 'narration', 'auditions', 'weekly-001-reel', `${vkey}-full`));
if (OUT.includes(`${join('narration', 'final')}`)) throw new Error('refusing to write to narration/final');
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const silence = (s, o) => ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', s.toFixed(3), '-c:a', 'pcm_s16le', o]);
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\bper cent\b/gi, 'percent').replace(/(\d)\s?%/g, '$1 percent').replace(/\b1st\b/gi, 'first')
  .replace(/\bCOP\s?31\b/g, 'COP thirty-one').replace(/\bCOP\s?32\b/g, 'COP thirty-two').replace(/\boff[\s-]?page\b/gi, 'offpage');

async function tts(text) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ text, model_id: MODEL, voice_settings: SETTINGS }) });
  if (!r.ok) throw new Error(`TTS ${r.status} ${(await r.text()).slice(0, 300)}`);
  return { requestId: r.headers.get('request-id'), ...(await r.json()) };
}
async function stt(file) {
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('timestamps_granularity', 'word'); fd.append('file', new Blob([fs.readFileSync(file)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: H, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status}`); return r.json();
}
function words(al) {
  const out = []; let cur = null;
  al.characters.forEach((ch, i) => { if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } return; } if (!cur) cur = { w: '', start: al.character_start_times_seconds[i] }; cur.w += ch; cur.end = al.character_end_times_seconds[i]; });
  if (cur) out.push(cur); return out;
}

const parts = [], lines = [], report = []; let t = 0, chars = 0;
{ const f = join(OUT, '_pre.wav'); silence(draft.pre, f); parts.push(f); t += draft.pre; }
for (const [idx, line] of draft.lines.entries()) {
  let best = null;
  for (let k = 1; k <= 3; k++) {
    const j = await tts(line.text); chars += line.text.length;
    const mp3 = join(OUT, `${line.key}.take${k}.mp3`), wav = join(OUT, `${line.key}.take${k}.wav`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
    ff(['-i', mp3, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', wav]);
    const s = await stt(wav), c = compareText(fold(line.text), fold(s.text));
    console.log(`[preview] ${vkey} ${line.key} take ${k}: ${c.wordsOk ? 'words OK' : 'MISMATCH ' + c.diff.join('; ')}`);
    const cand = { take: k, mp3, wav, requestId: j.requestId, words: words(j.alignment), heard: s.text, sttWords: s.words.filter((x) => x.type === 'word').map((x) => ({ w: x.text, start: x.start, end: x.end })), ...c };
    if (!best || (cand.wordsOk && !best.wordsOk)) best = cand;
    if (c.wordsOk) break;
  }
  fs.copyFileSync(best.mp3, join(OUT, `${line.key}.mp3`)); fs.copyFileSync(best.wav, join(OUT, `${line.key}.wav`));
  for (let k = 1; k <= 3; k++) for (const e of ['mp3', 'wav']) { const f = join(OUT, `${line.key}.take${k}.${e}`); if (fs.existsSync(f)) fs.unlinkSync(f); }
  const dur = probeDuration(join(OUT, `${line.key}.wav`)), abs = best.words.map((w) => ({ w: w.w, start: +(t + w.start).toFixed(3), end: +(t + w.end).toFixed(3) }));
  lines.push({ key: line.key, scene: line.scene, text: line.text, take: best.take, requestId: best.requestId, clipStart: +t.toFixed(3), clipDuration: +dur.toFixed(3), start: abs[0].start, end: abs.at(-1).end, words: abs });
  report.push({ line: line.key, take: best.take, wordsOk: best.wordsOk, diff: best.diff, heard: best.heard, sttWords: best.sttWords });
  parts.push(join(OUT, `${line.key}.wav`)); t += dur;
  const gap = idx === draft.lines.length - 1 ? 0.4 : line.pauseAfter;
  if (gap > 0) { const g = join(OUT, `_gap${idx}.wav`); silence(gap, g); parts.push(g); t += gap; }
}
const list = join(OUT, '_concat.txt'), wav = join(OUT, 'narration.wav');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', wav]);
for (const p of parts) if (/[\\/]_(pre|gap\d+)\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);
const timing = {
  reel: 'weekly-001-reel', mode: 'preview (NOT final; not frozen)', createdUtc: new Date().toISOString(),
  voice: { key: vkey, ...voice }, model: MODEL, settings: SETTINGS, outputFormat: 'mp3_44100_128 -> pcm 48 kHz stereo',
  script: { source: 'offpage/episodes/weekly/001-week-of-28-nov-2026/reel/narration.draft.json', status: draft.status, sha256: crypto.createHash('sha256').update(fs.readFileSync(draftFile)).digest('hex'), pre: draft.pre, tail: 0.4 },
  duration: +probeDuration(wav).toFixed(3), sha256: sha256File(wav), lines,
};
fs.writeFileSync(join(OUT, 'timing.json'), JSON.stringify(timing, null, 1) + '\n');
fs.writeFileSync(join(OUT, 'stt-check.json'), JSON.stringify(report, null, 1) + '\n');
// review copy in the episode folder
const R = ensureDir(join(EP, 'voice-preview-george'));
ff(['-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', join(R, `weekly-001-full-preview-${vkey}.mp3`)]);
fs.copyFileSync(join(OUT, 'timing.json'), join(R, 'timing.json')); fs.copyFileSync(join(OUT, 'stt-check.json'), join(R, 'stt-check.json'));
console.log(`[preview] ${vkey}: ${timing.duration.toFixed(2)} s; STT ${report.filter((r) => r.wordsOk).length}/${report.length} lines word for word; ${chars} characters sent`);
