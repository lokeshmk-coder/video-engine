/**
 * OFFPAGE WEEKLY documentary treatment ("WeeklyDoc", 1080x1920, 30 fps): review render 2 of WEEKLY 001.
 * Back canvas (ivory paper) -> media layer (footage and photos: full frame, or torn paper tiles with push-ins and
 * pans) -> front canvas (w2.ts: captions, credits, charts, chrome, subtitles). Picture only; the render script muxes
 * the approved final mix afterwards. The narration timing and plan are read from public/<narrationOf>/.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { K, loadAssets, type Assets } from '../paper';
import { fetchJson, narrationPath, planPath } from '../Reel';
import { buildSubtitles, type MusicPlan, type NarrationTiming, type Subtitle } from '../timeline';
import { clamp } from '../draw';
import { resolveExplainer, SUBTITLE_STYLE, type XTimeline } from '../discover/scenes';
import { checkDocLayout, drawBack, drawFront, motionCss, resolveShots, tileIn, tornPoly, FULLBOX, TILE, W, H, type Shot } from './w2';
import wdoc from '../../reels/weekly-001-doc.json';
import wch from '../../reels/weekly-001-ch.json';   // review render 3: the same cut + chapter transitions

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const WEEKLY_DOCS: Record<string, any> = { [wdoc.id]: wdoc, [wch.id]: wch };
export type WeeklyDocProps = { reel: string; voice: string; preview: boolean; cover?: boolean };
export const weeklyPub = (id: string) => WEEKLY_DOCS[id].narrationOf as string;

const ShotView: React.FC<{ pub: string; s: Shot; fps: number }> = ({ pub, s, fps }) => {
  const f = useCurrentFrame(), t = s.show + f / fps, k = clamp((t - s.t) / Math.max(0.5, s.until - s.t));
  const tile = s.box === 'tile', B = tile ? TILE : FULLBOX;
  const u = tile ? tileIn(t, s) : 1, out = s.fadeOut != null ? 1 - clamp((t - s.fadeOut) / 0.35) : 1;
  if (u <= 0 || out <= 0) return null;
  const media: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: B.w, height: B.h, objectFit: 'cover', transform: motionCss(s.motion, k), transformOrigin: '50% 45%' };
  const inner = s.kind === 'video'
    ? <OffthreadVideo src={staticFile(`${pub}/footage/${s.key}.mp4`)} startFrom={Math.round(s.clipAt * fps)} muted style={media} />
    : <Img src={staticFile(`${pub}/stills/${s.key}.png`)} style={media} />;
  if (!tile) return <AbsoluteFill style={{ opacity: out }}><div style={{ position: 'absolute', left: B.x, top: B.y, width: B.w, height: B.h, overflow: 'hidden' }}>{inner}</div></AbsoluteFill>;
  const poly = tornPoly(B.w, B.h, s.seed).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(','), [lx, ly] = K.lightDir;
  const rot = ((s.seed % 5) - 2) * 0.0025, sc = 0.94 + 0.06 * u, drift = (1 - k) * 8;
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, u * 2.2), filter: `drop-shadow(${(lx * 14).toFixed(1)}px ${(ly * 14).toFixed(1)}px 18px rgba(23,23,23,0.45))` }}>
      <div style={{ position: 'absolute', left: B.x, top: B.y + (1 - u) * 24 + drift, width: B.w, height: B.h, overflow: 'hidden', clipPath: `polygon(${poly})`, transform: `rotate(${rot}rad) scale(${sc})`, transformOrigin: '50% 50%' }}>{inner}</div>
    </AbsoluteFill>
  );
};

export const WeeklyDoc: React.FC<WeeklyDocProps> = ({ reel: id, voice, preview, cover = false }) => {
  const d = WEEKLY_DOCS[id];
  if (!d) throw new Error(`unknown WEEKLY documentary "${id}"`);
  const pub = weeklyPub(id), frame = useCurrentFrame(), { fps } = useVideoConfig();
  const back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender(`OFFPAGE WEEKLY doc: ${id} / ${voice}`));
  const [state, setState] = useState<{ A: Assets; T: XTimeline; subs: Subtitle[]; shots: Shot[] } | null>(null);

  useEffect(() => {
    (async () => {
      const [A, nt, plan] = await Promise.all([loadAssets(d), fetchJson<NarrationTiming>(narrationPath(pub, voice)), fetchJson<MusicPlan>(planPath(pub, voice))]);
      const T = resolveExplainer(d, nt, plan), shots = resolveShots(d, T);
      const problems = checkDocLayout(d, T, A, shots);
      if (problems.length) throw new Error(`layout breaks the safe zone, size or overlap rules (${problems.length}):\n${problems.slice(0, 40).join('\n')}`);
      const ctx = front.current!.getContext('2d')!;
      ctx.save(); ctx.font = SUBTITLE_STYLE.font;
      const subs = buildSubtitles(nt, d.subtitles, (s) => ctx.measureText(s).width <= SUBTITLE_STYLE.maxW);
      const tooWide = subs.filter((s) => ctx.measureText(s.text).width > SUBTITLE_STYLE.maxW);
      ctx.restore();
      if (tooWide.length) throw new Error(`subtitles wider than the safe column: ${tooWide.map((s) => s.text).join(' | ')}`);
      setState({ A, T, subs, shots });
      continueRender(handle);
    })().catch((e) => cancelRender(e));
  }, [d, pub, voice, handle]);

  useLayoutEffect(() => {
    if (!state || !back.current || !front.current) return;
    const t = frame / fps;
    drawBack(back.current.getContext('2d')!, t, state.T);
    drawFront(front.current.getContext('2d')!, t, d, state.T, state.A, state.shots, state.subs, { preview, cover });
  }, [state, frame, fps, d, preview, cover]);

  const shots = useMemo(() => state?.shots ?? [], [state]);
  return (
    <AbsoluteFill style={{ backgroundColor: '#171717' }}>
      <canvas ref={back} width={W} height={H} style={{ position: 'absolute', width: W, height: H }} />
      {shots.map((s, i) => (
        <Sequence key={`${s.scene}-${i}`} from={Math.round(s.show * fps)} durationInFrames={Math.max(1, Math.round((s.hide - s.show) * fps))} layout="none">
          <ShotView pub={pub} s={s} fps={fps} />
        </Sequence>
      ))}
      <canvas ref={front} width={W} height={H} style={{ position: 'absolute', width: W, height: H }} />
    </AbsoluteFill>
  );
};
