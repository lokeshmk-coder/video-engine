/*
 * OFFPAGE FILES picture render in chunks (muted H.264, CRF 16, yuv420p), joined without re-encoding.
 * Same frame settings as remotion.config.ts (PNG frames, swangle GL), which the renderer API does not read.
 * Remotion's frame extraction occasionally fails at random under load ("No frame found at position"),
 * so each chunk is rendered on its own and retried; finished chunks are kept, so a rerun resumes.
 *   node scripts/files/render-picture.mjs --reel files-001-electricity --out out/files-001/final/_render [--chunk 1000] [--concurrency 4]
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import { FFMPEG, sh, ensureDir } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'files-001-electricity'), OUT = ensureDir(join(REEL, arg('--out', 'out/files-001/final/_render')));
const CHUNK = +arg('--chunk', 1000), CONC = +arg('--concurrency', 4), PARTS = ensureDir(join(OUT, 'parts'));
const inputProps = { reel: id, voice: 'final', audio: null, preview: false };
const serveUrl = await bundle({ entryPoint: join(REEL, 'src', 'index.ts'), publicDir: join(REEL, 'public') });
try {
  const composition = await selectComposition({ serveUrl, id: 'Documentary', inputProps });
  const N = composition.durationInFrames, parts = [];
  for (let a = 0; a < N; a += CHUNK) {
    const b = Math.min(N - 1, a + CHUNK - 1), file = join(PARTS, `part-${String(a).padStart(5, '0')}-${String(b).padStart(5, '0')}.mp4`), done = file + '.done';
    parts.push(file);
    if (fs.existsSync(done)) { console.log(`[render] ${a}-${b} already rendered`); continue; }
    for (let attempt = 1; ; attempt++) {
      try {
        const t0 = Date.now();
        await renderMedia({ composition, serveUrl, codec: 'h264', crf: 16, pixelFormat: 'yuv420p', imageFormat: 'png', chromiumOptions: { gl: 'swangle' }, muted: true, frameRange: [a, b], outputLocation: file, inputProps, concurrency: CONC, timeoutInMilliseconds: 240000, overwrite: true });
        fs.writeFileSync(done, ''); console.log(`[render] ${a}-${b} done in ${((Date.now() - t0) / 60000).toFixed(1)} min`); break;
      } catch (e) {
        console.log(`[render] ${a}-${b} attempt ${attempt} failed: ${String(e.message).split('\n')[0]}`);
        if (attempt >= 4) throw e;
      }
    }
  }
  const list = join(PARTS, 'list.txt'); fs.writeFileSync(list, parts.map((p) => `file '${p.replaceAll('\\', '/')}'`).join('\n') + '\n');
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', join(OUT, 'picture.mp4')]);
  const pf = sh(FFMPEG, ['-hide_banner', '-i', join(OUT, 'picture.mp4')], { allowFail: true }).stderr.match(/Video: h264[^,]*, (\w+)/)?.[1];
  if (pf !== 'yuv420p') throw new Error(`picture pixel format is ${pf}, expected yuv420p`);
  console.log(`[render] joined ${parts.length} parts -> ${join(OUT, 'picture.mp4')} (${N} frames expected)`);
} finally {
  fs.rmSync(serveUrl, { recursive: true, force: true }); // the bundle holds a full copy of public/ (several GB)
}
