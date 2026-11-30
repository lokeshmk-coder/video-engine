/**
 * OFFPAGE DISCOVER 002: "Why do we dream?" — scene set "d2." for the Explainer composition
 * (reels/discover-002-why-do-we-dream.json). Consecutive narration lines with the same scene share
 * one paper sheet (resolveExplainer); every element waits for a word of the narration.
 *
 * Editorial rules built into the drawing:
 * - nothing looks like a brain scan: the brain is a flat cut-paper diagram, regions are torn paper
 *   patches (no heat-map gradients), and the scene is labelled ILLUSTRATION · NOT A BRAIN SCAN;
 * - the "vision" patch sits on the visual association areas (lower back), not on the occipital pole
 *   (primary visual cortex is less active in REM sleep, Braun et al. 1998);
 * - the sleep chart is labelled ILLUSTRATIVE NIGHT · NOT REAL DATA, and shows dreams in REM and NREM;
 * - memory and emotion are drawn as links (dashed threads) and the idea is tagged ONE POSSIBILITY.
 * Type: Space Grotesk (headings, labels), Barlow Condensed (display), Inter (notes); subtitles are shared.
 *
 * All text goes through tx(), so the layout check can draw every scene once off-screen and test
 * each text box against the safe zone and the minimum size (LAYOUT_CHECKS["d2."]).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, clamp, lerp, prog, easeOut, easeInOut, onTwos, BARLOW, INTER, width, withAlpha } from '../draw';
import { SCENES, LAYOUT_CHECKS, STAGE, pop, torn, strokePartial, cueOf, type SceneFn, type Box, type XTimeline } from './scenes';

const C = () => K.C;
const MUTED = () => K.brand.mix(C().ink, C().ivory, 0.35);
const SG = (px: number, w = 700) => `${w} ${px}px "Space Grotesk"`;

// ---------------------------------------------------------------- text, recorded for the layout check
let REC: Box[] | null = null;
type TxO = { font: string; px: number; tracking?: number; align?: 'left' | 'center' | 'right'; baseline?: 'alphabetic' | 'middle'; color?: string; id?: string };
function tx(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TxO) {
  if (REC) {
    const w = width(ctx, s, o.font, o.tracking ?? 0), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const top = o.baseline === 'middle' ? y - o.px / 2 : y - o.px * 0.8;
    REC.push({ id: o.id ?? s.slice(0, 28), x: x0, y: top, w, h: o.px, px: o.px });
  }
  K.text(ctx, s, x, y, { font: o.font, tracking: o.tracking ?? 0, align: o.align ?? 'left', baseline: o.baseline, color: o.color ?? C().ink });
}
function chip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, kind: 'signal' | 'ink' | 'ivory', align: 'left' | 'center' = 'left', seed = 7, px = 28) {
  const f = SG(px, 500), tw = width(ctx, s, f, 2), padX = 18, h = Math.round(px * 1.8), x0 = align === 'center' ? x - (tw + padX * 2) / 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed }), { kind, lift: 0.25 });
  tx(ctx, s, x0 + padX, y + h / 2 + 1, { font: f, px, tracking: 2, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
function header(ctx: CanvasRenderingContext2D, s: any, t: number, t0: number) {
  const u = easeOut(prog(onTwos(t), t0 + 0.15, t0 + 0.55));
  withAlpha(ctx, u, () => tx(ctx, s.kicker, F.M, 262, { font: SG(28, 500), px: 28, tracking: 3, color: MUTED() }));
  withAlpha(ctx, u, () => tx(ctx, s.head, F.M, 342 + (1 - u) * 14, { font: SG(60, 700), px: 60 }));
}
/** Source / label lines at the foot of the stage, bottom up. */
function notes(ctx: CanvasRenderingContext2D, lines: string[], a: number) {
  lines.forEach((l, i) => withAlpha(ctx, a, () => tx(ctx, l, F.M, STAGE.bottom - 4 - i * 40, { font: INTER(28, 600), px: 28, tracking: 1, color: MUTED() })));
}
const rot = (ctx: CanvasRenderingContext2D, cx: number, cy: number, a: number, fn: () => void) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.translate(-cx, -cy); fn(); ctx.restore(); };
const ink = (ctx: CanvasRenderingContext2D, w: number, fn: () => void, color = C().ink, dash: number[] = []) => { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(dash); fn(); ctx.restore(); };

