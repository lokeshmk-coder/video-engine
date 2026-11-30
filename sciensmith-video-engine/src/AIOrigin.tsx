import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Label } from './components/Label';
import { TitleCard } from './components/TitleCard';
import { Timeline as TimelineGraph } from './components/Timeline';
import { SceneTransition } from './SceneTransition';
import { timeline, type AiOriginSceneId } from './Timeline';
import { colors, easing } from './theme';

/**
 * "What Is AI, and Where Did It Actually Start?" — first video in the
 * "AI Fundamentals" subject line (videoId `aiOrigin`), a new subject
 * distinct from electricity/magnets/motor/generators. Named `AIOrigin`
 * (matching the videoId) rather than "How X Works" — that naming
 * convention fits the physics videos' titles, not this one's question
 * framing.
 *
 * `TimelineGraph` here is `components/Timeline.tsx` renamed on import —
 * this file already has its own unrelated `timeline` (the scene-timing
 * module from `./Timeline`), so both are imported under names that don't
 * collide or read ambiguously.
 *
 * Component vocabulary used: TitleCard, Label (including the new "ai"
 * variant), the Timeline component, and Remotion's own `Img` for five
 * verified, license-checked archive photos/diagrams (see CREDITS.md for
 * the two that require on-screen or description attribution) — one each
 * in turingQuestion, dartmouth, firstPrograms, breakthrough, and
 * transformerBridge, alongside the existing Timeline/Label content, not
 * replacing it. reboot and winterScene still have no image — no verified
 * image was sourced for them, same "don't invent visuals" discipline as
 * turingQuestion/reboot's own text-forward choice below.
 *
 * turingQuestion ("person vs. machine behind a wall") and reboot (a
 * neural-network diagram) were both flagged as "new visual, not built
 * yet" when this video's narration was written; this build keeps them
 * text/label-forward (turingQuestion now also has Turing's own portrait)
 * rather than inventing new illustrations for them — a scope choice, not
 * an oversight, consistent with this engine's "don't over-invest in new
 * visuals" precedent (see generators' realWorld scene).
 *
 * Includes scene crossfades (SceneTransition) from the start, but NOT
 * burned-in captions — that was tried here (and in generators before
 * it), but reverted for this video and every one going forward.
 * generators keeps its burned-in captions; every other video, past and
 * future, uses an uploaded .srt instead. See ARCHITECTURE.md's
 * per-video conventions section for why.
 */

// -----------------------------------------------------------------------
// Geometry
// -----------------------------------------------------------------------
const TIMELINE_X1 = 150;
const TIMELINE_X2 = 1770;
// Baseline sits well clear of the caption band (theme.ts's captionStyle:
// bottomMargin 90 + up to ~3 lines of text can reach as high as y≈795) —
// 560 keeps even the deepest dip point (offset +90 → y=650) and its
// below-point label (+46 more → y≈696) comfortably above that, and the
// highest rise point (offset -140 → y=420) clear of the topic label pill
// above it (centered at y=300).
const TIMELINE_Y = 560;

// y moved up from 300 to 260 to keep clear of the Timeline graph's
// now-two-line (year + event) markers, which need more vertical room
// than the old single-line year-only labels did.
const TOPIC_LABEL_POS = { x: 960, y: 260 };
const SUBJECT_TAG_POS = { x: 960, y: 250 };

// One short topic label per middle scene — names that scene's beat,
// paired with the persistent Timeline graph growing beneath it. All use
// the new "ai" accent (see theme.ts), tying every AI-content annotation
// in this video to one consistent subject-level color, distinct from the
// teal/orange/green rotation electricity/magnets/motor/generators use.
const TOPIC_LABELS: Record<Exclude<AiOriginSceneId, 'intro' | 'outro'>, string> = {
  turingQuestion: 'The Turing Test',
  dartmouth: 'AI Gets Its Name',
  firstPrograms: 'The Logic Theorist',
  winterScene: 'AI Winter',
  reboot: 'Neural Networks',
  breakthrough: 'Deep Learning Breakthrough',
  transformerBridge: 'The Transformer',
};

// Bottom-right corner — clear of the topic label (top-center) and the
// Timeline graph (spans nearly the full width at mid-height), and free
// to use now that this video no longer has a caption band there.
const ARCHIVE_PHOTO_POS = { x: 1650, y: 900 };
const ARCHIVE_PHOTO_SIZE = 280;

// Five verified, license-checked images — see CREDITS.md for the two
// (hinton, transformer-diagram) that require attribution. Only the
// scenes listed here get a photo; the other two middle scenes
// (winterScene, reboot) don't have a verified image sourced for them.
//
// `objectPosition` defaults to 'center' (the frame's own default below)
// and only needs overriding when a source photo's aspect ratio is
// extreme enough that a center crop misses the actual subject — hinton
// is 1610x3256 (a full-body portrait, ~1:2), so a center-cropped 280x280
// square lands on the torso, not the face. 'top' keeps the crop anchored
// to the top of the source image instead. The other four are all close
// enough to square/landscape that a center crop already keeps the
// subject in frame — verified by rendering each, not assumed from their
// aspect ratios alone.
const SCENE_IMAGES: Partial<Record<Exclude<AiOriginSceneId, 'intro' | 'outro'>, { src: string; objectPosition?: string }>> = {
  turingQuestion: { src: 'images/turing-1951.jpg' },
  dartmouth: { src: 'images/dartmouth-hall.jpg' },
  firstPrograms: { src: 'images/simon-newell.jpg' },
  breakthrough: { src: 'images/hinton.jpg', objectPosition: 'top' },
  transformerBridge: { src: 'images/transformer-diagram.png' },
};

