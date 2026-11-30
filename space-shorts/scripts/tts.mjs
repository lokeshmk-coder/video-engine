/*
 * VO generation + timeline measurement.
 *
 * Provider is chosen by `SR_CONFIG.vo.provider`:
 *
 *   'elevenlabs'  real TTS via the ElevenLabs API. Needs ELEVENLABS_API_KEY
 *                 (read from space-shorts/.env, then ../sciensmith-video-engine/.env,
 *                 then the process env). Config fields:
 *                   vo.voice          voice NAME (resolved against the account's
 *                                     voices) — or a raw voice_id
 *                   vo.voiceId        optional explicit id (wins over vo.voice)
 *                   vo.modelId        default 'eleven_multilingual_v2'
 *                   vo.voiceSettings  { stability, similarity_boost, style,
 *                                       use_speaker_boost }
 *                   vo.wordTimestamps  OPTIONAL, default false (every existing
 *                     config unaffected). true -> each line is synthesized via
 *                     ElevenLabs' /with-timestamps endpoint instead of the
 *                     plain one; the character-level `alignment` it returns
 *                     (characters[], character_start/end_times_seconds[]) is
 *                     saved into timing.json.lines[].alignment, offset onto
 *                     that line's real start so a config can look up any
 *                     word's ABSOLUTE timeline second directly (see
 *                     `charTime()`/`wordTime()` in
 *                     config/why-cant-you-tickle-yourself.js) instead of the
 *                     proportional estimate every other config uses.
 *                 -> timing.json gets  placeholder: false
 *
 *   'sapi' (default)  Windows SAPI placeholder (robotic, offline). Config:
 *                   vo.voice  SAPI voice name   vo.rate  -10..10
 *                 -> timing.json gets  placeholder: true
 *
 * MULTIPLE LINES PER BEAT: a `beat` name may repeat across `vo.lines`
 * (e.g. four lines all `beat:'explain'`). Each line is measured
 * separately and gets its own SUB-BEAT key: the 1st is `explain_1`, the
 * 2nd `explain_2`, ... A beat name used only once keeps its bare name
 * (`question`), so single-line configs are unaffected. timing.json then
 * exposes BOTH: every sub-beat window `explain_1..N` (spoken span only,
 * gaps excluded — for tight caption sync) AND an aggregate `explain`
 * window spanning `explain_1.start .. explain_N.end`. `timing.json.lines`
 * lists every line in order with its key, window, duration and char
 * count.
 *
 * Output (same for both providers):
 *   audio/<id>/<key>.wav         one clip per spoken line (key = sub-beat)
 *   audio/<id>/vo.wav            full track: holds + clips + gaps
 *   config/<id>.timing.json      sub-beat + aggregate windows, + lines[]
 */
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import {
  ROOT, FFMPEG, AUDIO_DIR, TIMING_FILE, CONFIG_ID,
  loadConfig, loadSeries, ensureDir, sh, probeDuration,
} from './lib/common.mjs';

const CONFIG = loadConfig();
const VO = CONFIG.vo;
const FPS = CONFIG.render.fps;
const PROVIDER = (VO.provider || 'sapi').toLowerCase();

// FROZEN VO GUARD: `vo.frozen: true` in a config means ElevenLabs output for
// this exact VO has already shipped and every downstream word-sync constant
// in that config's .js file is keyed to it — ElevenLabs generation is NOT
// byte-deterministic, so a re-run silently desyncs everything. This used to
// be enforced only by a comment; an incident (2026-09-26, the tickle Short)
// where `node scripts/build.mjs` was run without `--skip-tts` regenerated a
// frozen VO by accident (twice) showed a comment isn't enough. Refuse to run
// unless the caller explicitly passes --force-tts (a deliberate, visible
// override, not a default-args accident).
if (VO.frozen && !process.argv.includes('--force-tts')) {
  console.error(
    `\n[tts] REFUSING: ${CONFIG_ID}.js declares vo.frozen:true — this VO has ` +
    `already shipped and every word-sync constant in the config is keyed to ` +
    `its exact audio (ElevenLabs is not byte-deterministic; a re-run WILL ` +
    `desync them).\n` +
    `  -> To intentionally regenerate (and then re-derive every word-sync ` +
    `constant from the new timing.json), re-run with --force-tts.\n`
  );
  process.exit(1);
}

