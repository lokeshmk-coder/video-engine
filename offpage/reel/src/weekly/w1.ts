/**
 * OFFPAGE WEEKLY 001 — scene set "w1." for the Explainer composition (reels/weekly-001-reel.json).
 * One scene per narration line; every element waits for a word of the narration.
 *
 * WEEKLY chart types (geometry in ./geom.ts, unit-tested in scripts/weekly/test-geom.mjs):
 *   bar    (Nepal split, equipment timeline) · gauge (RBI daily floor) · grid (EU 24 of 27) · ledger (COP31)
 *
 * Editorial rules built into the drawing:
 * - every figure is read from the reel data, which test-geom.mjs checks against verification.md Rev 3;
 * - money is stamped, never counted up (a counter would suggest money flowing);
 * - COP31 shows only the UNFCCC-backed outcome (no Carbon Brief-only claims, editor decision 28 Nov);
 * - both €45 bn proposals are labelled PROPOSAL; the 30 Oct tranche is not shown in the Reel;
 * - type: Space Grotesk headlines, Inter body, IBM Plex Mono labels. No Barlow anywhere in this set;
 *   the WEEKLY series badge is the identity kit's own artwork (neutral block, never yellow).
 *
 * All text goes through tx(), so the layout check (LAYOUT_CHECKS["w1."]) can draw every scene once,
 * fully revealed, off-screen, and test each text box against the 9:16 safe zone and the 28 px minimum.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, clamp, prog, easeOut, easeInOut, onTwos, MONO, INTER, width, withAlpha } from '../draw';
import { SCENES, LAYOUT_CHECKS, CHROMES, STAGE, pop, cueOf, type SceneFn, type Box, type XTimeline } from '../discover/scenes';
import { bar, percentLabels, gauge, grid, ledger } from './geom';

const C = () => K.C;
const MUTED = () => K.brand.mix(C().ink, C().ivory, 0.35);
const SG = (px: number) => `700 ${px}px "Space Grotesk"`;
const MONO6 = (px: number) => `600 ${px}px "IBM Plex Mono"`;
const X0 = F.M, X1 = 1016, XR = F.RAIL - 16;   // text column; right edge below the rail line (y > 900)

// ---------------------------------------------------------------- text, recorded for the layout check
let REC: Box[] | null = null;
let LIVE = false;   // live recording (w2 layout check): record what is visible at a real time, reveal nothing early
const FULL = () => REC !== null && !LIVE;
const vis = (u: number) => (FULL() ? 1 : u);
type TxO = { font: string; px: number; tracking?: number; align?: 'left' | 'center' | 'right'; baseline?: 'alphabetic' | 'middle'; color?: string; id?: string };
function tx(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TxO) {
  if (REC && (!LIVE || ctx.globalAlpha > 0.02)) {
    const w = width(ctx, s, o.font, o.tracking ?? 0), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    REC.push({ id: o.id ?? s.slice(0, 28), x: x0, y: o.baseline === 'middle' ? y - o.px / 2 : y - o.px * 0.8, w, h: o.px, px: o.px });
  }
  K.text(ctx, s, x, y, { font: o.font, tracking: o.tracking ?? 0, align: o.align ?? 'left', baseline: o.baseline, color: o.color ?? C().ink });
}
/** Plex Mono chip on a paper piece. */
function chip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, kind: 'signal' | 'ink' | 'ivory', align: 'left' | 'right' = 'left', seed = 7) {
  const tw = width(ctx, s, MONO6(28), 2.5), padX = 18, h = 52, x0 = align === 'right' ? x - tw - padX * 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed }), { kind, lift: 0.25 });
  tx(ctx, s, x0 + padX, y + h / 2 + 1, { font: MONO6(28), px: 28, tracking: 2.5, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
/** Geo label: shape, not colour, separates INDIA (solid), GLOBAL (outline), INDIA × WORLD (solid + outline). */
function geoLabel(ctx: CanvasRenderingContext2D, geo: string, x: number, y: number) {
  const px = 28, h = 50, pad = 16, f = MONO6(px), tr = 3, w = (s: string) => width(ctx, s, f, tr) + pad * 2;
  const solid = (s: string, x0: number) => { ctx.fillStyle = C().ink; ctx.fillRect(x0, y, w(s), h); tx(ctx, s, x0 + pad, y + h / 2 + 1, { font: f, px, tracking: tr, baseline: 'middle', color: C().ivory }); return w(s); };
  const outline = (s: string, x0: number) => { ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(x0 + 1.5, y + 1.5, w(s) - 3, h - 3); ctx.restore(); tx(ctx, s, x0 + pad, y + h / 2 + 1, { font: f, px, tracking: tr, baseline: 'middle' }); return w(s); };
  if (geo === 'INDIA') return solid('INDIA', x);
  if (geo === 'GLOBAL') return outline('GLOBAL', x);
  if (geo === 'INDIA × WORLD') { const a = solid('INDIA', x); return a + outline('× WORLD', x + a); }
  throw new Error(`unknown geo label "${geo}"`);
}
/** Story header: geo label + story number, then the Space Grotesk headline (fitted, ≤ 2 lines). */
function storyHead(ctx: CanvasRenderingContext2D, s: any, t: number, t0: number, hp = 0) {
  const u = vis(easeOut(prog(onTwos(t), t0 + 0.15, t0 + 0.55)));
  let bottom = 0;
  withAlpha(ctx, u, () => {
    const gw = geoLabel(ctx, s.geo, X0, 232);
    tx(ctx, s.story, X0 + gw + 22, 258, { font: MONO(28), px: 28, tracking: 3, baseline: 'middle', color: MUTED() });
    const size = Math.min(76, Math.floor(76 * (X1 - X0) / Math.max(...s.headline.map((l: string) => width(ctx, l, SG(76))))));
    s.headline.forEach((l: string, i: number) => {
      const y = 382 + i * Math.round(size * 1.1);
      if (s.highlight === l) sweep(ctx, X0, y, width(ctx, l, SG(size)), size, FULL() ? 1 : hp, 900 + i);
      tx(ctx, l, X0, y + (1 - u) * 12, { font: SG(size), px: size, id: `head ${i}` });
      bottom = y + size * 0.3;
    });
  });
  return bottom || 382 + 2 * 84;
}
function sweep(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, px: number, hp: number, seed: number) {
  if (hp <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - px, (w + 40) * hp, px * 1.4); ctx.clip(); K.highlight(ctx, x - 12, y - px * 0.82, w + 24, px * 1.0, seed); ctx.restore();
}
function source(ctx: CanvasRenderingContext2D, lines: string[], a: number) {
  withAlpha(ctx, vis(a), () => lines.forEach((l, i) => tx(ctx, l, X0, STAGE.bottom - 4 - (lines.length - 1 - i) * 38, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: `source ${i}` })));
}
const at = (T: XTimeline, k: string) => cueOf(T, k);
const up = (t: number, c: number, d = 0.35) => vis(easeOut(prog(onTwos(t), c - 0.12, c + d)));

// ---------------------------------------------------------------- chart: bar (proportional segments)
function drawBar(ctx: CanvasRenderingContext2D, t: number, T: XTimeline, s: any, key: string, y: number, x0: number, x1: number, o: { h: number; percent?: boolean; lit?: number }) {
  const segs = bar(s.segments.map((g: any) => ({ key: g.key, value: g.value })), x0, x1 - x0), pct = percentLabels(segs);
  segs.forEach((g, i) => {
    const d = s.segments[i], c = d.cue ? at(T, `s.${key}.segments.${i}.cue`) : at(T, `s.${key}.cue`) + i * 0.25;
    const u = FULL() ? 1 : easeInOut(prog(t, c - 0.1, c + 0.55));
    if (u <= 0) return;
    const kind = d.fill ?? (o.lit != null ? (i === 1 && t >= o.lit ? 'signal' : i === 2 ? 'ink' : 'ivory') : 'ivory');
    K.piece(ctx, K.rect(g.x, y, Math.max(2, g.w * u), o.h, { seed: 500 + i }), { kind, lift: 0.3, texSeed: 510 + i });
    if (kind === 'ivory') { ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(g.x + 1.5, y + 1.5, g.w * u - 3, o.h - 3); ctx.restore(); }
    if (o.percent && u > 0.9) tx(ctx, pct[i], g.x + 20, y + o.h / 2 + 2, { font: SG(40), px: 40, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink, id: `${key} ${pct[i]}` });
    // labels under the bar: first left-aligned at its segment, last right-aligned to the bar end, middle at its segment
    const lu = vis(easeOut(prog(onTwos(t), c + 0.3, c + 0.6))), last = i === segs.length - 1 && segs.length > 1;
    const lx = last ? x1 : g.x, al = last ? 'right' : 'left';
    withAlpha(ctx, lu, () => {
      tx(ctx, d.label, lx, y + o.h + 44, { font: MONO6(28), px: 28, tracking: 2, align: al, id: `${key} label ${i}` });
      const sub = d.sub ?? d.years;
      if (sub) tx(ctx, sub, lx, y + o.h + 84, { font: MONO(28), px: 28, tracking: 2, align: al, color: MUTED(), id: `${key} sub ${i}` });
    });
  });
  return { segs, bottom: y + o.h + 96 };
}

// ---------------------------------------------------------------- chart: gauge (share of the full requirement)
function drawGauge(ctx: CanvasRenderingContext2D, t: number, T: XTimeline, g: any, y: number, x0: number, x1: number) {
  const c = at(T, 's.rbi.gauge.cue'), u = FULL() ? 1 : easeInOut(prog(t, c, c + 0.6)), h = 84;
  const G = gauge(g.from, g.to, u, x0, x1 - x0), Gfrom = gauge(g.from, g.to, 0, x0, x1 - x0);
  // full requirement (100%): outline; the fill is the daily minimum
  ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(x0 + 1.5, y + 1.5, G.width - 3, h - 3); ctx.restore();
  K.piece(ctx, K.rect(x0, y, G.fillW, h, { seed: 610 }), { kind: u >= 1 ? 'signal' : 'ink', lift: 0.25, texSeed: 611 });
  tx(ctx, `${Math.round(G.pct)}%`, x0 + G.fillW - 18, y + h / 2 + 2, { font: SG(44), px: 44, align: 'right', baseline: 'middle', color: u >= 1 ? C().ink : C().ivory, id: 'gauge pct' });
  // the old floor stays marked once the bar has moved
  if (u > 0) withAlpha(ctx, vis(u), () => {
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(x0 + Gfrom.fillW, y - 30); ctx.lineTo(x0 + Gfrom.fillW, y + h + 8); ctx.stroke(); ctx.restore();
    tx(ctx, `${g.fromLabel} ${g.from}%`, x0 + Gfrom.fillW, y - 42, { font: MONO6(28), px: 28, tracking: 2, align: 'right', id: 'gauge from' });
  });
  withAlpha(ctx, vis(easeOut(prog(onTwos(t), c + 0.5, c + 0.8))), () => tx(ctx, `${g.toLabel} · ${g.to}%`, x0, y + h + 46, { font: MONO6(28), px: 28, tracking: 2, id: 'gauge to' }));
  tx(ctx, g.caption, x0, y + h + 88, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'gauge caption' });
  return y + h + 100;
}

