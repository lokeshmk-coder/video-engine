/*
 * Doodle pipeline: frames + mix -> final MP4 and a low-res preview.
 *   node doodle/scripts/encode.mjs [--episode hidden-n01]
 *   -> out/<episode>/<episode>_final.mp4            1080x1920, 30 fps, H.264 high, CRF 16, AAC 320k, faststart
 *      out/<episode>/<episode>_preview_lowres.mp4   540x960
 * Refuses if a frame is missing or the VO is not the frozen take.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, FFMPEG, FFPROBE, ensureDir, sh, sha256File } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--episode', 'hidden-n01');
const timing = JSON.parse(fs.readFileSync(join(ROOT, 'doodle', 'episodes', `${EP}.timing.json`), 'utf8'));
const FR = join(ROOT, 'frames', EP), AUD = join(ROOT, 'audio', timing.id), OUT = ensureDir(join(ROOT, 'out', EP));
for (let f = 0; f < timing.frames; f++) if (!fs.existsSync(join(FR, `f_${String(f).padStart(5, '0')}.png`))) { console.error(`[encode] missing frame ${f}`); process.exit(1); }
if (sha256File(join(AUD, 'vo.wav')) !== timing.sha256) { console.error('[encode] vo.wav is not the frozen take'); process.exit(1); }
const mix = join(AUD, 'mix.wav'), dur = (timing.frames / timing.fps).toFixed(3);
const common = ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(timing.fps), '-i', join(FR, 'f_%05d.png'), '-i', mix, '-t', dur];
const final = join(OUT, `${EP}_final.mp4`), low = join(OUT, `${EP}_preview_lowres.mp4`);
sh(FFMPEG, [...common, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', final]);
sh(FFMPEG, [...common, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-vf', 'scale=540:960:flags=lanczos:out_color_matrix=bt709:out_range=tv', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', low]);
for (const f of [final, low]) {
  const p = sh(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_name,profile,width,height,r_frame_rate,bit_rate,nb_frames:format=duration,size', '-of', 'json', f]);
  const j = JSON.parse(p.stdout), v = j.streams.find((s) => s.width), a = j.streams.find((s) => !s.width);
  console.log(`[encode] ${f.replace(ROOT, '.')}  ${v.codec_name} ${v.profile} ${v.width}x${v.height} ${v.r_frame_rate} fps, ${v.nb_frames} frames; ${a.codec_name} ${Math.round(a.bit_rate / 1000)}k; ${(+j.format.duration).toFixed(2)} s; ${(j.format.size / 1e6).toFixed(1)} MB`);
}
