/*
 * Generate narration for every beat via ElevenLabs, one clip per beat
 * (config/timeline.mjs's VOICE, pinned voiceId — never resolved by name).
 * Measures each clip's real duration and writes
 * config/timeline.timing.json — actual per-beat start/end derived from
 * the real audio, concatenated back-to-back with a small gap. This
 * timing.json (not the script's targetStart/targetEnd) is what
 * assemble.mjs cuts footage to.
 *
 * Needs ELEVENLABS_API_KEY — read from (in order): this folder's own
 * .env, space-shorts/.env, sciensmith-video-engine/.env, process.env.
 * No local placeholder/offline path here on purpose: this script costs
 * real API usage per run, so it's meant to be run deliberately, not as a
 * side effect of another script.
 *
 *   node scripts/tts.mjs
 *   node scripts/tts.mjs hook          # regenerate just one beat
 */
import fs from 'node:fs';
import { join } from 'node:path';
import {
  AUDIO_DIR, TIMING_FILE, FFMPEG,
  ensureDir, sh, probeDuration, readEnvKey, loadTimeline,
} from './lib/common.mjs';

const GAP_SECONDS = 0.3; // silence between beats in the concatenated track

const apiKey = readEnvKey('ELEVENLABS_API_KEY');
if (!apiKey) {
  console.error(
    'ELEVENLABS_API_KEY not found (checked this folder\'s .env, space-shorts/.env, ' +
    'sciensmith-video-engine/.env, process.env). Set it before running tts.mjs — ' +
    'this script makes real, billed API calls, so it is never run implicitly.'
  );
  process.exit(1);
}

const { VOICE, BEATS } = await loadTimeline();
const only = process.argv[2];
ensureDir(AUDIO_DIR);

async function synthesize(text, outFile) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE.voiceId}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: VOICE.modelId || 'eleven_multilingual_v2',
      voice_settings: VOICE.voiceSettings,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`ElevenLabs ${res.status} for "${text.slice(0, 40)}...": ${body}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outFile, buf);
}

function toWav(mp3, wav) {
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', mp3, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', wav]);
}

function silenceWav(seconds, outp) {
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(seconds), '-c:a', 'pcm_s16le', outp]);
}

const beatsToRun = only ? BEATS.filter((b) => b.id === only) : BEATS;
if (only && !beatsToRun.length) {
  console.error(`no beat named "${only}". Known beats: ${BEATS.map((b) => b.id).join(', ')}`);
  process.exit(1);
}

const timing = { beats: {}, generatedAt: new Date().toISOString(), voice: VOICE.voiceId };
let cursor = 0;

for (const beat of BEATS) {
  const wav = join(AUDIO_DIR, `${beat.id}.wav`);
  const needsGenerate = beatsToRun.includes(beat) || !fs.existsSync(wav);

  if (needsGenerate) {
    const mp3 = join(AUDIO_DIR, `${beat.id}.mp3`);
    console.log(`[${beat.id}] synthesizing...`);
    await synthesize(beat.vo, mp3);
    toWav(mp3, wav);
    fs.unlinkSync(mp3);
  }

  const dur = probeDuration(wav);
  timing.beats[beat.id] = { start: cursor, end: cursor + dur, duration: dur, targetStart: beat.targetStart, targetEnd: beat.targetEnd };
  cursor += dur + GAP_SECONDS;
  console.log(`[${beat.id}] ${dur.toFixed(2)}s measured (target was ~${(beat.targetEnd - beat.targetStart)}s)`);
}

timing.totalDuration = cursor - GAP_SECONDS;
fs.writeFileSync(TIMING_FILE, JSON.stringify(timing, null, 2));

// Concatenate all beat clips + inter-beat gaps into one vo.wav.
const listFile = join(AUDIO_DIR, 'concat.txt');
const gapFile = join(AUDIO_DIR, '_gap.wav');
silenceWav(GAP_SECONDS, gapFile);
const lines = [];
BEATS.forEach((beat, i) => {
  lines.push(`file '${join(AUDIO_DIR, `${beat.id}.wav`)}'`);
  if (i < BEATS.length - 1) lines.push(`file '${gapFile}'`);
});
fs.writeFileSync(listFile, lines.join('\n'));
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', join(AUDIO_DIR, 'vo.wav')]);
fs.unlinkSync(listFile);
fs.unlinkSync(gapFile);

console.log(`\n✓ vo.wav written (${timing.totalDuration.toFixed(2)}s total). Timing -> ${TIMING_FILE}`);
console.log('Give it a listen before running assemble.mjs — this is billed, real narration, not a placeholder.');
