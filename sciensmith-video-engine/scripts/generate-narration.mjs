#!/usr/bin/env node
/**
 * TTS generation, shared across every Sciensmith video.
 *
 * Generates one narration audio file per scene via the ElevenLabs API,
 * measures each file's real duration, and prints a table of character
 * count / duration / frames per scene plus a running total.
 *
 * This step deliberately does NOT touch any video's Timeline — it only
 * generates and measures audio, so we know the real total length before
 * wiring anything into a composition.
 *
 * Usage:
 *   ELEVENLABS_API_KEY=... node scripts/generate-narration.mjs
 *   node scripts/generate-narration.mjs outro                  # regenerate one scene
 *   node scripts/generate-narration.mjs outro intro             # or a few
 *   node scripts/generate-narration.mjs --video=magnets         # a different video, all scenes
 *   node scripts/generate-narration.mjs --video=magnets intro   # a different video, one scene
 * or drop the key in a git-ignored `.env` file in the project root as
 *   ELEVENLABS_API_KEY=...
 *
 * --video selects which video's script/output to use (see VIDEO_REGISTRY
 * below); omitting it defaults to "electricity" (How Electricity Flows) —
 * its script path and flat public/audio/ output are unchanged from before
 * --video existed, so existing usage keeps working exactly as-is. Each
 * video after that gets its own scripts/narration/{id}.mjs and its own
 * public/audio/{id}/ output — scene ids like "intro"/"outro" repeat
 * across videos, so every video needs its own namespaced directory or
 * they'd overwrite each other's files.
 *
 * Passing scene ids only re-synthesizes those; every other scene's entry
 * in that video's narration-manifest.json is carried over unchanged from
 * the existing file (so the manifest stays a complete, valid record
 * without re-spending API calls on lines that didn't change).
 *
 * Voice is per-video, not global: each VIDEO_REGISTRY entry below carries
 * its own `voiceId` (see that constant for how each was picked/verified).
 * ELEVENLABS_VOICE_ID, if set, overrides whichever video is selected —
 * useful for one-off comparisons, not needed for normal use.
 *
 * Optional env overrides:
 *   ELEVENLABS_VOICE_ID  (default: the selected video's own VIDEO_REGISTRY
 *                         voiceId — see below. Note some Voice Library
 *                         voices, like the once-common default "Rachel",
 *                         402 on free plans; every voiceId below is a
 *                         `category: "premade"` voice, confirmed to
 *                         actually synthesize on the free plan, not just
 *                         assumed from its category.)
 *   ELEVENLABS_MODEL_ID  (default: eleven_multilingual_v2)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseBuffer } from 'music-metadata';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// Must match src/theme.ts's `video.fps` — see the note in that file.
const FPS = 30;

// Voice IDs referenced by VIDEO_REGISTRY below — named here so the
// registry itself stays readable and a voice only needs updating in one
// place if it's ever swapped.
const VOICES = {
  // "Alice" — premade, confirmed working on the free plan (see the
  // ELEVENLABS_VOICE_ID doc comment above). The original default voice,
  // used unchanged by every video built before per-video voices existed.
  alice: 'Xb7hH8MSUJpSbSDYk0k2',
  // "Daniel" — Steady Broadcaster (British), premade. One of three
  // candidates (Matilda, Daniel, River) synthesized and compared via
  // public/audio/voice-tests/ before picking this one for "generators".
  daniel: 'onwK4e9ZLuTAKqWW03F9',
  // "Brian" — the "AI Fundamentals" voice from the aiMlDl rework onward,
  // deliberately distinct from the physics line's Alice and from
  // aiOrigin's Daniel. aiMlDl was fully rebuilt from scratch on
  // 2026-08-29 (new script, new metaphors; v1 archived at
  // src/_archive/aiMlDl-v1/) and its narration regenerated with Brian —
  // so aiMlDl is the first entry actually using this voice. aiOrigin
  // stays on Daniel (its audio predates this and wasn't regenerated).
  // NOTE: dropped for aiLearn (video 3) as too bassy for a beginner
  // explainer — kept here in case a future video wants it.
  brian: 'nPczCjzI2devNBz1zQrb',
  // "Josh" — Slow, Natural and Calm (informative_educational), premade.
  // The AI Fundamentals video-3 (`aiLearn`) voice: Brian was dropped for
  // that video and Josh was picked by ear from a 5-way audition
  // (Josh / Ryan / Bill / Marcos / Anuj — samples at
  // public/audio/voice-tests/aiLearn/). Unhurried pacing for a
  // total-beginner "how does a machine learn" explainer.
  josh: 'Rsz5u2Huh1hPlPr0oxRQ',
};

// Every video this engine generates narration for. "electricity" keeps
// its original, pre-multi-video paths so nothing about it changes.
const VIDEO_REGISTRY = {
  electricity: { scriptPath: join(__dirname, 'narrationScript.mjs'), audioDirRel: 'public/audio', voiceId: VOICES.alice },
  magnets: { scriptPath: join(__dirname, 'narration', 'magnets.mjs'), audioDirRel: 'public/audio/magnets', voiceId: VOICES.alice },
  motor: { scriptPath: join(__dirname, 'narration', 'motor.mjs'), audioDirRel: 'public/audio/motor', voiceId: VOICES.alice },
  generators: { scriptPath: join(__dirname, 'narration', 'generators.mjs'), audioDirRel: 'public/audio/generators', voiceId: VOICES.daniel },
  // First video of the "AI Fundamentals" subject line — Daniel again,
  // since it tested clearly for generators.
  aiOrigin: { scriptPath: join(__dirname, 'narration', 'aiOrigin.mjs'), audioDirRel: 'public/audio/aiOrigin', voiceId: VOICES.daniel },
  // Second "AI Fundamentals" video — fully reworked from scratch on
  // 2026-08-29 (new locked script in narration/aiMlDl.mjs, new visual
  // metaphors; v1 archived at src/_archive/aiMlDl-v1/). Narration
  // regenerated with Brian, the AI Fundamentals voice going forward.
  aiMlDl: { scriptPath: join(__dirname, 'narration', 'aiMlDl.mjs'), audioDirRel: 'public/audio/aiMlDl', voiceId: VOICES.brian },
  // Third "AI Fundamentals" video — "How Does a Machine Actually 'Learn'?"
  // (training data + feedback, taught like a skill). Locked 7-beat script
  // + a standard 8th outro beat, in narration/aiLearn.mjs. Voiced by Josh
  // (Brian was too bassy here — see VOICES.josh). LOCKED: script, images
  // (Pexels), timing, and voice are all approved as of 2026-08-30.
  // status "rendered, pending publish" — out/aiLearn-final.mp4 +
  // out/aiLearn.srt exist and are verified; YouTube upload + website
  // article are a separate manual step, not done here. (`status` is a
  // human-readable marker, not read by this script.)
  aiLearn: {
    scriptPath: join(__dirname, 'narration', 'aiLearn.mjs'),
    audioDirRel: 'public/audio/aiLearn',
    voiceId: VOICES.josh,
    status: 'rendered, pending publish',
  },
};

// ---------------------------------------------------------------------
// .env loading — no dependency, just enough to let the key live outside
// the shell/conversation. process.env still wins if already set.
// ---------------------------------------------------------------------
function loadDotEnv() {
  const envPath = join(ROOT, '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf8').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadDotEnv();

const API_KEY = process.env.ELEVENLABS_API_KEY;
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

if (!API_KEY) {
  console.error(
    [
      '',
      'ERROR: ELEVENLABS_API_KEY is not set.',
      '',
      'Set it before running this script, either:',
      '  - as an environment variable for this shell, e.g.',
      '      PowerShell:  $env:ELEVENLABS_API_KEY = "your-key-here"',
      '      bash:        export ELEVENLABS_API_KEY="your-key-here"',
      '  - or in a git-ignored .env file in the project root:',
      '      ELEVENLABS_API_KEY=your-key-here',
      '',
      'No key is hardcoded anywhere in this project — this script will',
      'not run without one.',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

// ---------------------------------------------------------------------
// Args: --video=<id> selects the video; remaining bare args filter scenes.
// ---------------------------------------------------------------------
const rawArgs = process.argv.slice(2);
const videoArg = rawArgs.find((a) => a.startsWith('--video='));
const videoId = videoArg ? videoArg.slice('--video='.length) : 'electricity';
const requestedIds = rawArgs.filter((a) => !a.startsWith('--'));
const sceneFilter = requestedIds.length > 0 ? new Set(requestedIds) : null;

const videoConfig = VIDEO_REGISTRY[videoId];
if (!videoConfig) {
  console.error(`ERROR: unknown --video "${videoId}". Known videos: ${Object.keys(VIDEO_REGISTRY).join(', ')}`);
  process.exit(1);
}

// Per-video voice, unless explicitly overridden for this run.
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || videoConfig.voiceId;

const { NARRATION_SCRIPT } = await import(pathToFileURL(videoConfig.scriptPath).href);

if (sceneFilter) {
  const known = new Set(NARRATION_SCRIPT.map((s) => s.id));
  const unknown = requestedIds.filter((id) => !known.has(id));
  if (unknown.length > 0) {
    console.error(`ERROR: unknown scene id(s) for "${videoId}": ${unknown.join(', ')}`);
    console.error(`Known scene ids: ${[...known].join(', ')}`);
    process.exit(1);
  }
}

const AUDIO_DIR = join(ROOT, videoConfig.audioDirRel);
mkdirSync(AUDIO_DIR, { recursive: true });

const MANIFEST_PATH = join(AUDIO_DIR, 'narration-manifest.json');

function loadExistingManifest() {
  if (!existsSync(MANIFEST_PATH)) return null;
  try {
    return JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    return null;
  }
}

const existingManifest = sceneFilter ? loadExistingManifest() : null;
const existingById = new Map((existingManifest?.scenes ?? []).map((s) => [s.id, s]));

async function synthesize(text) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': API_KEY,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: MODEL_ID,
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`ElevenLabs API error ${res.status} ${res.statusText}: ${body.slice(0, 500)}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function formatSeconds(s) {
  return s.toFixed(2);
}

async function main() {
  if (sceneFilter) {
    console.log(
      `[${videoId}] Regenerating narration for: ${[...sceneFilter].join(', ')} (reusing the rest from the existing manifest)`,
    );
  } else {
    console.log(`[${videoId}] Generating narration for all ${NARRATION_SCRIPT.length} scenes via ElevenLabs...`);
  }
  console.log(`Voice: ${VOICE_ID}  Model: ${MODEL_ID}\n`);

  const results = [];
  let stopAfterAuthFailure = false;

  for (const scene of NARRATION_SCRIPT) {
    const reusable = existingById.get(scene.id);
    const skipRegeneration = sceneFilter && !sceneFilter.has(scene.id) && reusable && !reusable.error;

    if (skipRegeneration) {
      console.log(`  [${scene.id}] unchanged — reusing existing ${formatSeconds(reusable.durationSeconds)}s`);
      results.push({ ...scene, ...reusable });
      continue;
    }

    if (stopAfterAuthFailure) {
      results.push({ ...scene, characters: scene.text.length, error: 'skipped (auth failure)' });
      continue;
    }

    const outPath = join(AUDIO_DIR, `${scene.id}-narration.mp3`);
    process.stdout.write(`  [${scene.id}] synthesizing (${scene.text.length} chars)... `);

    try {
      const audioBuffer = await synthesize(scene.text);
      writeFileSync(outPath, audioBuffer);

      const metadata = await parseBuffer(audioBuffer, 'audio/mpeg');
      const durationSeconds = metadata.format.duration ?? 0;
      const durationFrames = Math.round(durationSeconds * FPS);

      console.log(`done — ${formatSeconds(durationSeconds)}s (${durationFrames}f)`);

      results.push({
        ...scene,
        characters: scene.text.length,
        outPath: `${videoConfig.audioDirRel}/${scene.id}-narration.mp3`,
        durationSeconds,
        durationFrames,
      });
    } catch (err) {
      console.log('FAILED');
      console.error(`    ${err.message}`);
      results.push({ ...scene, characters: scene.text.length, error: err.message });
      if (err.message.includes('401') || err.message.includes('Unauthorized')) {
        stopAfterAuthFailure = true;
      }
    }
  }

  // ---------------------------------------------------------------------
  // Report
  // ---------------------------------------------------------------------
  const col = (s, w) => String(s).padEnd(w);
  const colR = (s, w) => String(s).padStart(w);

  console.log('\n' + '-'.repeat(78));
  console.log(
    col('scene', 16) + colR('chars', 8) + colR('seconds', 10) + colR('frames', 9) + colR('running s', 12),
  );
  console.log('-'.repeat(78));

  let totalSeconds = 0;
  let totalFrames = 0;
  let anyFailed = false;

  for (const r of results) {
    if (r.error) {
      anyFailed = true;
      console.log(col(r.id, 16) + colR(r.characters, 8) + colR('—', 10) + colR('—', 9) + colR('—', 12));
      continue;
    }
    totalSeconds += r.durationSeconds;
    totalFrames += r.durationFrames;
    console.log(
      col(r.id, 16) +
        colR(r.characters, 8) +
        colR(formatSeconds(r.durationSeconds), 10) +
        colR(r.durationFrames, 9) +
        colR(formatSeconds(totalSeconds), 12),
    );
  }

  console.log('-'.repeat(78));
  console.log(
    col('TOTAL', 16) +
      colR(results.reduce((s, r) => s + r.characters, 0), 8) +
      colR(formatSeconds(totalSeconds), 10) +
      colR(totalFrames, 9),
  );
  console.log('-'.repeat(78));

  const inTarget = totalSeconds >= 60 && totalSeconds <= 90;
  console.log(
    `\nTarget: 60-90s. Actual: ${formatSeconds(totalSeconds)}s (${totalFrames} frames @ ${FPS}fps). ` +
      (inTarget ? 'WITHIN target range.' : totalSeconds < 60 ? 'BELOW target range.' : 'ABOVE target range.'),
  );

  // Manifest each video's Timeline imports at build time (see src/Timeline.ts
  // for "electricity"; magnets' equivalent will do the same once it's built).
  writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      {
        video: videoId,
        fps: FPS,
        generatedAt: new Date().toISOString(),
        voiceId: VOICE_ID,
        modelId: MODEL_ID,
        totalSeconds,
        totalFrames,
        scenes: results.map((r) => ({
          id: r.id,
          characters: r.characters,
          durationSeconds: r.durationSeconds ?? null,
          durationFrames: r.durationFrames ?? null,
          // Freshly-synthesized rows carry `outPath`; rows reused from the
          // existing manifest already carry `audioPath` directly.
          audioPath: r.outPath ?? r.audioPath ?? null,
          error: r.error ?? null,
        })),
      },
      null,
      2,
    ),
  );
  console.log(`\nManifest written to ${videoConfig.audioDirRel}/narration-manifest.json`);

  if (anyFailed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