// ---------------------------------------------------------------- chart: grid (k of n units)
function drawGrid(ctx: CanvasRenderingContext2D, t: number, T: XTimeline, g: any, y: number) {
  const c = at(T, 's.eu.grid.cue'), cell = 56, gap = 10, cells = grid(g.n, g.k, g.cols, X0, y, cell, gap);
  for (const q of cells) {
    const fu = FULL() ? 1 : easeOut(prog(onTwos(t), c + q.i * 0.035, c + q.i * 0.035 + 0.2));
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(q.x + 1.5, q.y + 1.5, cell - 3, cell - 3); ctx.restore();
    if (q.filled && fu > 0) { const s = cell * fu; ctx.fillStyle = C().ink; ctx.fillRect(q.x + (cell - s) / 2, q.y + (cell - s) / 2, s, s); }
  }
  const gx = X0 + g.cols * (cell + gap) + 22, cu = vis(easeOut(prog(onTwos(t), c + 0.6, c + 0.9)));
  withAlpha(ctx, cu, () => {
    tx(ctx, g.count, gx, y + 62, { font: SG(56), px: 56, id: 'grid count' });
    g.countSub.forEach((l: string, i: number) => tx(ctx, l, gx, y + 112 + i * 38, { font: MONO6(28), px: 28, tracking: 1, id: `grid sub ${i}` }));
  });
  const rows = Math.ceil(g.n / g.cols), bottom = y + rows * (cell + gap);
  tx(ctx, g.caption, X0, bottom + 34, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'grid caption' });
  return bottom + 50;
}

