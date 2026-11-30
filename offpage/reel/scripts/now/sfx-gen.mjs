/*
 * Generate a reel's sound effects with ElevenLabs Sound Effects, once. The request is the one in
 * paper/scripts/audio-gen.mjs (endpoint, mp3_44100_128, prompt_influence 0.5); only the input (the reel's
 * sfx/<id>.sfx.json) and the output folder differ. Existing files are kept, never regenerated.
 *   node scripts/now/sfx-gen.mjs --reel now-004-ai-borrowed-money [--only name,name]
 *   -> sfx/<id>/<name>.mp3, sfx/<id>/prompts.json (prompt, duration, influence, request id, sha256)
 * ELEVENLABS_API_KEY: offpage/.env or the environment.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureDir, sha256File, elevenLabsKey } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel'), ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const spec = JSON.parse(fs.readFileSync(join(REEL, 'sfx', `${id}.sfx.json`), 'utf8'));
const DIR = ensureDir(join(REEL, 'sfx', id)), KEY = elevenLabsKey();
if (!KEY) { console.error('[sfx-gen] ELEVENLABS_API_KEY not found (offpage/.env or environment)'); process.exit(1); }
const pj = join(DIR, 'prompts.json'), meta = fs.existsSync(pj) ? JSON.parse(fs.readFileSync(pj, 'utf8')) : {};
for (const s of spec.sounds) {
  if (ONLY.length && !ONLY.includes(s.name)) continue;
  const out = join(DIR, `${s.name}.mp3`);
  if (fs.existsSync(out)) { console.log(`  keep ${s.name}`); continue; }
  const body = { text: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.5 };
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!r.ok) { console.error(`[sfx-gen] ${s.name}: ${r.status} ${(await r.text()).slice(0, 240)}`); process.exitCode = 1; continue; }
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  meta[s.name] = { prompt: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.5, requestId: r.headers.get('request-id'), createdUtc: new Date().toISOString(), sha256: sha256File(out), source: 'ElevenLabs Sound Effects (sound-generation API, mp3_44100_128)' };
  console.log(`  wrote ${s.name}`);
}
fs.writeFileSync(pj, JSON.stringify(meta, null, 1) + '\n');
