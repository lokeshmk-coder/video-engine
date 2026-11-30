/*
 * OFFPAGE shared helpers (renderer-independent): paths, package loading, shell, hashing.
 * Importing this file loads no build tool; lib/common.mjs adds FFMPEG / FFPROBE / chromium. Nothing here imports from
 * space-shorts/, sciensmith-video-engine/ or music-videos/.
 *
 * Build tools (playwright, ffmpeg-static, ffprobe-static) are resolved from
 * offpage/node_modules. Until OFFPAGE has its own install, an explicit opt-in
 * may point at another project's node_modules:
 *   OFFPAGE_MODULES_FROM=<dir containing node_modules>   (environment), or
 *   "modulesFrom" in offpage/tools/modules.config.json   (relative to offpage/)
 * No link or junction is created; packages are loaded by path.
 */
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

/** offpage/ */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function moduleBases() {
  const bases = [ROOT];
  const cfgFile = join(ROOT, 'tools', 'modules.config.json');
  const cfg = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, 'utf8')) : {};
  const from = process.env.OFFPAGE_MODULES_FROM || cfg.modulesFrom;
  if (from) bases.push(resolve(ROOT, from));
  return bases;
}

/** Load a package from the first base that has it; records where it came from. */
export const MODULE_SOURCES = {};
export function loadPackage(name) {
  const tried = [];
  for (const base of moduleBases()) {
    const req = createRequire(join(base, 'package.json'));
    try {
      const mod = req(name);
      MODULE_SOURCES[name] = { base, version: req(`${name}/package.json`).version };
      return mod;
    } catch (e) {
      if (e.code !== 'MODULE_NOT_FOUND') throw e;
      tried.push(join(base, 'node_modules'));
    }
  }
  throw new Error(
    `[offpage] package "${name}" not found in: ${tried.join(', ')}\n` +
    `Install OFFPAGE's own dependencies (npm install in offpage/), or opt in to reuse ` +
    `with OFFPAGE_MODULES_FROM / tools/modules.config.json after the compatibility check passes.`
  );
}

export function ensureDir(d) {
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...opts });
  if (r.status !== 0 && !opts.allowFail) {
    throw new Error(`command failed (${r.status}): ${cmd} ${args.join(' ')}\n${r.stderr || r.stdout || ''}`);
  }
  return r;
}

export function sha256File(path) {
  return crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
}

/** Media duration in seconds via ffprobe. */
export function probeDuration(file) {
  const r = sh(loadPackage('ffprobe-static').path, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  return parseFloat(r.stdout.trim());
}

/** ELEVENLABS_API_KEY from offpage/.env, then the process environment. */
export function elevenLabsKey() {
  const f = join(ROOT, '.env');
  if (fs.existsSync(f)) {
    const m = fs.readFileSync(f, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.ELEVENLABS_API_KEY || null;
}
