/*
 * A/V SYNC CHECK for a muxed rig-v2 long-form: for named events
 *   1  audio offset: the final MP4's audio vs audio/<id>/mix.wav, cross-correlated in a
 *      ±250 ms search around the event (0 ms = the audio track sits exactly on the timeline
 *      the frames were rendered against, frame i = i / fps)
 *   2  cue alignment (from the config): the visual event time vs the audio cue it lands on
 *      (VO word start or SFX cue time)
 *   3  frames just before / after the event, extracted for a visual check
 *
 *   node rig-v2/scripts/sync-long.mjs --video phone-02-long --mp4 out/phone-02-long/phone-02-long_final.mp4 --out out/phone-02-long/_sync
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG, ensureDir, loadConfig } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-long');
const MP4 = join(ROOT, arg('--mp4', `out/${VIDEO}/${VIDEO}_final.mp4`));
const OUT = ensureDir(join(ROOT, arg('--out', `out/${VIDEO}/_sync`)));
const C = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const T = JSON.parse(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.timing.json`), 'utf8'));
const B = T.beats; Object.defineProperty(B, '_lines', { value: T.lines });
const x = C.T(B), sfx = C.sfx(B), ov = C.overlays(B);
const cueAt = (name, near) => sfx.filter((c) => c.name === name).sort((a, b) => Math.abs(a.at - near) - Math.abs(b.at - near))[0].at;
const ovStart = (pred) => ov.find(pred).start;

// [name, visual event (s), what it is, audio cue (s), cue label]
const events = [
  ['cold-open soundbox line', ovStart((o) => o.type === 'popText' && o.start < 10), '"₹20 RECEIVED" pop', x.c_twenty, 'VO "Twenty" (p1)'],
  ['CH5 debit flash', ov.find((o) => o.type === 'edgeFlash' && Math.abs(o.at - x.takes) < 0.01).at, 'red edge flash + vault debit', cueAt('debit-tone', x.takes), 'debit-tone SFX'],
  ['CH6 soundbox', ovStart((o) => o.type === 'popText' && o.start > 200), '"₹20 RECEIVED" pop + sound rings', B.p18b.start, 'Tripti soundbox take (p18b)'],
  ['CH7 reversal', x.nextDay + 1.6, 'token lands home, balance ₹1,240', cueAt('credit-tone', x.nextDay + 1.6), 'credit-tone SFX (calendar-flip at ' + cueAt('calendar-flip', x.nextDay).toFixed(2) + ' s = flip)'],
  ['CH8 "PIN = PAYING"', ovStart((o) => o.type === 'heroText' && /PAYING/.test(o.text)), 'hero text pop', x.pinMeans, 'VO "PIN" (p27)'],
];

const SR = 16000;
const pcm = (file) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4); };
const a = pcm(MP4), ref = pcm(join(ROOT, 'audio', VIDEO, 'mix.wav'));
function offsetMs(t) {
  const c = Math.round(t * SR), N = Math.round(0.8 * SR), L = Math.round(0.25 * SR);
  let best = -Infinity, lag = 0;
  for (let k = -L; k <= L; k += 4) {
    let s = 0, na = 0, nr = 0;
    for (let i = c - N / 2; i < c + N / 2; i += 2) { const p = a[i + k] || 0, q = ref[i] || 0; s += p * q; na += p * p; nr += q * q; }
    const v = s / Math.sqrt(na * nr + 1e-12); if (v > best) { best = v; lag = k; }
  }
  return { ms: Math.round((lag / SR) * 1000), corr: +best.toFixed(3) };
}
const res = events.map(([name, vis, what, aud, cue], i) => {
  for (const [tag, dt] of [['before', -0.1], ['after', 0.15]]) {
    spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', (vis + dt).toFixed(3), '-i', MP4, '-frames:v', '1', '-vf', 'scale=960:540', join(OUT, `${i + 1}_${tag}.png`)]);
  }
  const o = offsetMs(aud);
  return { event: name, visual: what, visualAt: +vis.toFixed(3), audioCue: cue, audioAt: +aud.toFixed(3), designOffsetMs: Math.round((vis - aud) * 1000), trackOffsetMs: o.ms, corr: o.corr };
});
fs.writeFileSync(join(OUT, 'sync.json'), JSON.stringify(res, null, 2));
for (const r of res) console.log(`${r.event.padEnd(26)} visual ${r.visualAt.toFixed(2)}s vs ${r.audioCue} ${r.audioAt.toFixed(2)}s -> design ${r.designOffsetMs >= 0 ? '+' : ''}${r.designOffsetMs} ms; MP4 audio track offset ${r.trackOffsetMs} ms (corr ${r.corr})`);
