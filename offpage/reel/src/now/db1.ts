/**
 * OFFPAGE NOW — THE DAILY BRIEF 001 (30 Nov 2026): scene set "db1." for the Explainer composition
 * (reels/now-daily-brief-001.json). Five stories, one sheet each, between a branded opening and closing;
 * the story change is the engine's torn-sheet wipe, and the format's running marker (five torn squares,
 * the current story in signal yellow) comes from THE WORLD IN FIVE (n3). Photo plates as in NOW 004 (n4).
 *
 * Editorial rules built into the drawing:
 * - photographs are file photos or licensed illustrations, labelled as such; CC BY-SA photos carry their
 *   credit on screen; no logos, no footage, no archive images of earlier Ebola outbreaks;
 * - every figure on screen is the narration's or a named source's (episodes/now/daily-brief-001/research.md):
 *   48 hours (Supreme Court order), 7.9% / 7.6% poll / +12% / +7.1% / +10.4% (MoSPI, Reuters poll),
 *   6,025 deaths (DRC health ministry via AP);
 * - the Tata sheet says "listing plan", never "IPO" or "listed", and records that the court case still applies.
 *
 * All text goes through tx(), so the layout check can draw every scene once off-screen and test each
 * text box against the safe zone and the minimum size (LAYOUT_CHECKS["db1."]).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, clamp, lerp, prog, easeOut, easeInOut, onTwos, MONO, BARLOW, wrap, width, withAlpha } from '../draw';
import { SCENES, LAYOUT_CHECKS, PLAY, STAGE, header, noteLine, pop, cueOf, type SceneFn, type Box, type XTimeline } from '../discover/scenes';
import AFRICA from './db1-africa.json';

const C = () => K.C;
const MUTED = () => K.brand.mix(C().ink, C().ivory, 0.35);
const TEXT_R = F.RAIL;
const COL = TEXT_R - F.M;   // 880
const TOP = 470;            // first row of a story sheet (below kicker, head and marker)
const CREDIT_Y = STAGE.bottom - 44;
type Edges = { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };

// ---------------------------------------------------------------- text, recorded for the layout check
let REC: Box[] | null = null;
const vis = (u: number) => (REC ? 1 : u);
type TxO = { font: string; px: number; tracking?: number; align?: 'left' | 'center' | 'right'; baseline?: 'alphabetic' | 'middle'; color?: string; id?: string };
function tx(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TxO) {
  if (REC) {
    const w = width(ctx, s, o.font, o.tracking ?? 0), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const top = o.baseline === 'middle' ? y - o.px / 2 : y - o.px * 0.8;
    REC.push({ id: o.id ?? s.slice(0, 24), x: x0, y: top, w, h: o.px, px: o.px });
  }
  K.text(ctx, s, x, y, { font: o.font, tracking: o.tracking ?? 0, align: o.align ?? 'left', baseline: o.baseline, color: o.color ?? C().ink });
}
function chip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, kind: 'signal' | 'ink' | 'ivory', align: 'left' | 'center' = 'left', seed = 7) {
  const tw = width(ctx, s, MONO(28), 3), padX = 18, h = 50, x0 = align === 'center' ? x - (tw + padX * 2) / 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed }), { kind, lift: 0.25 });
  tx(ctx, s, x0 + padX, y + h / 2 + 1, { font: MONO(28), px: 28, tracking: 3, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
const fitBarlow = (ctx: CanvasRenderingContext2D, s: string, max: number, w: number) => Math.min(max, Math.floor(max * w / width(ctx, s, BARLOW(max))));
/** A figure card: big Barlow figure over a wrapped mono label (n3). */
function stat(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fig: string, lab: string, kind: 'ivory' | 'signal' | 'ink', seed: number, max = 150) {
  K.piece(ctx, K.rect(x, y, w, h, { top: true, bottom: true, amp: 4, seed }), { kind, lift: 0.5, texSeed: seed + 1 });
  const fg = kind === 'ink' ? C().ivory : C().ink, lines = wrap(ctx, lab, MONO(28), w - 56), lh = 36;
  const size = fitBarlow(ctx, fig, max, w - 56), labTop = y + h - 28 - (lines.length - 1) * lh;
  tx(ctx, fig, x + 28, Math.min(y + 28 + size * 0.86, labTop - 46), { font: BARLOW(size), px: size, color: fg, id: `fig ${fig}` });
  lines.forEach((l, i) => tx(ctx, l, x + 28, labTop + i * lh, { font: MONO(28), px: 28, tracking: 2, color: kind === 'ink' ? K.brand.mix(C().ivory, C().ink, 0.25) : kind === 'signal' ? C().ink : MUTED(), id: `label ${l.slice(0, 16)}` }));
}
/** Yellow marker sweeping across a run of text (clip-revealed left to right). */
function sweep(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, px: number, hp: number, seed: number) {
  if (hp <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - px, (w + 40) * hp, px * 1.4); ctx.clip(); K.highlight(ctx, x - 12, y - px * 0.8, w + 24, px * 0.98, seed); ctx.restore();
}
/** Five torn squares 1–5, the current story in signal yellow (the format's running marker, n3). */
function marker(ctx: CanvasRenderingContext2D, n: number, t: number, t0: number) {
  const ts = onTwos(t);
  withAlpha(ctx, vis(easeOut(prog(ts, t0 + 0.2, t0 + 0.5))), () => {
    for (let k = 1; k <= 5; k++) {
      const x = TEXT_R - 5 * 62 + (k - 1) * 62, y = 386, kind = k === n ? 'signal' : k < n ? 'ink' : 'shade';
      K.piece(ctx, K.rect(x, y, 50, 50, { seed: 300 + k }), { kind, lift: 0.2, texSeed: 301 + k });
      tx(ctx, String(k), x + 25, y + 27, { font: BARLOW(34), px: 34, align: 'center', baseline: 'middle', color: k < n ? C().ivory : C().ink, id: `marker ${k}` });
    }
  });
}
/** A licensed photo on a torn paper plate (duotone made once in paper.ts), with a slow push-in (n4). */
function plate(ctx: CanvasRenderingContext2D, A: Assets | null, key: string, x: number, y: number, w: number, h: number, o: { seed: number; edges?: Edges; scale?: number; align?: [number, number]; dark?: number; vignette?: number; lift?: number }) {
  const sh = K.rect(x, y, w, h, { ...(o.edges ?? { top: true, bottom: true }), amp: 6, seed: o.seed });
  if (A && A.portraits[key]) K.piece(ctx, sh, { image: A.portraits[key], lift: o.lift ?? 0.55, imageScale: o.scale ?? 1, imageAlign: o.align ?? [0.5, 0.5] });
  else K.piece(ctx, sh, { kind: 'shade', lift: o.lift ?? 0.55, texSeed: o.seed });
  if ((o.dark ?? 0) > 0 || (o.vignette ?? 0) > 0) {
    ctx.save(); K.trace(ctx, sh.pts); ctx.clip();
    const v = o.vignette ?? 0, d = o.dark ?? 0, g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, K.inkA(clamp(d + v * 0.5))); g.addColorStop(0.45, K.inkA(d)); g.addColorStop(1, K.inkA(clamp(d + v)));
    ctx.fillStyle = g; ctx.fillRect(x - 30, y - 30, w + 60, h + 60); ctx.restore();
  }
}
const push = (t: number, t0: number, t1: number) => lerp(1.0, 1.07, clamp((t - t0) / Math.max(1, t1 - t0)));
const at = (T: XTimeline, k: string) => cueOf(T, k);
const up = (ts: number, a: number, d = 0.3) => vis(easeOut(prog(ts, a - 0.1, a + d)));
/** Credit and source lines at the foot of every story sheet. */
function foot(ctx: CanvasRenderingContext2D, s: any, a: number) {
  withAlpha(ctx, vis(a), () => tx(ctx, s.credit, F.M, CREDIT_Y, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'credit' }));
  noteLine(ctx, s.source, vis(a));
}