ensureDir(AUDIO_DIR);
const tmp = ensureDir(join(os.tmpdir(), 'space-shorts', CONFIG_ID));

// --- ffmpeg helpers ---------------------------------------------------------
function norm(inp, outp) {
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y',
    '-i', inp, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outp]);
}
function silence(seconds, outp) {
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
    '-t', seconds.toFixed(3), '-c:a', 'pcm_s16le', outp]);
}

// --- .env loader (no dependency) ------------------------------------------------
function loadEnvKey(name) {
  if (process.env[name]) return process.env[name];
  const candidates = [
    join(ROOT, '.env'),
    join(ROOT, '..', 'sciensmith-video-engine', '.env'),
  ];
  for (const f of candidates) {
    if (!fs.existsSync(f)) continue;
    for (const raw of fs.readFileSync(f, 'utf8').split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      if (line.slice(0, eq).trim() !== name) continue;
      let v = line.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      return v;
    }
  }
  return null;
}

// --- providers ---------------------------------------------------------------
const IS_ID = (s) => /^[A-Za-z0-9]{20,}$/.test(s || '');

async function makeElevenLabs() {
  const key = loadEnvKey('ELEVENLABS_API_KEY');
  if (!key) {
    throw new Error(
      'ELEVENLABS_API_KEY not found. Put it in space-shorts/.env (or ../sciensmith-video-engine/.env), or export it.'
    );
  }
  const modelId = VO.modelId || 'eleven_multilingual_v2';
  const settings = Object.assign(
    { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
    VO.voiceSettings || {}
  );

  // resolve voice id
  let voiceId = VO.voiceId;
  let voiceName = VO.voice;
  if (!voiceId) {
    if (IS_ID(VO.voice)) {
      voiceId = VO.voice;
    } else {
      const res = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key } });
      if (!res.ok) throw new Error(`GET /v1/voices ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const voices = (await res.json()).voices || [];
      const want = String(VO.voice || '').toLowerCase();
      const hit =
        voices.find((v) => v.name.toLowerCase() === want) ||
        voices.find((v) => v.name.toLowerCase().split(/[\s-]/)[0] === want) ||
        voices.find((v) => v.name.toLowerCase().startsWith(want));
      if (!hit) {
        throw new Error(
          `No account voice matches "${VO.voice}". Available: ${voices.map((v) => v.name).join(', ')}\n` +
          `Add "${VO.voice}" to the account from the ElevenLabs Voice Library, or set vo.voiceId to a specific id.`
        );
      }
      voiceId = hit.voice_id;
      voiceName = hit.name;
    }
  }
  console.log(`[tts] provider=elevenlabs  voice="${voiceName}" (${voiceId})  model=${modelId}`);
  console.log(`[tts] voice_settings=${JSON.stringify(settings)}`);

  return {
    kind: 'elevenlabs',
    meta: { voice: voiceName, voiceId, modelId, voiceSettings: settings },
    // `lineSettings` (optional): a per-line vo.lines[].voiceSettings override,
    // merged over the config's base settings — e.g. flattening style/
    // stability for one emotionally-sensitive line without touching the
    // rest of the VO. Omitted/undefined -> identical behavior to before.
    async synth(text, outRaw, lineSettings) {
      const s = lineSettings ? Object.assign({}, settings, lineSettings) : settings;
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: modelId, voice_settings: s }),
      });
      if (!res.ok) throw new Error(`TTS ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 300)}`);
      fs.writeFileSync(outRaw, Buffer.from(await res.arrayBuffer()));
    },
    // vo.wordTimestamps opt-in path: same synthesis, but via the
    // /with-timestamps endpoint (JSON: {audio_base64, alignment}) instead
    // of the raw-audio-bytes endpoint `synth()` uses. Returns the
    // character-level alignment; writes audio the same way as synth().
    async synthWithTimestamps(text, outRaw, lineSettings) {
      const s = lineSettings ? Object.assign({}, settings, lineSettings) : settings;
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: modelId, voice_settings: s }),
      });
      if (!res.ok) throw new Error(`TTS/with-timestamps ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 300)}`);
      const json = await res.json();
      fs.writeFileSync(outRaw, Buffer.from(json.audio_base64, 'base64'));
      return json.alignment;
    },
  };
}

function makeSapi() {
  const PS = process.env.SR_PWSH || 'powershell.exe';
  const PS1 = join(ROOT, 'scripts', 'lib', 'sapi-tts.ps1');
  console.log(`[tts] provider=sapi (PLACEHOLDER)  voice="${VO.voice || 'default'}"  rate=${VO.rate ?? 0}`);
  return {
    kind: 'sapi',
    meta: { voice: VO.voice || null, rate: VO.rate ?? 0 },
    async synth(text, outRaw) {
      const txtFile = join(tmp, 'line.txt');
      fs.writeFileSync(txtFile, text, 'utf8');
      sh(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PS1,
        '-TextFile', txtFile, '-OutFile', outRaw,
        '-Voice', VO.voice || '', '-Rate', String(VO.rate ?? 0)]);
    },
  };
}

const provider = PROVIDER === 'elevenlabs' ? await makeElevenLabs() : makeSapi();
const isPlaceholder = provider.kind !== 'elevenlabs';

// --- 0. give every line a unique key (sub-beat when a beat name repeats) ---
const beatCount = {};
for (const l of VO.lines) beatCount[l.beat] = (beatCount[l.beat] || 0) + 1;
const seenBeat = {};
const items = VO.lines.map((l) => {
  seenBeat[l.beat] = (seenBeat[l.beat] || 0) + 1;
  const multi = beatCount[l.beat] > 1;
  return { ...l, key: multi ? `${l.beat}_${seenBeat[l.beat]}` : l.beat, index: multi ? seenBeat[l.beat] : 0 };
});

// --- 1. synthesize each spoken line ------------------------------------------
const rawExt = provider.kind === 'elevenlabs' ? 'mp3' : 'wav';
const WANT_TIMESTAMPS = !!VO.wordTimestamps && provider.kind === 'elevenlabs';
if (VO.wordTimestamps && provider.kind !== 'elevenlabs') {
  console.warn('[tts] vo.wordTimestamps requested but provider is not elevenlabs — ignored.');
}
const clipDur = {};
const lineAlignment = {};
// --reuse-clips: OPTIONAL. Re-lay out the timeline (new gapAfter/tail/
// holdSeconds) from the per-line clips the previous run already wrote to
// audio/<id>/<key>.wav, with no API call — each line is reused only if its
// text is unchanged (checked against the previous timing.json alignment, or
// char count when there is none). Its alignment is rebased from the old
// absolute timeline back to clip-relative, then re-offset below as usual.
const REUSE = process.argv.includes('--reuse-clips');
let prevRows = {};
if (REUSE) {
  try {
    const prev = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8'));
    for (const r of prev.lines || []) prevRows[r.key] = r;
  } catch { console.warn('[tts] --reuse-clips: no previous timing.json — synthesizing everything.'); }
}
for (const it of items) {
  if (!it.text) continue;
  const prevWav = join(AUDIO_DIR, `${it.key}.wav`);
  const row = prevRows[it.key];
  const sameText = row && (row.alignment ? row.alignment.characters.join('') === it.text : row.chars === it.text.length);
  if (REUSE && row && sameText && fs.existsSync(prevWav) && (!WANT_TIMESTAMPS || row.alignment)) {
    clipDur[it.key] = probeDuration(prevWav);
    if (row.alignment) {
      lineAlignment[it.key] = {
        characters: row.alignment.characters,
        character_start_times_seconds: row.alignment.starts.map((s) => s - row.start),
        character_end_times_seconds: row.alignment.ends.map((s) => s - row.start),
      };
    }
    console.log(`[tts] ${it.key}: reused ${clipDur[it.key].toFixed(2)}s`);
    continue;
  }
  const raw = join(tmp, `${it.key}.raw.${rawExt}`);
  const outWav = join(AUDIO_DIR, `${it.key}.wav`);
  process.stdout.write(`[tts] ${it.key}: "${it.text.slice(0, 54)}${it.text.length > 54 ? '…' : ''}" ... `);
  if (WANT_TIMESTAMPS) {
    lineAlignment[it.key] = await provider.synthWithTimestamps(it.text, raw, it.voiceSettings);
  } else {
    await provider.synth(it.text, raw, it.voiceSettings);
  }
  norm(raw, outWav);
  clipDur[it.key] = probeDuration(outWav);
  console.log(`${clipDur[it.key].toFixed(2)}s`);
}

// --- 2. lay the timeline out from measured durations -----------------------
const beats = {};      // sub-beat + aggregate windows, keyed
const lineRows = [];   // ordered per-line detail → timing.json.lines
const ordered = [];    // ordered {key,start,end} for the overlap/zero check
const pieces = [];
let cursor = 0;
let pi = 0;
const addSilence = (sec) => {
  if (sec <= 0.0005) return;
  const p = join(tmp, `piece_${String(pi++).padStart(3, '0')}.wav`);
  silence(sec, p);
  pieces.push(p);
};
const addClip = (key) => {
  const p = join(tmp, `piece_${String(pi++).padStart(3, '0')}.wav`);
  fs.copyFileSync(join(AUDIO_DIR, `${key}.wav`), p);
  pieces.push(p);
};

for (const it of items) {
  if (!it.text) {
    const hold = it.holdSeconds ?? 2.0;
    const w = { start: +cursor.toFixed(4), end: +(cursor + hold).toFixed(4) };
    beats[it.key] = w;
    ordered.push({ key: it.key, ...w });
    lineRows.push({ beat: it.beat, key: it.key, index: it.index, silent: true, ...w, dur: +hold.toFixed(4) });
    addSilence(hold);
    cursor += hold;
  } else {
    const d = clipDur[it.key];
    const w = { start: +cursor.toFixed(4), end: +(cursor + d).toFixed(4) };
    beats[it.key] = w; // sub-beat window = SPOKEN span only (no gap/tail)
    ordered.push({ key: it.key, ...w });
    const gap = it.gapAfter ?? 0;
    const row = {
      beat: it.beat, key: it.key, index: it.index, ...w,
      dur: +d.toFixed(4), chars: it.text.length, gapAfter: gap, tail: it.tail ?? 0,
    };
    // character-level alignment, RE-OFFSET from "seconds into this raw clip"
    // (what ElevenLabs returns) to "absolute timeline seconds" (w.start +
    // that) — so a config can read a word's real position directly off
    // timing.json without redoing this arithmetic itself.
    if (lineAlignment[it.key]) {
      const a = lineAlignment[it.key];
      row.alignment = {
        characters: a.characters,
        starts: a.character_start_times_seconds.map((s) => +(w.start + s).toFixed(4)),
        ends: a.character_end_times_seconds.map((s) => +(w.start + s).toFixed(4)),
      };
    }
    lineRows.push(row);
    addClip(it.key);
    cursor += d;
    addSilence(gap);
    cursor += gap;
    if (it.tail) { addSilence(it.tail); cursor += it.tail; }
  }
}
const duration = +cursor.toFixed(4);

// aggregate window for every beat name that had >1 line
for (const [name, n] of Object.entries(beatCount)) {
  if (n <= 1) continue;
  beats[name] = { start: beats[`${name}_1`].start, end: beats[`${name}_${n}`].end };
}

// --- 3. concat the full VO track ------------------------------------------
const listFile = join(tmp, 'concat.txt');
fs.writeFileSync(listFile, pieces.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
const voOut = join(AUDIO_DIR, 'vo.wav');
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'concat', '-safe', '0', '-i', listFile,
  '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2',
  '-af', `apad=whole_dur=${duration}`, '-t', String(duration),
  voOut]);
const voActual = probeDuration(voOut);

// --- 4. write timing.json ------------------------------------------------
const timing = {
  id: CONFIG_ID,
  fps: FPS,
  duration,
  frames: Math.round(duration * FPS),
  beats,
  lines: lineRows,
  voFile: `audio/${CONFIG_ID}/vo.wav`,
  voActualDuration: +voActual.toFixed(4),
  provider: provider.kind,
  ...provider.meta,
  placeholder: isPlaceholder,
  note: isPlaceholder
    ? 'PLACEHOLDER Windows SAPI voice. Swap to a real TTS (vo.provider="elevenlabs") and re-run `npm run tts`.'
    : `Real TTS (${provider.kind}). Regenerated ${new Date().toISOString().slice(0, 10)}.`,
  generatedAt: new Date().toISOString(),
};
fs.writeFileSync(TIMING_FILE, JSON.stringify(timing, null, 2));

// --- 5. report ---------------------------------------------------------------
// Validate the ORDERED line sequence (not the `beats` object — its
// aggregate windows deliberately overlap their own sub-beats).
console.log('\n' + '-'.repeat(70));
let bad = 0;
let prevEnd = -1;
for (const v of ordered) {
  const len = v.end - v.start;
  const flag = len <= 0 ? '  ✖ ZERO/NEGATIVE' : v.start + 1e-6 < prevEnd ? '  ✖ OVERLAPS PREV' : '';
  if (flag) bad++;
  const row = lineRows.find((r) => r.key === v.key) || {};
  const rate = row.chars && len > 0 ? `  ${(row.chars / len).toFixed(1)} ch/s` : '';
  console.log(`  ${v.key.padEnd(12)} ${v.start.toFixed(2).padStart(7)}s → ${v.end.toFixed(2).padStart(7)}s  (${len.toFixed(2)}s)${rate}${flag}`);
  prevEnd = v.end;
}
console.log('-'.repeat(70));
console.log(`  total ${duration.toFixed(2)}s  ·  ${timing.frames} frames @ ${FPS}fps  ·  vo.wav ${voActual.toFixed(2)}s`);
console.log(`  placeholder: ${isPlaceholder}`);
console.log(`  wrote ${TIMING_FILE.replace(ROOT, '.')}`);
// seriesKey: OPTIONAL. A config that names a series (e.g. 'phone') gets that
// series' own length rules from rig/<key>-series.js (`length.targetMax` /
// `length.acceptMax`); every config without it keeps the 30–45 s check.
const SERIES_LEN = CONFIG.seriesKey ? loadSeries(CONFIG.seriesKey).length : null;
if (SERIES_LEN) {
  if (duration > SERIES_LEN.acceptMax) {
    console.log(`  ✖  over the series limit (${SERIES_LEN.acceptMax}s) — the script must get shorter.`);
  } else if (duration > SERIES_LEN.targetMax) {
    console.log(`  ⚠  over the series target (${SERIES_LEN.targetMax}s) but within the ${SERIES_LEN.acceptMax}s limit — flag it.`);
  } else {
    console.log(`  ✓  within the series target (≤ ${SERIES_LEN.targetMax}s).`);
  }
} else if (duration < 30 || duration > 45) {
  console.log(`  ⚠  outside the 30–45s target — trim VO wording (or adjust gaps) in the config.`);
}
if (bad) {
  console.error(`\n  ✖ ${bad} beat(s) have zero/negative length or overlap. Fix the VO script.`);
  process.exit(2);
}
