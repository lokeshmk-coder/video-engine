import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadAssets, type Assets } from '../paper';
import { fetchJson, mixPath, narrationPath, planPath } from '../Reel';
import { buildSubtitles, type MusicPlan, type NarrationTiming, type Subtitle } from '../timeline';
import { checkLayout, drawExplainer, resolveExplainer, SUBTITLE_STYLE, W, H, type Map, type XTimeline } from './scenes';
import { explainerOf } from './data';

export type ExplainerProps = { reel: string; voice: string; palette: string | null; preview: boolean; cover?: boolean };

export const Explainer: React.FC<ExplainerProps> = ({ reel: id, voice, palette, preview, cover = false }) => {
  const d = explainerOf(id);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender(`OFFPAGE explainer: ${id} / ${voice}`));
  const [state, setState] = useState<{ A: Assets; M: Map; T: XTimeline; subs: Subtitle[] } | null>(null);

  useEffect(() => {
    (async () => {
      const [A, nt, plan, M] = await Promise.all([loadAssets(d), fetchJson<NarrationTiming>(narrationPath(id, voice)), fetchJson<MusicPlan>(planPath(id, voice)), fetchJson<Map>('maps/land-110m.rings.json')]);
      const ctx = canvas.current!.getContext('2d')!;
      const problems = checkLayout(ctx, d);
      if (problems.length) throw new Error(`layout breaks the safe zone or size rules:\n${problems.join('\n')}`);
      const T = resolveExplainer(d, nt, plan);
      ctx.save(); ctx.font = SUBTITLE_STYLE.font;
      const subs = buildSubtitles(nt, d.subtitles, (s) => ctx.measureText(s).width <= SUBTITLE_STYLE.maxW);
      const tooWide = subs.filter((s) => ctx.measureText(s.text).width > SUBTITLE_STYLE.maxW);
      ctx.restore();
      if (tooWide.length) throw new Error(`subtitles wider than the safe column: ${tooWide.map((s) => s.text).join(' | ')}`);
      setState({ A, M, T, subs });
      continueRender(handle);
    })().catch((e) => cancelRender(e));
  }, [d, id, voice, handle]);

  useLayoutEffect(() => {
    if (!state || !canvas.current) return;
    drawExplainer(canvas.current.getContext('2d')!, frame / fps, d, state.T, state.A, state.M, state.subs, { preview, cover });
  }, [state, frame, fps, d, preview, cover]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#171717' }}>
      <canvas ref={canvas} width={W} height={H} style={{ width: W, height: H }} />
      {palette ? <Audio src={staticFile(mixPath(id, voice, palette))} /> : null}
    </AbsoluteFill>
  );
};
