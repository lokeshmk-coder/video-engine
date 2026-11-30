/**
 * OFFPAGE WEEKLY 001 — review render 2, documentary treatment (composition "WeeklyDoc", reels/weekly-001-doc.json).
 *
 * Three layers: an ivory paper back canvas, a media layer (WeeklyDoc.tsx: footage and photos, full-frame or torn
 * paper tiles, push-ins and pans) and this transparent front canvas (captions, credits, charts, chrome, subtitles).
 *
 * Every figure, label, cue and source line comes unchanged from the verified render-1 data, and the charts are the
 * same w1 functions (bar, gauge, grid). Editorial rules kept in the drawing:
 * - every sourced photo carries its caption (place and date from the source page) and credit/licence;
 *   every generic clip is labelled FILE FOOTAGE · ILLUSTRATIVE and never captioned with a place;
 * - money is stamped, never counted; the RBI story shows no rate imagery; both €45 bn proposals are PROPOSAL cards;
 * - the layout check replays the timeline every 0.25 s and tests the text visible at that moment: safe zone,
 *   28 px minimum, the action rail, and no overlapping text.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, SAFE, clamp, lerp, prog, easeOut, easeInOut, onTwos, MONO, INTER, width, withAlpha, subtitle, previewMark } from '../draw';
import { STAGE, pop, SUBTITLE_STYLE, type Box, type XTimeline } from '../discover/scenes';
import type { Subtitle } from '../timeline';
import { recordText, tx, chip, geoLabel, sweep, source, drawBar, drawGauge, drawGrid, at, up, vis, SG, MONO6, MUTED, X0, X1, XR, weeklyChrome } from './w1';

export const W = 1080, H = 1920;
const C = () => K.C;
export const TILE = { x: 56, y: 236, w: 968, h: 604 } as const;   // media tile; data panel below (y 870-1370)
export const FULLBOX = { x: 0, y: 200, w: 1080, h: 1360 } as const; // full-frame shots, between masthead and bottom sheet
const PANEL = 950, WIPE = 0.5;

// ---------------------------------------------------------------- shots (resolved)
export type Shot = { key: string; kind: 'video' | 'still'; box: 'full' | 'tile'; motion: string; clipAt: number; caption: string[] | null; credit: string[] | null;
  t: number; until: number; show: number; hide: number; fadeOut: number | null; scene: string; seed: number };
export function resolveShots(d: any, T: XTimeline): Shot[] {
  const out: Shot[] = [];
  for (const sc of T.scenes) {
    const list = d.shots[sc.name] ?? [];
    list.forEach((s: any, i: number) => {
      const next = list[i + 1], until = next ? next.t : sc.end;
      const tile = s.box === 'tile', nextTile = next?.box === 'tile';
      out.push({ ...s, scene: sc.name, until, show: tile ? s.t - 0.06 : s.t, hide: next ? until + (nextTile ? 0.4 : 0) : until, fadeOut: !tile && nextTile ? until : null, seed: 40 + out.length * 7 });
    });
  }
  return out;
}
/** Deterministic torn-paper outline of a rectangle (points relative to the rectangle's top-left). */
export function tornPoly(w: number, h: number, seed: number, amp = 6, step = 30): number[][] {
  const r = (i: number) => { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };
  const pts: number[][] = []; let i = 0;
  for (let x = 0; x < w; x += step) pts.push([x, amp + r(i++) * amp * 2]);
  for (let y = 0; y < h; y += step) pts.push([w - amp - r(i++) * amp * 2, y]);
  for (let x = w; x > 0; x -= step) pts.push([x, h - amp - r(i++) * amp * 2]);
  for (let y = h; y > 0; y -= step) pts.push([amp + r(i++) * amp * 2, y]);
  return pts;
}
/** Push-in / pan of the picture inside its box, as a CSS transform (k: 0..1 through the shot). */
export function motionCss(m: string, k: number) {
  const e = easeInOut(k);
  if (m === 'push-up') return `scale(${(1.05 + 0.07 * e).toFixed(4)}) translateY(${(2 - 4 * e).toFixed(3)}%)`;
  if (m === 'pan-r') return `scale(1.12) translateX(${(-4 + 8 * e).toFixed(3)}%)`;
  if (m === 'pan-l') return `scale(1.12) translateX(${(4 - 8 * e).toFixed(3)}%)`;
  // push-in held flush to the bottom edge: crops the top ~23 % of the picture (used to keep a manufacturer's logo out of frame)
  if (m === 'low-push') { const s = 1.3 + 0.05 * e; return `scale(${s.toFixed(4)}) translateY(${(-55 * (s - 1) / s).toFixed(3)}%)`; }
  return `scale(${(1.01 + 0.08 * e).toFixed(4)})`;
}
/** How far a tile has popped in (also used for its caption). */
export const tileIn = (t: number, s: Shot) => easeOut(prog(onTwos(t), s.t - 0.06, s.t + 0.28));

