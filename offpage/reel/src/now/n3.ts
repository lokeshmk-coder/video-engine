/**
 * THE WORLD IN FIVE — BY OFFPAGE, Episode 001: scene set "n3." for the Explainer composition
 * (reels/now-003-world-in-five-001.json). One scene per narration line, each a fresh paper sheet
 * torn in over the last (scenes.ts). Every element waits for a word of the narration.
 *
 * Editorial rules built into the drawing:
 * - no photographs, footage, maps or third-party marks: typography and paper-kit shapes only;
 * - every figure on screen is one the narration states or one the research file records from a
 *   named source, and each story sheet carries its source line;
 * - no charts of invented data: figures are cards, the 9–6 vote is counted squares (15 judges).
 *
 * All text goes through tx(), so the layout check can draw every scene once off-screen and test
 * each text box against the safe zone and the minimum size (LAYOUT_CHECKS["n3."]).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, prog, easeOut, easeInOut, onTwos, MONO, BARLOW, wrap, width, withAlpha } from '../draw';
import { SCENES, LAYOUT_CHECKS, PLAY, STAGE, header, noteLine, pop, torn, cueOf, type SceneFn, type Box, type XTimeline } from '../discover/scenes';

const C = () => K.C;
const MUTED = () => K.brand.mix(C().ink, C().ivory, 0.35);
const TEXT_R = F.RAIL;   // every text box stays left of the rail line, above and below y 900
const COL = TEXT_R - F.M;

// ---------------------------------------------------------------- text, recorded for the layout check
let REC: Box[] | null = null;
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
/** Largest Barlow size (<= max) at which s fits in w. */
const fitBarlow = (ctx: CanvasRenderingContext2D, s: string, max: number, w: number) => Math.min(max, Math.floor(max * w / width(ctx, s, BARLOW(max))));
/** A figure card: big Barlow figure over a wrapped mono label. */
function stat(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fig: string, lab: string, kind: 'ivory' | 'signal' | 'ink', seed: number, max = 150) {
  K.piece(ctx, K.rect(x, y, w, h, { top: true, bottom: true, amp: 4, seed }), { kind, lift: 0.5, texSeed: seed + 1 });
  const fg = kind === 'ink' ? C().ivory : C().ink, lines = wrap(ctx, lab, MONO(28), w - 56), lh = 36;
  const size = fitBarlow(ctx, fig, max, w - 56), labTop = y + h - 28 - (lines.length - 1) * lh;
  tx(ctx, fig, x + 28, Math.min(y + 28 + size * 0.86, labTop - 46), { font: BARLOW(size), px: size, color: fg, id: `fig ${fig}` });
  lines.forEach((l, i) => tx(ctx, l, x + 28, labTop + i * lh, { font: MONO(28), px: 28, tracking: 2, color: kind === 'ink' ? K.brand.mix(C().ivory, C().ink, 0.25) : MUTED(), id: `label ${l.slice(0, 16)}` }));
}
/** Five torn squares 1–5, the current story in signal yellow (the format's running marker). */
function marker(ctx: CanvasRenderingContext2D, n: number, t: number, t0: number) {
  const ts = onTwos(t);
  withAlpha(ctx, easeOut(prog(ts, t0 + 0.2, t0 + 0.5)), () => {
    for (let k = 1; k <= 5; k++) {
      const x = F.M + (k - 1) * 70, y = 392, kind = k === n ? 'signal' : k < n ? 'ink' : 'shade';
      K.piece(ctx, K.rect(x, y, 56, 56, { seed: 300 + k }), { kind, lift: 0.2, texSeed: 301 + k });
      tx(ctx, String(k), x + 28, y + 30, { font: BARLOW(38), px: 38, align: 'center', baseline: 'middle', color: k < n ? C().ivory : C().ink });
    }
  });
}
/** Large Playfair lines, scaled to fit the column; one line can carry the highlight. */
function bigLines(ctx: CanvasRenderingContext2D, lines: string[], at: (i: number) => number, t: number, o: { max: number; y0: number; hl?: string; hlAt?: number; color?: string; hlSeed?: number }) {
  const ts = onTwos(t), maxW = COL - 10;
  const size = Math.min(o.max, Math.floor(o.max * maxW / Math.max(...lines.map((l) => width(ctx, l, PLAY(o.max))))));
  lines.forEach((line, i) => {
    const u = easeOut(prog(ts, at(i), at(i) + 0.35)), y = o.y0 + i * Math.round(size * 1.18);
    if (o.hl && line === o.hl && o.hlAt != null) {
      const hp = easeInOut(prog(t, o.hlAt, o.hlAt + 0.5));
      if (hp > 0) { const w = width(ctx, line, PLAY(size)); ctx.save(); ctx.beginPath(); ctx.rect(F.M - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, F.M - 12, y - size * 0.8, w + 24, size, o.hlSeed ?? 13); ctx.restore(); }
    }
    const onHl = o.hl && line === o.hl && o.hlAt != null && t >= o.hlAt + 0.1;
    withAlpha(ctx, u, () => tx(ctx, line, F.M, y + (1 - u) * 14, { font: PLAY(size), px: size, color: onHl ? C().ink : (o.color ?? C().ink) }));
  });
  return size;
}
const at = (T: XTimeline, k: string) => cueOf(T, k);
const up = (ts: number, a: number, d = 0.3) => easeOut(prog(ts, a - 0.1, a + d));

