/*
 * A/V SYNC CHECK, Hidden Tech #1. For each event: the SFX onset measured in the final's own audio
 * (mix minus the fitted VO stem, 5 ms hops) and the visual event (largest frame-to-frame change in a
 * region of the final's picture). Also the audio offset of the MP4 against mix.wav.
 *   node rig-v2/scripts/sync-hidden.mjs out/hidden-01/hidden-01_final.mp4
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG } from '../../scripts/lib/common.mjs';

const finalF = join(ROOT, process.argv[2]);
const T = JSON.parse(fs.readFileSync(join(ROOT, 'config', 'hidden-01-atm.timing.json'), 'utf8'));
const word = (beat, w) => T.lines.find((l) => l.beat === beat).words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9]/g, '') === w).start;
const SR = 8000, HOP = 40;
const pcm = (f) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 29 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2); };
const mixFinal = pcm(finalF), vo = pcm(join(ROOT, 'audio', 'hidden-01-atm', 'vo.wav')), mixWav = pcm(join(ROOT, 'audio', 'hidden-01-atm', 'mix.wav'));

// MP4 audio vs mix.wav: best lag within +-50 ms on a 20 s stretch
{
  let best = 0, bl = 0; const a = 10 * SR, n = 20 * SR;
  for (let lag = -400; lag <= 400; lag++) { let s = 0; for (let i = a; i < a + n; i += 3) s += mixFinal[i + lag] * mixWav[i]; if (s > best) { best = s; bl = lag; } }
  console.log(`audio offset MP4 vs mix.wav: ${(bl / SR * 1000).toFixed(1)} ms`);
}
function sfxOnset(t) {
  const a = Math.round((t - 0.3) * SR), b = Math.round((t + 0.35) * SR);
  let g = 0, gd = 0; for (let i = a; i < b; i++) { g += mixFinal[i] * vo[i]; gd += vo[i] * vo[i]; } g = gd > 0 ? g / gd : 0;
  const E = []; for (let i = a; i + HOP < b; i += HOP) { let e = 0; for (let j = i; j < i + HOP; j++) { const d = mixFinal[j] - g * vo[j]; e += d * d; } E.push(e / HOP); }
  // first hop past 25 % of the window's peak residual, above the quiet floor before it
  const peak = Math.max(...E), k = E.findIndex((e) => e > 0.25 * peak);
  return (a + k * HOP) / SR;
}
function visual(t, crop) {
  const from = Math.max(0, t - 0.4), N = 24, W = 64, H = 64;
  const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-ss', from.toFixed(3), '-i', finalF, '-frames:v', String(N), '-vf', `crop=${crop},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 });
  const fr = []; for (let i = 0; i < N; i++) fr.push(r.stdout.subarray(i * W * H, (i + 1) * W * H));
  let bi = 1, bd = -1;
  for (let i = 1; i < fr.length; i++) { let d = 0; for (let p = 0; p < W * H; p++) d += Math.abs(fr[i][p] - fr[i - 1][p]); if (d > bd) { bd = d; bi = i; } }
  return Math.round(from * 30 + bi) / 30;
}
const events = [
  ['APPROVED (credit-tone / pop text)', T.beats.approved.start, '900:300:90:700'],
  ['L8 sensor catches the double (tone / DOUBLE)', word('notes', 'catches'), '700:260:190:420'],
  ['L8 notes land in the reject bin (clunk / red glow)', word('notes', 'bin') + 0.08, '700:300:380:900'],
];
for (const [name, t, crop] of events) {
  const s = sfxOnset(t + (name.includes('land') ? -0.05 : 0)), v = visual(t, crop);
  console.log(`${name}: event ${t.toFixed(3)} s | SFX onset ${s.toFixed(3)} s (${((s - t) * 1000).toFixed(0)} ms) | picture ${v.toFixed(3)} s (${((v - t) * 1000).toFixed(0)} ms) | A-V ${((s - v) * 1000).toFixed(0)} ms`);
}