// ---------------------------------------------------------------- shapes
/** A closed smooth outline (Catmull-Rom through normalised points), mapped into a box. */
function smooth(pts: number[][], box: { x: number; y: number; w: number; h: number }, steps = 6) {
  const P = pts.map(([u, v]) => [box.x + u * box.w, box.y + v * box.h]), out: number[][] = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  return out;
}
const asShape = (pts: number[][], seed: number) => K.shape(pts.map(([x, y]) => ({ x, y })), seed);
function tornEllipse(cx: number, cy: number, rx: number, ry: number, seed: number, sides = 16) {
  return K.shape(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2, k = 0.9 + 0.1 * Math.sin(seed + i * 1.7); return { x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k, torn: true, amp: 3, core: 4 }; }), seed);
}
function pathOf(pts: number[][]) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
/** A dream cloud: overlapping torn discs. */
function cloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, seed: number, kind: 'ivory' | 'shade' | 'signal' = 'ivory') {
  const discs = [[-0.55, 0.12, 0.42], [0.55, 0.14, 0.4], [-0.15, -0.18, 0.55], [0.3, -0.12, 0.45], [0, 0.2, 0.5]];
  discs.forEach(([dx, dy, r], i) => K.piece(ctx, torn(cx + dx * s, cy + dy * s, r * s, seed + i * 7, 14), { kind, lift: 0.35, texSeed: seed + i }));
}

// ---------------------------------------------------------------- hook pieces
const HEAD = [[0.16, 0.12], [0.45, 0.0], [0.72, 0.06], [0.88, 0.25], [0.9, 0.38], [1.0, 0.5], [0.91, 0.56], [0.93, 0.64], [0.88, 0.68], [0.9, 0.76], [0.8, 0.84], [0.63, 0.86], [0.63, 1.02], [0.24, 1.02], [0.22, 0.82], [0.05, 0.56], [0.05, 0.3]];
function icon(ctx: CanvasRenderingContext2D, kind: string, cx: number, cy: number) {
  ink(ctx, 7, () => {
    if (kind === 'fly') {   // a figure flying, arms forward, with speed lines
      rot(ctx, cx, cy, -0.32, () => {   // climbing gently to the upper right
        ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(cx + 34, cy - 4, 17, 0, 7); ctx.fill();
        ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(cx + 12, cy + 2); ctx.lineTo(cx - 30, cy + 8); ctx.stroke();              // torso
        ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx + 16, cy - 6); ctx.lineTo(cx + 70, cy - 22);                           // arms, reaching ahead
        ctx.moveTo(cx - 30, cy + 8); ctx.lineTo(cx - 70, cy + 4); ctx.moveTo(cx - 30, cy + 10); ctx.lineTo(cx - 68, cy + 20); ctx.stroke();   // legs
        ctx.lineWidth = 4; ctx.beginPath(); for (const [y, l] of [[-22, 14], [6, 10], [30, 16]]) { ctx.moveTo(cx - 74, cy + y); ctx.lineTo(cx - 74 - l, cy + y); } ctx.stroke();
      });
    }
    if (kind === 'memory') {   // a tilted old photograph of a house
      rot(ctx, cx, cy, -0.12, () => {
        K.piece(ctx, K.rect(cx - 62, cy - 62, 124, 132, { seed: 711 }), { kind: 'ivory', lift: 0.4, texSeed: 712 });
        K.piece(ctx, K.rect(cx - 50, cy - 50, 100, 86, { seed: 713 }), { kind: 'shade', lift: 0.05, texSeed: 714 });
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 26, cy + 30); ctx.lineTo(cx - 26, cy - 6); ctx.lineTo(cx, cy - 30); ctx.lineTo(cx + 26, cy - 6); ctx.lineTo(cx + 26, cy + 30); ctx.closePath(); ctx.stroke();
        ctx.strokeRect(cx - 7, cy + 8, 14, 22);
      });
    }
    if (kind === 'door') {   // stairs climbing to a door that opens onto nothing
      ctx.beginPath(); ctx.moveTo(cx - 80, cy + 60);
      for (let k = 0; k < 4; k++) { ctx.lineTo(cx - 80 + k * 30, cy + 60 - (k + 1) * 24); ctx.lineTo(cx - 50 + k * 30, cy + 60 - (k + 1) * 24); }
      ctx.stroke();
      K.piece(ctx, K.rect(cx + 34, cy - 74, 52, 86, { seed: 715 }), { kind: 'signal', lift: 0.5, texSeed: 716 });
      ctx.lineWidth = 5; ctx.strokeRect(cx + 34, cy - 74, 52, 86); ctx.beginPath(); ctx.moveTo(cx + 34, cy - 74); ctx.lineTo(cx + 10, cy - 64); ctx.lineTo(cx + 10, cy + 2); ctx.lineTo(cx + 34, cy + 12); ctx.stroke();
    }
  });
}