// ---------------------------------------------------------------- pieces
/** Caption + credit label on an ink paper piece (lines in Plex Mono 28; credit muted). */
function label(ctx: CanvasRenderingContext2D, s: Shot, x: number, y: number) {
  const lines = [...(s.caption ?? []).map((l) => ({ l, c: true })), ...(s.credit ?? []).map((l) => ({ l, c: false }))];
  if (!lines.length) return;
  const w = Math.max(...lines.map((q) => width(ctx, q.l, q.c ? MONO6(28) : MONO(28), 1.5))) + 36, h = 22 + lines.length * 38;
  K.piece(ctx, K.rect(x, y, w, h, { right: true, amp: 4, seed: s.seed }), { kind: 'ink', lift: 0.35, texSeed: s.seed + 1 });
  lines.forEach((q, i) => tx(ctx, q.l, x + 18, y + 44 + i * 38, { font: q.c ? MONO6(28) : MONO(28), px: 28, tracking: 1.5, color: q.c ? C().ivory : K.brand.mix(C().ivory, C().ink, 0.3), id: `label ${s.key} ${i}` }));
}
/** Full-frame story opener: geo label, story number, headline on torn ivory strips (fitted to the rail column). */
function fullHead(ctx: CanvasRenderingContext2D, s: any, t: number, t0: number, a: number, hp: number) {
  const u = vis(easeOut(prog(onTwos(t), t0 + 0.15, t0 + 0.55)));
  withAlpha(ctx, a * u, () => {
    const gy = 1010;
    K.piece(ctx, K.rect(X0 - 14, gy - 12, 600, 74, { right: true, amp: 5, seed: 851 }), { kind: 'ivory', lift: 0.5, texSeed: 852 });
    const gw = geoLabel(ctx, s.geo, X0, gy);
    tx(ctx, s.story, X0 + gw + 22, gy + 26, { font: MONO(28), px: 28, tracking: 3, baseline: 'middle', color: MUTED(), id: 'full story' });
    const size = Math.min(76, Math.floor(76 * (XR - X0 - 24) / Math.max(...s.headline.map((l: string) => width(ctx, l, SG(76))))));
    s.headline.forEach((l: string, i: number) => {
      const y = 1160 + i * Math.round(size * 1.24), w = width(ctx, l, SG(size));
      ctx.save(); ctx.translate(0, (1 - u) * 16);
      K.piece(ctx, K.rect(X0 - 14, y - size * 0.98, w + 40, size * 1.28, { left: true, right: true, amp: 5, seed: 860 + i }), { kind: 'ivory', lift: 0.6, texSeed: 862 + i });
      if (s.highlight === l) sweep(ctx, X0, y, w, size, hp, 870 + i);
      tx(ctx, l, X0 + 6, y, { font: SG(size), px: size, id: `full head ${i}` });
      ctx.restore();
    });
  });
}
/** Panel header: geo label and story number, under the tile. */
function panelHead(ctx: CanvasRenderingContext2D, s: any) {
  const gw = geoLabel(ctx, s.geo, X0, 868);
  tx(ctx, s.story, X0 + gw + 22, 894, { font: MONO(28), px: 28, tracking: 3, baseline: 'middle', color: MUTED(), id: 'panel story' });
  return gw;
}
const tileSlot = (k: 'A' | 'B') => (k === 'A' ? TILE.y + TILE.h - 84 : TILE.y + TILE.h - 168);
function stampOnTile(ctx: CanvasRenderingContext2D, text: string, u: number, slot: 'A' | 'B', kind: 'signal' | 'ink' | 'ivory', seed: number, rot = 0) {
  const y = tileSlot(slot) + 10;
  pop(ctx, u, X0 + 300, y + 26, () => { ctx.save(); ctx.translate(X0 + 300, y + 26); ctx.rotate(rot); ctx.translate(-X0 - 300, -y - 26); chip(ctx, text, X0 + 22, y, kind, 'left', seed); ctx.restore(); });
}

