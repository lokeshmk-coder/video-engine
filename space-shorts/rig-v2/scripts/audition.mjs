/*
 * VOICE AUDITIONS — phone-02 (UPI). Generates the same lines in several
 * ElevenLabs shared-library voices so a narrator can be picked BEFORE the
 * VO is frozen. Nothing here touches audio/<id>/ or timing.json.
 *
 *   node rig-v2/scripts/audition.mjs            narrator auditions (L1, L4, L14) + soundbox test
 *   node rig-v2/scripts/audition.mjs --only soundbox
 *
 * Output: out/phone-02/audition/<voice>_<line>.mp3, soundbox_L11{_raw.mp3,.wav},
 *         audition.json (name, voiceId, library link, settings, exact TTS text).
 *
 * TTS text != script text: pronunciation respellings only (NPCI -> "N P C I",
 * UPI -> "U P I", rupees already written as words); wording is unchanged.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, FFMPEG, ensureDir, sh } from '../../scripts/lib/common.mjs';

const OUT = ensureDir(join(ROOT, 'out', 'phone-02', 'audition'));
const only = (() => { const i = process.argv.indexOf('--only'); return i >= 0 ? process.argv[i + 1] : null; })();

function apiKey() {
  for (const f of [join(ROOT, '.env'), join(ROOT, '..', 'sciensmith-video-engine', '.env')]) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m);
    if (m) return m[1].trim();
  }
  return process.env.ELEVENLABS_API_KEY;
}
const KEY = apiKey();

// pronunciation respellings (script wording untouched)
const say = (s) => s.replace(/\bNPCI\b/g, 'N P C I').replace(/\bUPI\b/g, 'U P I');

const LINES = {
  L1: 'The twenty rupees you just paid for chai passed through four different organisations before the shopkeeper\'s speaker said "received".',
  L4: "You type your PIN. Before it leaves your phone, it's locked by a secure module built by NPCI, the organisation that runs UPI. Even your payment app can't read it. Only your bank can unlock it.",
  // extra: "crore" pronunciation check (brief: check crore/lakh in the chosen voice)
  L14: 'In its first year, UPI handled under two crore payments. Today, it does that in about half an hour.',
};

const NARRATORS = [
  { slug: 'viraj', name: 'Viraj - Energetic and Confident', voiceId: 'bajNon13EdhNMndG3z05', gender: 'male' },
  { slug: 'ranbir', name: 'Ranbir - Warm and Friendly', voiceId: '9PvnT6XRzlljoaDG6Knu', gender: 'male' },
  { slug: 'vanishree', name: 'Vanishree - Energetic Indian English', voiceId: 'TmPeb2hSxdVrThJLywkg', gender: 'female' },
  { slug: 'varsha', name: 'Varsha - Warm and Clear', voiceId: 'kL06KYMvPY56NluIQ72m', gender: 'female' },
];
const NARRATOR_SETTINGS = { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 };

// soundbox: a different, flat IVR-style voice, then a small-speaker treatment
const SOUNDBOX = { slug: 'soundbox', name: 'Tripti - Calm and Experienced', voiceId: 'MwUMLXurEzSN7bIfIdXF' };
const SOUNDBOX_SETTINGS = { stability: 0.9, similarity_boost: 0.6, style: 0, use_speaker_boost: false, speed: 1.0 };
const SOUNDBOX_TEXT = 'Twenty rupees received.';
// band-pass ~300 Hz - 4 kHz (2nd-order each side), mild drive into a soft clipper,
// a touch of cone resonance around 1.2 kHz, then level back down
const SOUNDBOX_FILTER = [
  'highpass=f=300:poles=2', 'highpass=f=300:poles=2',
  'lowpass=f=4000:poles=2', 'lowpass=f=4000:poles=2',
  'equalizer=f=1200:t=q:w=1.4:g=4',
  'volume=6dB', 'asoftclip=type=tanh', 'volume=-5dB',
].join(',');

async function tts(voiceId, text, settings, outFile) {
  if (fs.existsSync(outFile) && fs.statSync(outFile).size > 1000) { console.log(`  skip (exists) ${outFile.replace(ROOT, '.')}`); return; }
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: settings }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status} for ${voiceId}: ${(await res.text()).slice(0, 300)}`);
  fs.writeFileSync(outFile, Buffer.from(await res.arrayBuffer()));
  console.log(`  wrote ${outFile.replace(ROOT, '.')}`);
}

const link = (id) => `https://elevenlabs.io/app/voice-library?voiceId=${id}`;
const report = { model: 'eleven_multilingual_v2', narratorSettings: NARRATOR_SETTINGS, narrators: [], soundbox: null };

if (only !== 'soundbox') {
  for (const v of NARRATORS) {
    console.log(`[audition] ${v.name} (${v.voiceId})`);
    const files = {};
    for (const [k, text] of Object.entries(LINES)) {
      const f = join(OUT, `${v.slug}_${k}.mp3`);
      await tts(v.voiceId, say(text), NARRATOR_SETTINGS, f);
      files[k] = f.replace(ROOT + '\\', '').replace(/\\/g, '/');
    }
    report.narrators.push({ ...v, link: link(v.voiceId), files });
  }
  report.ttsText = Object.fromEntries(Object.entries(LINES).map(([k, s]) => [k, say(s)]));
}

console.log(`[audition] soundbox: ${SOUNDBOX.name} (${SOUNDBOX.voiceId})`);
const raw = join(OUT, 'soundbox_L11_raw.mp3');
await tts(SOUNDBOX.voiceId, SOUNDBOX_TEXT, SOUNDBOX_SETTINGS, raw);
const wav = join(OUT, 'soundbox_L11.wav');
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-af', SOUNDBOX_FILTER, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '192k', wav.replace(/\.wav$/, '.mp3')]);
console.log(`  wrote ${wav.replace(ROOT, '.')} (+ .mp3)`);
report.soundbox = { ...SOUNDBOX, link: link(SOUNDBOX.voiceId), settings: SOUNDBOX_SETTINGS, text: SOUNDBOX_TEXT, filter: SOUNDBOX_FILTER };

const jf = join(OUT, 'audition.json');
const prev = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : {};
fs.writeFileSync(jf, JSON.stringify(only === 'soundbox' ? { ...prev, soundbox: report.soundbox } : report, null, 2));
console.log(`[audition] done -> ${jf.replace(ROOT, '.')}`);