// ---------------------------------------------------------------- chart: ledger (status cards)
function drawLedger(ctx: CanvasRenderingContext2D, t: number, T: XTimeline, rows: any[], y: number) {
  const lh = 50, cards = ledger(rows.map((r) => r.text.length), y, { pad: 22, tagH: 52, lh, gap: 20 });
  rows.forEach((r, i) => {
    const c = at(T, `s.cop31.ledger.${i}.cue`), u = up(t, c), { y: cy, h } = cards[i];
    pop(ctx, u, 540, cy + h / 2, () => {
      K.piece(ctx, K.rect(X0, cy, X1 - X0, h, { left: true, right: true, amp: 4, seed: 700 + i }), { kind: 'ivory', lift: 0.45, texSeed: 710 + i });
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(X0 + 1.5, cy + 1.5, X1 - X0 - 3, h - 3); ctx.restore();
      chip(ctx, r.tag, X0 + 22, cy + 22, r.style === 'adopted' ? 'ink' : r.style === 'phased' ? 'signal' : 'ivory', 'left', 720 + i);
      r.text.forEach((l: string, k: number) => tx(ctx, l, X0 + 24, cy + 22 + 52 + 14 + lh * k + 34, { font: INTER(38, 600), px: 38, id: `ledger ${i}.${k}` }));
      if (r.strike) {
        const su = FULL() ? 1 : easeInOut(prog(t, c + 0.35, c + 0.65));
        ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
        r.text.forEach((l: string, k: number) => {
          if (k > 0) return;   // strike the decision's name only; the qualifier stays readable
          const f = su; if (f <= 0) return;
          const ly = cy + 22 + 52 + 14 + lh * k + 34 - 13, lw = width(ctx, l, INTER(38, 600));
          ctx.beginPath(); ctx.moveTo(X0 + 18, ly); ctx.lineTo(X0 + 18 + (lw + 14) * f, ly); ctx.stroke();
        });
        ctx.restore();
      }
    });
  });
  return cards.at(-1)!.y + cards.at(-1)!.h;
}

