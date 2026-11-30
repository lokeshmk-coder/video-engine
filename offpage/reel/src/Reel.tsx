import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadAssets, type Assets } from './paper';
import { drawFrame, layout, W, H, type Layout } from './draw';
import { reelOf } from './reels';
import { buildSubtitles, resolveTimeline, type MusicPlan, type NarrationTiming, type Subtitle, type Timeline } from './timeline';

export type ReelProps = {
  reel: string;
  /** narrator: an audition key (alistair | george | max) or "final" for the frozen, approved narration */
  voice: string;
  /** music candidate (clock | strings | pulse); null renders the picture only (previews mux their own audio) */
  palette: string | null;
  preview: boolean;
  /** a still for the Reel cover: no subtitles */
  cover?: boolean;
};

/** public/ paths written by scripts/prepare-assets.mjs */
export const narrationPath = (reel: string, voice: string) => `${reel}/narration/${voice}/timing.json`;
export const planPath = (reel: string, voice: string) => `${reel}/plans/${voice}.json`;
export const mixPath = (reel: string, voice: string, palette: string) => `${reel}/audio/${voice}/${palette}/mix.wav`;
export const fetchJson = async <T,>(p: string): Promise<T> => {
  const r = await fetch(staticFile(p));
  if (!r.ok) throw new Error(`${p}: ${r.status} (run npm run assets)`);
  return r.json() as Promise<T>;
};

export const Reel: React.FC<ReelProps> = ({ reel: id, voice, palette, preview, cover = false }) => {
  const reel = reelOf(id);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender(`OFFPAGE reel: ${id} / ${voice}`));
  const [state, setState] = useState<{ A: Assets; L: Layout; T: Timeline; subs: Subtitle[] } | null>(null);

  useEffect(() => {
    (async () => {
      const [A, nt, plan] = await Promise.all([loadAssets(reel), fetchJson<NarrationTiming>(narrationPath(id, voice)), fetchJson<MusicPlan>(planPath(id, voice))]);
      const ctx = canvas.current!.getContext('2d')!;
      const L = layout(ctx, reel);
      if (L.problems.length) throw new Error(`layout breaks the safe zone or size rules:\n${L.problems.join('\n')}`);
      const T = resolveTimeline(reel, nt, plan);
      ctx.save(); ctx.font = L.subs.font;
      const subs = buildSubtitles(nt, reel.subtitles, (s) => ctx.measureText(s).width <= L.subs.maxW);
      ctx.restore();
      const tooWide = subs.filter((s) => { ctx.save(); ctx.font = L.subs.font; const w = ctx.measureText(s.text).width; ctx.restore(); return w > L.subs.maxW; });
      if (tooWide.length) throw new Error(`subtitles wider than the safe column: ${tooWide.map((s) => s.text).join(' | ')}`);
      setState({ A, L, T, subs });
      continueRender(handle);
    })().catch((e) => cancelRender(e));
  }, [reel, id, voice, handle]);

  useLayoutEffect(() => {
    if (!state || !canvas.current) return;
    drawFrame(canvas.current.getContext('2d')!, frame / fps, reel, state.L, state.A, state.T, state.subs, { preview, cover });
  }, [state, frame, fps, reel, preview, cover]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#171717' }}>
      <canvas ref={canvas} width={W} height={H} style={{ width: W, height: H }} />
      {palette ? <Audio src={staticFile(mixPath(id, voice, palette))} /> : null}
    </AbsoluteFill>
  );
};