// ---------------------------------------------------------------- panels (tile phase), one per story
type PanelFn = (ctx: CanvasRenderingContext2D, t: number, s: any, T: XTimeline, t0: number, A: Assets) => void;
const PANELS: Record<string, PanelFn> = {
  nepal(ctx, t, s, T) {
    const hc = at(T, 's.nepal.highlightCue'), hl = s.headline[1];
    sweep(ctx, X0, 1000, width(ctx, hl, SG(52)), 52, vis(easeInOut(prog(t, hc, hc + 0.45))), 880);
    tx(ctx, hl, X0, 1000, { font: SG(52), px: 52, id: 'nepal line' });
    drawBar(ctx, t, T, s.bar, 'nepal.bar', 1030, X0, XR, { h: 90, percent: true });
    pop(ctx, up(t, at(T, 's.nepal.tagCue')), 300, 1252, () => chip(ctx, s.tag, X0, 1226, 'ink', 'left', 830));
  },
  equipment(ctx, t, s, T) {
    withAlpha(ctx, up(t, at(T, 's.equipment.figureCue')), () => {
      tx(ctx, s.figure, X0, 1012, { font: SG(72), px: 72, id: 'figure' });
      tx(ctx, s.figureSub, X0, 1052, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'figure sub' });
    });
    drawBar(ctx, t, T, s.timeline, 'equipment.timeline', 1080, X0, XR, { h: 56, lit: at(T, 's.equipment.timeline.litCue') });
    withAlpha(ctx, up(t, at(T, 's.equipment.timeline.cue') + 0.6), () => tx(ctx, s.timeline.caption, X0, 1262, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'timeline caption' }));
  },
  rbi(ctx, t, s, T) {
    drawGauge(ctx, t, T, s.gauge, 1000, X0, XR);
    // slot 1: the two-week average until the narration moves to what the change is not; then the two "not" chips
    const ch = at(T, 's.rbi.changeCue'), out = vis(1 - easeOut(prog(t, ch, ch + 0.3)));
    withAlpha(ctx, out, () => pop(ctx, up(t, at(T, 's.rbi.averageCue')), 400, 1216, () => chip(ctx, s.average, X0, 1190, 'ivory', 'left', 850)));
    s.nots.forEach((n: any, i: number) => { const c = at(T, `s.rbi.nots.${i}.cue`); pop(ctx, up(t, c), 400, 1216 + i * 60, () => chip(ctx, n.t, X0, 1190 + i * 60, 'ink', 'left', 852 + i)); });
  },
  cop31(ctx, t, s, T) {
    const rows = [{ y: 945, lh: 0 }, { y: 1062, lh: 0 }, { y: 1220, lh: 0 }];
    s.ledger.forEach((r: any, i: number) => {
      const c = at(T, `s.cop31.ledger.${i}.cue`), u = up(t, c), y = rows[i].y;
      pop(ctx, u, 400, y + 60, () => {
        chip(ctx, r.tag, X0, y, r.style === 'adopted' ? 'ink' : r.style === 'phased' ? 'signal' : 'ivory', 'left', 720 + i);
        r.text.forEach((l: string, k: number) => tx(ctx, l, X0 + 4, y + 94 + k * 42, { font: INTER(36, 600), px: 36, id: `ledger ${i}.${k}` }));
        if (r.strike) {
          const f = vis(easeInOut(prog(t, c + 0.35, c + 0.65)));
          if (f > 0) { const ly = y + 94 - 12, lw = width(ctx, r.text[0], INTER(36, 600)); ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X0 - 2, ly); ctx.lineTo(X0 - 2 + (lw + 12) * f, ly); ctx.stroke(); ctx.restore(); }
        }
      });
    });
  },
  eu(ctx, t, s, T) {
    const cc = at(T, 's.eu.cardsCue'), gridOut = vis(1 - easeOut(prog(t, cc - 0.25, cc + 0.05)));   // the grid is gone before the first card lands
    withAlpha(ctx, gridOut, () => drawGrid(ctx, t, T, s.grid, 950));
    s.cards.forEach((cd: any, i: number) => {
      const y = 940 + i * 180, u = up(t, cc + 0.2 + i * 0.5), w = XR - X0;
      pop(ctx, u, X0 + w / 2, y + 85, () => {
        K.piece(ctx, K.rect(X0, y, w, 170, { left: true, amp: 4, seed: 864 + i }), { kind: 'ivory', lift: 0.5, texSeed: 866 + i });
        ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(X0 + 1.5, y + 1.5, w - 3, 167); ctx.restore();
        tx(ctx, cd.date, X0 + 22, y + 38, { font: MONO6(28), px: 28, tracking: 1, id: `card ${i} date` });
        tx(ctx, cd.amount, X0 + 22, y + 88, { font: SG(44), px: 44, id: `card ${i} amount` });
        cd.line.forEach((l: string, k: number) => tx(ctx, l, X0 + 22, y + 124 + k * 30, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: `card ${i} line ${k}` }));
        chip(ctx, cd.status, XR - 16, y + 44, 'ink', 'right', 868 + i);   // same status, same treatment on both cards
      });
    });
  },
};
/** Overlays stamped on the tile (frame-anchored, so they persist across cuts within a story). */
const ON_TILE: Record<string, PanelFn> = {
  equipment(ctx, t, s, T) {
    stampOnTile(ctx, s.stamp, up(t, at(T, 's.equipment.stampCue')), 'A', 'signal', 840, -0.02);
    stampOnTile(ctx, s.tag, up(t, at(T, 's.equipment.tagCue')), 'B', 'ink', 845);
  },
  rbi(ctx, t, s, T) { stampOnTile(ctx, s.dateChip, up(t, at(T, 's.rbi.dateCue')), 'A', 'signal', 851); },
  eu(ctx, t, s, T) {
    stampOnTile(ctx, s.tag, up(t, at(T, 's.eu.tagCue')), 'A', 'signal', 863, -0.015);
    const bu = up(t, at(T, 's.eu.budget.cue')), y = tileSlot('B') - 30;
    pop(ctx, bu, X0 + 260, y + 50, () => {
      const w = Math.max(width(ctx, s.budget.t, SG(40)), width(ctx, s.budget.sub, MONO6(28), 1.5)) + 44;
      K.piece(ctx, K.rect(X0 + 22, y, w, 108, { right: true, amp: 4, seed: 870 }), { kind: 'ivory', lift: 0.55, texSeed: 871 });
      tx(ctx, s.budget.t, X0 + 44, y + 50, { font: SG(40), px: 40, id: 'budget' });
      tx(ctx, s.budget.sub, X0 + 44, y + 90, { font: MONO6(28), px: 28, tracking: 1.5, id: 'budget sub' });
    });
  },
};

