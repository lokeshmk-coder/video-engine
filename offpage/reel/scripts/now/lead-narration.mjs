/*
 * Derive a production narration with a visual lead-in from a frozen, approved narration (OFFPAGE NOW 005).
 * No text-to-speech, no processing: the output is LEAD seconds of digital silence followed by the source
 * narration.wav's samples unchanged. Every time in timing.json is shifted by LEAD; scene labels can be
 * regrouped for the picture (they are layout labels, not script). The source folder is only read.
 *
 *   node scripts/now/lead-narration.mjs --from <id> --to <new id> --lead 0.5 [--scenes L1=hook,L2=hook,...]
 *
 * Writes narration/final/<new id>/: narration.wav, timing.json (+ "derivedFrom"), stt-check.json (copied).
 * Checks: the source wav matches its timing; the output's samples after the lead equal the source's exactly.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const from = arg('--from'), to = arg('--to'), LEAD = Number(arg('--lead', '0.5'));
if (!from || !to || !(LEAD > 0)) { console.error('usage: --from <id> --to <new id> --lead <s> [--scenes L1=a,...]'); process.exit(2); }
const SRC = join(REEL, 'narration', 'final', from), OUT = join(REEL, 'narration', 'final', to);
if (fs.existsSync(join(OUT, 'timing.json'))) { console.error(`[lead] REFUSING: ${OUT} is frozen`); process.exit(1); }
const st = JSON.parse(fs.readFileSync(join(SRC, 'timing.json'), 'utf8'));
if (sha256File(join(SRC, 'narration.wav')) !== st.sha256) { console.error('[lead] REFUSING: source narration.wav does not match its timing'); process.exit(1); }
const relabel = Object.fromEntries((arg('--scenes', '') || '').split(',').filter(Boolean).map((p) => p.split('=')));
ensureDir(OUT);
const wav = join(OUT, 'narration.wav'), sil = join(OUT, '_lead.wav'), list = join(OUT, '_concat.txt');
const ff = (a, o) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a], o);
const probe = (f) => sh(FFMPEG, ['-hide_banner', '-i', f], { allowFail: true }).stderr || '';
const m = /Audio: pcm_s16le, (\d+) Hz, (stereo|mono)/.exec(probe(join(SRC, 'narration.wav')));
const rate = m ? Number(m[1]) : 48000, layout = m ? m[2] : 'stereo';
const leadSamples = Math.round(LEAD * rate);
ff(['-f', 'lavfi', '-i', `anullsrc=r=${rate}:cl=${layout}`, '-t', (leadSamples / rate).toFixed(6), '-c:a', 'pcm_s16le', sil]);
fs.writeFileSync(list, [sil, join(SRC, 'narration.wav')].map((p) => `file '${p.split('\\').join('/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', String(rate), '-ac', layout === 'stereo' ? '2' : '1', wav]);
fs.unlinkSync(sil); fs.unlinkSync(list);
// exact-sample check: decode both to raw PCM and compare after the lead
const raw = (f) => ff(['-i', f, '-f', 's16le', '-acodec', 'pcm_s16le', '-'], { encoding: 'buffer' }).stdout;
const a = raw(join(SRC, 'narration.wav')), b = raw(wav), ch = layout === 'stereo' ? 2 : 1, off = leadSamples * ch * 2;
const leadSilent = b.subarray(0, off).every((x) => x === 0);
const same = b.length === a.length + off && b.subarray(off).equals(a);
if (!leadSilent || !same) { console.error(`[lead] FAILED sample check (lead silent ${leadSilent}, samples identical ${same})`); process.exit(1); }
const L = leadSamples / rate, sh3 = (x) => +(x + L).toFixed(3);
const timing = {
  ...st, reel: to, createdUtc: new Date().toISOString(), duration: +probeDuration(wav).toFixed(3), sha256: sha256File(wav),
  derivedFrom: { reel: from, sha256: st.sha256, lead: L, note: `production copy: ${L} s digital silence + the approved narration's samples, unchanged (checked sample for sample); times shifted by ${L} s; scene labels regrouped for the picture` },
  lines: st.lines.map((l) => ({ ...l, scene: relabel[l.key] ?? l.scene, clipStart: sh3(l.clipStart), start: sh3(l.start), end: sh3(l.end), words: l.words.map((w) => ({ ...w, start: sh3(w.start), end: sh3(w.end) })) })),
};
timing.lines[0].clipStart = 0;   // the first sheet starts at frame 0 (the lead belongs to it)
fs.writeFileSync(join(OUT, 'timing.json'), JSON.stringify(timing, null, 1) + '\n');
fs.copyFileSync(join(SRC, 'stt-check.json'), join(OUT, 'stt-check.json'));
console.log(`[lead] ${to}: narration.wav ${timing.duration} s = ${L} s lead + ${st.duration} s source (samples identical); sha256 ${timing.sha256}`);
console.log('[lead] scenes: ' + timing.lines.map((l) => `${l.key}=${l.scene}`).join(' '));