// ---------------------------------------------------------------- scenes
const N3: Record<string, SceneFn> = {
  opening(ctx, t, s, T, _A, _M, t0) {
    void t0;
    const ts = onTwos(t);
    // title: already arriving on frame 0
    const tu = easeOut(prog(ts, 0, 0.5));
    withAlpha(ctx, tu, () => {
      const size = fitBarlow(ctx, s.title[0], 210, COL);
      s.title.forEach((l: string, i: number) => tx(ctx, l, F.M - 4, 420 + i * Math.round(size * 0.92) + (1 - tu) * 16, { font: BARLOW(size), px: size, id: `title ${i}` }));
    });
    const sc = at(T, 's.opening.strapCue');
    pop(ctx, up(ts, sc), 400, 675, () => chip(ctx, s.strap, F.M, 650, 'signal', 'left', 31));
    // the five stories of the week, one row each
    s.rows.forEach((r: string, i: number) => {
      const a = sc + 0.25 + i * 0.32, y = 762 + i * 108, u = easeOut(prog(ts, a, a + 0.3));
      pop(ctx, u, 300, y + 40, () => {
        K.piece(ctx, K.rect(F.M, y, 80, 80, { seed: 40 + i }), { kind: i === 0 ? 'signal' : 'ink', lift: 0.3, texSeed: 41 + i });
        tx(ctx, String(i + 1), F.M + 40, y + 43, { font: BARLOW(60), px: 60, align: 'center', baseline: 'middle', color: i === 0 ? C().ink : C().ivory });
        tx(ctx, r, F.M + 112, y + 62, { font: BARLOW(76), px: 76 });
      });
    });
    const wc = at(T, 's.opening.weekCue');
    withAlpha(ctx, easeOut(prog(t, wc, wc + 0.4)), () => tx(ctx, s.week, F.M, STAGE.bottom - 4, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'week' }));
  },

  ukraine(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0); marker(ctx, 1, t, t0);
    const ts = onTwos(t), cw = (COL - 24) / 2;
    const dc = at(T, 's.ukraine.dronesCue'), mc = at(T, 's.ukraine.missilesCue');
    pop(ctx, up(ts, dc), F.M + cw / 2, 580, () => stat(ctx, F.M, 480, cw, 200, s.drones[0], s.drones[1], 'ivory', 1200, 130));
    pop(ctx, up(ts, mc), F.M + cw * 1.5 + 24, 580, () => stat(ctx, F.M + cw + 24, 480, cw, 200, s.missiles[0], s.missiles[1], 'ivory', 1210, 130));
    const bc = at(T, 's.ukraine.bridgesCue');
    pop(ctx, up(ts, bc), 496, 752, () => {
      K.piece(ctx, K.rect(F.M, 702, COL, 100, { left: true, right: true, amp: 4, seed: 1220 }), { kind: 'ink', lift: 0.4, texSeed: 1221 });
      tx(ctx, s.bridges[0], F.M + 28, 782, { font: BARLOW(96), px: 96, color: C().signal });
      tx(ctx, s.bridges[1], F.M + 100, 762, { font: MONO(30), px: 30, tracking: 2, baseline: 'middle', color: C().ivory });
    });
    // the death toll: official Ukrainian figures, in the order they were reported
    const top = 826, rows = s.toll.rows, rh = 104, h = 76 + rows.length * rh;
    const t1 = at(T, 's.ukraine.toll.rows.0.cue');
    pop(ctx, up(ts, t1, 0.35), 496, top + h / 2, () => {
      K.piece(ctx, K.rect(F.M, top, COL, h, { top: true, bottom: true, amp: 4, seed: 1230 }), { kind: 'ivory', lift: 0.5, texSeed: 1231 });
      tx(ctx, s.toll.label, F.M + 28, top + 50, { font: MONO(28), px: 28, tracking: 2, color: MUTED() });
    });
    rows.forEach((r: any, i: number) => {
      const a = at(T, `s.ukraine.toll.rows.${i}.cue`), y = top + 76 + i * rh, u = up(ts, a, 0.35), last = i === rows.length - 1;
      withAlpha(ctx, u, () => {
        if (last) { const hp = easeInOut(prog(t, a + 0.2, a + 0.7)); if (hp > 0) { ctx.save(); ctx.beginPath(); ctx.rect(F.M + 12, y, (COL - 24) * hp, rh - 8); ctx.clip(); K.highlight(ctx, F.M + 14, y + 6, COL - 28, rh - 20, 1240); ctx.restore(); } }
        tx(ctx, r.who, F.M + 28, y + 40, { font: MONO(28), px: 28, tracking: 2, color: last ? C().ink : MUTED() });
        tx(ctx, r.what, F.M + 28, y + 84, { font: BARLOW(50), px: 50 });
        tx(ctx, r.n, TEXT_R - 28, y + 86, { font: BARLOW(96), px: 96, align: 'right' });
      });
    });
    const rc = at(T, 's.ukraine.farCue');
    pop(ctx, up(ts, rc), 496, top + h + 46, () => chip(ctx, s.far, 496, top + h + 22, 'ink', 'center', 1250));
    noteLine(ctx, s.source, easeOut(prog(t, dc, dc + 0.4)));
  },

  markets(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0); marker(ctx, 2, t, t0);
    const ts = onTwos(t), gc = at(T, 's.markets.globalCue');
    pop(ctx, up(ts, gc), 496, 600, () => stat(ctx, F.M, 480, COL, 250, s.global[0], s.global[1], 'ivory', 1300, 170));
    const tc = at(T, 's.markets.taiwanCue'), top = 756, h = 356;
    pop(ctx, up(ts, tc), 496, top + h / 2, () => {
      K.piece(ctx, K.rect(F.M, top, COL, h, { top: true, bottom: true, amp: 4, seed: 1310 }), { kind: 'ivory', lift: 0.55, texSeed: 1311 });
      tx(ctx, s.taiwan.label, F.M + 28, top + 52, { font: MONO(28), px: 28, tracking: 2, color: MUTED() });
      const size = fitBarlow(ctx, s.taiwan.fig, 230, COL - 200);
      const hp = easeInOut(prog(t, tc + 0.5, tc + 1.0)), fw = width(ctx, s.taiwan.fig, BARLOW(size));
      if (hp > 0) { ctx.save(); ctx.beginPath(); ctx.rect(F.M + 10, top + 70, (fw + 40) * hp, size); ctx.clip(); K.highlight(ctx, F.M + 16, top + 80, fw + 28, size * 0.86, 1312); ctx.restore(); }
      tx(ctx, s.taiwan.fig, F.M + 28, top + 70 + size * 0.84, { font: BARLOW(size), px: size });
      // a plain down arrow (direction only, not data)
      const ax = TEXT_R - 90, ay0 = top + 90, ay1 = top + 250;
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay0); ctx.lineTo(ax, ay1); ctx.moveTo(ax - 40, ay1 - 44); ctx.lineTo(ax, ay1); ctx.lineTo(ax + 40, ay1 - 44); ctx.stroke(); ctx.restore();
      tx(ctx, s.taiwan.when, F.M + 28, top + h - 26, { font: MONO(28), px: 28, tracking: 2, color: MUTED() });
    });
    const wc = at(T, 's.markets.worstCue');
    pop(ctx, up(ts, wc), 496, top + h + 41, () => chip(ctx, s.worst, 496, top + h + 16, 'signal', 'center', 1320));
    s.fears.forEach((f: any, i: number) => {
      const a = at(T, `s.markets.fears.${i}.cue`), y = top + h + 88 + i * 62;
      pop(ctx, up(ts, a), 400, y + 25, () => chip(ctx, f.t, F.M, y, 'ink', 'left', 1330 + i));
    });
    noteLine(ctx, s.source, easeOut(prog(t, gc, gc + 0.4)));
  },

  anthropic(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0); marker(ctx, 3, t, t0);
    const ts = onTwos(t), rc = at(T, 's.anthropic.recordCue');
    pop(ctx, up(ts, rc), 300, 505, () => chip(ctx, s.record, F.M, 480, 'signal', 'left', 1400));
    const sign = (c: string, y: number, u: number) => withAlpha(ctx, u, () => tx(ctx, c, F.M + 40, y, { font: BARLOW(84), px: 84, align: 'center', id: `sign ${c}` }));
    const rows = s.sum, ys = [556, 806, 1056], h = 210;
    rows.forEach((r: any, i: number) => {
      const a = at(T, `s.anthropic.sum.${i}.cue`), u = up(ts, a, 0.35);
      if (i > 0) sign(i === 1 ? '+' : '=', ys[i] - 2, u);
      pop(ctx, u, 540, ys[i] + h / 2, () => stat(ctx, F.M + 96, ys[i], COL - 96, h, r.fig, r.label, i === 2 ? 'signal' : 'ivory', 1410 + i * 5, 140));
    });
    noteLine(ctx, s.source, easeOut(prog(t, rc, rc + 0.4)));
  },

  myanmar(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0); marker(ctx, 4, t, t0);
    const ts = onTwos(t), cc = at(T, 's.myanmar.courtCue');
    pop(ctx, up(ts, cc, 0.35), 496, 560, () => {
      K.piece(ctx, K.rect(F.M, 476, COL, 170, { top: true, amp: 4, seed: 1500 }), { kind: 'ink', lift: 0.45, texSeed: 1501 });
      tx(ctx, s.court, F.M + 28, 548, { font: BARLOW(fitBarlow(ctx, s.court, 64, COL - 56)), px: fitBarlow(ctx, s.court, 64, COL - 56), color: C().ivory });
      tx(ctx, s.case, F.M + 28, 610, { font: MONO(28), px: 28, tracking: 2, color: K.brand.mix(C().ivory, C().ink, 0.25) });
    });
    const vc = at(T, 's.myanmar.voteCue'), vu = up(ts, vc, 0.35);
    pop(ctx, vu, 300, 800, () => tx(ctx, s.vote, F.M - 4, 900, { font: BARLOW(250), px: 250 }));
    // fifteen judges: nine for, six against
    for (let k = 0; k < 15; k++) {
      const a = vc + 0.3 + k * 0.06, u = easeOut(prog(ts, a, a + 0.2)), x = F.M + k * 58, y = 940;
      if (u > 0) withAlpha(ctx, u, () => K.piece(ctx, K.rect(x, y, 46, 46, { seed: 1510 + k }), { kind: k < 9 ? 'signal' : 'ink', lift: 0.2, texSeed: 1530 + k }));
    }
    withAlpha(ctx, easeOut(prog(ts, vc + 1.2, vc + 1.6)), () => tx(ctx, s.voteLabel, F.M, 1030, { font: MONO(28), px: 28, tracking: 2, color: MUTED() }));
    s.chips.forEach((c: any, i: number) => {
      const a = at(T, `s.myanmar.chips.${i}.cue`), y = 1078 + i * 70;
      pop(ctx, up(ts, a), 496, y + 25, () => chip(ctx, c.t, F.M, y, i === 0 ? 'signal' : 'ink', 'left', 1550 + i));
    });
    noteLine(ctx, s.source, easeOut(prog(t, cc, cc + 0.4)));
  },

  gaza(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0); marker(ctx, 5, t, t0);
    const ts = onTwos(t);
    s.limits.forEach((c: any, i: number) => {
      const a = at(T, `s.gaza.limits.${i}.cue`), y = 482 + i * 70;
      pop(ctx, up(ts, a), 400, y + 25, () => chip(ctx, c.t, F.M, y, i === 2 ? 'signal' : 'ink', 'left', 1600 + i));
    });
    const dc = at(T, 's.gaza.displacedCue');
    pop(ctx, up(ts, dc, 0.35), 496, 840, () => stat(ctx, F.M, 700, COL, 290, s.displaced[0], s.displaced[1], 'ivory', 1610, 210));
    // rain on the shelters (drawn marks, not data)
    const rc = at(T, 's.gaza.rainCue'), top = 1016, h = 230;
    pop(ctx, up(ts, rc, 0.35), 496, top + h / 2, () => {
      K.piece(ctx, K.rect(F.M, top, COL, h, { top: true, bottom: true, amp: 4, seed: 1620 }), { kind: 'ink', lift: 0.45, texSeed: 1621 });
      ctx.save(); ctx.strokeStyle = withA(C().ivory, 0.55); ctx.lineWidth = 4; ctx.lineCap = 'round';
      const fall = (t - rc) * 140;
      for (let k = 0; k < 26; k++) {
        const x = F.M + 30 + ((k * 97) % (COL - 60)), y = top + 76 + ((k * 53 + fall) % 80);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 26); ctx.stroke();
      }
      ctx.restore();
      // three tent shapes
      for (let k = 0; k < 3; k++) {
        const cx = F.M + 140 + k * 300, by = top + h - 40;
        K.piece(ctx, K.shape([{ x: cx - 110, y: by }, { x: cx, y: by - 70 }, { x: cx + 110, y: by }], 1630 + k), { kind: k === 1 ? 'signal' : 'ivory', lift: 0.3, texSeed: 1640 + k });
      }
      tx(ctx, s.rain, F.M + 28, top + 52, { font: MONO(28), px: 28, tracking: 2, color: C().ivory });
    });
    noteLine(ctx, s.source, easeOut(prog(t, dc, dc + 0.4)));
  },

  close(ctx, t, s, T, _A, _M, t0) {
    const ts = onTwos(t);
    for (let k = 1; k <= 5; k++) {
      const a = t0 + 0.1 + k * 0.12, x = F.M + (k - 1) * 84;
      withAlpha(ctx, easeOut(prog(ts, a, a + 0.3)), () => {
        K.piece(ctx, K.rect(x, 520, 68, 68, { seed: 1700 + k }), { kind: 'signal', lift: 0.25, texSeed: 1710 + k });
        tx(ctx, String(k), x + 34, 556, { font: BARLOW(46), px: 46, align: 'center', baseline: 'middle' });
      });
    }
    const hc = at(T, 's.close.highlightCue');
    bigLines(ctx, s.lines.map((l: any) => l.t), (i) => at(T, `s.close.lines.${i}.cue`) - 0.15, t, { max: 96, y0: 720, hl: s.highlight, hlAt: hc - 0.3, hlSeed: 1720 });
  },

  signoff(ctx, t, s, T, _A, _M, t0) {
    K.piece(ctx, K.rect(-40, 236, 1160, 1150, { top: true, bottom: true, amp: 10, seed: 1800 }), { kind: 'ink', lift: 0.4, texSeed: 1801 });
    const ts = onTwos(t), u = easeOut(prog(ts, t0 + 0.1, t0 + 0.45));
    const size = fitBarlow(ctx, s.title[0], 200, COL);
    withAlpha(ctx, u, () => s.title.forEach((l: string, i: number) => tx(ctx, l, F.M - 4, 700 + i * Math.round(size * 0.92) + (1 - u) * 14, { font: BARLOW(size), px: size, color: i === 1 ? C().signal : C().ivory, id: `signoff ${i}` })));
    const bc = at(T, 's.signoff.byCue');
    withAlpha(ctx, easeOut(prog(ts, bc - 0.1, bc + 0.3)), () => tx(ctx, s.by, F.M, 700 + 2 * Math.round(size * 0.92) + 10, { font: MONO(40), px: 40, tracking: 6, color: C().ivory }));
  },

  tagline(ctx, t, s, _T, _A, _M, t0) {
    K.piece(ctx, K.rect(-40, 236, 1160, 1150, { top: true, bottom: true, amp: 10, seed: 1900 }), { kind: 'ink', lift: 0.4, texSeed: 1901 });
    bigLines(ctx, s.lines, (i) => t0 + 0.05 + i * 0.25, t, { max: 120, y0: 800, hl: s.highlight, hlAt: t0 + 0.5, color: C().ivory, hlSeed: 1902 });
  },
};
function withA(hex: string, a: number) { return K.brand.mix(hex, C().ink, 1 - a); }
void torn;

// ---------------------------------------------------------------- registration
export function registerN3() {
  for (const [k, fn] of Object.entries(N3)) SCENES[`n3.${k}`] = fn;
  LAYOUT_CHECKS['n3.'] = (ctx, data) => {
    // draw every scene once, fully revealed, off-screen, recording each text box
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!, T = { cue: new Proxy({}, { get: () => 0 }), scenes: [], hit: 1e9, end: 1e9, tearOut: [1e9, 1e9] } as unknown as XTimeline;
    REC = [];
    try {
      for (const name of Object.keys(data.scenes)) {
        const start = REC.length;
        N3[name](x, 100, data.scenes[name], T, null as unknown as Assets, { rings: [] }, 0, 100);
        for (const b of REC.slice(start)) b.id = `${name}: ${b.id}`;
      }
      return REC;
    } finally { REC = null; void ctx; }
  };
}