/**
 * One consistent frame for every archive photo/diagram — same size,
 * border, corner radius, and entrance animation (scale + fade, the same
 * pattern Battery/Bulb/Magnet all use) regardless of which scene or how
 * different the source images' own aspect ratios are (`objectFit: cover`
 * crops each to the same square frame rather than letterboxing). Crop
 * *position* within that frame is still per-image (see SCENE_IMAGES'
 * `objectPosition`) — "consistent framing" means the same size/border/
 * corner radius, not that every source photo's subject sits at the same
 * relative spot before cropping.
 */
const ArchivePhoto: React.FC<{ src: string; appearAt: number; objectPosition?: string }> = ({ src, appearAt, objectPosition = 'center' }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [appearAt, appearAt + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(...easing.standard),
  });
  const scale = interpolate(progress, [0, 1], [0.85, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        left: ARCHIVE_PHOTO_POS.x - ARCHIVE_PHOTO_SIZE / 2,
        top: ARCHIVE_PHOTO_POS.y - ARCHIVE_PHOTO_SIZE / 2,
        width: ARCHIVE_PHOTO_SIZE,
        height: ARCHIVE_PHOTO_SIZE,
        opacity: progress,
        transform: `scale(${scale})`,
        transformOrigin: 'center',
        borderRadius: 16,
        overflow: 'hidden',
        border: `5px solid ${colors.aiAccent}`,
        boxShadow: '0 8px 24px rgba(30, 41, 59, 0.18)',
      }}
    >
      <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition, display: 'block' }} />
    </div>
  );
};

export const AIOrigin: React.FC = () => {
  const {
    scenes,
    intro,
    turingQuestion,
    dartmouth,
    firstPrograms,
    winterScene,
    reboot,
    breakthrough,
    transformerBridge,
    outro,
    timelineGraph,
  } = timeline.aiOrigin;

  const topicTiming: Record<Exclude<AiOriginSceneId, 'intro' | 'outro'>, { appearAt: number }> = {
    turingQuestion: turingQuestion.topicLabel,
    dartmouth: dartmouth.topicLabel,
    firstPrograms: firstPrograms.topicLabel,
    winterScene: winterScene.topicLabel,
    reboot: reboot.topicLabel,
    breakthrough: breakthrough.topicLabel,
    transformerBridge: transformerBridge.topicLabel,
  };

  const middleSceneOrder: Exclude<AiOriginSceneId, 'intro' | 'outro'>[] = [
    'turingQuestion',
    'dartmouth',
    'firstPrograms',
    'winterScene',
    'reboot',
    'breakthrough',
    'transformerBridge',
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* Scene 1: intro */}
      <SceneTransition from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames} hasPrev={false} hasNext>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard title="What Is AI, and Where Did It Actually Start?" appearAt={intro.titleCard.appearAt} />
        <Label text="AI Fundamentals" x={SUBJECT_TAG_POS.x} y={SUBJECT_TAG_POS.y} variant="ai" appearAt={intro.subjectTag.appearAt} />
      </SceneTransition>

      {/*
        The Timeline graph — one persistent element spanning every middle
        scene, not re-drawn per scene. Rendered here, after intro and
        before every middle scene's own Sequence, so: (a) it's invisible
        during intro (each point's own `drawFrom`/`appearAt` in
        Timeline.ts starts no earlier than turingQuestion), and (b)
        outro's own opaque TitleCard background (rendered later in this
        tree) naturally paints over it once the video reaches outro. Each
        segment now draws in sync with its own point's scene — see
        components/Timeline.tsx's doc comment for why this replaced a
        single appearAt/drawDuration pair for the whole graph.
      */}
      <TimelineGraph x1={TIMELINE_X1} x2={TIMELINE_X2} y={TIMELINE_Y} points={timelineGraph.points} />

      {/* Scenes 2-8: one topic label each, against the persistent Timeline graph above; five of the seven also get an archive photo/diagram */}
      {middleSceneOrder.map((id) => (
        <SceneTransition key={id} from={scenes[id].from} durationInFrames={scenes[id].durationInFrames} hasPrev hasNext>
          <Audio src={staticFile(scenes[id].audioSrc)} />
          <Label text={TOPIC_LABELS[id]} x={TOPIC_LABEL_POS.x} y={TOPIC_LABEL_POS.y} variant="ai" appearAt={topicTiming[id].appearAt} />
          {SCENE_IMAGES[id] && (
            <ArchivePhoto
              src={staticFile(SCENE_IMAGES[id]!.src)}
              appearAt={topicTiming[id].appearAt}
              objectPosition={SCENE_IMAGES[id]!.objectPosition}
            />
          )}
        </SceneTransition>
      ))}

      {/* Scene 9: outro — brand card unchanged; the spoken closer line lives in the narration, not on screen (see HowGeneratorsWork.tsx's outro for why) */}
      <SceneTransition from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames} hasPrev hasNext={false}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard title="Sciensmith" subtitle="Learn it. Build it. Prove it." variant="dark" appearAt={outro.titleCard.appearAt} />
      </SceneTransition>
    </AbsoluteFill>
  );
};