// ---------------------------------------------------------------- open and close (their own full-frame treatment)
function drawOpen(ctx: CanvasRenderingContext2D, t: number, s: any, T: XTimeline) {
  const ts = onTwos(t), ic = at(T, 's.open.inkCue'), iu = vis(easeInOut(prog(t, ic, ic + 0.45)));
  if (iu > 0) { const y = lerp(H + 40, 210, iu); K.piece(ctx, K.shape([{ x: -40, y: y + 24, torn: true, amp: 14, core: 12, seed: 801 }, { x: 1120, y }, { x: 1120, y: H + 100 }, { x: -40, y: H + 100 }]), { kind: 'ink', lift: 0.2, texSeed: 802 }); }
  s.title.forEach((l: string, i: number) => {
    const c = at(T, `s.open.titleCues.${i}`), u = vis(easeOut(prog(ts, c - 0.1, c + 0.25))), y = 620 + i * 190, size = 120;
    if (u <= 0) return;
    const w = width(ctx, l, SG(size));
    ctx.save(); ctx.translate(0, (1 - u) * 30); ctx.globalAlpha *= Math.min(1, u * 1.6);
    K.piece(ctx, K.rect(X0 - 16, y - size * 0.95, w + 56, size * 1.25, { left: true, right: true, amp: 6, seed: 810 + i }), { kind: 'ivory', lift: 0.6, texSeed: 820 + i });
    tx(ctx, l, X0 + 12, y, { font: SG(size), px: size, id: `open ${i}` });
    ctx.restore();
  });
  withAlpha(ctx, up(t, at(T, 's.open.strapCue')), () => tx(ctx, s.strap, X0, 1290, { font: MONO6(28), px: 28, tracking: 3, color: C().signal, id: 'strap' }));
}
function drawClose(ctx: CanvasRenderingContext2D, t: number, s: any, T: XTimeline, t0: number, A: Assets, thumbs: [string, string][]) {
  const iu = vis(easeInOut(prog(t, t0 - 0.05, t0 + 0.4))), y0 = lerp(H + 40, 210, iu);
  K.piece(ctx, K.shape([{ x: -40, y: y0 + 24, torn: true, amp: 12, core: 12, seed: 901 }, { x: 1120, y: y0 }, { x: 1120, y: H + 100 }, { x: -40, y: H + 100 }]), { kind: 'ink', lift: 0.2, texSeed: 902 });
  const rc = at(T, 's.close.rowsCue');
  s.rows.forEach((r: any, i: number) => {
    const u = up(t, rc + i * 0.12), y = 340 + i * 100;
    withAlpha(ctx, u, () => {
      const img = A?.images?.[`thumb-${thumbs[i]?.[1]}`], tw = 112, th = 72, ty = y - 52;
      if (img) { const sc = Math.max(tw / img.width, th / img.height), sw = tw / sc, sh = th / sc; ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, X0, ty, tw, th); }
      ctx.save(); ctx.strokeStyle = C().ivory; ctx.lineWidth = 3; ctx.strokeRect(X0 + 1.5, ty + 1.5, tw - 3, th - 3); ctx.restore();
      tx(ctx, r.t, X0 + 136, y, { font: SG(40), px: 40, color: C().ivory, id: `row ${i}` });
      tx(ctx, r.s, X1, y - 4, { font: MONO6(28), px: 28, tracking: 2, align: 'right', color: C().ivory, id: `row ${i} status` });
    });
  });
  withAlpha(ctx, up(t, at(T, 's.close.fewCue')), () => tx(ctx, s.few, X0, 880, { font: SG(52), px: 52, color: K.brand.mix(C().ivory, C().ink, 0.25), id: 'few' }));
  const hc = at(T, 's.close.headCue'), size = 100;
  s.headline.forEach((l: string, i: number) => {
    const y = 1060 + i * 112, u = up(t, hc + i * 0.2);
    if (i === 1) sweep(ctx, X0, y, width(ctx, l, SG(size)), size, vis(easeInOut(prog(t, hc + 0.5, hc + 0.95))), 920);
    withAlpha(ctx, u, () => tx(ctx, l, X0, y, { font: SG(size), px: size, color: i === 1 ? C().ink : C().ivory, id: `close ${i}` }));
  });
}

