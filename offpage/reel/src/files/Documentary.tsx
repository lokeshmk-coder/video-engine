/**
 * OFFPAGE FILES documentary composition ("Documentary", 1920x1080, 30 fps). Length = the music
 * plan's end, which is fitted to the frozen narration. Picture only unless `audio` names a master
 * in public/ (the final pipeline renders the picture and muxes the audio master afterwards).
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { K, loadAssets, type Assets } from '../paper';
import { fetchJson, narrationPath, planPath } from '../Reel';
import { buildSubtitles, type MusicPlan, type NarrationTiming, type Subtitle } from '../timeline';
import { clamp, easeOut, prog, onTwos } from '../draw';
import { checkLayout, drawBack, drawFront, platesFor, resolveDoc, tileShape, SUBS, W, H, type DTimeline, type Map, type Plate, type ScriptInfo } from './scenes';
import { documentaryOf } from './data';

export type DocProps = { reel: string; voice: string; audio: string | null; preview: boolean; cover?: boolean; subs?: boolean };
export const footagePath = (id: string, slot: string) => `${id}/footage/${slot}.mp4`;

const PlateView: React.FC<{ id: string; p: Plate; fps: number }> = ({ id, p, fps }) => {
  const f = useCurrentFrame(), t = p.from + f / fps;
  const src = staticFile(footagePath(id, p.slot)), startFrom = Math.round(p.clipAt * fps);
  if (!p.box) {
    const k = clamp((t - p.from) / Math.max(1, p.until - p.from)), op = p.fadeIn ? clamp((t - p.from) / p.fadeIn) : 1;
    return (
      <AbsoluteFill style={{ opacity: op, overflow: 'hidden' }}>
        <OffthreadVideo src={src} startFrom={startFrom} playbackRate={p.rate} muted style={{ width: W, height: H, transform: `scale(${1.02 + 0.05 * k})`, transformOrigin: '50% 45%' }} />
      </AbsoluteFill>
    );
  }
  const [bx, by, bw, bh] = p.box, u = easeOut(prog(onTwos(t), p.appear, p.appear + 0.32));
  if (u <= 0) return null;
  const vw = Math.max(bw, (bh * 16) / 9) * 1.04, vh = (vw * 9) / 16, sh = tileShape(p);
  const poly = sh.pts.map(([x, y]: number[]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',');
  const [lx, ly] = K.lightDir, s = 0.92 + 0.08 * u, cx = bx + bw / 2, cy = by + bh / 2;
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, u * 2.2), transform: `translate(${cx}px, ${cy + (1 - u) * 20}px) rotate(${p.rot}rad) scale(${s}) translate(${-cx}px, ${-cy}px)`, filter: `drop-shadow(${(lx * 16).toFixed(1)}px ${(ly * 16).toFixed(1)}px 22px rgba(23,23,23,0.42))` }}>
      <AbsoluteFill style={{ clipPath: `polygon(${poly})` }}>
        <OffthreadVideo src={src} startFrom={startFrom} playbackRate={p.rate} muted style={{ position: 'absolute', left: bx + (bw - vw) / 2, top: by + (bh - vh) / 2, width: vw, height: vh }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Documentary: React.FC<DocProps> = ({ reel: id, voice, audio, preview, cover = false, subs: showSubs = true }) => {
  const d = documentaryOf(id);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender(`OFFPAGE documentary: ${id} / ${voice}`));
  const [state, setState] = useState<{ A: Assets; M: Map; T: DTimeline; subs: Subtitle[]; onAt: Record<string, number>; dur: Record<string, number> } | null>(null);

  useEffect(() => {
    (async () => {
      const [A, nt, plan, M, si, meta] = await Promise.all([loadAssets(d), fetchJson<NarrationTiming>(narrationPath(id, voice)), fetchJson<MusicPlan>(planPath(id, voice)), fetchJson<Map>('maps/land-110m.rings.json'), fetchJson<ScriptInfo>(`${id}/script.json`), fetchJson<{ onAt: Record<string, number>; dur?: Record<string, number> }>(`${id}/footage/meta.json`)]);
      const ctx = front.current!.getContext('2d')!;
      const problems = checkLayout(ctx, d);
      if (problems.length) throw new Error(`layout breaks the safe zone or size rules:\n${problems.join('\n')}`);
      const T = resolveDoc(d, nt, plan, si);
      ctx.save(); ctx.font = SUBS.font;
      const subs = buildSubtitles(nt, d.subtitles, (s) => ctx.measureText(s).width <= SUBS.maxW);
      ctx.restore();
      setState({ A, M, T, subs, onAt: meta.onAt, dur: meta.dur ?? {} });
      continueRender(handle);
    })().catch((e) => cancelRender(e));
  }, [d, id, voice, handle]);

  const plates = useMemo(() => (state ? platesFor(d, state.T, state.onAt, state.dur) : []), [state, d]);
  useLayoutEffect(() => {
    if (!state || !back.current || !front.current) return;
    const t = frame / fps;
    drawBack(back.current.getContext('2d')!, t, d, state.T, state.A, state.M);
    drawFront(front.current.getContext('2d')!, t, d, state.T, state.A, state.M, state.subs, { preview, cover, subs: showSubs });
  }, [state, frame, fps, d, preview, cover, showSubs]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#171717' }}>
      <canvas ref={back} width={W} height={H} style={{ position: 'absolute', width: W, height: H }} />
      {plates.map((p) => (
        <Sequence key={p.id} from={Math.round(p.from * fps)} durationInFrames={Math.max(1, Math.round((p.until - p.from) * fps))} layout="none">
          <PlateView id={id} p={p} fps={fps} />
        </Sequence>
      ))}
      <canvas ref={front} width={W} height={H} style={{ position: 'absolute', width: W, height: H }} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
