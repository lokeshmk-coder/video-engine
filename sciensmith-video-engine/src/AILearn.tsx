import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { Label } from './components/Label';
import { TitleCard } from './components/TitleCard';
import { SceneTransition } from './SceneTransition';
import { timeline } from './Timeline';
import { colors } from './theme';
import { BikePhoto, DEFAULT_BIKEPHOTO } from './aiLearn/BikePhoto';
import { ExampleGrid, DEFAULT_EXAMPLEGRID, type GridTile } from './aiLearn/ExampleGrid';
import { GuessCard, DEFAULT_GUESSCARD } from './aiLearn/GuessCard';
import { AdjustLoop, DEFAULT_ADJUSTLOOP } from './aiLearn/AdjustLoop';
import { FeedbackRing, DEFAULT_FEEDBACKRING } from './aiLearn/FeedbackRing';
import { GoodBadPanel, DEFAULT_GOODBADPANEL } from './aiLearn/GoodBadPanel';
import type { PhotoSpec } from './aiLearn/photoFrame';

/**
 * "How Does a Machine Actually 'Learn'?" — AI Fundamentals video 3
 * (videoId `aiLearn`), after aiOrigin (1) and aiMlDl (2). Named `AILearn`
 * to match the videoId, same as AIOrigin / AIvsMLvsDL.
 *
 * Eight scenes, one per narration beat (7 locked content beats + a
 * standard `outro`), each wrapped in `SceneTransition` (15f crossfades,
 * the convention since generators) with its own Josh `<Audio>`. Scene
 * offsets are the measured, manifest-derived ones from
 * `timeline.aiLearn.scenes`:
 *   intro 0 · humanAnalogy 183 · dataAsExamples 472 · guessAndCheck 823
 *   · adjustLoop 1020 · feedbackIsTheEngine 1301 · whyItMatters 1745
 *   · outro 2365 · total 2464   (82.13s @ 30fps)
 *
 * Every scene-local component's INTERNAL timing lives in its exported
 * DEFAULT_ constant, each value keyed to a real spoken-word frame from
 * `out/ailearn-phrases/WORDS.txt`. This file spreads those constants
 * UNCHANGED and supplies only geometry anchors + the photo specs.
 *
 * PHOTOS: humanAnalogy / dataAsExamples / guessAndCheck / whyItMatters
 * use real, licensed photos (brief: this audience connects with real
 * images over iconography). Until each file is sourced + license-verified
 * (→ CREDITS.md), its `src` here is '' and `photoFrame.Photo` renders a
 * labelled placeholder so every other beat stays renderable/verifiable.
 * The check/✗ overlays, loop, ring, counters, and tease graph are all
 * built graphics and need no photo.
 *
 * Captions: none burned in — an uploaded `.srt` is produced from the
 * final render separately (ARCHITECTURE.md §6), same as every video since
 * aiOrigin.
 */

const SUBJECT_TAG_POS = { x: 960, y: 250 } as const;

const ANCHOR = {
  dataGrid: { x: 960, y: 600 },
  adjustLoop: { x: 960, y: 468 },
  feedbackRing: { x: 960, y: 478 },
} as const;

// --- photo specs ---
// All real photos are from Pexels (Pexels License — free use, no
// attribution required; courtesy credits in CREDITS.md). Each file's
// license was checked against pexels.com/license before use. `pos` tunes
// the object-position of the cover crop where a center crop would miss
// the subject.
const CAT: PhotoSpec[] = [
  { src: 'images/aiLearn/cat-1.jpg', pos: 'center 30%', label: 'CAT 1' }, // grey/brown tabby, front-facing — also the guessAndCheck + good-panel photo
  { src: 'images/aiLearn/cat-2.jpg', pos: 'center 25%', label: 'CAT 2' }, // tuxedo kitten
  { src: 'images/aiLearn/cat-3.jpg', pos: 'center 35%', label: 'CAT 3' }, // grey fluffy kitten, blue eyes
  { src: 'images/aiLearn/cat-4.jpg', pos: 'center 30%', label: 'CAT 4' }, // brown mackerel tabby
  { src: 'images/aiLearn/cat-5.jpg', label: 'CAT 5' }, // white & grey cat
];
const NOT_CAT: PhotoSpec[] = [
  { src: 'images/aiLearn/notcat-dog.jpg', pos: 'center 30%', label: 'DOG' }, // Dalmatian puppy, studio
  { src: 'images/aiLearn/notcat-plant.jpg', pos: 'center 65%', label: 'PLANT' }, // potted rubber plant
  { src: 'images/aiLearn/notcat-car.jpg', label: 'CAR' }, // white SUV, side view
];
// near-identical orange tabbies — the biased / unfair training set
const TABBY: PhotoSpec[] = [
  { src: 'images/aiLearn/tabby-1.jpg', pos: 'center 25%', label: 'ORANGE CAT 1' },
  { src: 'images/aiLearn/tabby-2.jpg', label: 'ORANGE CAT 2' },
  { src: 'images/aiLearn/tabby-3.jpg', pos: 'center 25%', label: 'ORANGE CAT 3' },
  { src: 'images/aiLearn/tabby-4.jpg', label: 'ORANGE CAT 4' },
];
const BIKE: PhotoSpec = { src: 'images/aiLearn/bike-learning.jpg', pos: 'center 42%', label: 'CHILD LEARNING TO RIDE A BIKE' };

