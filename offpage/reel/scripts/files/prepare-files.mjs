/*
 * OFFPAGE FILES: everything the Documentary composition loads, into public/ (git-ignored).
 *   node scripts/files/prepare-files.mjs --reel files-001-electricity
 * 1. scripts/prepare-assets.mjs (fonts, wordmark, frozen narration timing, music plan, map outlines)
 * 2. public/<id>/script.json: intro length and the chapter of every narration line
 * 3. public/<id>/footage/<slot>.mp4: graded footage, each checked against manifest.json sha256, re-encoded
 *    for playback without B-frames (GOP 15) so Remotion's frame extraction is reliable
 * 4. public/<id>/footage/meta.json: onAt = the second in a clip where its light switches on
 *    (the largest frame-to-frame rise in mean brightness), for the shots aligned to a word
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, sh, ensureDir, sha256File, probeDuration } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'files-001-electricity');
const r = spawnSync(process.execPath, [join(REEL, 'scripts', 'prepare-assets.mjs'), '--reel', id], { encoding: 'utf8', cwd: REEL });
process.stdout.write(r.stdout); if (r.status) { process.stderr.write(r.stderr); process.exit(1); }
const PUB = ensureDir(join(REEL, 'public', id)), d = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${id}.json`), 'utf8'));
const sc = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${id}.script.json`), 'utf8'));
fs.writeFileSync(join(PUB, 'script.json'), JSON.stringify({ intro: sc.intro, lines: sc.lines.map((l) => ({ key: l.key, scene: l.scene, chapter: l.chapter })) }));
const FD = join(REEL, '..', 'assets', 'footage', 'files-001'), man = JSON.parse(fs.readFileSync(join(FD, 'manifest.json'), 'utf8'));
const used = new Set(); const walk = (o) => { for (const [k, v] of Object.entries(o)) { if (k === 'footage' && typeof v === 'string') used.add(v); else if (v && typeof v === 'object') walk(v); } }; walk(d.scenes);
const OUT = ensureDir(join(PUB, 'footage')), onAt = {}, dur = {};
for (const slot of used) {
  const m = man[slot]; if (!m) { if (argv.includes('--allow-missing')) { console.log(`[files] PREVIEW ONLY: footage "${slot}" missing`); continue; } console.error(`[files] footage "${slot}" is not in manifest.json`); process.exit(1); }
  const src = join(FD, 'graded', `${slot}.mp4`);
  if (sha256File(src) !== m.graded.sha256) { console.error(`[files] ${slot}: graded file does not match manifest sha256`); process.exit(1); }
  // playback copy: same pixels re-encoded without B-frames and with a keyframe every 15 frames. Remotion's
  // frame extraction intermittently fails on the graded masters' B-frame pyramid ("No frame found at position").
  // The graded master stays as it is (hash-checked above); the copy is rebuilt only when its master changes.
  const dst = join(OUT, `${slot}.mp4`), stamp = dst + '.src-sha256';
  if (!fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== m.graded.sha256 || !fs.existsSync(dst)) {
    sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-map', '0:v', '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-bf', '0', '-g', '15', '-keyint_min', '15', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst]);
    fs.writeFileSync(stamp, m.graded.sha256); console.log(`[files] ${slot}: playback copy encoded (no B-frames, GOP 15)`);
  }
  dur[slot] = +probeDuration(src).toFixed(3);
}
for (const [name, s] of Object.entries(d.scenes)) if (s.onCue && fs.existsSync(join(OUT, `${s.footage}.mp4`))) {
  const st = sh(FFMPEG, ['-hide_banner', '-i', join(OUT, `${s.footage}.mp4`), '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-'], { allowFail: true }).stderr;
  const ys = [...st.matchAll(/YAVG=([\d.]+)/g)].map((m) => +m[1]); let best = 1;
  for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] > ys[best] - ys[best - 1]) best = i;
  onAt[s.footage] = +(best / 30).toFixed(3);
  console.log(`[files] ${name}: ${s.footage} switches on at ${onAt[s.footage]} s (luma ${ys[best - 1].toFixed(1)} -> ${ys[best].toFixed(1)})`);
}
fs.writeFileSync(join(OUT, 'meta.json'), JSON.stringify({ onAt, dur }));
console.log(`[files] ${used.size} footage slots -> public/${id}/footage`);