// ---------------------------------------------------------------- chapter transitions (render 3; only when d.chapters exists)
/**
 * A charcoal paper sheet slams up over the end of a story (after its last word), holds over the next story's first
 * words, then lifts off upward onto that story's first documentary shot. On the sheet: a torn-edge photo window (a
 * licensed still from the asset manifest, with its caption/credit label), the oversized story number in signal
 * yellow, a Plex Mono kicker and the chapter title in Space Grotesk. Times are absolute (built from the frozen timing):
 * from = previous story's last word end, land = sheet fully up, outFrom/to = lift-off.
 */
export type Chapter = { scene: string; n: string; of: string; title: string[]; still: string; caption: string[]; credit: string[] | null;
  side: 'left' | 'right'; from: number; land: number; outFrom: number; to: number; seed: number };
export const chapterAt = (d: any, t: number): Chapter | undefined => (d.chapters ?? []).find((c: Chapter) => t >= c.from && t < c.to);
const PHOTO = { y: 120, h: 800 };
/** Sheet offset: slides up from below and settles with a small bounce; lifts off upward at the end. */
function sheetY(t: number, c: Chapter) {
  const ko = prog(t, c.outFrom, c.to);
  if (ko > 0) return -(ko * ko) * (H + 200);
  const ki = easeOut(prog(t, c.from, c.land)), bounce = -12 * Math.sin(Math.PI * prog(t, c.land, c.land + 0.2));
  return (1 - ki) * (H + 80) + bounce;
}
/** Fully covering the frame (the layout check then treats the story underneath as hidden). */
export const chapterCovers = (t: number, c: Chapter) => t >= c.land && t < c.outFrom;
function edgeNoise(seed: number) { return (i: number) => { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; }; }
export function drawChapter(ctx: CanvasRenderingContext2D, t: number, c: Chapter, A: Assets) {
  const oy = sheetY(t, c), top = oy - 30, bot = oy + H + 60;
  // ivory paper lips along both torn edges, then the charcoal sheet
  K.piece(ctx, K.shape([{ x: -40, y: top - 46, torn: true, amp: 12, core: 10, seed: c.seed }, { x: 1120, y: top - 34 }, { x: 1120, y: top + 60 }, { x: -40, y: top + 60 }]), { kind: 'ivory', lift: 0.7, texSeed: c.seed + 1 });
  K.piece(ctx, K.shape([{ x: -40, y: bot - 60 }, { x: 1120, y: bot - 60 }, { x: 1120, y: bot + 40, torn: true, amp: 12, core: 10, seed: c.seed + 2 }, { x: -40, y: bot + 52 }]), { kind: 'ivory', lift: 0.7, texSeed: c.seed + 3 });
  K.piece(ctx, K.shape([{ x: -40, y: top + 12, torn: true, amp: 14, core: 12, seed: c.seed + 4 }, { x: 1120, y: top }, { x: 1120, y: bot, torn: true, amp: 14, core: 12, seed: c.seed + 5 }, { x: -40, y: bot + 14 }]), { kind: 'ink', lift: 0.9, texSeed: c.seed + 6 });
  ctx.save(); ctx.translate(0, oy);
  // photo window, torn along its bottom edge, slow push-in, darkened toward the number
  const img = A?.images?.[`chap-${c.n}`], r = edgeNoise(c.seed + 7), py = PHOTO.y, ph = PHOTO.h;
  const poly: number[][] = [[0, py], [W, py]];
  for (let x = W, i = 0; x >= 0; x -= 36, i++) poly.push([x, py + ph - 14 + r(i) * 28]);
  const path = () => { ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  ctx.save(); ctx.filter = 'blur(10px)'; ctx.translate(0, 12); path(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill(); ctx.restore();
  ctx.save(); path(); ctx.clip();
  if (img) {
    const k = prog(t, c.from, c.to), z = 1.02 + 0.07 * k, sc = Math.max(W / img.width, ph / img.height) * z, dw = img.width * sc, dh = img.height * sc;
    const dx = (W - dw) / 2 + (c.side === 'left' ? -1 : 1) * 18 * (k - 0.5);
    ctx.drawImage(img, dx, py + (ph - dh) / 2, dw, dh);
  }
  const g = ctx.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, 'rgba(23,23,23,0.10)'); g.addColorStop(0.55, 'rgba(23,23,23,0.25)'); g.addColorStop(1, 'rgba(23,23,23,0.70)');
  ctx.fillStyle = g; ctx.fillRect(0, py, W, ph + 20);
  ctx.restore();
  // caption / credit of the photo: the same ink label as the documentary shots
  label(ctx, { key: `chapter ${c.n}`, caption: c.caption, credit: c.credit, seed: c.seed + 8 } as Shot, X0 - 16, 232);
  // oversized number: slams in as the sheet lands
  const nu = easeOut(prog(onTwos(t), c.land - 0.14, c.land + 0.08)), NP = 380, ny = 1040;
  if (nu > 0) {
    const nw = width(ctx, c.n, SG(NP)), nx = c.side === 'left' ? X0 - 6 : XR - nw, s = 1.14 - 0.14 * nu;
    ctx.save(); ctx.globalAlpha *= Math.min(1, nu * 1.8); ctx.translate(nx + nw / 2, ny - NP * 0.36); ctx.scale(s, s); ctx.translate(-(nx + nw / 2), -(ny - NP * 0.36));
    tx(ctx, c.n, nx, ny, { font: SG(NP), px: NP, color: C().signal, id: `chapter ${c.n} number` });
    ctx.restore();
  }
  // signal rule + kicker + title (staggered in as the sheet settles)
  const ru = easeOut(prog(t, c.land - 0.05, c.land + 0.3));
  if (ru > 0) { ctx.fillStyle = C().signal; ctx.fillRect(X0, 1086, 150 * ru, 8); }
  withAlpha(ctx, easeOut(prog(t, c.land - 0.1, c.land + 0.12)), () => tx(ctx, `CHAPTER ${c.n} / ${c.of}`, X0, 1146, { font: MONO6(28), px: 28, tracking: 3, color: C().signal, id: `chapter ${c.n} kicker` }));
  const size = Math.min(104, Math.floor(104 * (XR - X0) / Math.max(...c.title.map((l) => width(ctx, l, SG(104))))));
  c.title.forEach((l, i) => {
    const u = easeOut(prog(t, c.land - 0.12 + i * 0.06, c.land + 0.14 + i * 0.06));
    if (u <= 0) return;
    ctx.save(); ctx.globalAlpha *= u; ctx.translate((1 - u) * -36, 0);
    tx(ctx, l, X0, 1262 + i * Math.round(size * 1.08), { font: SG(size), px: size, color: C().ivory, id: `chapter ${c.n} title ${i}` });
    ctx.restore();
  });
  ctx.restore();
}

// ---------------------------------------------------------------- one scene's overlays (no chrome, no subtitles)
function drawScene(ctx: CanvasRenderingContext2D, t: number, d: any, T: XTimeline, A: Assets, shots: Shot[], sc: { name: string; start: number; end: number }) {
  const s = d.scenes[sc.name], mine = shots.filter((q) => q.scene === sc.name), cur = [...mine].reverse().find((q) => t >= q.show) ?? mine[0];
  if (sc.name === 'close') return drawClose(ctx, t, s, T, sc.start, A, d.thumbs);
  if (cur) {   // caption / credit of the shot on screen
    const u = cur.box === 'tile' ? tileIn(t, cur) : vis(easeOut(prog(t, cur.t, cur.t + 0.25)));
    withAlpha(ctx, u, () => label(ctx, cur, cur.box === 'tile' ? TILE.x + 18 : X0 - 16, cur.box === 'tile' ? TILE.y + 18 : 232));
  }
  if (sc.name === 'open') return drawOpen(ctx, t, s, T);
  // hand-off: the full-frame headline goes as the tile lands, then the panel comes in (never two text blocks at once)
  const ft = mine.find((q) => q.box === 'tile')?.t ?? Infinity, ha = 1 - prog(t, ft - 0.06, ft + 0.08), pu = vis(easeOut(prog(t, ft + 0.08, ft + 0.4)));
  const hc = s.highlightCue ? at(T, `s.${sc.name}.highlightCue`) : 0;
  if (ha > 0) fullHead(ctx, s, t, sc.start, ha, s.highlightCue ? vis(easeInOut(prog(t, hc, hc + 0.45))) : 0);
  if (sc.name === 'nepal' && ha > 0) {   // the two national flags beside the story label (official SVGs)
    const fu = up(t, at(T, 's.nepal.flagsCue'));
    withAlpha(ctx, fu * ha, () => ['flag-india', 'flag-nepal'].forEach((k, i) => { const img = A?.images?.[k]; if (!img) return; const h = 64, w = h * img.width / img.height; ctx.drawImage(img, X0 + i * 128, 912, w, h); }));
  }
  if (pu > 0) withAlpha(ctx, pu, () => {
    panelHead(ctx, s);
    PANELS[sc.name]?.(ctx, t, s, T, sc.start, A);
    ON_TILE[sc.name]?.(ctx, t, s, T, sc.start, A);
    source(ctx, s.sources, 1);
  });
}

// ---------------------------------------------------------------- frame
export type DocDrawOptions = { preview?: boolean; cover?: boolean };
export function drawBack(ctx: CanvasRenderingContext2D, t: number, T: XTimeline) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  if (t >= T.hit) { ctx.clearRect(0, 0, W, H); return; }
  ctx.drawImage(K.texture(W, H, 'ivory', 61), 0, 0);
}
export function drawFront(ctx: CanvasRenderingContext2D, t: number, d: any, T: XTimeline, A: Assets, shots: Shot[], subs: Subtitle[], o: DocDrawOptions = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  if (t >= T.hit) {
    window.OFFPAGE_BUMPERS.outro.draw(ctx, A, t - T.hit, { seconds: T.end - T.hit });
    K.piece(ctx, K.shape([{ x: -40, y: 1556, torn: true, amp: 12, core: 12, seed: 205 }, { x: 1120, y: 1538 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
    if (o.preview) previewMark(ctx);
    return;
  }
  const i = Math.max(0, T.scenes.findIndex((s) => t >= s.start && t < s.end)), sc = T.scenes[i];
  drawScene(ctx, t, d, T, A, shots, sc);
  // masthead band (the footage runs under it), then the WEEKLY chrome
  K.piece(ctx, K.shape([{ x: -40, y: 90 }, { x: 1120, y: 90 }, { x: 1120, y: 212, torn: true, amp: 5, core: 6, seed: 207 }, { x: -40, y: 216 }]), { kind: 'ivory', lift: 0.3, texSeed: 61 });
  weeklyChrome(ctx, d, A);
  // story change: a torn ivory band sweeps up the frame; the cut happens under it
  const sb = T.scenes.find((s, k) => k > 0 && t >= s.start - WIPE / 2 && t < s.start + WIPE / 2);
  if (sb && !(d.chapters ?? []).some((c: Chapter) => c.scene === sb.name)) {   // chaptered boundaries: the chapter sheet replaces the band
    const k = prog(t, sb.start - WIPE / 2, sb.start + WIPE / 2), y = lerp(H + 40, -520, easeInOut(k));
    K.piece(ctx, K.shape([{ x: -40, y: y + 30, torn: true, amp: 16, core: 14, seed: 300 + i }, { x: 1120, y }, { x: 1120, y: y + 420, torn: true, amp: 16, core: 14, seed: 330 + i }, { x: -40, y: y + 450 }]), { kind: 'ivory', lift: 0.8, texSeed: 64 + i });
  }
  const ch = chapterAt(d, t);
  if (ch) drawChapter(ctx, t, ch, A);
  const si = subs.findIndex((s) => t >= s.start && t < s.end);
  if (si >= 0 && t < T.tearOut[0] && !o.cover) subtitle(ctx, subs[si], si, { subs: SUBTITLE_STYLE }, Math.min(1, (t - subs[si].start) / 0.08));
  const tu = prog(onTwos(t), T.tearOut[0], T.tearOut[1]);
  if (tu > 0) { const y = lerp(H + 80, -120, easeInOut(tu)); K.piece(ctx, K.shape([{ x: -40, y: y + 60, torn: true, amp: 26, core: 18, seed: 151 }, { x: 1120, y }, { x: 1120, y: H + 200 }, { x: -40, y: H + 200 }]), { kind: 'ink', lift: 0.9, texSeed: 43 }); }
  if (o.preview) previewMark(ctx);
}

// ---------------------------------------------------------------- layout check: replay the timeline, test what is visible
export function checkDocLayout(d: any, T: XTimeline, A: Assets, shots: Shot[], step = 0.25): string[] {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!, problems = new Set<string>(), MIN = 28;
  // story overlays every `step` s (hidden while a chapter sheet covers the frame); chapter sheets every 0.05 s while landed
  const times: { t: number; chapter?: Chapter }[] = [];
  for (let t = 0; t < T.hit - 0.01; t += step) { const c = chapterAt(d, t); if (!c || !chapterCovers(t, c)) times.push({ t }); }
  for (const c of (d.chapters ?? []) as Chapter[]) for (let t = c.land; t < c.outFrom; t += 0.05) times.push({ t, chapter: c });
  for (const { t, chapter } of times) {
    const boxes: Box[] = [];
    recordText(boxes, true);
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
      if (chapter) drawChapter(ctx, t, chapter, A);
      else drawScene(ctx, t, d, T, A, shots, T.scenes[Math.max(0, T.scenes.findIndex((s) => t >= s.start && t < s.end))]);
    } finally { recordText(null); }
    const at = `${chapter ? `chapter ${chapter.n} ` : ''}t=${t.toFixed(2)}`;
    for (const b of boxes) {
      if (b.px < MIN) problems.add(`${b.id}: ${b.px}px < ${MIN}px (${at})`);
      if (b.y < SAFE.top || b.y + b.h > SAFE.bottom) problems.add(`${b.id}: y ${Math.round(b.y)} outside the safe zone (${at})`);
      if (b.x < 40 || b.x + b.w > 1040) problems.add(`${b.id}: x ${Math.round(b.x)}-${Math.round(b.x + b.w)} outside 40-1040 (${at})`);
      if (b.y + b.h > SAFE.railY && b.x + b.w > F.RAIL) problems.add(`${b.id}: under the action rail, x ${Math.round(b.x + b.w)} > ${F.RAIL} (${at})`);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 2 && oy > 2) problems.add(`text overlaps: "${a.id}" and "${b.id}" (${at})`);
    }
    // text must stay clear of the subtitle plate
    const plateTop = SUBTITLE_STYLE.y - SUBTITLE_STYLE.px * 1.08;
    for (const b of boxes) if (b.y + b.h > plateTop) problems.add(`${b.id}: reaches the subtitle plate (${at})`);
  }
  void clamp; void STAGE;
  return [...problems];
}
