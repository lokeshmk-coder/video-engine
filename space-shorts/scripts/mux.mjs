/*
 * Mux captured PNG frames + the VO track into the final MP4.
 * Vertical 1080x1920 (whatever was captured), H.264 + AAC, yuv420p,
 * +faststart. Captions are already burned into the frames by the rig.
 *
 *   node scripts/mux.mjs
 *   node scripts/mux.mjs --out out/custom.mp4
 *   node scripts/mux.mjs --crf 14        override the default CRF (18)
 *                                        for content that needs less
 *                                        compression (e.g. long flat-dark
 *                                        stretches banding at 18) without
 *                                        changing the default for every
 *                                        other config's build
 *
 * CTA MIXING: if the config declares `CONFIG.cta` (a separately-generated,
 * separately-frozen spoken line living OUTSIDE the frozen main VO — see
 * scripts/gen-cta-clip.mjs and build.mjs's own cta integrity check), its
 * audio/<id>/cta.wav is mixed into the main vo.wav track at CONFIG.cta.at
 * seconds (delayed, not replacing anything) instead of just muxing vo.wav
 * alone. Absent for every other config -> IDENTICAL ffmpeg invocation to
 * before (verified: the branch below reduces to the exact original args
 * array when `haveCta` is false).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, FFMPEG, FRAMES_DIR, AUDIO_DIR, OUT_FILE, TIMING_FILE,
  CONFIG_ID, loadConfig, ensureDir, sh, probeDuration, sha256File,
} from './lib/common.mjs';

const argv = process.argv.slice(2);
const outArg = argv.indexOf('--out');
const OUT = outArg >= 0 ? join(ROOT, argv[outArg + 1]) : OUT_FILE;
const crfArg = argv.indexOf('--crf');
const CRF = crfArg >= 0 ? argv[crfArg + 1] : '18';

const CONFIG = loadConfig();
const timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8'));
const FPS = timing.fps || CONFIG.render.fps;

const frames = fs.readdirSync(FRAMES_DIR).filter((f) => f.endsWith('.png')).sort();
if (!frames.length) { console.error('no frames — run `npm run capture` first'); process.exit(1); }
const expectedDuration = Math.max(timing.duration, CONFIG.extendDurationTo || 0);
const expected = Math.round(expectedDuration * FPS);
if (Math.abs(frames.length - expected) > 1) {
  console.warn(`⚠  ${frames.length} frames but expected ~${expected}. Muxing anyway.`);
}
const vo = join(AUDIO_DIR, 'vo.wav');
const haveVo = fs.existsSync(vo);
if (!haveVo) console.warn('⚠  no vo.wav — muxing video only');

// CTA frozen-integrity check — same pattern as build.mjs's VO check, kept
// here too since mux.mjs can be run standalone (not just via build.mjs).
const ctaCfg = CONFIG.cta;
const ctaPath = ctaCfg ? join(AUDIO_DIR, ctaCfg.file || 'cta.wav') : null;
const haveCta = !!(ctaCfg && fs.existsSync(ctaPath));
if (ctaCfg) {
  if (!haveCta) {
    console.error(`\n[mux] REFUSING: config declares CONFIG.cta but ${ctaPath} doesn't exist.`);
    process.exit(1);
  }
  if (ctaCfg.frozen) {
    const actual = sha256File(ctaPath);
    if (!ctaCfg.frozenSha256) {
      console.error(`\n[mux] REFUSING: CONFIG.cta.frozen:true but no frozenSha256 to check against.\n  actual sha256: ${actual}`);
      process.exit(1);
    }
    if (actual !== ctaCfg.frozenSha256) {
      console.error(`\n[mux] REFUSING: ${ctaPath} does NOT match CONFIG.cta.frozenSha256.\n  expected: ${ctaCfg.frozenSha256}\n  actual:   ${actual}`);
      process.exit(1);
    }
    console.log(`[mux] CTA frozen-integrity check passed (sha256 ${actual.slice(0, 12)}...)`);
  }
}

ensureDir(join(ROOT, 'out'));

const args = [
  '-hide_banner', '-y',
  '-framerate', String(FPS),
  '-i', join(FRAMES_DIR, 'f%06d.png'),
];
if (haveVo) args.push('-i', vo);
if (haveCta) args.push('-i', ctaPath);

if (haveVo && haveCta) {
  // mix vo.wav + cta.wav (delayed to CONFIG.cta.at seconds) into one
  // track — they never overlap in time (CTA starts after the VO's last
  // word), so normalize=0 keeps each at its original level rather than
  // amix's default even-split attenuation. Padded to extendDurationTo
  // (same apad=whole_dur pattern tts.mjs uses for vo.wav itself) — amix's
  // own duration=longest only reaches the longer of its TWO inputs
  // (here, the delayed CTA's own end), which can be shorter than the
  // video's actual frame count; without this pad, `-shortest` below would
  // silently truncate the last fraction of a second of VIDEO to match a
  // too-short audio track.
  const delayMs = Math.round((ctaCfg.at || 0) * 1000);
  const padTo = (CONFIG.extendDurationTo || 0).toFixed(3);
  args.push(
    '-filter_complex', `[2:a]adelay=${delayMs}|${delayMs}[ctad];[1:a][ctad]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,apad=whole_dur=${padTo}[aout]`,
    '-map', '0:v:0', '-map', '[aout]',
    '-c:a', 'aac', '-b:a', '256k',
  );
} else {
  args.push(
    '-map', '0:v:0',
    // 256k, not 192k: the previous shipped render's own AAC track measured
    // ~180kb/s, so 192k already cleared "no lower than before" — bumped
    // further after the 2026-09-26 VO-freeze incident (see build.mjs's own
    // header) left this project's *source* vo.wav itself a decode of a prior
    // AAC encode (recovered by extracting the audio back out of the last
    // good render), so muxing again is a SECOND lossy pass; extra headroom
    // here limits how much that compounds, audibly.
    ...(haveVo ? ['-map', '1:a:0', '-c:a', 'aac', '-b:a', '256k'] : []),
    // CONFIG.padAudioToFrames: OPTIONAL, default off (every existing config
    // gets the identical ffmpeg args). vo.wav usually ends a fraction of a
    // frame before frames/FPS, so `-shortest` below drops the LAST captured
    // frame. A config whose last frame matters (the yawn Short's loop frame)
    // pads the audio with silence to the exact frame-sequence length instead.
    ...(haveVo && CONFIG.padAudioToFrames ? ['-af', `apad=whole_dur=${(frames.length / FPS + 0.1).toFixed(4)}`] : []),
  );
}
args.push(
  '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF,
  '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart',
  '-r', String(FPS),
  // padAudioToFrames: `-shortest` still drops the final frame even when the
  // padded audio is exactly as long as the video (verified on the yawn
  // Short), so cap the output at the frame-sequence length instead.
  ...(haveVo && CONFIG.padAudioToFrames && !haveCta ? ['-t', (frames.length / FPS).toFixed(4)]
    : haveVo ? ['-shortest'] : []),
  OUT
);

console.log(`[mux] ${frames.length} frames @ ${FPS}fps ${haveVo ? (haveCta ? '+ vo.wav + cta.wav' : '+ vo.wav') : '(no audio)'} crf=${CRF} -> ${OUT.replace(ROOT, '.')}`);
sh(FFMPEG, args, { stdio: ['ignore', 'inherit', 'inherit'] });

const dur = probeDuration(OUT);
const sz = (fs.statSync(OUT).size / 1e6).toFixed(1);
console.log(`[mux] done: ${dur.toFixed(2)}s, ${sz} MB`);
if (timing.placeholder) {
  console.log('[mux] NOTE: audio is the PLACEHOLDER SAPI voice — swap before publishing (see README).');
}