// ---------------------------------------------------------------- scenes
const W1: Record<string, SceneFn> = {
  open(ctx, t, s, T) {
    K.piece(ctx, K.rect(-40, 210, 1160, 1400, { top: true, amp: 10, seed: 801 }), { kind: 'ink', lift: 0.2, texSeed: 802 });
    const ts = onTwos(t);
    s.title.forEach((l: string, i: number) => {
      const c = at(T, `s.open.titleCues.${i}`), u = vis(easeOut(prog(ts, c - 0.1, c + 0.25))), y = 560 + i * 190, size = 120;
      if (u <= 0) return;
      const w = width(ctx, l, SG(size));
      ctx.save(); ctx.translate(0, (1 - u) * 30); ctx.globalAlpha = Math.min(1, u * 1.6);
      K.piece(ctx, K.rect(X0 - 16, y - size * 0.95, w + 56, size * 1.25, { left: true, right: true, amp: 6, seed: 810 + i }), { kind: 'ivory', lift: 0.6, texSeed: 820 + i });
      tx(ctx, l, X0 + 12, y, { font: SG(size), px: size, id: `open ${i}` });
      ctx.restore();
    });
    withAlpha(ctx, up(t, at(T, 's.open.strapCue')), () => tx(ctx, s.strap, X0, 1240, { font: MONO6(28), px: 28, tracking: 3, color: C().signal, id: 'strap' }));
  },

  nepal(ctx, t, s, T, _A, _M, t0) {
    const hc = at(T, 's.nepal.highlightCue');
    storyHead(ctx, s, t, t0, easeInOut(prog(t, hc, hc + 0.45)));
    drawBar(ctx, t, T, s.bar, 'nepal.bar', 640, X0, X1, { h: 110, percent: true });
    const tc = at(T, 's.nepal.tagCue');
    pop(ctx, up(t, tc), 300, 950, () => chip(ctx, s.tag, X0, 920, 'ink', 'left', 830));
    source(ctx, s.sources, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  equipment(ctx, t, s, T, _A, _M, t0) {
    storyHead(ctx, s, t, t0);
    const fc = at(T, 's.equipment.figureCue');
    withAlpha(ctx, up(t, fc), () => { tx(ctx, s.figure, X0, 690, { font: SG(96), px: 96, id: 'figure' }); tx(ctx, s.figureSub, X0, 740, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'figure sub' }); });
    const sc = at(T, 's.equipment.stampCue');
    pop(ctx, up(t, sc), 400, 815, () => { ctx.save(); ctx.translate(X0 + 300, 815); ctx.rotate(-0.025); ctx.translate(-X0 - 300, -815); chip(ctx, s.stamp, X0, 790, 'signal', 'left', 840); ctx.restore(); });
    drawBar(ctx, t, T, s.timeline, 'equipment.timeline', 930, X0, XR, { h: 70, lit: at(T, 's.equipment.timeline.litCue') });
    withAlpha(ctx, up(t, at(T, 's.equipment.timeline.cue') + 0.6), () => tx(ctx, s.timeline.caption, X0, 1150, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'timeline caption' }));
    const tc = at(T, 's.equipment.tagCue');
    pop(ctx, up(t, tc), 300, 1225, () => chip(ctx, s.tag, X0, 1200, 'ink', 'left', 845));
    source(ctx, s.sources, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  rbi(ctx, t, s, T, _A, _M, t0) {
    storyHead(ctx, s, t, t0);
    drawGauge(ctx, t, T, s.gauge, 680, X0, X1);
    const ac = at(T, 's.rbi.averageCue');
    pop(ctx, up(t, ac), 400, 905, () => chip(ctx, s.average, X0, 880, 'ivory', 'left', 850));
    const dc = at(T, 's.rbi.dateCue');
    pop(ctx, up(t, dc), 400, 990, () => chip(ctx, s.dateChip, X0, 965, 'signal', 'left', 851));
    s.nots.forEach((n: any, i: number) => { const c = at(T, `s.rbi.nots.${i}.cue`); pop(ctx, up(t, c), 400, 1075 + i * 72, () => chip(ctx, n.t, X0, 1050 + i * 72, 'ink', 'left', 852 + i)); });
    source(ctx, s.sources, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  cop31(ctx, t, s, T, _A, _M, t0) {
    storyHead(ctx, s, t, t0);
    drawLedger(ctx, t, T, s.ledger, 600);
    source(ctx, s.sources, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  eu(ctx, t, s, T, _A, _M, t0) {
    storyHead(ctx, s, t, t0);
    const gb = drawGrid(ctx, t, T, s.grid, 580);
    const lc = at(T, 's.eu.loan.cue'), L = s.loan, cy = gb + 20, ch = 250;
    pop(ctx, up(t, lc), 400, cy + ch / 2, () => {
      K.piece(ctx, K.rect(X0, cy, XR - X0, ch, { left: true, amp: 4, seed: 860 }), { kind: 'ivory', lift: 0.5, texSeed: 861 });
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(X0 + 1.5, cy + 1.5, XR - X0 - 3, ch - 3); ctx.restore();
      tx(ctx, L.date, X0 + 24, cy + 46, { font: MONO6(28), px: 28, tracking: 1, id: 'loan date' });
      tx(ctx, L.amount, X0 + 24, cy + 108, { font: SG(60), px: 60, id: 'loan amount' });
      tx(ctx, L.line, X0 + 24, cy + 156, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'loan line' });
      chip(ctx, L.status, X0 + 22, cy + 178, 'ink', 'left', 862);
    });
    const tc = at(T, 's.eu.tagCue');
    pop(ctx, up(t, tc), 300, cy + ch + 48, () => chip(ctx, s.tag, X0, cy + ch + 22, 'signal', 'left', 863));
    const bc = at(T, 's.eu.budget.cue');
    withAlpha(ctx, up(t, bc), () => { tx(ctx, s.budget.t, X0, cy + ch + 136, { font: SG(40), px: 40, id: 'budget' }); tx(ctx, s.budget.sub, X0, cy + ch + 176, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'budget sub' }); });
    source(ctx, s.sources, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  },

  close(ctx, t, s, T) {
    K.piece(ctx, K.rect(-40, 210, 1160, 1400, { top: true, amp: 10, seed: 901 }), { kind: 'ink', lift: 0.2, texSeed: 902 });
    const rc = at(T, 's.close.rowsCue');
    s.rows.forEach((r: any, i: number) => {
      const u = up(t, rc + i * 0.12), y = 330 + i * 92;
      withAlpha(ctx, u, () => {
        ctx.save(); ctx.strokeStyle = C().ivory; ctx.lineWidth = 3; ctx.strokeRect(X0 + 1.5, y - 34, 40, 40); ctx.restore();
        tx(ctx, r.t, X0 + 64, y, { font: SG(40), px: 40, color: C().ivory, id: `row ${i}` });
        tx(ctx, r.s, X1, y - 4, { font: MONO6(28), px: 28, tracking: 2, align: 'right', color: C().ivory, id: `row ${i} status` });
      });
    });
    withAlpha(ctx, up(t, at(T, 's.close.fewCue')), () => tx(ctx, s.few, X0, 860, { font: SG(52), px: 52, color: K.brand.mix(C().ivory, C().ink, 0.25), id: 'few' }));
    const hc = at(T, 's.close.headCue'), size = 100;
    s.headline.forEach((l: string, i: number) => {
      const y = 1040 + i * 112, u = up(t, hc + i * 0.2);
      if (i === 1) sweep(ctx, X0, y, width(ctx, l, SG(size)), size, FULL() ? 1 : easeInOut(prog(t, hc + 0.5, hc + 0.95)), 920);
      withAlpha(ctx, u, () => tx(ctx, l, X0, y, { font: SG(size), px: size, color: i === 1 ? C().ink : C().ivory, id: `close ${i}` }));
    });
  },
};
// ---------------------------------------------------------------- WEEKLY chrome: the kit's series badge, never yellow
function weeklyChrome(ctx: CanvasRenderingContext2D, d: any, A: Assets) {
  K.piece(ctx, K.shape([{ x: -40, y: -60 }, { x: 1120, y: -60 }, { x: 1120, y: 100, torn: true, amp: 7, core: 8, seed: 201 }, { x: -40, y: 108 }]), { kind: 'ink', lift: 0.35, texSeed: 5 });
  K.piece(ctx, K.shape([{ x: -40, y: 1548, torn: true, amp: 12, core: 12, seed: 203 }, { x: 1120, y: 1532 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
  K.piece(ctx, K.shape([{ x: 760, y: 2000 }, { x: 840, y: 1870, torn: true, amp: 14, core: 12, seed: 33 }, { x: 1120, y: 1740 }, { x: 1120, y: 2000 }]), { kind: 'signal', lift: 0.6, texSeed: 4 });
  const img = A?.images?.weeklyBadge;
  if (!img) throw new Error('WEEKLY badge image missing (reels/<id>.json "images": weeklyBadge)');
  const bh = 52, bw = bh * img.width / img.height;
  ctx.drawImage(img, F.M, 128, bw, bh);
  K.text(ctx, d.masthead.issue, F.R, 166, { font: MONO(28), tracking: 3, align: 'right', color: C().ink });
  ctx.fillStyle = C().ink; ctx.fillRect(F.M, 200, F.R - F.M, 4);
}

// ---------------------------------------------------------------- registration
export function registerW1() {
  for (const [k, fn] of Object.entries(W1)) SCENES[`w1.${k}`] = fn;
  CHROMES['w1.'] = weeklyChrome;
  LAYOUT_CHECKS['w1.'] = (ctx, data) => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!, T = { cue: new Proxy({}, { get: () => 0 }), scenes: [], hit: 1e9, end: 1e9, tearOut: [1e9, 1e9] } as unknown as XTimeline;
    REC = [];
    try {
      for (const name of Object.keys(data.scenes)) {
        const start = REC.length;
        W1[name](x, 100, data.scenes[name], T, null as unknown as Assets, { rings: [] }, 0, 100);
        const mine = REC.slice(start);
        for (const b of mine) b.id = `${name}: ${b.id}`;
        for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) {
          const a = mine[i], b = mine[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ox > 2 && oy > 2) throw new Error(`WEEKLY layout: text overlaps — "${a.id}" and "${b.id}"`);
        }
      }
      return REC;
    } finally { REC = null; void ctx; void clamp; }
  };
}

// ---------------------------------------------------------------- shared with the documentary set (w2.)
/** Start/stop recording text boxes. live: record only text visible at the drawn time (no early reveal). */
export function recordText(boxes: Box[] | null, live = false) { REC = boxes; LIVE = live; }
export { tx, chip, geoLabel, sweep, source, drawBar, drawGauge, drawGrid, at, up, vis, SG, MONO6, MUTED, X0, X1, XR, weeklyChrome };