const GRID_TILES: GridTile[] = [
  { spec: CAT[0], kind: 'cat' },
  { spec: NOT_CAT[0], kind: 'notcat' },
  { spec: CAT[1], kind: 'cat' },
  { spec: NOT_CAT[1], kind: 'notcat' },
  { spec: CAT[2], kind: 'cat' },
  { spec: CAT[3], kind: 'cat' },
  { spec: NOT_CAT[2], kind: 'notcat' },
  { spec: CAT[4], kind: 'cat' },
];

export const AILearn: React.FC = () => {
  const { scenes } = timeline.aiLearn;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* 1 · intro */}
      <SceneTransition from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames} hasPrev={false} hasNext>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard title="How Does a Machine Actually “Learn”?" appearAt={0} />
        <Label text="AI Fundamentals" x={SUBJECT_TAG_POS.x} y={SUBJECT_TAG_POS.y} variant="ai" appearAt={10} />
      </SceneTransition>

      {/* 2 · humanAnalogy — real photo, kid on a bike */}
      <SceneTransition
        from={scenes.humanAnalogy.from}
        durationInFrames={scenes.humanAnalogy.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.humanAnalogy.audioSrc)} />
        <BikePhoto spec={BIKE} {...DEFAULT_BIKEPHOTO} />
      </SceneTransition>

      {/* 3 · dataAsExamples — labelled photo grid */}
      <SceneTransition
        from={scenes.dataAsExamples.from}
        durationInFrames={scenes.dataAsExamples.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.dataAsExamples.audioSrc)} />
        <ExampleGrid x={ANCHOR.dataGrid.x} y={ANCHOR.dataGrid.y} tiles={GRID_TILES} {...DEFAULT_EXAMPLEGRID} />
      </SceneTransition>

      {/* 4 · guessAndCheck — one photo, a guess, a graded ✗ */}
      <SceneTransition
        from={scenes.guessAndCheck.from}
        durationInFrames={scenes.guessAndCheck.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.guessAndCheck.audioSrc)} />
        <GuessCard spec={CAT[0]} {...DEFAULT_GUESSCARD} />
      </SceneTransition>

      {/* 5 · adjustLoop — guess/check/tweak cycle + climbing tallies */}
      <SceneTransition
        from={scenes.adjustLoop.from}
        durationInFrames={scenes.adjustLoop.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.adjustLoop.audioSrc)} />
        <AdjustLoop x={ANCHOR.adjustLoop.x} y={ANCHOR.adjustLoop.y} {...DEFAULT_ADJUSTLOOP} />
      </SceneTransition>

      {/* 6 · feedbackIsTheEngine — the loop as one spinning ring */}
      <SceneTransition
        from={scenes.feedbackIsTheEngine.from}
        durationInFrames={scenes.feedbackIsTheEngine.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.feedbackIsTheEngine.audioSrc)} />
        <FeedbackRing x={ANCHOR.feedbackRing.x} y={ANCHOR.feedbackRing.y} {...DEFAULT_FEEDBACKRING} />
      </SceneTransition>

      {/* 7 · whyItMatters — good vs. bad examples + the video-4 tease */}
      <SceneTransition
        from={scenes.whyItMatters.from}
        durationInFrames={scenes.whyItMatters.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.whyItMatters.audioSrc)} />
        <GoodBadPanel
          goodTiles={[CAT[0], CAT[1], CAT[2], CAT[3]]}
          badTiles={TABBY}
          {...DEFAULT_GOODBADPANEL}
        />
      </SceneTransition>

      {/* 8 · outro — brand card; closing line is spoken, not on screen */}
      <SceneTransition
        from={scenes.outro.from}
        durationInFrames={scenes.outro.durationInFrames}
        hasPrev
        hasNext={false}
      >
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard title="Sciensmith" subtitle="Learn it. Build it. Prove it." variant="dark" appearAt={0} />
      </SceneTransition>
    </AbsoluteFill>
  );
};
