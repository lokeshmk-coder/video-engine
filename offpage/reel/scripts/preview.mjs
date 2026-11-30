/*
 * Review previews for a narrated reel (not the final render). Every picture carries the
 * "PREVIEW · NOT FOR PUBLICATION" mark.
 *
 *   node scripts/preview.mjs [--reel <id>] [--voices alistair,george,max] [--skip-render]
 *   -> out/preview/<voice>/picture.mp4                      silent picture, length from the narration
 *      out/preview/<voice>/reel-preview-<voice>-<palette>.mp4  picture + that music candidate's mix
 *      out/preview/<voice>/<voice>.srt                      the subtitles as shown on screen
 *      out/preview/<voice>/stills/<scene>.png               key frames at the narration cues
 *      out/preview/<voice>/iphone-preview.png, iphone-safezones.png
 * Audio-only previews (narration-only, music-only, mix) are written by scripts/mix.mjs to out/audio/.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FFMPEG, sh, ensureDir, chromium } from '../../tools/lib/common.mjs';
import { iphoneSheet } from './lib/iphone.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', '2026-11-19-shenzhen');
const reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${id}.json`), 'utf8'));
const voices = arg('--voices', 'alistair,george,max').split(',');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const { buildSubtitles, resolveTimeline } = await import(pathToFileURL(join(REEL, 'src', 'timeline.ts')).href);
const srtTime = (s) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

const browser = await chromium.launch();
for (const v of voices) {
  const OUT = ensureDir(join(REEL, 'out', 'preview', v)), STILLS = ensureDir(join(OUT, 'stills'));
  const nt = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'auditions', id, v, 'timing.json'), 'utf8'));
  const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${v}.json`), 'utf8'));
  const T = resolveTimeline(reel, nt, plan);
  // subtitles as an .srt (the same chunks the picture shows)
  const subs = buildSubtitles(nt, reel.subtitles);
  fs.writeFileSync(join(OUT, `${v}.srt`), subs.map((s, i) => `${i + 1}\n${srtTime(s.start)} --> ${srtTime(s.end)}\n${s.text}\n`).join('\n'));
  // picture
  const picture = join(OUT, 'picture.mp4');
  if (!argv.includes('--skip-render') || !fs.existsSync(picture)) {
    const props = join(OUT, 'props.json');           // a file: inline JSON does not survive cmd.exe quoting
    fs.writeFileSync(props, JSON.stringify({ reel: id, voice: v, palette: null, preview: true }));
    sh(npx, ['remotion', 'render', 'src/index.ts', 'Reel', picture, `--props=${props}`, '--codec=h264', '--crf=16', '--pixel-format=yuv420p', '--muted'], { cwd: REEL, stdio: 'inherit', shell: true });
  }
  // one preview per music candidate
  for (const p of Object.keys(plan.renders)) {
    const mix = join(REEL, 'out', 'audio', id, v, p, 'mix.wav');
    if (!fs.existsSync(mix)) { console.warn(`[preview] ${v}/${p}: no mix yet (scripts/mix.mjs)`); continue; }
    const out = join(OUT, `reel-preview-${v}-${p}.mp4`);
    sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', picture, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', String(plan.end), '-movflags', '+faststart', out]);
    console.log('[preview] ' + out.replace(REEL, 'reel'));
  }
  // key frames at the narration cues
  const keys = { hook: T.headline[1] + 0.6, who: T.portraits[2] + 0.9, first: T.strap[1] + 0.5, watch: T.watchLines[2] + 0.9, question: T.credits + 1.0, outro: T.outro + 1.2 };
  for (const [name, t] of Object.entries(keys)) sh(FFMPEG, ['-y', '-loglevel', 'error', '-ss', Math.min(t, plan.end - 0.05).toFixed(3), '-i', picture, '-frames:v', '1', '-update', '1', join(STILLS, `${name}.png`)]);
  const pick = Object.entries(keys).filter(([n]) => ['hook', 'who', 'watch', 'outro'].includes(n));
  for (const [file, guides] of [['iphone-preview.png', false], ['iphone-safezones.png', true]]) {
    await iphoneSheet(browser, { title: `OFFPAGE NOW — narrated reel, ${v} (${plan.end.toFixed(2)} s)${guides ? ' — safe zones' : ''}`, note: 'PREVIEW, not for publication.', frames: pick.map(([n, t]) => [join(STILLS, `${n}.png`), `${n} · ${Math.min(t, plan.end).toFixed(1)} s`]), guides, out: join(OUT, file) });
    console.log('[preview] ' + join(OUT, file).replace(REEL, 'reel'));
  }
}
await browser.close();
