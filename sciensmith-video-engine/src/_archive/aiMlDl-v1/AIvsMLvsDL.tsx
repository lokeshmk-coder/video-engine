import React from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ConceptNest, DEFAULT_CONCEPT_RINGS } from './components/ConceptNest';
import { LayerStack, DEFAULT_STACK_LAYERS } from './components/LayerStack';
import { Label } from './components/Label';
import { TitleCard } from './components/TitleCard';
import { RuleFlow, DEFAULT_RULEFLOW_BOXES } from './aiMlDl/RuleFlow';
import { SpamSplit, DEFAULT_SPAMSPLIT_CONTENT } from './aiMlDl/SpamSplit';
import { WhyItMattersPanels, DEFAULT_WHYITMATTERS_CONTENT } from './aiMlDl/WhyItMattersPanels';
import { SceneTransition } from './SceneTransition';
import { timeline } from './Timeline';
import { colors, easing, fonts, video } from './theme';

/**
 * "AI vs. Machine Learning vs. Deep Learning: What's Actually Different?"
 * — second video in the "AI Fundamentals" subject line (videoId
 * `aiMlDl`), following `aiOrigin`. Same manifest-driven scene structure
 * as every video: 7 scenes, frame counts from
 * public/audio/aiMlDl/narration-manifest.json (Daniel voice), timing in
 * `timeline.aiMlDl`.
 *
 * `ConceptNest` is the one persistent element — mounted once here,
 * OUTSIDE every per-scene <Sequence>, exactly like `TimelineGraph` in
 * AIOrigin.tsx. Its ring `drawFrom`s are absolute composition frames
 * (900 / 2100 / 3600). It's naturally invisible during `intro` (nothing
 * draws before frame 900), holds through `aiOuter` → `nesting`, and is
 * bounded by a `<Sequence>` that ends just after the `nesting`→
 * `whyItMatters` crossfade so it can't ghost through the later scenes
 * (which also paint opaque backgrounds over where it sat).
 *
 * The four scene-local visuals (`RuleFlow`, `SpamSplit`, `LayerStack`,
 * `WhyItMattersPanels`) each sit inside their scene's Sequence, so their
 * timing values are scene-LOCAL. `LayerStack`'s `cx` is pulled left of
 * where its isolated preview had it, so its back card clears the
 * full-size ConceptNest outer ring during `deepLearning` — see
 * timeline.aiMlDl.deepLearning.
 *
 * Scene crossfades via `SceneTransition`, same as AIOrigin. Captions are
 * an uploaded `.srt` (produced/uploaded outside this repo, same as every
 * video except Generators) — so, as in AIOrigin.tsx, there is no caption
 * code in this composition at all.
 */

/**
 * Lead-in header — the nesting narration's opening sentence, verbatim
 * (colon instead of full stop, since on screen it sets up L1/L2/L3). It
 * is NOT a summary of the three lines; it just gives the first spoken
 * sentence a visual so the left half isn't dead space before L1.
 */
const NESTING_HEADER = "So here's the actual relationship:";

/**
 * The outer-ring sentence, verbatim — the left-side visual for
 * "AI is the whole territory…" while ConceptNest's AI ring (right) is
 * what it points at. Violet, matching the outer ring's colour. It sits
 * in L1's slot and hands off: fades in with its sentence, holds through
 * the ring-description narration, then fades OUT just as L1 fades in —
 * so the settled state stays the clean header + L1 + L2 + L3 rather
 * than a cramped five-line stack. (Persist variant was tried; the
 * header/ring/L1 cluster read tight against the wider L1→L2→L3 spacing.)
 */
const NESTING_RING_LINE = 'AI is the whole territory — any machine acting intelligently, rules or not.';

const NESTING_LINES: { text: string; color: string; emphasis?: boolean }[] = [
  { text: 'Every deep learning system is machine learning.', color: colors.green },
  { text: 'Every machine learning system is AI.', color: colors.teal },
  { text: 'But that chess program was AI — never machine learning.', color: colors.inkSoft, emphasis: true },
];

