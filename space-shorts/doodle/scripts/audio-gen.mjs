/*
 * Doodle pipeline: generate the SFX and the music bed with ElevenLabs (prompts live in
 * doodle/episodes/<episode>.audio.mjs; CREDITS.md lists them). Existing files are kept.
 *
 *   node doodle/scripts/audio-gen.mjs [--episode hidden-n01] [--only name,name] [--force-music]
 *   -> audio/<id>/sfx/<name>.mp3 (+ prompts.json), audio/<id>/music_bed.mp3 (+ .prompt.txt)
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, ensureDir } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--episode', 'hidden-n01');
const { ID } = await import(`../episodes/${EP}.vo.mjs`);
const { SFX, MUSIC } = await import(`../episodes/${EP}.audio.mjs`);
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const DIR = ensureDir(join(ROOT, 'audio', ID, 'sfx'));
const KEY = (() => {
  for (const f of [join(ROOT, '.env'), join(ROOT, '..', 'sciensmith-video-engine', '.env')]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.ELEVENLABS_API_KEY;
})();

const meta = {};
for (const s of SFX) {
  if (ONLY.length && !ONLY.includes(s.name)) continue;
  const out = join(DIR, `${s.name}.mp3`);
  meta[s.name] = { prompt: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.5 };
  if (fs.existsSync(out)) { console.log(`  keep ${s.name}`); continue; }
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.5 }),
  });
  if (!r.ok) { console.error(`[audio-gen] ${s.name}: ${r.status} ${(await r.text()).slice(0, 240)}`); process.exitCode = 1; continue; }
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  console.log(`  wrote ${s.name}`);
}
const pj = join(DIR, 'prompts.json');
fs.writeFileSync(pj, JSON.stringify({ ...(fs.existsSync(pj) ? JSON.parse(fs.readFileSync(pj, 'utf8')) : {}), ...meta }, null, 2));

if (!ONLY.length) {
  const out = join(ROOT, 'audio', ID, 'music_bed.mp3');
  if (fs.existsSync(out) && !argv.includes('--force-music')) console.log('  keep music_bed.mp3');
  else {
    const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: MUSIC.prompt, music_length_ms: MUSIC.ms, model_id: 'music_v1' }),
    });
    if (!r.ok) { console.error(`[audio-gen] music: ${r.status} ${(await r.text()).slice(0, 300)}`); process.exitCode = 1; }
    else { fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); fs.writeFileSync(out + '.prompt.txt', MUSIC.prompt); console.log('  wrote music_bed.mp3'); }
  }
}