// ---------------------------------------------------------------- brain diagram (scene rem)
const BRAIN_BOX = { x: 150, y: 540, w: 770, h: 430 };
const CEREBRUM = [[0.02, 0.56], [0.05, 0.34], [0.15, 0.17], [0.3, 0.06], [0.48, 0.02], [0.66, 0.05], [0.81, 0.13], [0.93, 0.28], [0.99, 0.46], [0.97, 0.62], [0.9, 0.73], [0.78, 0.77], [0.66, 0.75], [0.55, 0.8], [0.42, 0.84], [0.3, 0.8], [0.24, 0.71], [0.15, 0.69], [0.07, 0.67]];
const CEREBELLUM = [[0.7, 0.8], [0.8, 0.75], [0.92, 0.78], [0.95, 0.88], [0.86, 0.96], [0.72, 0.94], [0.66, 0.87]];
const STEM = [[0.56, 0.8], [0.65, 0.78], [0.66, 1.08], [0.58, 1.08]];
const SULCI = [
  [[0.26, 0.64], [0.38, 0.56], [0.5, 0.52], [0.6, 0.46]],                 // lateral fissure
  [[0.5, 0.04], [0.48, 0.2], [0.45, 0.34], [0.43, 0.48]],                 // central sulcus
  [[0.2, 0.22], [0.3, 0.3], [0.28, 0.44], [0.36, 0.5]],
  [[0.64, 0.1], [0.62, 0.26], [0.7, 0.36], [0.68, 0.5]],
  [[0.8, 0.2], [0.82, 0.36], [0.88, 0.5], [0.84, 0.64]],
  [[0.1, 0.5], [0.18, 0.46], [0.24, 0.56]],
];
const bp = ([u, v]: number[]) => [BRAIN_BOX.x + u * BRAIN_BOX.w, BRAIN_BOX.y + v * BRAIN_BOX.h];
/** Region centres (normalised): visual association areas (lower back, not the pole), amygdala (deep), dorsolateral prefrontal. */
const REGION: Record<string, { c: number[]; r: number[]; deep?: boolean }> = {
  vision: { c: [0.76, 0.6], r: [0.12, 0.08] },
  emotion: { c: [0.36, 0.67], r: [0.05, 0.05], deep: true },
  decision: { c: [0.17, 0.33], r: [0.12, 0.13] },
};
function brain(ctx: CanvasRenderingContext2D, t: number, a: number, o: { active: number; vision: number; emotion: number; decision: number }) {
  if (a <= 0) return;
  const cer = smooth(CEREBRUM, BRAIN_BOX), cb = smooth(CEREBELLUM, BRAIN_BOX), stem = STEM.map(bp);
  withAlpha(ctx, a, () => {
    K.piece(ctx, asShape(stem, 731), { kind: 'shade', lift: 0.3, texSeed: 732 });
    K.piece(ctx, asShape(cb, 733), { kind: 'shade', lift: 0.4, texSeed: 734 });
    K.piece(ctx, asShape(cer, 735), { kind: 'ivory', lift: 0.6, texSeed: 736 });
    const clip = pathOf(cer);
    ctx.save(); ctx.clip(clip);
    // regions as torn paper patches (flat colour, no gradients)
    const patch = (k: string, u: number, kind: 'signal' | 'shade', seed: number) => {
      if (u <= 0) return; const R = REGION[k], [x, y] = bp(R.c), rx = R.r[0] * BRAIN_BOX.w * (0.6 + 0.4 * u), ry = R.r[1] * BRAIN_BOX.h * (0.6 + 0.4 * u);
      withAlpha(ctx, u, () => K.piece(ctx, tornEllipse(x, y, rx, ry, seed), { kind, lift: 0.15, texSeed: seed + 1 }));
      if (kind === 'shade') ink(ctx, 3, () => { ctx.globalAlpha = u * 0.55; ctx.beginPath(); for (let d = -rx * 2; d < rx * 2; d += 18) { ctx.moveTo(x + d - ry, y + ry); ctx.lineTo(x + d + ry, y - ry); } ctx.stroke(); });
    };
    patch('decision', o.decision, 'shade', 741);
    patch('vision', o.vision, 'signal', 745);
    // sulci, and activity sparks travelling along them once the brain "becomes surprisingly active"
    ink(ctx, 4, () => { ctx.globalAlpha = 0.55; for (const s of SULCI) { const pts = smooth(s, BRAIN_BOX, 5).slice(0, (s.length - 1) * 5 + 1); strokePartial(ctx, pts, 1); } });
    if (o.active > 0) SULCI.forEach((s, i) => {
      const pts = s.map(bp); for (let k = 0; k < 2; k++) {
        const f = ((t * 0.5 + i * 0.29 + k * 0.5) % 1), seg = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1))), lf = f * (pts.length - 1) - seg;
        const x = lerp(pts[seg][0], pts[seg + 1][0], lf), y = lerp(pts[seg][1], pts[seg + 1][1], lf);
        ctx.save(); ctx.globalAlpha = o.active; ctx.fillStyle = C().signal; ctx.strokeStyle = C().ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    });
    ctx.restore();
    ink(ctx, 5, () => { ctx.stroke(clip); });
    // the amygdala sits deep inside the temporal lobe: a dashed outline marks "inside"
    if (o.emotion > 0) {
      const R = REGION.emotion, [x, y] = bp(R.c), r = R.r[0] * BRAIN_BOX.w;
      withAlpha(ctx, o.emotion, () => { K.piece(ctx, torn(x, y, r * (0.7 + 0.3 * o.emotion), 751, 12), { kind: 'signal', lift: 0.2, texSeed: 752 }); ink(ctx, 3, () => { ctx.beginPath(); ctx.arc(x, y, r + 14, 0, 7); ctx.stroke(); }, C().ink, [8, 7]); });
    }
  });
}

