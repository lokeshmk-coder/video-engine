/*
 * One-off ElevenLabs clip generator — for a single spoken line that lives
 * OUTSIDE a config's frozen main VO (e.g. a spoken CTA tacked onto the end
 * of an already-frozen video). Deliberately separate from scripts/tts.mjs:
 * that script operates on `SR_CONFIG.vo.lines` as a whole and would refuse
 * to touch a frozen VO's audio/<id>/vo.wav (rightly) — this script never
 * reads or writes vo.wav at all, so it carries no risk of desyncing a
 * frozen config's word-sync constants.
 *
 *   SR_VIDEO=<id> node scripts/gen-cta-clip.mjs --text "..." --out cta.wav
 *     [--voice-id <id>] [--model eleven_multilingual_v2]
 *
 * Output path is relative to audio/<id>/. Same voice_settings shape as
 * tts.mjs's ElevenLabs path; pass them via --stability/--similarity/
 * --style/--speaker-boost to match a specific config's voice exactly.
 * Prints the resulting file's duration and sha256 (for a config's own
 * `cta.frozenSha256`, following the same freeze pattern as vo.frozenSha256).
 */
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { ROOT, AUDIO_DIR, ensureDir, sh, FFMPEG, probeDuration, sha256File } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };

const TEXT = arg('--text');
const OUT_NAME = arg('--out', 'cta.wav');
const VOICE_ID = arg('--voice-id', '1OaX9RPWpMIJElNXQlIp');
const MODEL_ID = arg('--model', 'eleven_multilingual_v2');
const settings = {
  stability: parseFloat(arg('--stability', '0.45')),
  similarity_boost: parseFloat(arg('--similarity', '0.8')),
  style: parseFloat(arg('--style', '0.25')),
  use_speaker_boost: arg('--speaker-boost', 'true') === 'true',
};

if (!TEXT) { console.error('Usage: SR_VIDEO=<id> node scripts/gen-cta-clip.mjs --text "..." --out cta.wav'); process.exit(1); }

function loadEnvKey(name) {
  if (process.env[name]) return process.env[name];
  for (const f of [join(ROOT, '.env'), join(ROOT, '..', 'sciensmith-video-engine', '.env')]) {
    if (!fs.existsSync(f)) continue;
    for (const raw of fs.readFileSync(f, 'utf8').split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1 || line.slice(0, eq).trim() !== name) continue;
      let v = line.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      return v;
    }
  }
  return null;
}

const key = loadEnvKey('ELEVENLABS_API_KEY');
if (!key) { console.error('ELEVENLABS_API_KEY not found.'); process.exit(1); }

console.log(`[gen-cta-clip] voice=${VOICE_ID} model=${MODEL_ID} settings=${JSON.stringify(settings)}`);
console.log(`[gen-cta-clip] text: "${TEXT}"`);

const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`;
const res = await fetch(url, {
  method: 'POST',
  headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
  body: JSON.stringify({ text: TEXT, model_id: MODEL_ID, voice_settings: settings }),
});
if (!res.ok) { console.error(`TTS ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 300)}`); process.exit(1); }

const tmp = ensureDir(join(os.tmpdir(), 'space-shorts-cta'));
const raw = join(tmp, 'cta.raw.mp3');
fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));

ensureDir(AUDIO_DIR);
const outPath = join(AUDIO_DIR, OUT_NAME);
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outPath]);

const dur = probeDuration(outPath);
const hash = sha256File(outPath);
console.log(`[gen-cta-clip] wrote ${outPath.replace(ROOT, '.')}  duration=${dur.toFixed(4)}s`);
console.log(`[gen-cta-clip] sha256=${hash}`);
