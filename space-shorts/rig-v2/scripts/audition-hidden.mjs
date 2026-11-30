/*
 * VOICE AUDITIONS — Hidden Tech #1 (ATM). Same three lines in five voices, so a narrator
 * can be picked BEFORE any VO exists. Nothing here touches audio/<id>/ or timing.json.
 *
 *   node rig-v2/scripts/audition-hidden.mjs
 *
 * Output: out/hidden-01/audition/<name>_L1|L4|L8.mp3 + audition.json (name, voiceId, library
 * link, settings, STT per clip, pace, projected VO total). Clips on disk are reused, so a
 * re-run only re-does STT / the projection. A fresh STT costs nothing extra once cached.
 *
 * Projection: speech rate from the audible length of L1 + L4 + L8 (edge silence trimmed),
 * applied to all 11 script lines, plus the VO layout the v2 episodes use (0.15 s pre,
 * 0.35 s between lines, 0.6 s tail).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG, ensureDir } from '../../scripts/lib/common.mjs';
import { compareText } from './stt-compare.mjs';

const OUT = ensureDir(join(ROOT, 'out', 'hidden-01', 'audition'));
const KEY = fs.readFileSync(join(ROOT, '.env'), 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m)[1].trim();

const MODEL = 'eleven_multilingual_v2';
const SETTINGS = { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 1.0 };

const SCRIPT = {
  L1: 'That ATM measured the thickness of every note before it gave you a single one.',
  L2: "But let's start at the beginning. You insert your card. That chip isn't just storage. It's a tiny computer.",
  L3: "For every transaction, it creates a one-time code that only your bank can check. Even if someone copies it, that code won't work twice.",
  L4: 'Then you type your PIN. The keypad encrypts every key press the instant you make it. Not even the ATM can read it.',
  L5: "Your request travels to the ATM's bank, across a card network, and on to your own bank.",
  L6: 'Your bank checks everything: the code, your PIN, your balance, your daily limit, even whether this looks like fraud.',
  L7: 'Approved. And now the machine does the strangest part.',
  L8: "It pulls the notes out one at a time and measures each one's thickness. If two are stuck together, the sensor catches it and drops them into a reject bin.",
  L9: 'All of that, in a few seconds.',
  L10: 'One tip: always cover the keypad. A card skimmer can copy your card, but it still needs your PIN.',
  L11: 'This is Hidden Tech. Follow for the tech you use every day but never see.',
};
const AUDITION = ['L1', 'L4', 'L8'];

const VOICES = [
  { slug: 'max', name: 'Max - Elearning and Documentary', voiceId: 'Gfpl8Yo74Is0W6cPUWWT', slot: 'American male', accent: 'American' },
  { slug: 'bryan', name: 'Bryan - Polished, Measured and Engaging', voiceId: 'bPMKpgEe88vKSwusXTMU', slot: 'American male', accent: 'American' },
  { slug: 'hope', name: 'Hope - Professional, Clear and Natural', voiceId: 'WZlYpi1yf6zJhNWXih74', slot: 'American female', accent: 'American' },
  { slug: 'alistair', name: 'Alistair - Clear, Neutral and Informative', voiceId: 'l30f87tf05uxyknGdDw6', slot: 'British (neutral) male', accent: 'British' },
  { slug: 'tony', name: 'Tony - Energetic & enthusiastic', voiceId: '1OaX9RPWpMIJElNXQlIp', slot: 'baseline (your account)', accent: 'not labeled; generated voice' },
];

async function tts(voiceId, text, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: SETTINGS }),
  });
  if (!r.ok) throw new Error(`TTS ${r.status} ${voiceId}: ${(await r.text()).slice(0, 300)}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
async function stt(file) {
  const cache = file.replace(/\.mp3$/, '.stt.json');
  if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache, 'utf8')).text;
  const fd = new FormData();
  fd.append('model_id', 'scribe_v1');
  fd.append('file', new Blob([fs.readFileSync(file)]), 'a.mp3');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
  if (!r.ok) throw new Error(`STT ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  fs.writeFileSync(cache, JSON.stringify({ text: j.text }));
  return j.text;
}
/** audible length: file duration minus the leading / trailing silence (-40 dB) */
function audible(file) {
  const { stderr } = spawnSync(FFMPEG, ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-40dB:d=0.08', '-f', 'null', '-'], { encoding: 'utf8' });
  const d = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/), total = +d[1] * 3600 + +d[2] * 60 + +d[3];
  const starts = [...stderr.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => +m[1]);
  const ends = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  const head = starts.length && starts[0] <= 0.01 && ends.length ? ends[0] : 0;
  const tail = starts.length && starts.length > ends.length ? starts[starts.length - 1]
    : (ends.length && Math.abs(ends[ends.length - 1] - total) < 0.03 ? starts[starts.length - 1] : total);
  return { total: +total.toFixed(3), speech: +(tail - head).toFixed(3) };
}
const words = (s) => s.trim().split(/\s+/).length;
const ALL_CHARS = Object.values(SCRIPT).join('').length;
const LINES = Object.keys(SCRIPT).length;
const LAYOUT = 0.15 + 0.35 * (LINES - 1) + 0.6;

const report = { model: MODEL, settings: SETTINGS, layoutSeconds: LAYOUT, voices: [] };
for (const v of VOICES) {
  const clips = {}; let sec = 0, chars = 0, wc = 0;
  for (const k of AUDITION) {
    const file = join(OUT, `${v.slug}_${k}.mp3`);
    await tts(v.voiceId, SCRIPT[k], file);
    const heard = await stt(file), cmp = compareText(SCRIPT[k], heard), len = audible(file);
    clips[k] = { file: `out/hidden-01/audition/${v.slug}_${k}.mp3`, ...len, stt: heard, wordsOk: cmp.wordsOk, numbersOk: cmp.numbersOk, diff: cmp.diff };
    sec += len.speech; chars += SCRIPT[k].length; wc += words(SCRIPT[k]);
  }
  const cps = chars / sec, projected = ALL_CHARS / cps + LAYOUT;
  report.voices.push({ ...v, link: v.slug === 'tony' ? `https://elevenlabs.io/app/voice-lab?voiceId=${v.voiceId}` : `https://elevenlabs.io/app/voice-library?voiceId=${v.voiceId}`, clips, wpm: Math.round(wc / sec * 60), cps: +cps.toFixed(2), projectedTotal: +projected.toFixed(1) });
  console.log(`${v.slug.padEnd(9)} ${Math.round(wc / sec * 60)} wpm  projected ${projected.toFixed(1)} s  ` + AUDITION.map((k) => `${k} ${clips[k].speech}s ${clips[k].wordsOk ? 'STT ok' : 'STT DIFF ' + clips[k].diff.join(';')}`).join('  '));
}
fs.writeFileSync(join(OUT, 'audition.json'), JSON.stringify(report, null, 2));
console.log(`[audition] ${report.voices.length} voices -> out/hidden-01/audition/audition.json`);
