/*
 * Shared paths + config loading for the "First Light" scripts.
 * The film's timing model lives in js/timing.mjs so the browser renderer
 * and these Node scripts resolve config.mjs identically.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MV_ROOT = join(ROOT, '..');                    // music-videos/ (shared .env, artist.mjs, shared/)
export const FFMPEG = require('ffmpeg-static');
export const FFPROBE = require('ffprobe-static').path;
export const ID = '002-first-light';
export const WAV = join(ROOT, 'audio', 'first-light.wav');

/** config.mjs resolved through js/timing.mjs (bars → seconds → frames). */
export async function loadConfig() {
  const bust = `?t=${Date.now()}`;
  const cfg = (await import(pathToFileURL(join(ROOT, 'config.mjs')).href + bust)).default;
  const { resolveConfig } = await import(pathToFileURL(join(ROOT, 'js', 'timing.mjs')).href + bust);
  const artist = (await import(pathToFileURL(join(ROOT, '..', 'artist.mjs')).href + bust)).default;
  const metadata = JSON.parse(fs.readFileSync(join(ROOT, cfg.track.metadata), 'utf8'));
  return resolveConfig(cfg, { metadata, artist });
}

export function sh(bin, args, opts = {}) {
  const r = spawnSync(bin, args, { stdio: 'inherit', maxBuffer: 1 << 30, ...opts });
  if (r.status !== 0) throw new Error(`${bin.split(/[\\/]/).pop()} failed (${r.status}): ${args.join(' ').slice(0, 300)}`);
  return r;
}

export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
export const sha256File = (f) => sha256(fs.readFileSync(f));

export function checkWav() {
  const release = JSON.parse(fs.readFileSync(join(ROOT, 'music', 'release.json'), 'utf8'));
  if (!fs.existsSync(WAV)) throw new Error(`missing ${WAV} — copy it from ${release.source}`);
  const got = sha256File(WAV);
  if (got !== release.sha256) throw new Error(`WAV sha256 ${got} != release ${release.sha256}`);
  return release;
}
