import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { TitleCard } from './components/TitleCard';
import { SceneTransition } from './SceneTransition';
import { timeline } from './Timeline';
import { colors } from './theme';
import { ConfusionScramble, DEFAULT_SCRAMBLE_TERMS } from './aiMlDl/ConfusionScramble';
import { RuleDial, DEFAULT_RULEDIAL } from './aiMlDl/RuleDial';
import { SortingGate, DEFAULT_SORTINGGATE } from './aiMlDl/SortingGate';
import { LensStack, DEFAULT_LENSSTACK } from './aiMlDl/LensStack';
import { NestingDolls, DEFAULT_NESTINGDOLLS } from './aiMlDl/NestingDolls';
import { TwoBoxes, DEFAULT_TWOBOXES } from './aiMlDl/TwoBoxes';

/**
 * "AI vs. Machine Learning vs. Deep Learning: What's Actually Different?"
 * — AI Fundamentals video 2 (videoId `aiMlDl`). This is the v2 full
 * rework (2026-08-29): new locked script, Brian narration, and six
 * all-new scene-local metaphors. The v1 build (ConceptNest / RuleFlow /
 * SpamSplit / LayerStack / WhyItMattersPanels + its own composition) is
 * archived at src/_archive/aiMlDl-v1/.
 *
 * Seven scenes, one per narration beat, each wrapped in `SceneTransition`
 * (15-frame crossfades, same as every video since generators) with its
 * own Brian `<Audio>`. Scene offsets are the measured, manifest-derived
 * ones from `timeline.aiMlDl.scenes` (buildScenes over
 * public/audio/aiMlDl/narration-manifest.json):
 *   hook 0 · ai 366 · ml 1099 · dl 2365 · nesting 3326 · whyItMatters 4302
 *   · outro 4884 · total 4985.
 *
 * Every component's INTERNAL timing (appearAt / openAt / activateAt /
 * drawFrom / …) lives in its own exported DEFAULT_ constant, each derived
 * from and approved against the real Brian phrase table in
 * `out/aimldl-v2-phrases/TABLE.txt`. This file spreads those constants
 * UNCHANGED and only supplies each component's on-screen anchor —
 * geometry, which per ARCHITECTURE.md §3 belongs in the scene file, not
 * `Timeline.ts`. Nothing about the wiring re-derives or shifts a beat:
 * `SceneTransition` never moves a scene's `from`, so each component's
 * `useCurrentFrame()` still reads 0 at its own audio start.
 *
 * Captions: none here. The `.srt` is generated separately from the FINAL
 * rendered audio once the render is locked (same convention as AIOrigin
 * onward — see ARCHITECTURE.md §6).
 */

// On-screen anchors (geometry only) — the x/y each component was tuned
// against in its approved standalone preview.
const ANCHOR = {
  hook: { x: 960, y: 540 },
  ai: { x: 960, y: 560 },
  ml: { x: 360, y: 520 },
  dl: { x: 960, y: 520 },
  nesting: { x: 960, y: 880 },
  whyItMatters: { x: 960, y: 560 },
} as const;

// ConfusionScramble's chaos→settle window — keyed to the `hook` phrase
// table (three terms spoken f0 / f29 / f71; "People use these words like
// they mean the same thing." f111; "They don't." f187). Approved
// standalone at 75 → 155; carried over unchanged.
const HOOK_RESOLVE = { from: 75, to: 155 } as const;

export const AIvsMLvsDL: React.FC = () => {
  const { scenes } = timeline.aiMlDl;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* hook — ConfusionScramble */}
      <SceneTransition from={scenes.hook.from} durationInFrames={scenes.hook.durationInFrames} hasPrev={false} hasNext>
        <Audio src={staticFile(scenes.hook.audioSrc)} />
        <ConfusionScramble
          x={ANCHOR.hook.x}
          y={ANCHOR.hook.y}
          resolveFrom={HOOK_RESOLVE.from}
          resolveTo={HOOK_RESOLVE.to}
          terms={DEFAULT_SCRAMBLE_TERMS}
        />
      </SceneTransition>

      {/* ai — RuleDial */}
      <SceneTransition from={scenes.ai.from} durationInFrames={scenes.ai.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.ai.audioSrc)} />
        <RuleDial x={ANCHOR.ai.x} y={ANCHOR.ai.y} {...DEFAULT_RULEDIAL} />
      </SceneTransition>

      {/* ml — SortingGate */}
      <SceneTransition from={scenes.ml.from} durationInFrames={scenes.ml.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.ml.audioSrc)} />
        <SortingGate x={ANCHOR.ml.x} y={ANCHOR.ml.y} {...DEFAULT_SORTINGGATE} />
      </SceneTransition>

      {/* dl — LensStack */}
      <SceneTransition from={scenes.dl.from} durationInFrames={scenes.dl.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.dl.audioSrc)} />
        <LensStack x={ANCHOR.dl.x} y={ANCHOR.dl.y} {...DEFAULT_LENSSTACK} />
      </SceneTransition>

      {/* nesting — NestingDolls */}
      <SceneTransition from={scenes.nesting.from} durationInFrames={scenes.nesting.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.nesting.audioSrc)} />
        <NestingDolls x={ANCHOR.nesting.x} y={ANCHOR.nesting.y} {...DEFAULT_NESTINGDOLLS} />
      </SceneTransition>

      {/* whyItMatters — TwoBoxes */}
      <SceneTransition from={scenes.whyItMatters.from} durationInFrames={scenes.whyItMatters.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.whyItMatters.audioSrc)} />
        <TwoBoxes x={ANCHOR.whyItMatters.x} y={ANCHOR.whyItMatters.y} {...DEFAULT_TWOBOXES} />
      </SceneTransition>

      {/* outro — brand card; the closing line is spoken, not on screen (see AIOrigin) */}
      <SceneTransition from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames} hasPrev hasNext={false}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard title="Sciensmith" subtitle="Learn it. Build it. Prove it." variant="dark" appearAt={0} />
      </SceneTransition>
    </AbsoluteFill>
  );
};
