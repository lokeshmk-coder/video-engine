/*
 * Derive the video's timing map from the release's own MIDI + WAV, so every
 * chapter change in the film is keyed to the music rather than guessed.
 *
 *   node scripts/analyze-music.mjs
 *
 * Reads  music/001-coffee-at-2am.mid, music/analysis.json, audio/<wav>
 * Writes music/timeline.json   (sections, bar times, melody phrases, final
 *                               chord, audio envelope @ 24 fps)
 *
 * The section boundaries are cross-checked against the release's own
 * analysis.json (written by the music engine) — the script fails loudly if
 * the MIDI and the analysis disagree by more than 1 ms.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MID = join(ROOT, 'music', '001-coffee-at-2am.mid');
const ANALYSIS = join(ROOT, 'music', 'analysis.json');
const WAV = join(ROOT, 'audio', '001-coffee-at-2am.wav');
const OUT = join(ROOT, 'music', 'timeline.json');
const FPS = 24;

// ---- minimal SMF parser ----------------------------------------------------
function parseMidi(buf) {
  let p = 0;
  const str = (n) => { const s = buf.toString('latin1', p, p + n); p += n; return s; };
  const u32 = () => { const v = buf.readUInt32BE(p); p += 4; return v; };
  const u16 = () => { const v = buf.readUInt16BE(p); p += 2; return v; };
  const vlq = () => { let v = 0, b; do { b = buf[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
  if (str(4) !== 'MThd') throw new Error('not a MIDI file');
  u32(); const format = u16(); const ntrk = u16(); const division = u16();
  const tracks = [];
  for (let k = 0; k < ntrk; k++) {
    if (str(4) !== 'MTrk') throw new Error('bad track');
    const len = u32(); const end = p + len;
    let tick = 0, status = 0, name = '';
    const notes = [], tempos = [], open = new Map();
    while (p < end) {
      tick += vlq();
      let b = buf[p];
      if (b & 0x80) { status = b; p++; }
      const type = status & 0xf0, ch = status & 0x0f;
      if (status === 0xff) {
        const mt = buf[p++]; const ml = vlq(); const data = buf.subarray(p, p + ml); p += ml;
        if (mt === 0x03) name = data.toString('latin1');
        if (mt === 0x51) tempos.push({ tick, usPerQ: (data[0] << 16) | (data[1] << 8) | data[2] });
      } else if (status === 0xf0 || status === 0xf7) {
        p += vlq();
      } else if (type === 0x90 || type === 0x80) {
        const note = buf[p++], vel = buf[p++];
        const key = ch * 128 + note;
        if (type === 0x90 && vel > 0) open.set(key, { tick, vel });
        else if (open.has(key)) { const o = open.get(key); notes.push({ ch, note, vel: o.vel, on: o.tick, off: tick }); open.delete(key); }
      } else if (type === 0xc0 || type === 0xd0) p += 1;
      else p += 2;
    }
    p = end;
    tracks.push({ name, notes, tempos });
  }
  return { format, division, tracks };
}

const midi = parseMidi(fs.readFileSync(MID));
const tempo = midi.tracks.flatMap((t) => t.tempos)[0];
const secPerTick = tempo.usPerQ / 1e6 / midi.division;
const bpm = 60e6 / tempo.usPerQ;
const barSec = 4 * 60 / bpm;
const sec = (tick) => +(tick * secPerTick).toFixed(4);

const tracks = {};
for (const t of midi.tracks) if (t.notes.length) tracks[t.name || `track${Object.keys(tracks).length}`] = t.notes;
const melodyName = Object.keys(tracks).find((n) => /melody/i.test(n));
const melody = (tracks[melodyName] || []).map((n) => ({ t: sec(n.on), end: sec(n.off), note: n.note })).sort((a, b) => a.t - b.t);

// ---- sections: from the engine's analysis, verified against bar math ------
const analysis = JSON.parse(fs.readFileSync(ANALYSIS, 'utf8'));
const sections = analysis.sections.map((s) => ({ label: s.label, start: +s.start.toFixed(4), end: +s.end.toFixed(4) }));
for (const s of sections) {
  const bars = s.start / barSec;
  if (Math.abs(bars - Math.round(bars)) * barSec > 0.001) throw new Error(`section ${s.label} not on a bar line`);
}
const theme = sections.find((s) => s.label === 'Theme');
const firstMelody = melody[0];
if (!firstMelody || firstMelody.t < theme.start - 0.001 || firstMelody.t > theme.start + barSec) {
  throw new Error(`melody entrance ${firstMelody && firstMelody.t} not within the first Theme bar (${theme.start})`);
}

// melody phrases = runs of notes separated by a gap >= half a bar
const phrases = [];
for (const n of melody) {
  const last = phrases[phrases.length - 1];
  if (!last || n.t - last.end >= barSec * 0.45) phrases.push({ start: n.t, end: n.end, notes: 1 });
  else { last.end = n.end; last.notes++; }
}

// every note's last release = the final chord's end
const allNotes = Object.values(tracks).flat();
const lastOff = sec(Math.max(...allNotes.map((n) => n.off)));
const outro = sections.find((s) => s.label === 'Outro');
const finalChordNotes = allNotes.filter((n) => sec(n.on) >= outro.start - 0.01 && !/drum|vinyl|tape/i.test(''));

// ---- audio envelope (RMS per video frame) ----------------------------------
function readWav(file) {
  const b = fs.readFileSync(file);
  let p = 12, fmt, data;
  while (p < b.length) {
    const id = b.toString('latin1', p, p + 4), len = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(p + 10), rate: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === 'data') data = b.subarray(p + 8, p + 8 + len);
    p += 8 + len + (len & 1);
  }
  return { ...fmt, data };
}
const wav = readWav(WAV);
const bps = wav.bits / 8, frameBytes = bps * wav.ch;
const nSamples = Math.floor(wav.data.length / frameBytes);
const audioSeconds = nSamples / wav.rate;
const sample = (i, c) => {
  const o = i * frameBytes + c * bps;
  if (bps === 3) { let v = wav.data[o] | (wav.data[o + 1] << 8) | (wav.data[o + 2] << 16); if (v & 0x800000) v -= 0x1000000; return v / 0x800000; }
  if (bps === 2) return wav.data.readInt16LE(o) / 0x8000;
  throw new Error(`unsupported bit depth ${wav.bits}`);
};
const nFrames = Math.round(audioSeconds * FPS);
const env = [];
for (let f = 0; f < nFrames; f++) {
  const a = Math.floor((f / FPS) * wav.rate), b = Math.min(nSamples, Math.floor(((f + 1) / FPS) * wav.rate));
  let s = 0;
  for (let i = a; i < b; i++) { const v = (sample(i, 0) + sample(i, wav.ch > 1 ? 1 : 0)) / 2; s += v * v; }
  env.push(Math.sqrt(s / Math.max(1, b - a)));
}
const db = env.map((v) => 20 * Math.log10(v + 1e-9));
// smoothed (1 s window) loudness, normalised 0..1 over [-50 dB, peak]
const peakDb = Math.max(...db);
const smooth = db.map((_, i) => {
  let s = 0, n = 0;
  for (let k = Math.max(0, i - 12); k <= Math.min(db.length - 1, i + 12); k++) { s += env[k] * env[k]; n++; }
  return 10 * Math.log10(s / n + 1e-18);
});
const energy = smooth.map((d) => +Math.max(0, Math.min(1, (d + 50) / (peakDb + 50))).toFixed(4));
// last frame louder than -60 dBFS = where the tail becomes inaudible
let audibleEnd = 0;
for (let f = db.length - 1; f >= 0; f--) if (db[f] > -60) { audibleEnd = f / FPS; break; }

const out = {
  source: { midi: 'music/001-coffee-at-2am.mid', analysis: 'music/analysis.json', wav: 'audio/001-coffee-at-2am.wav' },
  fps: FPS,
  bpm: +bpm.toFixed(4),
  barSec: +barSec.toFixed(6),
  audioSeconds: +audioSeconds.toFixed(6),
  frames: nFrames,
  sections,
  bars: Array.from({ length: 23 }, (_, i) => +(i * barSec).toFixed(4)),
  melodyEntrance: firstMelody.t,
  melodyPhrases: phrases.map((p) => ({ start: p.start, end: p.end, notes: p.notes })),
  melody,
  lastNoteOff: lastOff,
  audibleEnd: +audibleEnd.toFixed(3),
  energy,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`tempo ${bpm.toFixed(2)} bpm, bar ${barSec.toFixed(4)} s, audio ${audioSeconds.toFixed(3)} s = ${nFrames} frames @ ${FPS}`);
console.log('tracks:', Object.entries(tracks).map(([k, v]) => `${k}(${v.length})`).join(' '));
for (const s of sections) console.log(`  ${s.label.padEnd(10)} ${s.start.toFixed(3)} - ${s.end.toFixed(3)}`);
console.log('melody entrance', firstMelody.t, ' phrases:', phrases.map((p) => `${p.start.toFixed(2)}-${p.end.toFixed(2)}`).join(' '));
console.log('last note off', lastOff, ' audible end (-60 dBFS)', audibleEnd.toFixed(2), ' peak frame dB', peakDb.toFixed(1));
console.log(`wrote ${OUT}`);
