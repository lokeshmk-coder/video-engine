/*
 * A/V SYNC CHECK: for named events, grab the frame at the event time from the final
 * and from a reference (the B2 preview), and find the SFX onset in the final's own
 * audio track near the event (energy rise of the mix minus the VO stem, 5 ms hops).
 *   node rig-v2/scripts/sync-check.mjs <final.mp4> <reference.mp4> <outdir>
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG, ensureDir } from '../../scripts/lib/common.mjs';

const [finalF, refF, outDir] = process.argv.slice(2);
ensureDir(join(ROOT, outDir));
const T = JSON.parse(fs.readFileSync(join(ROOT, 'config', 'phone-02-upi.timing.json'), 'utf8'));
const word = (beat, w) => T.lines.find((l) => l.beat === beat).words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9]/g, '') === w).start;
const events = [
  ['L2_freeze', word('freeze', 'freeze'), 'freeze-hit'],
  ['S7_debit', word('yourbank', 'takes'), 'debit-tone'],
  ['S8_credit', word('shopbank', 'add'), 'credit-tone'],
  ['S10_received_pop', T.beats.soundbox.start, 'soundbox (VO L11)'],
];
// decode both audio tracks (final mix in the mp4, pristine VO stem) to mono f32 @ 8 kHz
const pcm = (args) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...args, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4); };
const mix = pcm(['-i', join(ROOT, finalF)]), vo = pcm(['-i', join(ROOT, 'audio', 'phone-02-upi', 'vo.wav')]);
const SR = 8000, HOP = 40;
const out = [];
for (const [name, t, cue] of events) {
  for (const [tag, src] of [['final', finalF], ['b2', refF]]) {
    spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', (t + 0.12).toFixed(3), '-i', join(ROOT, src), '-frames:v', '1', '-vf', 'scale=540:960', join(ROOT, outDir, `${name}_${tag}.png`)]);
  }
  // onset: first 5 ms hop in [t-0.6, t+0.6] where |mix| - |vo| energy (the SFX/bed part) jumps
  let onset = null;
  const e = (i0) => { let a = 0, b = 0; for (let i = i0; i < i0 + HOP; i++) { a += mix[i] * mix[i]; b += (vo[i] || 0) * (vo[i] || 0); } return Math.sqrt(a / HOP) - 0.2 * Math.sqrt(b / HOP); };
  const i0 = Math.max(0, Math.round((t - 0.6) * SR)), i1 = Math.round((t + 0.6) * SR);
  let base = 0, n = 0; for (let i = i0; i < i0 + 0.15 * SR; i += HOP) { base += Math.max(0, e(i)); n++; } base /= n;
  for (let i = i0 + 0.15 * SR; i < i1; i += HOP) if (e(i) > Math.max(0.01, base * 3)) { onset = i / SR; break; }
  out.push({ event: name, t: +t.toFixed(3), cue, audioOnset: onset != null ? +onset.toFixed(3) : null, offsetMs: onset != null ? Math.round((onset - t) * 1000) : null });
}
fs.writeFileSync(join(ROOT, outDir, 'sync.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
