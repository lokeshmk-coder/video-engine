/*
 * Generate the episode's sound effects with the ElevenLabs sound-effects API
 * (no third-party libraries), and check ElevenLabs Music for an ambient bed.
 *
 *   node rig-v2/scripts/sfx-gen.mjs [--video phone-02-upi] [--only name,name] [--music]
 *
 * Prompts live HERE (single source; CREDITS.md lists them). Output:
 *   audio/<id>/sfx/<name>.mp3 (+ prompts.json with prompt, duration, influence)
 *   audio/<id>/music_bed.mp3 if --music and the account has Music access.
 * Existing files are kept (delete one to regenerate it).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, ensureDir, loadConfig } from '../../scripts/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-upi');
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const DIR = ensureDir(join(ROOT, 'audio', VIDEO, 'sfx'));
const KEY = (() => {
  for (const f of [join(ROOT, '.env'), join(ROOT, '..', 'sciensmith-video-engine', '.env')]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.ELEVENLABS_API_KEY;
})();

export const SFX = [
  { name: 'qr-beep', prompt: 'short clean digital scanner beep, single soft high tone, modern phone UI', seconds: 0.6 },
  { name: 'pin-tap', prompt: 'single soft glassy touchscreen tap, close, dry, very short', seconds: 0.5 },
  { name: 'lock-click', prompt: 'small precise metal lock clicking shut, satisfying, close-up', seconds: 0.8 },
  { name: 'radio-whoosh', prompt: 'fast airy whoosh rising into a faint radio crackle', seconds: 2.0 },
  { name: 'fibre-zip', prompt: 'bright light-speed zip, thin laser sweep travelling away, very short', seconds: 1.2 },
  { name: 'hub-hum', prompt: 'deep warm electronic hum of a huge data hub, slow pulsing, low end, seamless', seconds: 8.0 },
  { name: 'directory-ticks', prompt: 'rapid soft digital ticking that slows down and stops with a confirm blip', seconds: 3.0 },
  { name: 'vault-clunk', prompt: 'heavy vault bolt release clunk with short reverb', seconds: 1.5 },
  { name: 'debit-tone', prompt: 'short low descending two-note alert, soft, not harsh', seconds: 0.8 },
  { name: 'credit-tone', prompt: 'short bright ascending two-note chime, positive', seconds: 0.8 },
  { name: 'return-whoosh', prompt: 'two quick overlapping whooshes travelling away', seconds: 2.0 },
  { name: 'soundbox-chime', prompt: 'small plastic speaker notification chime, two notes, slightly lo-fi', seconds: 1.0 },
  { name: 'scale-shimmer', prompt: 'wide sparkling shimmer of thousands of tiny lights, airy, continuous', seconds: 8.0 },
  { name: 'gate-scan', prompt: 'short electronic scanner sweep with a soft confirm tone', seconds: 1.2 },
  { name: 'freeze-hit', prompt: 'cinematic time-freeze hit, soft impact with a quick reversed swell, airy', seconds: 1.5 },
];
const MUSIC_PROMPT = 'subtle ambient electronic pulse bed, warm low synth pad, slow steady heartbeat-like pulse at 90 bpm, no melody, no drums, no vocals, unobtrusive under narration';

// a config may bring its own cue prompts (CONFIG.sfxGen.cues) and reuse another episode's
// generated cues (CONFIG.sfxGen.reuseFrom: <video id>, copied, never regenerated)
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const GEN = CONFIG.sfxGen || null;
if (GEN && GEN.reuseFrom) {
  const src = join(ROOT, 'audio', GEN.reuseFrom, 'sfx');
  for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.mp3'))) if (!fs.existsSync(join(DIR, f))) { fs.copyFileSync(join(src, f), join(DIR, f)); console.log(`  reuse ${GEN.reuseFrom}/${f}`); }
}
const meta = {};
for (const s of GEN ? GEN.cues || [] : SFX) {
  if (ONLY.length && !ONLY.includes(s.name)) continue;
  const out = join(DIR, `${s.name}.mp3`);
  meta[s.name] = { prompt: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.5 };
  if (fs.existsSync(out)) { console.log(`  keep ${s.name}`); continue; }
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.5 }),
  });
  if (!r.ok) { console.error(`[sfx-gen] ${s.name}: ${r.status} ${(await r.text()).slice(0, 240)}`); process.exitCode = 1; continue; }
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  console.log(`  wrote ${s.name}`);
}
const pj = join(DIR, 'prompts.json');
fs.writeFileSync(pj, JSON.stringify({ ...(fs.existsSync(pj) ? JSON.parse(fs.readFileSync(pj, 'utf8')) : {}), ...meta }, null, 2));

if (argv.includes('--music') && GEN && GEN.music) {
  // sectioned bed: one composition, a style per section (ElevenLabs Music composition_plan)
  const TIM = JSON.parse(fs.readFileSync(join(ROOT, 'config', `${VIDEO}.timing.json`), 'utf8'));
  const M = GEN.music(TIM.beats, TIM.duration), out = join(ROOT, 'audio', VIDEO, 'music_bed.mp3');
  if (fs.existsSync(out) && !argv.includes('--force-music')) console.log('  keep music_bed.mp3');
  else {
    const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ composition_plan: M.plan, model_id: M.model || 'music_v1' }),
    });
    if (!r.ok) { console.error(`[sfx-gen] Music failed: ${r.status} ${(await r.text()).slice(0, 400)}`); process.exitCode = 1; }
    else { fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); fs.writeFileSync(out + '.plan.json', JSON.stringify(M.plan, null, 2)); console.log('[sfx-gen] sectioned music bed written'); }
  }
} else if (argv.includes('--music')) {
  const out = join(ROOT, 'audio', VIDEO, 'music_bed.mp3');
  const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: MUSIC_PROMPT, music_length_ms: 150000 }),
  });
  if (!r.ok) console.log(`[sfx-gen] Music NOT available: ${r.status} ${(await r.text()).slice(0, 240)}  -> no music bed`);
  else { fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); fs.writeFileSync(out + '.prompt.txt', MUSIC_PROMPT); console.log('[sfx-gen] music bed written'); }
}