// ---------------------------------------------------------------- sleep chart (scene nrem)
const HYP = { x0: 340, x1: 1010, rows: [640, 790, 930] };
const NIGHT: [number, number][] = [[0, 1], [0.05, 2], [0.17, 1], [0.21, 0], [0.25, 1], [0.31, 2], [0.39, 1], [0.45, 0], [0.51, 1], [0.57, 2], [0.61, 1], [0.67, 0], [0.75, 1], [0.83, 0], [0.93, 1], [1, 1]];
const hx = (f: number) => lerp(HYP.x0, HYP.x1, f);

// ---------------------------------------------------------------- scenes
const D2: Record<string, SceneFn> = {
  hook(ctx, t, s, T) {
    const ts = onTwos(t), size = 176, lh = 168, y0 = 560;
    // the title is on screen from frame 0 (no logo intro); the highlight lands on "why"
    s.title.forEach((line: string, i: number) => {
      const y = y0 + i * lh;
      if (line === s.titleHighlight) {
        const hc = cueOf(T, 's.hook.highlightCue'), hp = easeInOut(prog(t, hc - 0.1, hc + 0.4));
        if (hp > 0) { const w = width(ctx, line, BARLOW(size)); ctx.save(); ctx.beginPath(); ctx.rect(F.M - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, F.M - 12, y - size * 0.76, w + 24, size * 0.86, 709); ctx.restore(); }
      }
      tx(ctx, line, F.M, y, { font: BARLOW(size), px: size, id: `title ${i}` });
    });
    // the sleeper and the dream above them
    const hb = { x: 60, y: 1040, w: 280, h: 320 };
    K.piece(ctx, asShape(smooth(HEAD, hb), 701), { kind: 'ink', lift: 0.6, texSeed: 702 });
    ink(ctx, 5, () => { const [ex, ey] = [hb.x + 0.73 * hb.w, hb.y + 0.37 * hb.h]; ctx.beginPath(); ctx.arc(ex, ey - 8, 16, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }, C().ivory);
    const bc = cueOf(T, 's.hook.bubblesCue');
    [[296, 1030, 13], [318, 990, 19]].forEach(([x, y, r], i) => pop(ctx, easeOut(prog(ts, bc + i * 0.2, bc + i * 0.2 + 0.3)), x, y, () => { K.piece(ctx, torn(x, y, r, 703 + i, 10), { kind: 'shade', lift: 0.5, texSeed: 704 + i }); ink(ctx, 3, () => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }); }));
    const cc = cueOf(T, 's.hook.cloudCue');
    pop(ctx, easeOut(prog(ts, cc - 0.1, cc + 0.35)), 630, 1000, () => cloud(ctx, 630, 980, 320, 720, 'shade'));
    s.cards.forEach((c: any, i: number) => {
      const at = cueOf(T, `s.hook.cards.${i}.cue`), u = easeOut(prog(ts, at - 0.12, at + 0.28)), w = 186, h = 236, x = 346 + i * 192, y = 860 + [10, -14, 6][i];
      pop(ctx, u, x + w / 2, y + h / 2, () => rot(ctx, x + w / 2, y + h / 2, [-0.04, 0.03, -0.02][i], () => {
        K.piece(ctx, K.rect(x, y, w, h, { top: true, amp: 4, seed: 760 + i }), { kind: 'ivory', lift: 0.55, texSeed: 761 + i });
        icon(ctx, c.icon, x + w / 2, y + 94);
        tx(ctx, c.label, x + w / 2, y + 206, { font: BARLOW(28), px: 28, tracking: 0, align: 'center', id: `card ${c.label}` });
      }));
    });
  },
  rem(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), cue = (k: string) => cueOf(T, k);
    const vv = cue('s.rem.vividCue'), ac = cue('s.rem.activeCue');
    const reg = s.regions.map((r: any, i: number) => easeOut(prog(ts, cue(`s.rem.regions.${i}.cue`) - 0.1, cue(`s.rem.regions.${i}.cue`) + 0.35)));
    brain(ctx, t, easeOut(prog(t, t0 + 0.3, t0 + 0.9)), { active: easeOut(prog(ts, ac, ac + 0.4)), vision: reg[0], emotion: reg[1], decision: reg[2] });
    pop(ctx, easeOut(prog(ts, vv - 0.1, vv + 0.3)), 496, 440, () => chip(ctx, s.vividChip, F.M, 412, 'signal', 'left', 771));
    // each label sits beside its region, joined by a short vertical leader:
    // vision below the brain on the right, emotion below the amygdala, decision-making above the frontal lobe
    s.regions.forEach((r: any, i: number) => {
      const u = reg[i]; if (u <= 0) return;
      const R = REGION[r.key], [rx, ry] = bp(R.c), cw = width(ctx, r.label, SG(28, 500), 2) + 36;
      const place: Record<string, [number, number]> = { vision: [F.RAIL - cw, 1080], emotion: [rx - 40, 1160], decision: [F.M, 480] };
      const [x, y] = place[r.key], above = y < ry, lx = Math.min(Math.max(rx, x + 20), x + cw - 20);
      withAlpha(ctx, u, () => ink(ctx, 3, () => {
        ctx.beginPath(); ctx.moveTo(lx, above ? y + 50 : y); ctx.lineTo(lx, ry); ctx.lineTo(rx, ry); ctx.stroke();
        ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(rx, ry, 6, 0, 7); ctx.fill();
      }));
      pop(ctx, u, x + cw / 2, y + 25, () => chip(ctx, r.label, x, y, r.key === 'decision' ? 'ink' : 'signal', 'left', 780 + i));
    });
    notes(ctx, s.notes, easeOut(prog(t, t0 + 0.8, t0 + 1.2)));
  },
  nrem(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), draw = easeInOut(prog(t, t0 + 0.4, t0 + 1.8)), rc = cueOf(T, 's.nrem.remCloudsCue'), nc = cueOf(T, 's.nrem.nremCue');
    // rows and axis
    s.rows.forEach((label: string, i: number) => {
      const y = HYP.rows[i], u = easeOut(prog(ts, t0 + 0.3 + i * 0.1, t0 + 0.6 + i * 0.1));
      withAlpha(ctx, u, () => {
        tx(ctx, label, F.M, y + 10, { font: SG(28, i === 0 ? 700 : 500), px: 28, tracking: 1, color: i === 0 ? C().ink : MUTED() });
        ink(ctx, 2, () => { ctx.beginPath(); ctx.moveTo(HYP.x0, y); ctx.lineTo(HYP.x1, y); ctx.stroke(); }, K.brand.mix(C().ink, C().ivory, 0.75), [4, 8]);
      });
    });
    withAlpha(ctx, easeOut(prog(ts, t0 + 0.6, t0 + 1.0)), () => tx(ctx, s.axis, HYP.x0, 1010, { font: SG(28, 500), px: 28, tracking: 2, color: MUTED() }));
    // the night: a stepped line, REM stretches in signal yellow
    const pts: number[][] = []; NIGHT.forEach(([f, r], i) => { const x = hx(f), y = HYP.rows[r]; if (i) pts.push([x, pts[pts.length - 1][1]]); pts.push([x, y]); });
    ink(ctx, 6, () => strokePartial(ctx, pts, draw));
    const rem = NIGHT.map(([f, r], i) => (r === 0 && i + 1 < NIGHT.length ? [f, NIGHT[i + 1][0]] : null)).filter(Boolean) as number[][];
    rem.forEach(([a, b], i) => { const u = clamp((draw * 1 - a) / Math.max(0.01, b - a)); if (u > 0) ink(ctx, 14, () => { ctx.beginPath(); ctx.moveTo(hx(a), HYP.rows[0]); ctx.lineTo(lerp(hx(a), hx(b), u), HYP.rows[0]); ctx.stroke(); }, C().signal); void i; });
    // dreams in REM (already known), then dreams in non-REM too
    rem.forEach(([a, b], i) => { const u = easeOut(prog(ts, rc + i * 0.15, rc + i * 0.15 + 0.35)), x = (hx(a) + hx(b)) / 2; pop(ctx, u, x, 570, () => cloud(ctx, x, 560, 46 + i * 6, 800 + i * 11)); });
    const NREM_DREAMS = [[0.11, 1, 30], [0.35, 1, 34], [0.54, 2, 26], [0.88, 1, 32]];
    NREM_DREAMS.forEach(([f, r, sz], i) => { const u = easeOut(prog(ts, nc + i * 0.18, nc + i * 0.18 + 0.35)), x = hx(f), y = HYP.rows[r] - 52; pop(ctx, u, x, y, () => cloud(ctx, x, y, sz, 850 + i * 13)); });
    const cu = easeOut(prog(ts, cueOf(T, 's.nrem.chipCue') + 0.4, cueOf(T, 's.nrem.chipCue') + 0.75));
    pop(ctx, cu, 496, 1110, () => chip(ctx, s.chip, 496, 1084, 'signal', 'center', 871));
    notes(ctx, s.notes, easeOut(prog(t, t0 + 0.8, t0 + 1.2)));
  },
  links(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), cc = cueOf(T, 's.links.centreCue'), hc = cueOf(T, 's.links.hypothesisCue');
    const centre = [496, 540], nodes = [[250, 830], [742, 830]];
    // dashed threads: links, not proof
    s.nodes.forEach((_n: any, i: number) => {
      const at = cueOf(T, `s.links.nodes.${i}.cue`), u = easeInOut(prog(t, at, at + 0.6));
      ink(ctx, 5, () => strokePartial(ctx, [[centre[0] + (i ? 60 : -60), centre[1] + 50], nodes[i]], u), C().ink, [14, 10]);
    });
    { const u = easeInOut(prog(t, cueOf(T, 's.links.nodes.1.cue') + 0.3, cueOf(T, 's.links.nodes.1.cue') + 0.9)); ink(ctx, 5, () => strokePartial(ctx, [[nodes[0][0] + 110, nodes[0][1]], [nodes[1][0] - 110, nodes[1][1]]], u), C().ink, [14, 10]); }
    // the cards
    pop(ctx, easeOut(prog(ts, cc - 0.3, cc + 0.1)), centre[0], centre[1], () => rot(ctx, centre[0], centre[1], -0.02, () => {
      K.piece(ctx, K.rect(centre[0] - 210, centre[1] - 62, 420, 124, { top: true, bottom: true, amp: 4, seed: 901 }), { kind: 'signal', lift: 0.55, texSeed: 902 });
      tx(ctx, s.centre, centre[0], centre[1] + 26, { font: BARLOW(76), px: 76, tracking: 2, align: 'center' });
    }));
    s.nodes.forEach((n: any, i: number) => {
      const at = cueOf(T, `s.links.nodes.${i}.cue`), [x, y] = nodes[i];
      pop(ctx, easeOut(prog(ts, at - 0.1, at + 0.3)), x, y, () => rot(ctx, x, y, [0.03, -0.03][i], () => {
        K.piece(ctx, K.rect(x - 160, y - 56, 320, 112, { left: true, right: true, amp: 4, seed: 905 + i }), { kind: 'ivory', lift: 0.55, texSeed: 906 + i });
        tx(ctx, n.label, x, y + 22, { font: BARLOW(64), px: 64, tracking: 2, align: 'center' });
      }));
    });
    const lc = cueOf(T, 's.links.linksCue');
    pop(ctx, easeOut(prog(ts, lc, lc + 0.35)), 496, 990, () => chip(ctx, s.linksChip, 496, 966, 'ink', 'center', 911));
    // one possibility: experiences and emotions feeding the dream
    pop(ctx, easeOut(prog(ts, hc - 0.1, hc + 0.3)), 496, 1110, () => rot(ctx, 496, 1110, -0.03, () => chip(ctx, s.hypothesis, 496, 1080, 'signal', 'center', 912, 36)));
    s.tags.forEach((g: any, i: number) => {
      const at = cueOf(T, `s.links.tags.${i}.cue`), u = easeOut(prog(ts, at - 0.05, at + 0.3)), x = [F.M + 30, 560][i], y = 1200;
      pop(ctx, u, x + 150, y + 25, () => chip(ctx, g.t, x, y, 'ivory', 'left', 915 + i));
    });
    notes(ctx, s.notes, easeOut(prog(t, t0 + 0.8, t0 + 1.2)));
  },
  mystery(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), sc = cueOf(T, 's.mystery.statusCue'), st = cueOf(T, 's.mystery.stampCue');
    const x0 = 96, y0 = 450, w = 800, h = 640;
    pop(ctx, easeOut(prog(ts, t0 + 0.2, t0 + 0.6)), x0 + w / 2, y0 + h / 2, () => rot(ctx, x0 + w / 2, y0 + h / 2, 0.012, () => {
      K.piece(ctx, K.rect(x0 + 18, y0 - 34, 260, 60, { top: true, amp: 3, seed: 951 }), { kind: 'shade', lift: 0.3, texSeed: 952 });   // file tab
      K.piece(ctx, K.rect(x0, y0, w, h, { right: true, amp: 5, seed: 953 }), { kind: 'ivory', lift: 0.6, texSeed: 954 });
      tx(ctx, s.file, x0 + 44, y0 + 100, { font: BARLOW(72), px: 72, tracking: 1 });
      ctx.fillStyle = C().ink; ctx.fillRect(x0 + 44, y0 + 128, w - 88, 4);
      s.ideas.forEach((idea: string, i: number) => {
        const u = easeOut(prog(ts, t0 + 0.6 + i * 0.25, t0 + 0.9 + i * 0.25)), y = y0 + 250 + i * 105;
        withAlpha(ctx, u, () => {
          ink(ctx, 4, () => ctx.strokeRect(x0 + 48, y - 34, 40, 40));
          tx(ctx, idea, x0 + 116, y, { font: SG(40, 500), px: 40 });
        });
      });
      const su = easeOut(prog(ts, sc - 0.05, sc + 0.3));
      if (su > 0) withAlpha(ctx, su, () => chip(ctx, s.status, x0 + 44, y0 + 150, 'ink', 'left', 958));
    }));
    const su = easeOut(prog(ts, st - 0.1, st + 0.25));
    pop(ctx, su, 520, 1000, () => rot(ctx, 520, 1000, -0.07, () => chip(ctx, s.stamp, 520, 966, 'signal', 'center', 961, 40)));
    notes(ctx, s.notes, easeOut(prog(t, t0 + 0.8, t0 + 1.2)));
  },
  close(ctx, t, s, T, _A, _M, t0) {
    const ts = onTwos(t), kc = cueOf(T, 's.close.knownCue'), wc = cueOf(T, 's.close.whyCue'), wl = cueOf(T, 's.close.whyLinesCue'), hc = cueOf(T, 's.close.highlightCue');
    const lab = (str: string, y: number, a: number) => withAlpha(ctx, a, () => tx(ctx, str, F.M, y, { font: SG(30, 500), px: 30, tracking: 3, color: MUTED() }));
    lab(s.known, 470, easeOut(prog(ts, t0 + 0.2, t0 + 0.5)));
    s.knownLines.forEach((l: string, i: number) => { const u = easeOut(prog(ts, kc - 0.1 + i * 0.5, kc + 0.25 + i * 0.5)); withAlpha(ctx, u, () => tx(ctx, l, F.M, 580 + i * 96 + (1 - u) * 12, { font: SG(84, 700), px: 84 })); });
    withAlpha(ctx, easeOut(prog(ts, wc - 0.3, wc)), () => { ctx.fillStyle = C().ink; ctx.fillRect(F.M, 790, 240, 6); });
    lab(s.why, 900, easeOut(prog(ts, wc - 0.1, wc + 0.25)));
    s.whyLines.forEach((l: string, i: number) => {
      const u = easeOut(prog(ts, wl - 0.1 + i * 0.25, wl + 0.25 + i * 0.25)), y = 1060 + i * 150, size = 150;
      if (l === s.highlight) { const hp = easeInOut(prog(t, hc - 0.1, hc + 0.4)); if (hp > 0) { const w = width(ctx, l, BARLOW(size)); ctx.save(); ctx.beginPath(); ctx.rect(F.M - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, F.M - 12, y - size * 0.76, w + 24, size * 0.86, 1101); ctx.restore(); } }
      withAlpha(ctx, u, () => tx(ctx, l, F.M, y + (1 - u) * 14, { font: BARLOW(size), px: size }));
    });
  },
};

// ---------------------------------------------------------------- registration
export function registerD2() {
  for (const [k, fn] of Object.entries(D2)) SCENES[`d2.${k}`] = fn;
  LAYOUT_CHECKS['d2.'] = (_ctx, data) => {
    // draw every scene once, fully revealed, off-screen, recording each text box
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!, T = { cue: new Proxy({}, { get: () => 0 }), scenes: [], hit: 1e9, end: 1e9, tearOut: [1e9, 1e9] } as unknown as XTimeline;
    REC = [];
    try {
      for (const name of Object.keys(data.scenes)) {
        const start = REC.length;
        D2[name](x, 100, data.scenes[name], T, null as unknown as Assets, { rings: [] }, 0, 100);
        for (const b of REC.slice(start)) b.id = `${name}: ${b.id}`;
      }
      // hook cards: each label must fit inside its card
      for (const b of REC) if (/card /.test(b.id) && b.w > 176) b.id += ` (label ${Math.round(b.w)} px wider than its 186 px card)`, b.x = 2000;
      return REC;
    } finally { REC = null; }
  };
}