/**
 * Left-half callout for the `nesting` payoff, beside the settled
 * ConceptNest. Builds as a growing list keyed to the narration:
 *   - `NESTING_HEADER`  — "So here's the actual relationship:" (setup,
 *     small / muted / non-italic), lands at scene start, holds.
 *   - `NESTING_RING_LINE` — "AI is the whole territory…" (violet, mid
 *     weight), lands with that sentence, holds.
 *   - `NESTING_LINES` (L1/L2/L3) — the coloured takeaway conclusions,
 *     each keyed to its own sentence.
 * All anchored at x=112 so the longest line clears ConceptNest's outer
 * ring, whose left edge sits at x≈920 (cx 1300 − r 380). Header y stays
 * at 362; the ring line shares L1's slot (y=432) and is gone before L1
 * fades in, so nothing collides and the settled stack is 4 lines.
 */
const NestingCallout: React.FC<{
  timing: { appearAt: number }[];
  headerTiming: { appearAt: number };
  ringLineTiming: { appearAt: number };
}> = ({ timing, headerTiming, ringLineTiming }) => {
  const frame = useCurrentFrame();
  const ys = [432, 512, 632];
  const fade = (at: number) =>
    interpolate(frame, [at, at + 16], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(...easing.standard),
    });
  const headerP = fade(headerTiming.appearAt);
  // Fade in with its own sentence; fade out over the 16f ENDING at L1's
  // appearAt, so the ring line is fully gone the instant L1 starts.
  const ringIn = fade(ringLineTiming.appearAt);
  const ringOut = interpolate(frame, [timing[0].appearAt - 16, timing[0].appearAt], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });
  const ringP = Math.min(ringIn, ringOut);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={video.width}
        height={video.height}
        viewBox={`0 0 ${video.width} ${video.height}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <text
          x={112}
          y={362 + (1 - headerP) * 12}
          opacity={headerP}
          fontFamily={fonts.body}
          fontSize={20}
          fontWeight={600}
          fill={colors.inkFaint}
        >
          {NESTING_HEADER}
        </text>
        <text
          x={112}
          y={ys[0]}
          opacity={ringP}
          fontFamily={fonts.body}
          fontSize={24}
          fontWeight={500}
          fill={colors.aiAccent}
        >
          {NESTING_RING_LINE}
        </text>
        {NESTING_LINES.map((line, i) => {
          const p = interpolate(frame, [timing[i].appearAt, timing[i].appearAt + 16], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(...easing.standard),
          });
          return (
            <text
              key={i}
              x={112}
              y={ys[i] + (1 - p) * 12}
              opacity={p}
              fontFamily={fonts.body}
              fontSize={26}
              fontWeight={line.emphasis ? 400 : 600}
              fontStyle={line.emphasis ? 'italic' : 'normal'}
              fill={line.color}
            >
              {line.text}
            </text>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const AIvsMLvsDL: React.FC = () => {
  const { scenes, intro, conceptNest, aiOuter, machineLearning, deepLearning, nesting, whyItMatters, outro } =
    timeline.aiMlDl;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* Scene 1: intro */}
      <SceneTransition from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames} hasPrev={false} hasNext>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard
          title="AI vs. Machine Learning vs. Deep Learning"
          subtitle="What's actually different?"
          appearAt={intro.titleCard.appearAt}
        />
        <Label text="AI Fundamentals" x={960} y={250} variant="ai" appearAt={intro.subjectTag.appearAt} />
      </SceneTransition>

      {/*
        Persistent ConceptNest — one instance, not wrapped in any scene's
        SceneTransition; ring drawFrom values are absolute composition
        frames. The `from={0}` Sequence doesn't shift its frame clock
        (useCurrentFrame still reads absolute here) — it only bounds the
        render window to end ~20f past the nesting→whyItMatters crossfade,
        so ConceptNest can't ghost through whyItMatters/outro (which also
        paint opaque backgrounds over where it sat).
      */}
      <Sequence from={0} durationInFrames={scenes.whyItMatters.from + 20} layout="none">
        <ConceptNest
          cx={conceptNest.cx}
          cy={conceptNest.cy}
          rings={DEFAULT_CONCEPT_RINGS.map((ring, i) => ({ ...ring, drawFrom: conceptNest.ringDrawFrom[i] }))}
        />
      </Sequence>

      {/* Scene 2: aiOuter — rule-based AI, no learning */}
      <SceneTransition from={scenes.aiOuter.from} durationInFrames={scenes.aiOuter.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.aiOuter.audioSrc)} />
        <RuleFlow
          x={aiOuter.ruleFlow.x}
          y={aiOuter.ruleFlow.y}
          boxes={DEFAULT_RULEFLOW_BOXES.map((box, i) => ({ ...box, activateAt: aiOuter.ruleFlow.activateAt[i] }))}
        />
      </SceneTransition>

      {/* Scene 3: machineLearning — rules by hand vs. rules learned from data */}
      <SceneTransition
        from={scenes.machineLearning.from}
        durationInFrames={scenes.machineLearning.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.machineLearning.audioSrc)} />
        <SpamSplit
          x={machineLearning.spamSplit.x}
          y={machineLearning.spamSplit.y}
          width={machineLearning.spamSplit.width}
          leftHeading={DEFAULT_SPAMSPLIT_CONTENT.leftHeading}
          rightHeading={DEFAULT_SPAMSPLIT_CONTENT.rightHeading}
          rules={DEFAULT_SPAMSPLIT_CONTENT.rules.map((rule, i) => ({
            ...rule,
            appearAt: machineLearning.spamSplit.ruleAppearAt[i],
            dodgeAt: machineLearning.spamSplit.ruleDodgeAt[i],
          }))}
          leftCaption={DEFAULT_SPAMSPLIT_CONTENT.leftCaption}
          emails={DEFAULT_SPAMSPLIT_CONTENT.emails.map((email, i) => ({
            ...email,
            appearAt: machineLearning.spamSplit.emailAppearAt[i],
          }))}
          modelLabel={DEFAULT_SPAMSPLIT_CONTENT.modelLabel}
          modelLearnAt={machineLearning.spamSplit.modelLearnAt}
          rightCaption={DEFAULT_SPAMSPLIT_CONTENT.rightCaption}
          scaffoldAppearAt={machineLearning.spamSplit.scaffoldAppearAt}
        />
      </SceneTransition>

      {/* Scene 4: deepLearning — stacked layers, edge → shape → eye */}
      <SceneTransition
        from={scenes.deepLearning.from}
        durationInFrames={scenes.deepLearning.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.deepLearning.audioSrc)} />
        <LayerStack
          cx={deepLearning.layerStack.cx}
          cy={deepLearning.layerStack.cy}
          layers={DEFAULT_STACK_LAYERS.map((layer, i) => ({ ...layer, drawFrom: deepLearning.layerStack.drawFrom[i] }))}
        />
      </SceneTransition>

      {/* Scene 5: nesting — settled ConceptNest payoff + left-half callout */}
      <SceneTransition from={scenes.nesting.from} durationInFrames={scenes.nesting.durationInFrames} hasPrev hasNext>
        <Audio src={staticFile(scenes.nesting.audioSrc)} />
        <NestingCallout
          timing={nesting.callout}
          headerTiming={nesting.calloutHeader}
          ringLineTiming={nesting.calloutRingLine}
        />
      </SceneTransition>

      {/* Scene 6: whyItMatters — full-frame; opaque bg covers the persistent ConceptNest */}
      <SceneTransition
        from={scenes.whyItMatters.from}
        durationInFrames={scenes.whyItMatters.durationInFrames}
        hasPrev
        hasNext
      >
        <Audio src={staticFile(scenes.whyItMatters.audioSrc)} />
        <AbsoluteFill style={{ backgroundColor: colors.paper }} />
        <WhyItMattersPanels
          x={whyItMatters.panels.x}
          y={whyItMatters.panels.y}
          width={whyItMatters.panels.width}
          height={whyItMatters.panels.height}
          gap={whyItMatters.panels.gap}
          topCaption={DEFAULT_WHYITMATTERS_CONTENT.topCaption}
          bottomCaption={DEFAULT_WHYITMATTERS_CONTENT.bottomCaption}
          topCaptionAt={whyItMatters.panels.topCaptionAt}
          bottomCaptionAt={whyItMatters.panels.bottomCaptionAt}
          panels={[
            { ...DEFAULT_WHYITMATTERS_CONTENT.panels[0], appearAt: whyItMatters.panels.appearAt[0] },
            { ...DEFAULT_WHYITMATTERS_CONTENT.panels[1], appearAt: whyItMatters.panels.appearAt[1] },
          ]}
        />
      </SceneTransition>

      {/* Scene 7: outro — brand card; the closer line is spoken, not shown */}
      <SceneTransition from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames} hasPrev hasNext={false}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard
          title="Sciensmith"
          subtitle="Learn it. Build it. Prove it."
          variant="dark"
          appearAt={outro.titleCard.appearAt}
        />
      </SceneTransition>
    </AbsoluteFill>
  );
};
