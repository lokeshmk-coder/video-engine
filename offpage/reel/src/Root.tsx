import React from 'react';
import { Composition } from 'remotion';
import { Reel, fetchJson, planPath, type ReelProps } from './Reel';
import { REELS } from './reels';
import type { MusicPlan } from './timeline';
import { Explainer, type ExplainerProps } from './discover/Explainer';
import { EXPLAINERS } from './discover/data';
import { Documentary, type DocProps } from './files/Documentary';
import { DOCUMENTARIES } from './files/data';
import { WeeklyDoc, WEEKLY_DOCS, weeklyPub, type WeeklyDocProps } from './weekly/WeeklyDoc';

const FIRST = Object.keys(REELS)[0];

/** The length is not fixed: it comes from the music plan, which is fitted to the narration. */
const FIRST_X = Object.keys(EXPLAINERS)[0];

export const Root: React.FC = () => (
  <>
  <Composition
    id="Reel"
    component={Reel}
    width={1080}
    height={1920}
    fps={REELS[FIRST].fps}
    durationInFrames={1}
    defaultProps={{ reel: FIRST, voice: 'george', palette: null, preview: true } satisfies ReelProps}
    calculateMetadata={async ({ props }) => {
      const d = REELS[props.reel];
      if (!d) throw new Error(`unknown reel "${props.reel}"`);
      const plan = await fetchJson<MusicPlan>(planPath(props.reel, props.voice));
      return { fps: d.fps, durationInFrames: Math.round(plan.end * d.fps) };
    }}
  />
  {/* OFFPAGE DISCOVER explainers: the same rules, a scene per narration line */}
  <Composition
    id="Explainer"
    component={Explainer}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={1}
    defaultProps={{ reel: FIRST_X, voice: 'final', palette: null, preview: true } satisfies ExplainerProps}
    calculateMetadata={async ({ props }) => {
      const d = EXPLAINERS[props.reel];
      if (!d) throw new Error(`unknown explainer "${props.reel}"`);
      const plan = await fetchJson<MusicPlan>(planPath(props.reel, props.voice));
      return { fps: d.fps, durationInFrames: Math.round(plan.end * d.fps) };
    }}
  />
  {/* OFFPAGE FILES documentaries: 16:9, chapters, footage plates between two paper canvases */}
  <Composition
    id="Documentary"
    component={Documentary}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1}
    defaultProps={{ reel: Object.keys(DOCUMENTARIES)[0], voice: 'final', audio: null, preview: true } satisfies DocProps}
    calculateMetadata={async ({ props }) => {
      const d = DOCUMENTARIES[props.reel];
      if (!d) throw new Error(`unknown documentary "${props.reel}"`);
      const plan = await fetchJson<MusicPlan>(planPath(props.reel, props.voice));
      return { fps: d.fps, durationInFrames: Math.round(plan.end * d.fps) };
    }}
  />
  {/* OFFPAGE WEEKLY documentary treatment (review render 2 of WEEKLY 001): footage + paper overlays, 9:16 */}
  <Composition
    id="WeeklyDoc"
    component={WeeklyDoc}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={1}
    defaultProps={{ reel: Object.keys(WEEKLY_DOCS)[0], voice: 'final', preview: true } satisfies WeeklyDocProps}
    calculateMetadata={async ({ props }) => {
      const d = WEEKLY_DOCS[props.reel];
      if (!d) throw new Error(`unknown WEEKLY documentary "${props.reel}"`);
      const plan = await fetchJson<MusicPlan>(planPath(weeklyPub(props.reel), props.voice));
      return { fps: d.fps, durationInFrames: Math.round(plan.end * d.fps) };
    }}
  />
  {/* OFFPAGE WEEKLY 001 review render 3: the render-2 documentary cut + editorial chapter transitions (reels/weekly-001-ch.json) */}
  <Composition
    id="WeeklyDocR3"
    component={WeeklyDoc}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={1}
    defaultProps={{ reel: 'weekly-001-ch', voice: 'final', preview: true } satisfies WeeklyDocProps}
    calculateMetadata={async ({ props }) => {
      const d = WEEKLY_DOCS[props.reel];
      if (!d) throw new Error(`unknown WEEKLY documentary "${props.reel}"`);
      const plan = await fetchJson<MusicPlan>(planPath(weeklyPub(props.reel), props.voice));
      return { fps: d.fps, durationInFrames: Math.round(plan.end * d.fps) };
    }}
  />
  </>
);
