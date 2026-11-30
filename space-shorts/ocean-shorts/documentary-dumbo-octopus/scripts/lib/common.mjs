/*
 * Shared path constants + ffmpeg/ffprobe helpers for this video's
 * real-footage pipeline (originally written for the shelved pistol-shrimp
 * video, proven and extended on video-01-dumbo-octopus/video-02-anglerfish
 * — freezeTail/kenBurnsFragment live in assemble.mjs, not here — reused
 * as-is on this documentary since it's fully generic). Deliberately
 * separate from ../../../scripts/lib/common.mjs (the Space/procedural
 * pipeline's helper) — that one is coupled to a single-video-per-process
 * env var and a frame-capture directory layout that don't fit an
 * edited-footage video.
 *
 * ffmpeg-static/ffprobe-static are NOT vendored again here — `require`
 * resolves them from ../../../node_modules (Node walks up from this
 * file's directory), the same install the Space pipeline uses.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// this file: .../documentary-dumbo-octopus/scripts/lib/common.mjs
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const FFMPEG = require('ffmpeg-static');
export const FFPROBE = require('ffprobe-static').path;

export const CONFIG_FILE = join(ROOT, 'config', 'timeline.mjs');
export const TIMING_FILE = join(ROOT, 'config', 'timeline.timing.json');
export const FOOTAGE_DIR = join(ROOT, 'assets', 'footage');
export const STILLS_DIR = join(ROOT, 'assets', 'stills');
export const CARDS_DIR = join(ROOT, 'captions', 'cards');
export const CARDS_OUT_DIR = join(CARDS_DIR, 'out');
export const AUDIO_DIR = join(ROOT, 'audio');
export const OUT_DIR = join(ROOT, 'out');
export const REVIEW_DIR = join(OUT_DIR, 'review');
export const FINAL_DIR = join(OUT_DIR, 'final');

export async function loadTimeline() {
  const mod = await import(pathToFileURL(CONFIG_FILE).href);
  return mod;
}

export function ensureDir(d) {
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function sh(cmd, args, opts = {}) {
  const { spawnSync } = require('node:child_process');
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  if (r.status !== 0 && !opts.allowFail) {
    throw new Error(
      `command failed (${r.status}): ${cmd} ${args.join(' ')}\n${r.stderr || r.stdout || ''}`
    );
  }
  return r;
}

/** Media duration in seconds via ffprobe. */
export function probeDuration(file) {
  const r = sh(FFPROBE, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=nw=1:nk=1',
    file,
  ]);
  return parseFloat(r.stdout.trim());
}

/** { width, height, fps } of a file's first video stream, via ffprobe. */
export function probeVideoInfo(file) {
  const r = sh(FFPROBE, [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,r_frame_rate',
    '-of', 'csv=s=x:p=0',
    file,
  ]);
  const [width, height, frameRate] = r.stdout.trim().split('x');
  let fps = null;
  if (frameRate && frameRate.includes('/')) {
    const [n, d] = frameRate.split('/').map(Number);
    fps = d ? n / d : null;
  }
  return { width: Number(width) || null, height: Number(height) || null, fps };
}

/**
 * scale-to-cover + crop filter fragment (no [in]/[out] labels — caller
 * wraps those), with an optional focal point so the crop doesn't default
 * to dead-center. A dead-center crop is frequently wrong for a real
 * photo — e.g. the normal-beat Commons still crops to the goby instead
 * of the shrimp at center — so beats can set `footage.cropFocus: {x, y}`
 * (0-1 fractions of the SOURCE image; 0.5/0.5 = center, the old default)
 * to keep the actual subject in frame. Same fragment is used for the
 * still preview (caption-still.mjs) and the final render (assemble.mjs)
 * so what gets approved in review is what actually ships.
 */
export function scaleCropFragment(w, h, focus = {}) {
  const fx = focus.x ?? 0.5;
  const fy = focus.y ?? 0.5;
  return `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}:x='(in_w-out_w)*${fx}':y='(in_h-out_h)*${fy}'`;
}

const VIDEO_EXTS = /\.(mp4|mov|mkv|webm)$/i;
const IMAGE_EXTS = /\.(jpg|jpeg|png|webp)$/i;

/**
 * Resolve a beat's source asset: a video clip in assets/footage/ (checked
 * first) or, for beats that explicitly allow it (footage.stillsOk),
 * a still image in assets/stills/. Returns { path, kind: 'video'|'image' }
 * or null. Centralized here so check-footage.mjs, caption-still.mjs and
 * assemble.mjs never disagree on where a beat's asset came from.
 */
export function findBeatAsset(pattern, { stillsOk = false } = {}) {
  if (!pattern) return null;
  const p = pattern.toLowerCase();
  if (fs.existsSync(FOOTAGE_DIR)) {
    const v = fs.readdirSync(FOOTAGE_DIR).find((f) => VIDEO_EXTS.test(f) && f.toLowerCase().startsWith(p));
    if (v) return { path: join(FOOTAGE_DIR, v), kind: 'video' };
  }
  if (stillsOk && fs.existsSync(STILLS_DIR)) {
    const s = fs.readdirSync(STILLS_DIR).find((f) => IMAGE_EXTS.test(f) && f.toLowerCase().startsWith(p));
    if (s) return { path: join(STILLS_DIR, s), kind: 'image' };
  }
  return null;
}

/** Read ELEVENLABS_API_KEY the same way the Space pipeline does: this
 * video's own .env, then space-shorts/.env, then sciensmith-video-engine's
 * .env, then process.env. */
export function readEnvKey(name) {
  if (process.env[name]) return process.env[name];
  const candidates = [
    join(ROOT, '.env'),
    join(ROOT, '..', '..', '.env'), // space-shorts/.env
    join(ROOT, '..', '..', '..', 'sciensmith-video-engine', '.env'),
  ];
  for (const f of candidates) {
    if (!fs.existsSync(f)) continue;
    const line = fs.readFileSync(f, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    if (line) return line.slice(name.length + 1).trim().replace(/^["']|["']$/g, '');
  }
  return null;
}