// ---------------------------------------------------------------- Africa (story 04)
const AF = AFRICA as { frame: { lon0: number; lon1: number; lat0: number; lat1: number }; countries: { id: string; name: string; drc: boolean; rings: number[][][] }[] };
const MAPBOX = { top: TOP, h: 560 };
const MK = MAPBOX.h / (AF.frame.lat0 - AF.frame.lat1);
const MX0 = (F.M + TEXT_R) / 2 - ((AF.frame.lon1 - AF.frame.lon0) * MK) / 2;
const proj = (lon: number, lat: number) => [MX0 + (lon - AF.frame.lon0) * MK, MAPBOX.top + (AF.frame.lat0 - lat) * MK];
let landPaths: { drc: boolean; p: Path2D }[] | null = null, inkPattern: CanvasPattern | null = null;
function africa(ctx: CanvasRenderingContext2D, a: number, drcU: number) {
  if (a <= 0) return;
  if (!landPaths) landPaths = AF.countries.map((c) => { const p = new Path2D(); for (const r of c.rings) { r.forEach(([lon, lat], i) => { const [x, y] = proj(lon, lat); if (i) p.lineTo(x, y); else p.moveTo(x, y); }); p.closePath(); } return { drc: c.drc, p }; });
  if (!inkPattern) inkPattern = ctx.createPattern(K.texture(512, 512, 'ink', 77), 'repeat');
  ctx.save(); ctx.beginPath(); ctx.rect(F.M - 16, MAPBOX.top - 10, COL + 32, MAPBOX.h + 20); ctx.clip();
  withAlpha(ctx, a, () => {
    ctx.save(); const [lx, ly] = K.lightDir; ctx.shadowColor = K.inkA(0.28); ctx.shadowBlur = 8; ctx.shadowOffsetX = lx * 5; ctx.shadowOffsetY = ly * 5;
    ctx.fillStyle = inkPattern!; for (const l of landPaths!) ctx.fill(l.p); ctx.restore();
    ctx.save(); ctx.strokeStyle = K.brand.mix(C().ink, C().ivory, 0.55); ctx.lineWidth = 1.5; for (const l of landPaths!) ctx.stroke(l.p); ctx.restore();
  });
  if (drcU > 0) {
    const d = landPaths!.find((l) => l.drc)!;
    withAlpha(ctx, drcU, () => { ctx.save(); ctx.fillStyle = C().signal; ctx.fill(d.p); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.stroke(d.p); ctx.restore(); });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
const DB1: Record<string, SceneFn> = {
  opening(ctx, t, s, T) {
    const ts = onTwos(t);
    const size = fitBarlow(ctx, s.title[0], 220, COL), lh = Math.round(size * 0.92), y0 = 430;
    s.title.forEach((l: string, i: number) => {
      const u = vis(easeOut(prog(ts, i * 0.12, i * 0.12 + 0.45))), y = y0 + i * lh;
      if (i === 1) sweep(ctx, F.M, y, width(ctx, l, BARLOW(size)), size, easeInOut(prog(t, 0.55, 1.0)), 2010);
      withAlpha(ctx, u, () => tx(ctx, l, F.M - 4, y + (1 - u) * 16, { font: BARLOW(size), px: size, id: `title ${i}` }));
    });
    const dc = at(T, 's.opening.dateCue');
    withAlpha(ctx, up(ts, dc), () => tx(ctx, s.date, F.M, y0 + lh + 74, { font: MONO(30), px: 30, tracking: 3, color: MUTED(), id: 'date' }));
    const sc = at(T, 's.opening.strapCue');
    pop(ctx, up(ts, sc), 300, y0 + lh + 130, () => chip(ctx, s.strap, F.M, y0 + lh + 105, 'signal', 'left', 2020));
    const rc = at(T, 's.opening.rowsCue');
    s.rows.forEach((r: string, i: number) => {
      const a = rc - 0.25 + i * 0.16, y = 836 + i * 96, u = up(ts, a, 0.25);
      pop(ctx, u, 300, y + 36, () => {
        K.piece(ctx, K.rect(F.M, y, 72, 72, { seed: 2040 + i }), { kind: 'ink', lift: 0.3, texSeed: 2041 + i });
        tx(ctx, String(i + 1).padStart(2, '0'), F.M + 36, y + 38, { font: BARLOW(46), px: 46, align: 'center', baseline: 'middle', color: C().signal, id: `row n ${i}` });
        tx(ctx, r, F.M + 100, y + 60, { font: BARLOW(70), px: 70, id: `row ${r}` });
      });
    });
  },

  india(ctx, t, s, T, A, _M, t0, t1) {
    header(ctx, s, t, t0); marker(ctx, 1, t, t0);
    const ts = onTwos(t), cc = at(T, 's.india.courtCue');
    pop(ctx, up(ts, Math.min(cc, t0 + 0.3), 0.4), 496, TOP + 180, () => {
      plate(ctx, A, 'court', F.M, TOP, COL, 360, { seed: 2100, scale: push(t, t0, t1), align: [0.5, 0.35], vignette: 0.35 });
      chip(ctx, s.plateLabel, F.M + 22, TOP + 290, 'ivory', 'left', 2101);
    });
    const fc = at(T, 's.india.figureCue');
    pop(ctx, up(ts, fc), 496, 950, () => stat(ctx, F.M, 846, COL, 214, s.figure, s.figureLabel, 'signal', 2110, 130));
    const gc = at(T, 's.india.triggerCue');
    pop(ctx, up(ts, gc), 400, 1101, () => chip(ctx, s.trigger, F.M, 1076, 'ink', 'left', 2120));
    const dc = at(T, 's.india.delayCue');
    pop(ctx, up(ts, dc, 0.35), 496, 1214, () => {
      K.piece(ctx, K.rect(F.M, 1146, COL, 136, { left: true, right: true, amp: 4, seed: 2130 }), { kind: 'ink', lift: 0.45, texSeed: 2131 });
      tx(ctx, s.delay[0], F.M + 28, 1206, { font: BARLOW(58), px: 58, color: C().signal });
      tx(ctx, s.delay[1], F.M + 28, 1256, { font: MONO(28), px: 28, tracking: 2, color: C().ivory });
    });
    foot(ctx, s, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  business(ctx, t, s, T, A, _M, t0, t1) {
    header(ctx, s, t, t0); marker(ctx, 2, t, t0);
    const ts = onTwos(t), pc = at(T, 's.business.plateCue');
    pop(ctx, up(ts, Math.min(pc, t0 + 0.3), 0.4), 496, TOP + 190, () => {
      plate(ctx, A, 'bombayhouse', F.M, TOP, COL, 376, { seed: 2200, scale: push(t, t0, t1), align: [0.5, 0.42], vignette: 0.3 });
      chip(ctx, s.plateLabel, F.M + 22, TOP + 304, 'ivory', 'left', 2201);
    });
    const top = 866, rh = 102, h = 70 + s.rows.length * rh, lc = at(T, 's.business.ledgerCue');
    pop(ctx, up(ts, lc, 0.35), 496, top + h / 2, () => {
      K.piece(ctx, K.rect(F.M, top, COL, h, { top: true, bottom: true, amp: 4, seed: 2210 }), { kind: 'ivory', lift: 0.5, texSeed: 2211 });
      tx(ctx, s.ledgerLabel, F.M + 28, top + 48, { font: MONO(28), px: 28, tracking: 2, color: MUTED(), id: 'ledger label' });
    });
    s.rows.forEach((r: any, i: number) => {
      const a = at(T, `s.business.rows.${i}.cue`), y = top + 66 + i * rh, u = up(ts, a, 0.35), last = i === s.rows.length - 1;
      withAlpha(ctx, u, () => {
        if (last) sweep(ctx, F.M + 28, y + 84, width(ctx, r.what, BARLOW(50)), 50, easeInOut(prog(t, a + 0.3, a + 0.8)), 2220);
        else { ctx.save(); ctx.fillStyle = K.brand.mix(C().ink, C().ivory, 0.8); ctx.fillRect(F.M + 28, y + rh - 4, COL - 56, 2); ctx.restore(); }
        tx(ctx, r.who, F.M + 28, y + 36, { font: MONO(28), px: 28, tracking: 2, color: MUTED(), id: `who ${i}` });
        tx(ctx, r.what, F.M + 28, y + 84, { font: BARLOW(50), px: 50, id: `what ${i}` });
      });
    });
    foot(ctx, s, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  economy(ctx, t, s, T, A, _M, t0, t1) {
    header(ctx, s, t, t0); marker(ctx, 3, t, t0);
    const ts = onTwos(t), pc = at(T, 's.economy.plateCue');
    pop(ctx, up(ts, Math.min(pc, t0 + 0.3), 0.4), 496, TOP + 200, () => plate(ctx, A, 'factory', F.M, TOP, COL, 400, { seed: 2300, scale: push(t, t0, t1), align: [0.5, 0.55], dark: 0.1, vignette: 0.35 }));
    const fc = at(T, 's.economy.figureCue');
    pop(ctx, up(ts, fc, 0.35), 360, 720, () => stat(ctx, F.M + 24, 600, 600, 250, s.figure, s.figureLabel, 'ivory', 2310, 150));
    const gc = at(T, 's.economy.pollCue');
    pop(ctx, up(ts, gc), 400, 911, () => chip(ctx, s.poll, F.M, 886, 'ink', 'left', 2320));
    withAlpha(ctx, up(ts, at(T, 's.economy.tiles.0.cue') - 0.2), () => tx(ctx, s.tileNote, TEXT_R, 976, { font: MONO(28), px: 28, tracking: 2, align: 'right', color: MUTED(), id: 'tile note' }));
    const tw = (COL - 32) / 3, ty = 992, th = 280;
    s.tiles.forEach((tile: any, i: number) => {
      const a = at(T, `s.economy.tiles.${i}.cue`), x = F.M + i * (tw + 16), u = up(ts, a, 0.3);
      pop(ctx, u, x + tw / 2, ty + th / 2, () => {
        K.piece(ctx, K.rect(x, ty, tw, th, { top: true, bottom: true, amp: 4, seed: 2330 + i * 3 }), { kind: tile.key ? 'ivory' : 'signal', lift: 0.45, texSeed: 2331 + i * 3 });
        if (tile.key) plate(ctx, A, tile.key, x + 10, ty + 10, tw - 20, 118, { seed: 2340 + i, edges: { bottom: true }, scale: 1 + 0.04 * clamp((t - a) / 4), align: [0.5, 0.45], lift: 0.2 });
        else {   // investment: a drawn rising arrow (direction only, not data)
          ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          const ax0 = x + 50, ay0 = ty + 112, ax1 = x + tw - 60, ay1 = ty + 34;
          ctx.beginPath(); ctx.moveTo(ax0, ay0); ctx.lineTo(ax0 + (ax1 - ax0) * 0.45, ay0 - 26); ctx.lineTo(ax0 + (ax1 - ax0) * 0.6, ay0 - 8); ctx.lineTo(ax1, ay1);
          ctx.moveTo(ax1 - 44, ay1 + 2); ctx.lineTo(ax1, ay1); ctx.lineTo(ax1 - 6, ay1 + 44); ctx.stroke(); ctx.restore();
        }
        tx(ctx, tile.fig, x + 18, ty + 186, { font: BARLOW(66), px: 66, id: `tile fig ${i}` });
        tile.name.forEach((n: string, k: number) => tx(ctx, n, x + 18, ty + 226 + k * 32, { font: MONO(28), px: 28, tracking: 1, id: `tile ${n}` }));
      });
    });
    foot(ctx, s, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  world(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0); marker(ctx, 4, t, t0);
    const ts = onTwos(t), mc = at(T, 's.world.mapCue');
    const mapA = vis(easeOut(prog(ts, t0 + 0.2, t0 + 0.7))), drcU = vis(easeInOut(prog(t, mc + 0.2, mc + 0.7)));
    africa(ctx, REC ? 0 : mapA, REC ? 0 : drcU);
    const [cx, cy] = proj(23.6, -2.9);
    if (drcU > 0 && !REC) {   // a slow ring on the DRC (attention, not data)
      const k = ((t - mc) * 0.6) % 1;
      ctx.save(); ctx.strokeStyle = K.inkA(0.7 * (1 - k) * drcU); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 30 + k * 90, 0, 7); ctx.stroke(); ctx.restore();
    }
    pop(ctx, drcU, cx + 150, cy - 125, () => {
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx + 10, cy - 10); ctx.lineTo(cx + 96, cy - 100); ctx.stroke(); ctx.restore();
      chip(ctx, s.country, cx + 70, cy - 150, 'signal', 'left', 2401);
    });
    const fc = at(T, 's.world.figureCue');
    pop(ctx, up(ts, fc, 0.35), 496, 1116, () => stat(ctx, F.M, 1044, COL, 150, s.figure, s.figureLabel, 'ink', 2410, 110));
    let x = F.M;
    s.chips.forEach((c: any, i: number) => {
      const a = at(T, `s.world.chips.${i}.cue`), w = width(ctx, c.t, MONO(28), 3) + 36, x0 = x;
      pop(ctx, up(ts, a), x0 + w / 2, 1235, () => chip(ctx, c.t, x0, 1210, i === 1 ? 'signal' : 'ivory', 'left', 2420 + i));
      x += w + 16;
    });
    foot(ctx, s, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  sports(ctx, t, s, T, A, _M, t0, t1) {
    header(ctx, s, t, t0); marker(ctx, 5, t, t0);
    const ts = onTwos(t), pc = at(T, 's.sports.plateCue');
    pop(ctx, up(ts, Math.min(pc, t0 + 0.3), 0.4), 496, TOP + 230, () => {
      plate(ctx, A, 'jansen', F.M, TOP, COL, 460, { seed: 2500, scale: push(t, t0, t1), align: [0.35, 0.3], vignette: 0.45 });
      chip(ctx, s.plateLabel, F.M + 22, TOP + 22, 'ivory', 'left', 2501);
    });
    const nc = at(T, 's.sports.nameCue');
    pop(ctx, up(ts, nc), 300, 890, () => {
      const tw = width(ctx, s.name, BARLOW(66)), h = 78;
      K.piece(ctx, K.rect(F.M + 20, 850, tw + 44, h, { left: true, right: true, amp: 4, seed: 2510 }), { kind: 'ink', lift: 0.45, texSeed: 2511 });
      tx(ctx, s.name, F.M + 42, 850 + h * 0.82, { font: BARLOW(66), px: 66, color: C().ivory, id: 'name' });
    });
    pop(ctx, up(ts, nc + 0.3), 300, 970, () => chip(ctx, s.nameSub, F.M + 20, 946, 'signal', 'left', 2512));
    const sc = at(T, 's.sports.stampCue');
    pop(ctx, up(ts, sc, 0.35), 496, 1078, () => {
      K.piece(ctx, K.rect(F.M, 1014, COL, 128, { left: true, right: true, amp: 4, seed: 2520 }), { kind: 'ink', lift: 0.45, texSeed: 2521 });
      tx(ctx, s.stamp[0], F.M + 28, 1074, { font: BARLOW(fitBarlow(ctx, s.stamp[0], 58, COL - 56)), px: fitBarlow(ctx, s.stamp[0], 58, COL - 56), color: C().signal, id: 'stamp' });
      tx(ctx, s.stamp[1], F.M + 28, 1120, { font: MONO(28), px: 28, tracking: 2, color: C().ivory });
    });
    s.chips.forEach((c: any, i: number) => {
      const a = at(T, `s.sports.chips.${i}.cue`), y = 1158 + i * 62;
      pop(ctx, up(ts, a), 400, y + 25, () => chip(ctx, c.t, F.M, y, 'ivory', 'left', 2530 + i));
    });
    foot(ctx, s, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  closing(ctx, t, s, T, _A, _M, t0) {
    const ts = onTwos(t);
    for (let k = 1; k <= 5; k++) {
      const a = t0 + 0.1 + k * 0.1, x = F.M + (k - 1) * 84;
      withAlpha(ctx, vis(easeOut(prog(ts, a, a + 0.3))), () => {
        K.piece(ctx, K.rect(x, 520, 68, 68, { seed: 2600 + k }), { kind: 'signal', lift: 0.25, texSeed: 2610 + k });
        tx(ctx, String(k), x + 34, 556, { font: BARLOW(46), px: 46, align: 'center', baseline: 'middle', id: `close ${k}` });
      });
    }
    const lines: string[] = s.lines.map((l: any) => l.t), size = Math.min(120, Math.floor(120 * (COL - 10) / Math.max(...lines.map((l) => width(ctx, l, PLAY(120))))));
    const hc = at(T, 's.closing.highlightCue');
    lines.forEach((line, i) => {
      const a = at(T, `s.closing.lines.${i}.cue`) - 0.15, u = vis(easeOut(prog(ts, a, a + 0.35))), y = 760 + i * Math.round(size * 1.2);
      if (line === s.highlight) sweep(ctx, F.M, y, width(ctx, line, PLAY(size)), size, easeInOut(prog(t, hc - 0.3, hc + 0.2)), 2620);
      withAlpha(ctx, u, () => tx(ctx, line, F.M, y + (1 - u) * 14, { font: PLAY(size), px: size, id: `close ${line}` }));
    });
  },
};

// ---------------------------------------------------------------- registration
export function registerDB1() {
  for (const [k, fn] of Object.entries(DB1)) SCENES[`db1.${k}`] = fn;
  LAYOUT_CHECKS['db1.'] = (ctx, data) => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!, T = { cue: new Proxy({}, { get: () => 0 }), scenes: [], hit: 1e9, end: 1e9, tearOut: [1e9, 1e9] } as unknown as XTimeline;
    REC = [];
    try {
      for (const name of Object.keys(data.scenes)) {
        const start = REC.length;
        DB1[name](x, 100, data.scenes[name], T, null as unknown as Assets, { rings: [] }, 0, 100);
        for (const b of REC.slice(start)) b.id = `${name}: ${b.id}`;
      }
      return REC;
    } finally { REC = null; void ctx; }
  };
}
