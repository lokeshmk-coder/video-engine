import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const FFMPEG = require('ffmpeg-static');
export const FFPROBE = require('ffprobe-static').path;

export const CONFIG_ID = process.env.SR_VIDEO || 'why-space-is-silent';
export const CONFIG_FILE = join(ROOT, 'config', `${CONFIG_ID}.js`);
export const TIMING_FILE = join(ROOT, 'config', `${CONFIG_ID}.timing.json`);
export const AUDIO_DIR = join(ROOT, 'audio', CONFIG_ID);
// PLATFORM: OPTIONAL, opt-in (`--platform <name>` or SR_PLATFORM=<name>).
// Unset for every existing build -> suffix '' -> FRAMES_DIR / OUT_FILE are
// exactly what they were. Set, it gets its own frames dir and output file
// (instagram -> '-ig': frames/<id>-ig/, out/<id>-ig.mp4) so a platform
// variant can never overwrite the default render; capture.mjs passes it to
// the page as ?platform=, where rig.js applies CONFIG.platforms[<name>].
const _pi = process.argv.indexOf('--platform');
export const PLATFORM = (_pi >= 0 ? process.argv[_pi + 1] : process.env.SR_PLATFORM) || '';
export const PLATFORM_SUFFIX = PLATFORM ? '-' + ({ instagram: 'ig' }[PLATFORM] || PLATFORM) : '';
export const FRAMES_DIR = join(ROOT, 'frames', CONFIG_ID + PLATFORM_SUFFIX);
export const OUT_FILE = join(ROOT, 'out', `${CONFIG_ID}${PLATFORM_SUFFIX}.mp4`);

/** Load a browser-style config IIFE (sets window.SR_CONFIG) in Node. */
export function loadConfig(file = CONFIG_FILE) {
  const code = fs.readFileSync(file, 'utf8');
  const sandbox = { console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: file });
  if (!sandbox.SR_CONFIG) throw new Error(`config did not set SR_CONFIG: ${file}`);
  return sandbox.SR_CONFIG;
}

/** Load a series template (rig/<key>-series.js, plain data) in Node and
 * return SR.Series[<key>]. */
export function loadSeries(key) {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(join(ROOT, 'rig', `${key}-series.js`), 'utf8'), sandbox);
  return sandbox.SR.Series[key];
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

/** sha256 of a file's bytes, hex-encoded — used by the vo.frozen integrity
 * check (build.mjs) so a frozen VO's audio can't silently drift from the
 * exact take every word-sync constant in a config was derived against. */
export function sha256File(path) {
  return crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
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
