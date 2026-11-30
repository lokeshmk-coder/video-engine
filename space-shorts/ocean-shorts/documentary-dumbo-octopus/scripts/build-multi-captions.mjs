/*
 * NEW capability for this documentary: builds several caption cues
 * within ONE beat's continuous narration (30-85s segments), synced to
 * sentence boundaries — the Shorts pipeline's render-card.mjs only ever
 * rendered one static card per beat, which doesn't fit a segment this
 * long.
 *
 * For every beat with `multiCaption.sentences` in config/timeline.mjs:
 *   1. Align sentence boundaries against the beat's measured audio via
 *      lib/align-captions.mjs (whisper.cpp forced alignment, with a
 *      proportional-timing safety net — see that file's header for
 *      which one actually ran, per beat, printed below).
 *   2. Render one line-caption PNG per cue (reusing line-caption.html,
 *      the same template/styling as every Shorts video's captions) —
 *      named line-caption-<beatId>-<n>.png.
 *   3. Write config/timeline.captions.json: { [beatId]: [{text,start,end,card}] }
 *      — assemble.mjs reads this to build a multi-cue overlay chain,
 *      each cue gated by enable='between(t,start,end)'.
 *
 * Requires tts.mjs to have already run (needs audio/<id>.wav +
 * timeline.timing.json's measured durations — never estimates duration
 * itself).
 *
 *   node scripts/build-multi-captions.mjs
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import {
  AUDIO_DIR, TIMING_FILE, CARDS_DIR, CARDS_OUT_DIR, ROOT,
  ensureDir, loadTimeline,
} from './lib/common.mjs';
import { alignSentences, whisperAvailable } from './lib/align-captions.mjs';

const CAPTIONS_FILE = join(ROOT, 'config', 'timeline.captions.json');

if (!fs.existsSync(TIMING_FILE)) {
  console.error(`No ${TIMING_FILE} — run scripts/tts.mjs first (need measured durations, never guessed).`);
  process.exit(1);
}
const timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8'));
const { BEATS } = await loadTimeline();

console.log(`whisper.cpp available: ${whisperAvailable()}\n`);

ensureDir(CARDS_OUT_DIR);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const template = join(CARDS_DIR, 'line-caption.html');

const allCaptions = fs.existsSync(CAPTIONS_FILE) ? JSON.parse(fs.readFileSync(CAPTIONS_FILE, 'utf8')) : {};

try {
  for (const beat of BEATS) {
    const sentences = beat.multiCaption?.sentences;
    if (!sentences?.length) continue;

    const wavPath = join(AUDIO_DIR, `${beat.id}.wav`);
    if (!fs.existsSync(wavPath)) {
      console.error(`[${beat.id}] no audio/${beat.id}.wav — run tts.mjs first. Skipping.`);
      continue;
    }
    const t = timing.beats[beat.id];
    if (!t) {
      console.error(`[${beat.id}] no measured timing in timeline.timing.json — run tts.mjs first. Skipping.`);
      continue;
    }

    const { cues, method } = alignSentences({ wavPath, sentences, totalDuration: t.duration });
    console.log(`[${beat.id}] ${cues.length} cues, method=${method}${method !== 'whisper' ? '  ⚠ not pure forced-alignment for every cue — see per-cue timing' : ''}`);

    const cueRecords = [];
    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i];
      const cardName = `line-caption-${beat.id}-${i}.png`;
      await page.goto(`file:///${template.replace(/\\/g, '/')}`);
      await page.waitForTimeout(100);
      await page.evaluate((text) => {
        document.getElementById('caption-text').textContent = text;
      }, cue.text);
      await page.screenshot({ path: join(CARDS_OUT_DIR, cardName), omitBackground: true });
      cueRecords.push({ text: cue.text, start: cue.start, end: cue.end, card: cardName });
      console.log(`  [${i}] ${cue.start.toFixed(2)}-${cue.end.toFixed(2)}s: "${cue.text}"`);
    }
    allCaptions[beat.id] = cueRecords;
  }
} finally {
  await browser.close();
}

fs.writeFileSync(CAPTIONS_FILE, JSON.stringify(allCaptions, null, 2));
console.log(`\n✓ -> ${CAPTIONS_FILE}`);
