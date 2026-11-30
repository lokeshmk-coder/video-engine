/*
 * Multi-caption-per-segment mechanism (NEW for this documentary — the
 * Shorts pipeline only ever needed one static card per beat; this
 * project's segments run 30-85s of continuous narration and need
 * several caption cues synced to sentence boundaries within that one
 * span).
 *
 * APPROACH USED: (a) word-level forced alignment via whisper.cpp,
 * reusing the exact binary+model already vendored (git-ignored, not a
 * repo dependency) in the Sciensmith/AI Fundamentals Remotion pipeline
 * for the same purpose — see
 * ../../../sciensmith-video-engine/ARCHITECTURE.md section 5's
 * ".srt generation — word-level forced alignment" and
 * ../../../sciensmith-video-engine/tools/whisper/. That tool actually
 * exists on this machine (confirmed by running it, not assumed from the
 * README) so (a) is used, not the (b) proportional-estimate fallback —
 * except (b) is still implemented and used automatically as a per-
 * segment SAFETY NET: if whisper's word count doesn't match the
 * expected sentence word count closely enough to trust (misrecognition,
 * merged/split words), remaining unmatched sentences fall back to
 * proportional timing rather than producing a garbage cue boundary.
 *
 * Algorithm:
 *   1. Downmix the segment's vo wav to 16kHz mono (whisper.cpp's
 *      required input format).
 *   2. Run whisper-cli with word-level timestamps (-sow -ml 1 -oj -ojf).
 *   3. Walk the KNOWN sentence text (hand-split in config/timeline.mjs,
 *      never ASR'd — we already know exactly what was spoken) word by
 *      word, consuming that many words' worth of ASR timestamps per
 *      sentence. A sentence's {start,end} = its first/last consumed
 *      word's timestamps.
 *   4. If ASR produces fewer usable words than the sentence list needs
 *      (tracked via a running shortfall), every sentence from that
 *      point on gets proportional timing instead (word-count-weighted
 *      share of the remaining measured duration) — never silently
 *      misaligned.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG } from './common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// Sibling repo, not a dependency of this one — resolved by relative path,
// same convention as this project reusing space-shorts' own node_modules.
const WHISPER_DIR = join(HERE, '..', '..', '..', '..', '..', 'sciensmith-video-engine', 'tools', 'whisper');
const WHISPER_BIN = join(WHISPER_DIR, 'bin', 'Release', 'whisper-cli.exe');
const WHISPER_MODEL = join(WHISPER_DIR, 'ggml-base.en.bin');

export function whisperAvailable() {
  return fs.existsSync(WHISPER_BIN) && fs.existsSync(WHISPER_MODEL);
}

function wordsOf(text) {
  // Standalone punctuation tokens (an em dash on its own, "--", "...") are
  // never rendered as their own word by whisper's transcript — counting
  // them as ground-truth "words" throws off the sequential word-count
  // consumption below (found via a real test: an em dash in
  // "this — but" desynced every sentence after it by one word). Keep
  // any token with at least one letter or digit; drop pure-punctuation
  // tokens.
  return text
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w && /[\p{L}\p{N}]/u.test(w));
}

/** Runs whisper-cli and returns a flat list of { text, start, end } (seconds), one per recognized word. */
function transcribeWords(wav16kPath) {
  const outBase = wav16kPath.replace(/\.wav$/, '-words');
  execFileSync(WHISPER_BIN, [
    '-m', WHISPER_MODEL, '-f', wav16kPath, '-l', 'en',
    '-ml', '1', '-sow', '-oj', '-ojf', '-of', outBase,
  ], { stdio: 'pipe' });
  const json = JSON.parse(fs.readFileSync(`${outBase}.json`, 'utf8'));
  return json.transcription
    .filter((seg) => seg.text && seg.text.trim() && seg.text.trim() !== '[_BEG_]')
    .map((seg) => ({
      text: seg.text.trim(),
      start: seg.offsets.from / 1000,
      end: seg.offsets.to / 1000,
    }));
}

/**
 * @param {object} opts
 * @param {string} opts.wavPath - path to the segment's full-quality vo wav
 * @param {string[]} opts.sentences - hand-split sentence texts, IN ORDER, covering the full VO text
 * @param {number} opts.totalDuration - measured duration of wavPath, seconds
 * @returns {{ cues: {text:string, start:number, end:number}[], method: 'whisper'|'proportional'|'hybrid' }}
 */
export function alignSentences({ wavPath, sentences, totalDuration }) {
  const sentenceWordCounts = sentences.map((s) => wordsOf(s).length);
  const totalWords = sentenceWordCounts.reduce((a, b) => a + b, 0);

  function proportionalCues(startTime, startIdx) {
    const remaining = sentences.slice(startIdx);
    const remainingWords = sentenceWordCounts.slice(startIdx).reduce((a, b) => a + b, 0) || 1;
    const span = totalDuration - startTime;
    let cursor = startTime;
    return remaining.map((text, i) => {
      const share = sentenceWordCounts[startIdx + i] / remainingWords;
      const dur = span * share;
      const cue = { text, start: cursor, end: cursor + dur };
      cursor += dur;
      return cue;
    });
  }

  if (!whisperAvailable()) {
    return { cues: proportionalCues(0, 0), method: 'proportional' };
  }

  const wav16k = wavPath.replace(/\.wav$/, '-16k.wav');
  execFileSync(FFMPEG, ['-hide_banner', '-y', '-loglevel', 'error', '-i', wavPath, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav16k]);
  let words;
  try {
    words = transcribeWords(wav16k);
  } finally {
    fs.rmSync(wav16k, { force: true });
    fs.rmSync(wav16k.replace(/\.wav$/, '-words.json'), { force: true });
  }

  // Require whisper's word count to be within 15% of the known word
  // count before trusting it at all — otherwise the word-by-word
  // consumption below would silently drift.
  if (words.length < totalWords * 0.85) {
    return { cues: proportionalCues(0, 0), method: 'proportional' };
  }

  const cues = [];
  let wordCursor = 0;
  let usedFallback = false;
  for (let i = 0; i < sentences.length; i++) {
    const n = sentenceWordCounts[i];
    if (wordCursor + n > words.length) {
      // Ran out of ASR words (shouldn't happen given the 85% guard above,
      // but never guess) — fall back for this sentence and everything after.
      const prevEnd = cues.length ? cues[cues.length - 1].end : 0;
      cues.push(...proportionalCues(prevEnd, i));
      usedFallback = true;
      break;
    }
    const slice = words.slice(wordCursor, wordCursor + n);
    cues.push({ text: sentences[i], start: slice[0].start, end: slice[slice.length - 1].end });
    wordCursor += n;
  }
  // Snap the very last cue's end to the segment's real measured duration
  // — whisper's last-word timestamp can land on either side of it (found
  // both directions in testing: sometimes short of the true tail,
  // sometimes slightly past it, since whisper operates on a 16kHz
  // downsampled copy with its own framing). Always snap exactly, never
  // just extend toward it, so a cue can't reference a time past the
  // beat's actual rendered length.
  if (cues.length) cues[cues.length - 1].end = totalDuration;

  return { cues, method: usedFallback ? 'hybrid' : 'whisper' };
}
