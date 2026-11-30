/**
 * OFFPAGE FILES documentary (16:9, 1920x1080): chapters of paper-collage scenes and licensed
 * footage, every element cued on a word of the frozen narration (reels/<id>.json "scenes").
 *
 * Layers, bottom to top: back canvas (the paper sheet and diagrams of the current scene),
 * footage plates (DOM video, full bleed or torn tiles; see Documentary.tsx), front canvas
 * (labels over footage, sheet transitions, chapter cards, chrome, subtitles, intro and outro).
 * Drawing is a pure function of time and seeded throughout. Text boxes are checked against the
 * 16:9 safe zone (brand/formats.mjs) and the 28 px minimum before the first frame.
 *
 * The intro and outro are the approved bumpers (paper/js/bumpers.js, drawn for 1080x1920), used
 * unchanged under a uniform scale of 1920/1080 that crops the vertical frame to its centre band.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, BRAND, type Assets } from '../paper';
import { clamp, lerp, prog, easeOut, easeInOut, onTwos, MONO, INTER, BARLOW, width, withAlpha, subtitle } from '../draw';
import { cueTime, type NarrationTiming, type MusicPlan, type Subtitle } from '../timeline';
import { FORMATS } from '../../../brand/formats.mjs';

export const W = 1920, H = 1080;
const SAFE = FORMATS['16x9'].safe;                      // top 54, bottom 1026, left 96, right 1824
const ML = 120, MR = 1800;                              // content margins (inside the safe zone)
const PLAY = (px: number, w = 700) => `italic ${w} ${px}px "Playfair Display"`;
const MIN_PX: number = BRAND.STANDARDS.text.minPx;
const C = () => K.C;
const GREY = () => K.brand.mix(C().ink, C().ivory, 0.35);
export const SUBS = { px: 44, cx: 960, y: 992, maxW: 1400, font: INTER(44, 600) };
const WIPE = 0.5;
const BUMPER_SCALE = W / 1080;

export type Map = { rings: number[][][] };
export type DocData = any;
export type ScriptInfo = { intro: number; lines: { key: string; scene: string; chapter: number }[] };

// ---------------------------------------------------------------- timing
export function resolveDoc(d: DocData, nt: NarrationTiming, plan: MusicPlan, si: ScriptInfo) {
  if (plan.narration.sha256 !== nt.sha256) throw new Error('the music plan was fitted to a different narration');
  const at = (q: string[]) => cueTime(nt, q);
  const chOf = (k: string) => si.lines.find((l) => l.key === k)!.chapter;
  type Sc = { name: string; start: number; end: number; first: string; chapter: number; chapterStart: boolean };
  const scenes: Sc[] = [];
  nt.lines.forEach((l, i) => {
    const prev = nt.lines[i - 1];
    if (prev && prev.scene === l.scene) return;
    const chapterStart = !prev || chOf(prev.key) !== chOf(l.key);
    const start = !prev ? si.intro : chapterStart ? prev.end + 0.25 : l.clipStart;
    scenes.push({ name: l.scene, start, end: 0, first: l.key, chapter: chOf(l.key), chapterStart });
  });
  scenes.forEach((s, i) => { s.end = i + 1 < scenes.length ? scenes[i + 1].start : plan.hit; });
  for (const s of scenes) if (!d.scenes[s.name] || !SCENES[s.name]) throw new Error(`no scene data or drawing for "${s.name}"`);
  const cue: Record<string, number> = {};
  const walk = (o: any, path: string) => { for (const [k, v] of Object.entries(o)) { if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && /^L\d+$/.test(v[0])) cue[`${path}.${k}`] = at(v as string[]); else if (v && typeof v === 'object') walk(v, `${path}.${k}`); } };
  walk(d.scenes, 's');
  const chapters = scenes.filter((s) => s.chapterStart).map((s) => { const l = nt.lines.find((x) => x.key === s.first)!; return { n: s.chapter, from: s.start, to: l.start + 1.5 }; });
  return { scenes, cue, chapters, intro: si.intro, hit: plan.hit, end: plan.end, tearOut: [plan.hit - 0.3, plan.hit] as [number, number] };
}
export type DTimeline = ReturnType<typeof resolveDoc>;
const cueOf = (T: DTimeline, k: string) => { const v = T.cue[k]; if (v == null) throw new Error(`missing cue ${k}`); return v; };

// ---------------------------------------------------------------- footage plates (geometry only; Documentary.tsx renders them)
export type Plate = { id: string; slot: string; from: number; until: number; clipAt: number; box: [number, number, number, number] | null; seed: number; rot: number; appear: number; push: boolean; fadeIn: number; shadow: boolean; rate: number };
const TILE4 = (i: number): [number, number, number, number] => [ML + 20 + i * 405, 300, 375, 300];
const TILE5 = (i: number): [number, number, number, number] => [ML + i * 340, 330, 316, 240];
const CARRIER_BOX: [number, number, number, number] = [ML + 20, 330, 470, 330];
export function platesFor(d: DocData, T: DTimeline, footageOnAt: Record<string, number>, footageDur: Record<string, number> = {}): Plate[] {
  const out: Plate[] = [];
  // a clip shorter than its time on screen plays slightly slower instead of running out (never faster than 1x)
  const rateOf = (slot: string, clipAt: number, from: number, until: number) => (footageDur[slot] ? Math.min(1, (footageDur[slot] - clipAt - 0.2) / (until - from)) : 1);
  T.scenes.forEach((sc, i) => {
    const s = d.scenes[sc.name], prev = T.scenes[i - 1], prevFull = prev && d.scenes[prev.name].footage;
    if (s.footage) {
      // the lamp shot is aligned so the light comes on at the word "comes"
      const clipAt = s.onCue ? Math.max(0, footageOnAt[s.footage] - (cueOf(T, `s.${sc.name}.onCue`) - sc.start)) : 0;
      out.push({ id: `${sc.name}`, slot: s.footage, from: sc.start, until: sc.end + WIPE, clipAt, box: null, seed: 0, rot: 0, appear: sc.start, push: true, fadeIn: prevFull ? 0.35 : 0, shadow: false, rate: rateOf(s.footage, clipAt, sc.start, sc.end + WIPE) });
    }
    const tiles = sc.name === 'sources' ? s.tiles.map((x: any, k: number) => [x, TILE4(k)]) : sc.name === 'montage' ? s.tiles.map((x: any, k: number) => [x, TILE5(k)]) : sc.name === 'carriers' ? [[s.cards[0], CARRIER_BOX]] : [];
    tiles.forEach(([x, box]: any, k: number) => {
      if (!x.footage) return;
      const key = sc.name === 'carriers' ? `s.carriers.cards.0.cue` : `s.${sc.name}.tiles.${k}.cue`;
      const appear = Math.max(sc.start + WIPE, cueOf(T, key) - 0.15);
      out.push({ id: `${sc.name}-${k}`, slot: x.footage, from: appear, until: sc.end, clipAt: 0, box, seed: 500 + k * 7 + i, rot: [-0.012, 0.009, -0.006, 0.011, -0.008][k % 5], appear, push: false, fadeIn: 0, shadow: true, rate: rateOf(x.footage, 0, appear, sc.end) });
    });
  });
  return out;
}
/** torn tile outline, in frame coordinates, for the CSS clip-path */
export function tileShape(p: Plate) { const [x, y, w, h] = p.box!; return K.rect(x, y, w, h, { top: true, right: true, bottom: true, left: true, amp: 5, seed: p.seed }); }

// ---------------------------------------------------------------- layout check
type Box = { id: string; x: number; y: number; w: number; h: number; px: number };
export function checkLayout(ctx: CanvasRenderingContext2D, d: DocData): string[] {
  const boxes: Box[] = [], add = (id: string, x: number, base: number, s: string, f: string, px: number, tracking = 0, align = 'left') => { const w = width(ctx, s, f, tracking); boxes.push({ id, x: align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y: base - px * 0.8, w, h: px, px }); };
  add('badge', ML, 92, d.masthead.badge, BRAND.cssFont('ui', 28), 28);
  for (const [k, s] of Object.entries<any>(d.scenes)) {
    if (s.kicker && k !== 'title') add(`${k}.kicker`, ML, 172, s.kicker, MONO(28), 28, 3);
    if (s.head) add(`${k}.head`, ML, 246, s.head, PLAY(60), 60);
    if (s.note) add(`${k}.note`, ML, 900, s.note, MONO(28), 28, 1);
    if (s.chip) add(`${k}.chip`, 960, 870, s.chip, MONO(30), 30, 3, 'center');
  }
  for (const c of d.chapters) add(`chapter ${c.n}`, ML + 50, 770, c.title, PLAY(84), 84);
  const p: string[] = [];
  for (const b of boxes) {
    if (b.px < MIN_PX) p.push(`${b.id}: ${b.px}px < ${MIN_PX}px`);
    if (b.y < SAFE.top || b.y + b.h > SAFE.bottom) p.push(`${b.id}: y outside the safe zone`);
    if (b.x < SAFE.left || b.x + b.w > SAFE.right) p.push(`${b.id}: x ${Math.round(b.x)}-${Math.round(b.x + b.w)} outside ${SAFE.left}-${SAFE.right}`);
  }
  return p;
}

// ---------------------------------------------------------------- small pieces
function chip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, kind: 'signal' | 'ink' | 'ivory', align: 'left' | 'center' = 'left', seed = 7, px = 30) {
  const tw = width(ctx, text, MONO(px), 3), padX = 20, h = px * 1.75, x0 = align === 'center' ? x - (tw + padX * 2) / 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed }), { kind, lift: 0.3 });
  K.text(ctx, text, x0 + padX, y + h / 2 + 1, { font: MONO(px), tracking: 3, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
/** left edges for a row of chips laid end to end with a gap, ending at the right margin */
function chipRowX(ctx: CanvasRenderingContext2D, texts: string[], px = 30, gap = 14) {
  const ws = texts.map((s) => width(ctx, s, MONO(px), 3) + 40), xs: number[] = []; let x = MR - ws.reduce((a, b) => a + b, 0) - gap * (ws.length - 1);
  for (const w of ws) { xs.push(x); x += w + gap; } return xs;
}
const pop = (ctx: CanvasRenderingContext2D, u: number, cx: number, cy: number, fn: () => void) => {
  if (u <= 0) return;
  withAlpha(ctx, Math.min(1, u * 2.2), () => { const s = 0.92 + 0.08 * u; ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy + (1 - u) * 20); fn(); ctx.restore(); });
};
const popAt = (ctx: CanvasRenderingContext2D, t: number, at: number, cx: number, cy: number, fn: () => void) => pop(ctx, easeOut(prog(onTwos(t), at, at + 0.32)), cx, cy, fn);
function torn(cx: number, cy: number, r: number, seed: number, sides = 14) {
  return K.shape(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2, rr = r * (0.9 + 0.1 * Math.sin(seed + i * 1.7)); return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, torn: true, amp: 3, core: 4 }; }), seed);
}
function inkX(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, u: number, color?: string) {
  ctx.save(); ctx.strokeStyle = color ?? C().ink; ctx.lineWidth = 12; ctx.lineCap = 'round';
  const a = Math.min(1, u * 2), b = clamp(u * 2 - 1);
  ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx - r + 2 * r * a, cy - r + 2 * r * a); ctx.stroke();
  if (b > 0) { ctx.beginPath(); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx + r - 2 * r * b, cy - r + 2 * r * b); ctx.stroke(); }
  ctx.restore();
}
function polyLen(pts: number[][]) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function pointAt(pts: number[][], f: number) {
  const L = polyLen(pts) * clamp(f); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= L) { const k = d ? (L - acc) / d : 0; return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; } acc += d; }
  return pts[pts.length - 1];
}
function strokePartial(ctx: CanvasRenderingContext2D, pts: number[][], f: number) {
  if (f <= 0) return; const L = polyLen(pts) * clamp(f); let acc = 0;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= L) { const k = d ? (L - acc) / d : 0; ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); break; } ctx.lineTo(pts[i][0], pts[i][1]); acc += d; }
  ctx.stroke();
}
function packet(ctx: CanvasRenderingContext2D, x: number, y: number, r = 9) {
  ctx.save(); ctx.fillStyle = C().signal; ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
}
function header(ctx: CanvasRenderingContext2D, s: any, t: number, t0: number) {
  const u = easeOut(prog(onTwos(t), t0 + 0.15, t0 + 0.55));
  if (s.kicker) withAlpha(ctx, u, () => K.text(ctx, s.kicker, ML, 172, { font: MONO(28), tracking: 3, color: K.brand.mix(C().ink, C().ivory, 0.3) }));
  if (s.head) withAlpha(ctx, u, () => K.text(ctx, s.head, ML, 246 + (1 - u) * 14, { font: PLAY(60), color: C().ink }));
}
function noteLine(ctx: CanvasRenderingContext2D, text: string, a: number) { withAlpha(ctx, a, () => K.text(ctx, text, ML, 900, { font: MONO(28), tracking: 1, color: GREY() })); }
function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, u: number, color?: string, w = 6) {
  if (u <= 0) return; const x = lerp(x0, x1, u), y = lerp(y0, y1, u), a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save(); ctx.strokeStyle = color ?? C().ink; ctx.fillStyle = color ?? C().ink; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
  if (u > 0.9) { ctx.beginPath(); ctx.moveTo(x1 + Math.cos(a) * 6, y1 + Math.sin(a) * 6); ctx.lineTo(x1 - Math.cos(a - 0.5) * 26, y1 - Math.sin(a - 0.5) * 26); ctx.lineTo(x1 - Math.cos(a + 0.5) * 26, y1 - Math.sin(a + 0.5) * 26); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
/** ink line icons, drawn around (cx, cy) at scale k (1 = about 110 px tall) */
function icon(ctx: CanvasRenderingContext2D, kind: string, cx: number, cy: number, k = 1, lit = false) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.strokeStyle = C().ink; ctx.fillStyle = C().ink; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const B = () => ctx.beginPath(), S = () => ctx.stroke();
  switch (kind) {
    case 'bulb': if (lit) { ctx.save(); ctx.fillStyle = C().signal; B(); ctx.arc(0, -14, 40, 0, 7); ctx.fill(); ctx.restore(); }
      B(); ctx.arc(0, -14, 40, Math.PI * 0.78, Math.PI * 2.22); ctx.lineTo(16, 38); ctx.lineTo(-16, 38); ctx.closePath(); S(); B(); ctx.moveTo(-14, 50); ctx.lineTo(14, 50); S(); B(); ctx.moveTo(-9, 61); ctx.lineTo(9, 61); S();
      if (lit) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; B(); ctx.moveTo(Math.cos(a) * 54, -14 + Math.sin(a) * 54); ctx.lineTo(Math.cos(a) * 72, -14 + Math.sin(a) * 72); S(); }
      break;
    case 'laptop': B(); ctx.roundRect(-58, -48, 116, 76, 8); S(); B(); ctx.moveTo(-76, 40); ctx.lineTo(76, 40); ctx.lineTo(66, 28); ctx.lineTo(-66, 28); ctx.closePath(); S(); break;
    case 'fridge': B(); ctx.roundRect(-38, -62, 76, 124, 8); S(); B(); ctx.moveTo(-38, -16); ctx.lineTo(38, -16); S(); B(); ctx.moveTo(-26, -44); ctx.lineTo(-26, -28); ctx.moveTo(-26, -2); ctx.lineTo(-26, 22); S(); break;
    case 'plant': B(); ctx.moveTo(-70, 50); ctx.lineTo(-70, -6); ctx.lineTo(-30, 14); ctx.lineTo(-30, -6); ctx.lineTo(10, 14); ctx.lineTo(10, -50); ctx.lineTo(34, -50); ctx.lineTo(34, 50); ctx.closePath(); S(); B(); ctx.moveTo(-90, 50); ctx.lineTo(70, 50); S();
      B(); ctx.arc(30, -72, 10, 0, 7); ctx.arc(46, -86, 13, 0, 7); S(); break;
    case 'house': B(); ctx.moveTo(-60, 50); ctx.lineTo(-60, -6); ctx.lineTo(0, -56); ctx.lineTo(60, -6); ctx.lineTo(60, 50); ctx.closePath(); S(); B(); ctx.rect(-16, 12, 32, 38); S(); if (lit) { ctx.save(); ctx.fillStyle = C().signal; ctx.fillRect(22, -2, 24, 22); ctx.restore(); } B(); ctx.rect(22, -2, 24, 22); S(); break;
    case 'pylon': B(); ctx.moveTo(-40, 62); ctx.lineTo(-10, -60); ctx.lineTo(10, -60); ctx.lineTo(40, 62); S(); B(); ctx.moveTo(-56, -36); ctx.lineTo(56, -36); ctx.moveTo(-44, -6); ctx.lineTo(44, -6); S();
      B(); ctx.moveTo(-28, 14); ctx.lineTo(22, 42); ctx.moveTo(28, 14); ctx.lineTo(-22, 42); ctx.moveTo(-18, -6); ctx.lineTo(14, 14); ctx.moveTo(18, -6); ctx.lineTo(-14, 14); S(); break;
    case 'transformer': for (const sx of [-26, 26]) { for (let i = 0; i < 4; i++) { B(); ctx.arc(sx + (sx < 0 ? -6 : 6), -36 + i * 24, 12, sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sx < 0 ? Math.PI * 1.5 : Math.PI * 0.5); S(); } }
      B(); ctx.moveTo(-6, -52); ctx.lineTo(-6, 52); ctx.moveTo(6, -52); ctx.lineTo(6, 52); S(); break;
    case 'generator': B(); ctx.arc(0, 0, 54, 0, 7); S(); B(); ctx.moveTo(-30, 0); ctx.bezierCurveTo(-15, -30, -5, -30, 0, 0); ctx.bezierCurveTo(5, 30, 15, 30, 30, 0); S(); break;
    case 'substation': B(); ctx.rect(-62, -10, 124, 60); S(); for (const x of [-40, 0, 40]) { B(); ctx.moveTo(x, -10); ctx.lineTo(x, -54); ctx.moveTo(x - 14, -40); ctx.lineTo(x + 14, -40); S(); } B(); ctx.moveTo(-62, -54); ctx.lineTo(62, -54); S(); break;
    case 'pole': B(); ctx.moveTo(0, 62); ctx.lineTo(0, -60); ctx.moveTo(-40, -46); ctx.lineTo(40, -46); S(); B(); ctx.roundRect(8, -26, 30, 40, 6); S(); break;
    case 'city': for (const [x, h] of [[-60, 50], [-30, 86], [4, 64], [36, 100], [66, 44]]) { B(); ctx.rect(x - 14, 50 - h, 28, h); S(); } break;
    case 'switch': B(); ctx.roundRect(-44, -66, 88, 132, 10); S(); B(); ctx.roundRect(-18, -36, 36, 72, 6); S(); break;
  }
  ctx.restore();
}
function card(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, kind = 'ivory', rot = 0) {
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-x - w / 2, -y - h / 2);
  K.piece(ctx, K.rect(x, y, w, h, { top: true, amp: 5, seed }), { kind, lift: 0.5, texSeed: seed + 1 });
}

// ---------------------------------------------------------------- network graph (network, cascade, protect, blackstart, contain)
const NODES = [[300, 360], [640, 320], [1000, 350], [1360, 330], [1660, 400], [260, 640], [600, 600], [960, 620], [1300, 600], [1640, 690], [450, 840], [820, 830], [1180, 840], [1520, 860]].map(([x, y]) => [x, y * 0.92 + 20]);
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [1, 6], [2, 7], [3, 8], [4, 9], [5, 6], [6, 7], [7, 8], [8, 9], [5, 10], [6, 11], [7, 11], [8, 12], [9, 13], [10, 11], [11, 12], [12, 13], [1, 7], [2, 8]];
const NTYPE = ['gen', 'sub', 'gen', 'sub', 'gen', 'city', 'sub', 'sub', 'sub', 'city', 'city', 'gen', 'city', 'sub'];
type GraphOpts = { appear: number; links: number; packets: number; dead?: (i: number) => number; lit?: (i: number) => number; skip?: (l: number[]) => boolean; showTypes?: boolean };
function graph(ctx: CanvasRenderingContext2D, t: number, o: GraphOpts) {
  const ts = onTwos(t), deadU = (i: number) => o.dead?.(i) ?? 0;
  ctx.save(); ctx.lineCap = 'round';
  LINKS.forEach((l, i) => {
    if (o.skip?.(l)) return;
    const u = easeInOut(prog(t, o.links + i * 0.04, o.links + i * 0.04 + 0.45)); if (u <= 0) return;
    const dl = Math.max(deadU(l[0]), deadU(l[1]));
    ctx.strokeStyle = dl > 0.5 ? GREY() : C().ink; ctx.lineWidth = 5; ctx.globalAlpha = 1 - dl * 0.55;
    strokePartial(ctx, [NODES[l[0]], NODES[l[1]]], u);
  });
  ctx.restore();
  NODES.forEach(([x, y], i) => {
    const u = easeOut(prog(ts, o.appear + i * 0.05, o.appear + i * 0.05 + 0.35)), dd = deadU(i), lit = o.lit?.(i) ?? 0;
    pop(ctx, u, x, y, () => {
      K.piece(ctx, torn(x, y, 54, 31 + i), { kind: dd > 0.5 ? 'ink' : lit > 0.5 ? 'signal' : i % 4 === 1 ? 'shade' : 'ivory', lift: 0.45, texSeed: 40 + i });
      if (o.showTypes !== false) { ctx.save(); if (dd > 0.5) { ctx.globalAlpha = 0.9; } icon(ctx, NTYPE[i] === 'gen' ? 'plant' : NTYPE[i] === 'sub' ? 'substation' : 'city', x, y + 4, 0.36); ctx.restore(); }
      if (dd > 0.5) { ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = K.inkA(0.0); ctx.restore(); }
    });
  });
  if (t >= o.packets) LINKS.forEach((l, i) => {
    if (o.skip?.(l) || deadU(l[0]) > 0.5 || deadU(l[1]) > 0.5) return;
    const f = ((t - o.packets) * 0.4 + i * 0.37) % 1, [a, b] = i % 2 ? [NODES[l[0]], NODES[l[1]]] : [NODES[l[1]], NODES[l[0]]];
    packet(ctx, lerp(a[0], b[0], f), lerp(a[1], b[1], f), 8);
  });
}

// ---------------------------------------------------------------- map (iberia)
const IB = { lon0: -10.2, lat0: 44.6, k: 80, x0: 820, y0: 300, cos: Math.cos(40 * Math.PI / 180) };
const projI = ([lon, lat]: number[]) => [IB.x0 + (lon - IB.lon0) * IB.k * IB.cos, IB.y0 + (IB.lat0 - lat) * IB.k];
let iberia: Path2D | null = null, inkPattern: CanvasPattern | null = null;
function iberiaMap(ctx: CanvasRenderingContext2D, M: Map, a: number, dark: number) {
  if (!iberia) {
    iberia = new Path2D();
    for (const r of M.rings) {
      if (!r.some(([lon, lat]) => lon > -20 && lon < 15 && lat > 30 && lat < 50)) continue;
      r.forEach((p, i) => { const [x, y] = projI(p); if (i) iberia!.lineTo(x, y); else iberia!.moveTo(x, y); }); iberia.closePath();
    }
  }
  if (!inkPattern) inkPattern = ctx.createPattern(K.texture(512, 512, 'shade', 77), 'repeat');
  withAlpha(ctx, a, () => {
    ctx.save(); ctx.beginPath(); ctx.rect(ML, 290, MR - ML, 590); ctx.clip();
    const [lx, ly] = K.lightDir; ctx.shadowColor = K.inkA(0.35); ctx.shadowBlur = 10; ctx.shadowOffsetX = lx * 6; ctx.shadowOffsetY = ly * 6;
    ctx.fillStyle = inkPattern!; ctx.fill(iberia!, 'evenodd');
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.stroke(iberia!);
    ctx.restore();
  });
  void dark;
}

// ---------------------------------------------------------------- footage-scene overlays: an ivory label slip
function slip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, u: number, seed: number, kind: 'ivory' | 'signal' | 'ink' = 'ivory', align: 'left' | 'center' = 'left') {
  pop(ctx, u, x, y + 26, () => chip(ctx, text, x, y, kind, align, seed));
}

// ---------------------------------------------------------------- scenes
type Ctx = CanvasRenderingContext2D;
type SceneFn = { back?: (ctx: Ctx, t: number, s: any, T: DTimeline, A: Assets, M: Map, t0: number, t1: number) => void; front?: (ctx: Ctx, t: number, s: any, T: DTimeline, A: Assets, M: Map, t0: number, t1: number) => void; full?: boolean; dark?: boolean };
const sheet = (ctx: Ctx, seed: number, kind = 'ivory') => ctx.drawImage(K.texture(W, H, kind, 61 + seed * 3), 0, 0);

function switchScene(cueKey: string): SceneFn {
  return { dark: true, back(ctx, t, s, T, _A, _M, t0) {
    const fl = cueOf(T, cueKey), on = easeOut(prog(onTwos(t), fl, fl + 0.12));
    sheet(ctx, 2, on > 0.5 ? 'ivory' : 'ink');
    if (on > 0.5) { const g = ctx.createRadialGradient(960, 520, 40, 960, 520, 700); g.addColorStop(0, 'rgba(241,204,61,0.35)'); g.addColorStop(1, 'rgba(241,204,61,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    const u = easeOut(prog(onTwos(t), t0 + 0.1, t0 + 0.5));
    pop(ctx, u, 960, 540, () => {
      K.piece(ctx, K.rect(820, 300, 280, 420, { top: true, amp: 4, seed: 71 }), { kind: 'ivory', lift: 0.7, texSeed: 72 });
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(880, 380, 160, 260, 14); ctx.stroke(); ctx.restore();
      // the rocker: down (off) -> up (on)
      const k = on, y = lerp(560, 400, k);
      K.piece(ctx, K.rect(900, y, 120, 120, { seed: 73 }), { kind: on > 0.5 ? 'signal' : 'shade', lift: 0.25 + 0.2 * k });
      for (const sy of [340, 680]) { ctx.save(); ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(960, sy, 9, 0, 7); ctx.fill(); ctx.restore(); }
    });
    withAlpha(ctx, on, () => K.text(ctx, 'ON', 1150, 420, { font: MONO(30), tracking: 4, color: C().ink }));
    void s;
  } };
}

const SCENES: Record<string, SceneFn> = {
  open: { full: true },
  switch: switchScene('s.switch.flipCue'),
  rooms: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 3);
    s.cards.forEach((c: any, i: number) => {
      const at = cueOf(T, `s.rooms.cards.${i}.cue`), x = 330 + i * 450, y = 270, w = 360, h = 420;
      popAt(ctx, t, Math.max(t0 + 0.2, at - 0.12), x + w / 2, y + h / 2, () => {
        ctx.save(); card(ctx, x, y, w, h, 60 + i * 3, 'ivory', [-0.03, 0.02, -0.015][i]);
        const lit = t > at + 0.25; if (lit) { ctx.save(); ctx.fillStyle = C().signal; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(x + w / 2, y + 160, 100, 0, 7); ctx.fill(); ctx.restore(); }
        icon(ctx, c.icon, x + w / 2, y + 165, 1.25, c.icon === 'bulb' && lit);
        K.text(ctx, c.label, x + w / 2, y + 350, { font: MONO(32), tracking: 3, align: 'center', color: C().ink }); ctx.restore();
      });
    });
  } },
  system: { full: true, front(ctx, t, s, T) { slip(ctx, s.chip, 960, 790, easeOut(prog(onTwos(t), cueOf(T, 's.system.chipCue'), cueOf(T, 's.system.chipCue') + 0.3)), 81, 'signal', 'center'); } },
  steps: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 4);
    withAlpha(ctx, easeOut(prog(t, t0 + 0.1, t0 + 0.5)), () => K.text(ctx, 'ONE SYSTEM', ML, 172, { font: MONO(28), tracking: 3, color: GREY() }));
    s.steps.forEach((st: any, i: number) => {
      const at = cueOf(T, `s.steps.steps.${i}.cue`), x = 180 + i * 410, y = 380, w = 330, h = 250;
      if (i) arrow(ctx, x - 70, y + h / 2, x - 18, y + h / 2, easeOut(prog(t, at - 0.2, at + 0.1)));
      popAt(ctx, t, at - 0.1, x + w / 2, y + h / 2, () => {
        ctx.save(); card(ctx, x, y, w, h, 90 + i * 3, i === 2 ? 'signal' : 'ivory', [0.02, -0.015, 0.01, -0.02][i]);
        K.text(ctx, String(i + 1).padStart(2, '0'), x + 30, y + 64, { font: MONO(30), tracking: 2, color: GREY() });
        K.text(ctx, st.t, x + w / 2, y + 170, { font: BARLOW(64), align: 'center', color: C().ink }); ctx.restore();
      });
    });
  } },
  title: { back(ctx, t, s, _T, _A, _M, t0) {
    sheet(ctx, 5);
    const ts = onTwos(t), size = 112;
    withAlpha(ctx, easeOut(prog(ts, t0 + 0.1, t0 + 0.4)), () => chip(ctx, s.kicker, ML, 250, 'ink', 'left', 21));
    s.lines.forEach((line: string, i: number) => {
      const y = 470 + i * 130, u = easeOut(prog(ts, t0 + 0.25 + i * 0.3, t0 + 0.6 + i * 0.3));
      if (line === s.highlight) { const hp = easeInOut(prog(t, t0 + 0.9, t0 + 1.4)); if (hp > 0) { const w = width(ctx, line, PLAY(size)); ctx.save(); ctx.beginPath(); ctx.rect(ML - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, ML - 14, y - size * 0.8, w + 28, size, 9); ctx.restore(); } }
      withAlpha(ctx, u, () => K.text(ctx, line, ML, y + (1 - u) * 16, { font: PLAY(size), color: C().ink }));
    });
    withAlpha(ctx, easeOut(prog(ts, t0 + 1.2, t0 + 1.6)), () => K.text(ctx, s.sub, ML, 780, { font: INTER(40, 500), color: C().ink }));
    // a pylon and a house cut from paper, joined by a line, on the right
    const u = easeOut(prog(ts, t0 + 0.5, t0 + 0.9));
    pop(ctx, u, 1500, 560, () => { K.piece(ctx, torn(1420, 520, 120, 5), { kind: 'shade', lift: 0.5 }); icon(ctx, 'pylon', 1420, 520, 1.2); K.piece(ctx, torn(1640, 700, 96, 6), { kind: 'signal', lift: 0.5 }); icon(ctx, 'house', 1640, 706, 0.95, true); });
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); strokePartial(ctx, [[1470, 460], [1560, 560], [1610, 650]], easeInOut(prog(t, t0 + 0.9, t0 + 1.5))); ctx.restore();
  } },
  source: { full: true, front(ctx, t, s, T) { slip(ctx, s.chip, ML, 790, easeOut(prog(onTwos(t), cueOf(T, 's.source.chipCue'), cueOf(T, 's.source.chipCue') + 0.3)), 82, 'signal'); } },
  sources: {
    back(ctx, t, s, T, _A, _M, t0) {
      sheet(ctx, 6);
      withAlpha(ctx, easeOut(prog(t, t0 + 0.1, t0 + 0.5)), () => { K.text(ctx, 'POWER SOURCES', ML, 172, { font: MONO(28), tracking: 3, color: GREY() }); K.text(ctx, 'Different technologies', ML, 246, { font: PLAY(60), color: C().ink }); });
    },
    front(ctx, t, s, T, _A, _M, t0) {
      s.tiles.forEach((x: any, k: number) => {
        const [bx, by, bw, bh] = TILE4(k), at = Math.max(t0 + WIPE, cueOf(T, `s.sources.tiles.${k}.cue`) - 0.15);
        popAt(ctx, t, at + 0.1, bx + bw / 2, by + bh + 40, () => chip(ctx, x.label, bx + 16, by + bh - 34, 'ink', 'left', 30 + k));
      });
      const bc = cueOf(T, 's.sources.bannerCue');
      slip(ctx, s.banner, 960, 700, easeOut(prog(onTwos(t), bc, bc + 0.3)), 88, 'signal', 'center');
    } },
  travel: { full: true, front(ctx, t, _s, _T, _A, _M, t0) {
    // a dashed ink route across the lower third, a packet travelling along it
    const u = easeInOut(prog(t, t0 + 0.6, t0 + 2.2));
    ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 8; ctx.setLineDash([22, 14]); ctx.lineCap = 'round'; strokePartial(ctx, [[ML, 860], [MR, 860]], u); ctx.restore();
    if (u > 0.2) packet(ctx, ML + (MR - ML) * ((t - t0 - 0.6) * 0.18 % 1), 860, 12);
  } },
  stepup: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 7); header(ctx, s, t, t0);
    const tx = cueOf(T, 's.stepup.txCue'), up = cueOf(T, 's.stepup.upCue');
    const xs = [380, 960, 1540], labels = [s.gen, s.tx, s.line], icons = ['generator', 'transformer', 'pylon'], at = [t0 + 0.4, Math.min(tx, up) - 0.1, up + 0.4];
    xs.forEach((x, i) => {
      if (i) arrow(ctx, xs[i - 1] + 150, 520, x - 150, 520, easeOut(prog(t, at[i] - 0.25, at[i] + 0.1)), C().ink, 6);
      popAt(ctx, t, at[i], x, 520, () => { K.piece(ctx, torn(x, 520, 120, 11 + i), { kind: i === 1 ? 'signal' : 'ivory', lift: 0.5 }); icon(ctx, icons[i], x, 520, 1.1); K.text(ctx, labels[i], x, 700, { font: MONO(30), tracking: 3, align: 'center', color: C().ink }); });
    });
    popAt(ctx, t, t0 + 0.6, 380, 790, () => chip(ctx, s.low, 380, 760, 'ivory', 'center', 41));
    popAt(ctx, t, up + 0.5, 1540, 790, () => chip(ctx, s.high, 1540, 760, 'signal', 'center', 42));
    if (t > up) { const u = easeOut(prog(t, up, up + 0.6)); ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) strokePartial(ctx, [[1080 + k * 26, 420], [1080 + k * 26, 420 - 70 * u]], 1); ctx.restore(); }
    noteLine(ctx, s.note, easeOut(prog(t, up, up + 0.4)));
  } },
  why: { back(ctx, t, s, _T, _A, _M, t0) {
    sheet(ctx, 8, 'ink');
    const u = easeOut(prog(onTwos(t), t0 + 0.05, t0 + 0.3)), size = 220, w = width(ctx, s.word, PLAY(size, 800));
    withAlpha(ctx, u, () => { K.highlight(ctx, 960 - w / 2 - 30, 540 - size * 0.78, w + 60, size * 1.0, 33); K.text(ctx, s.word, 960, 540 + (1 - u) * 20, { font: PLAY(size, 800), align: 'center', color: C().ink }); });
  } },
  losses: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 9); header(ctx, s, t, t0);
    const fc = cueOf(T, 's.losses.formulaCue'), rc = cueOf(T, 's.losses.rowsCue'), lc = cueOf(T, 's.losses.lossCue'), cc = cueOf(T, 's.losses.coolCue');
    popAt(ctx, t, fc, 960, 340, () => chip(ctx, s.formula, 960, 310, 'ink', 'center', 51, 34));
    s.rows.forEach((r: any, i: number) => {
      const y = 530 + i * 190, at = rc + i * 0.5;
      popAt(ctx, t, at, 960, y, () => {
        K.text(ctx, r.t, ML, y - 100, { font: MONO(30), tracking: 3, color: C().ink });
        // the wire: thick and heat-hazed for high current, thin and calm for low current
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = C().ink; ctx.lineWidth = r.hot ? 22 : 9; ctx.beginPath(); ctx.moveTo(ML, y + 20); ctx.lineTo(1400, y + 20); ctx.stroke(); ctx.restore();
        const hu = r.hot ? easeOut(prog(t, lc, lc + 0.5)) : 0;
        if (hu > 0) { ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let k = 0; k < 9; k++) { const x = ML + 60 + k * 140, ph = t * 3 + k; ctx.globalAlpha = hu; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.bezierCurveTo(x + 14 * Math.sin(ph), y - 30, x - 14 * Math.sin(ph), y - 50, x + 6 * Math.sin(ph), y - 74); ctx.stroke(); } ctx.restore(); }
        const show = r.hot ? lc : cc; popAt(ctx, t, show + 0.1, 1560, y + 20, () => chip(ctx, r.tag, 1440, y - 6, r.hot ? 'ink' : 'signal', 'left', 52 + i));
        if (t > at + 0.3) { const f = ((t - at) * (r.hot ? 0.16 : 0.32)) % 1; packet(ctx, ML + (1400 - ML) * f, y + 20, r.hot ? 15 : 10); }
      });
    });
    popAt(ctx, t, lc + 0.3, 960, 870, () => chip(ctx, s.loss, 960, 840, 'ivory', 'center', 55));
    noteLine(ctx, s.note, 0);
  } },
  transmission: { full: true, front(ctx, t, s, T) { slip(ctx, s.chip, ML, 790, easeOut(prog(onTwos(t), cueOf(T, 's.transmission.chipCue'), cueOf(T, 's.transmission.chipCue') + 0.3)), 83, 'signal'); } },
  carriers: {
    back(ctx, t, s, T, _A, _M, t0) {
      sheet(ctx, 10);
      withAlpha(ctx, easeOut(prog(t, t0 + 0.1, t0 + 0.5)), () => { K.text(ctx, 'HOW IT TRAVELS', ML, 172, { font: MONO(28), tracking: 3, color: GREY() }); K.text(ctx, 'Over land, under cities, across water', ML, 246, { font: PLAY(60), color: C().ink }); });
      // card 2: underground cable in a trench; card 3: a cable on the sea bed
      const c1 = cueOf(T, 's.carriers.cards.1.cue'), c2 = cueOf(T, 's.carriers.cards.2.cue');
      popAt(ctx, t, c1 - 0.1, 950, 500, () => {
        ctx.save(); card(ctx, 720, 330, 470, 330, 120, 'ivory', 0.01);
        ctx.fillStyle = K.brand.mix(C().ivory, C().ink, 0.18); ctx.fillRect(740, 450, 430, 190);
        icon(ctx, 'city', 955, 395, 0.6); ctx.strokeStyle = C().ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(740, 450); ctx.lineTo(1170, 450); ctx.stroke();
        ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(955, 560, 44, 0, 7); ctx.fill(); ctx.fillStyle = C().signal; for (const [dx, dy] of [[-16, -10], [16, -10], [0, 16]]) { ctx.beginPath(); ctx.arc(955 + dx, 560 + dy, 11, 0, 7); ctx.fill(); }
        ctx.restore();
      });
      popAt(ctx, t, c2 - 0.1, 1430, 500, () => {
        ctx.save(); card(ctx, 1210, 330, 470, 330, 123, 'ivory', -0.012);
        ctx.fillStyle = K.brand.mix(C().ivory, C().ink, 0.11); ctx.fillRect(1230, 420, 430, 220);
        ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 1230; x <= 1660; x += 10) ctx.lineTo(x, 420 + 6 * Math.sin(x / 22 + t * 2)); ctx.stroke();
        ctx.fillStyle = C().ink; ctx.beginPath(); ctx.moveTo(1230, 640); ctx.lineTo(1230, 600); ctx.quadraticCurveTo(1445, 560, 1660, 600); ctx.lineTo(1660, 640); ctx.fill();
        ctx.strokeStyle = C().signal; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(1230, 596); ctx.quadraticCurveTo(1445, 556, 1660, 596); ctx.stroke(); ctx.restore();
      });
    },
    front(ctx, t, s, T, _A, _M, t0) {
      s.cards.forEach((c: any, i: number) => { const at = Math.max(t0 + WIPE, cueOf(T, `s.carriers.cards.${i}.cue`) - 0.1) + 0.15, x = [CARRIER_BOX[0], 720, 1210][i]; popAt(ctx, t, at, x + 235, 720, () => chip(ctx, c.label, x + 235, 700, i === 0 ? 'ink' : 'ivory', 'center', 125 + i)); });
    } },
  notone: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 11);
    const lc = cueOf(T, 's.notone.lineCue'), xc = cueOf(T, 's.notone.crossCue');
    popAt(ctx, t, t0 + 0.2, 400, 520, () => { K.piece(ctx, torn(400, 500, 130, 12), { kind: 'ivory', lift: 0.5 }); icon(ctx, 'plant', 400, 510, 1.2); K.text(ctx, s.plant, 400, 700, { font: MONO(30), tracking: 3, align: 'center', color: C().ink }); });
    popAt(ctx, t, t0 + 0.5, 1520, 520, () => { K.piece(ctx, torn(1520, 500, 120, 13), { kind: 'ivory', lift: 0.5 }); icon(ctx, 'house', 1520, 510, 1.2); K.text(ctx, s.house, 1520, 700, { font: MONO(30), tracking: 3, align: 'center', color: C().ink }); });
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 8; ctx.lineCap = 'round'; strokePartial(ctx, [[560, 500], [1370, 500]], easeInOut(prog(t, lc - 0.2, lc + 0.6))); ctx.restore();
    if (t > lc + 0.6 && t < xc + 0.3) packet(ctx, lerp(560, 1370, ((t - lc) * 0.5) % 1), 500, 12);
    const xu = easeOut(prog(onTwos(t), xc, xc + 0.4)); if (xu > 0) { inkX(ctx, 965, 500, 70, xu, C().ink); popAt(ctx, t, xc + 0.3, 965, 640, () => chip(ctx, 'NOT ONE LINE', 965, 610, 'signal', 'center', 131)); }
  } },
  network: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 12); header(ctx, s, t, t0);
    const lk = cueOf(T, 's.network.linksCue');
    graph(ctx, t, { appear: t0 + 0.3, links: lk - 0.1, packets: lk + 0.6 });
  }, front(ctx, t, s, T) {
    const xs = chipRowX(ctx, s.tags.map((g: any) => g.t), 28);
    s.tags.forEach((g: any, i: number) => { const at = cueOf(T, `s.network.tags.${i}.cue`); popAt(ctx, t, at, xs[i] + 100, 175, () => chip(ctx, g.t, xs[i], 150, i === 0 ? 'signal' : i === 1 ? 'ivory' : 'ink', 'left', 140 + i, 28)); });
  } },
  substation: { full: true, front(ctx, t, s, T) { slip(ctx, s.chip, ML, 790, easeOut(prog(onTwos(t), cueOf(T, 's.substation.chipCue'), cueOf(T, 's.substation.chipCue') + 0.3)), 84, 'signal'); } },
  distribution: { full: true, front(ctx, t, s, T) { s.chips.forEach((c: any, i: number) => { const at = cueOf(T, `s.distribution.chips.${i}.cue`); slip(ctx, c.t, ML, 700 + i * 90, easeOut(prog(onTwos(t), at, at + 0.3)), 85 + i, i ? 'signal' : 'ivory'); }); } },
  home: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 13); header(ctx, s, t, t0);
    // street pole with transformer -> service drop -> house cutaway: meter, panel, wiring, light
    const [sc, mc, pc, wc] = s.parts.map((_: any, i: number) => cueOf(T, `s.home.parts.${i}.cue`));
    popAt(ctx, t, t0 + 0.3, 300, 560, () => { icon(ctx, 'pole', 300, 560, 2.2); });
    popAt(ctx, t, t0 + 0.4, 1150, 560, () => {
      K.piece(ctx, K.shape([{ x: 760, y: 820 }, { x: 760, y: 470 }, { x: 1150, y: 330 }, { x: 1540, y: 470 }, { x: 1540, y: 820 }]), { kind: 'shade', lift: 0.6, texSeed: 150 });
      K.piece(ctx, K.rect(800, 500, 700, 300, { seed: 151 }), { kind: 'ivory', lift: 0.2 });
    });
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = C().ink; ctx.lineWidth = 6; strokePartial(ctx, [[330, 430], [560, 470], [790, 520]], easeInOut(prog(t, sc - 0.1, sc + 0.6)));
    ctx.strokeStyle = C().signal; ctx.lineWidth = 9; strokePartial(ctx, [[880, 600], [1020, 600], [1020, 560], [1300, 560], [1300, 640], [1420, 640]], easeInOut(prog(t, wc - 0.1, wc + 0.9)));
    ctx.restore();
    popAt(ctx, t, mc - 0.05, 860, 600, () => { K.piece(ctx, K.rect(820, 550, 80, 100, { seed: 152 }), { kind: 'ivory', lift: 0.4 }); ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(860, 590, 24, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(860, 590); ctx.lineTo(874 + 8 * Math.sin(t * 4), 578); ctx.stroke(); ctx.restore(); });
    popAt(ctx, t, pc - 0.05, 1040, 600, () => { K.piece(ctx, K.rect(980, 520, 110, 150, { seed: 153 }), { kind: 'ink', lift: 0.4 }); ctx.save(); ctx.fillStyle = C().ivory; for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) ctx.fillRect(1000 + c * 44, 538 + r * 32, 26, 16); ctx.restore(); });
    const lit = t > wc + 0.9; popAt(ctx, t, wc + 0.7, 1440, 600, () => icon(ctx, 'bulb', 1440, 650, 0.8, lit));
    const labels = [[560, 380], [860, 720], [1060, 790], [1320, 720]];
    s.parts.forEach((p: any, i: number) => { const at = [sc, mc, pc, wc][i]; popAt(ctx, t, at, labels[i][0], labels[i][1], () => chip(ctx, p.t, labels[i][0], labels[i][1] - 26, i === 3 ? 'signal' : 'ink', 'center', 160 + i, 28)); });
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 1, t0 + 1.4)));
  } },
  chain: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 14); header(ctx, s, t, t0);
    const st = cueOf(T, 's.chain.startCue'), dn = cueOf(T, 's.chain.doneCue'), dim = cueOf(T, 's.chain.dimCue');
    const n = s.links.length, xs = s.links.map((_: any, i: number) => 200 + i * (1520 / (n - 1))), ic = ['plant', 'transformer', 'pylon', 'substation', 'pole', 'transformer', 'house'];
    const step = (dn - st) / n, du = easeInOut(prog(t, dim, dim + 0.6));
    xs.forEach((x: number, i: number) => {
      const at = st + i * step;
      if (i) { ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 5; strokePartial(ctx, [[xs[i - 1] + 70, 520], [x - 70, 520]], easeOut(prog(t, at - 0.2, at + 0.1))); ctx.restore(); }
      popAt(ctx, t, at, x, 520, () => { K.piece(ctx, torn(x, 520, 76, 170 + i), { kind: i === n - 1 ? 'signal' : 'ivory', lift: 0.45 }); icon(ctx, ic[i], x, 524, 0.62, i === n - 1); K.text(ctx, s.links[i], x, [660, 700][i % 2], { font: MONO(28), tracking: 2, align: 'center', color: C().ink }); });
    });
    if (t > dn) { const f = ((t - dn) * 0.22) % 1; packet(ctx, lerp(xs[0], xs[n - 1], f), 520, 12); }
    if (du > 0) { withAlpha(ctx, du * 0.6, () => { ctx.fillStyle = C().ivory; ctx.fillRect(0, 300, W, 480); }); popAt(ctx, t, dim + 0.3, 960, 820, () => chip(ctx, s.unseen, 960, 790, 'ink', 'center', 177)); }
  } },
  demand: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 15); header(ctx, s, t, t0);
    const dc = cueOf(T, 's.demand.drawCue'), sc = cueOf(T, 's.demand.solarCue');
    const X0 = 200, X1 = 1700, Y0 = 820, Y1 = 330, f = (x: number) => { const h = x * 24; return 0.42 + 0.13 * Math.exp(-((h - 9.5) ** 2) / 6) + 0.3 * Math.exp(-((h - 19.5) ** 2) / 5) + 0.08 * Math.sin(h / 24 * Math.PI) - 0.1 * Math.exp(-((h - 3.5) ** 2) / 8); };
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y0); ctx.stroke(); ctx.restore();
    s.axis.forEach((a: string, i: number) => K.text(ctx, a, X0 + i * (X1 - X0) / 4, Y0 + 42, { font: MONO(28), align: 'center', color: GREY() }));
    const pts = Array.from({ length: 97 }, (_, i) => [X0 + (X1 - X0) * i / 96, Y0 - (Y0 - Y1) * f(i / 96)]);
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; strokePartial(ctx, pts, easeInOut(prog(t, dc - 0.1, dc + 1.6))); ctx.restore();
    const su = easeInOut(prog(t, sc - 0.1, sc + 1.0));
    if (su > 0) { const sp = Array.from({ length: 49 }, (_, i) => { const h = 6 + 12 * i / 48; return [X0 + (X1 - X0) * h / 24, Y0 - 260 * Math.sin((h - 6) / 12 * Math.PI)]; }); ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 10; ctx.setLineDash([18, 10]); strokePartial(ctx, sp, su); ctx.restore(); popAt(ctx, t, sc + 0.5, 960, 640, () => chip(ctx, s.solar, 900, 620, 'signal', 'left', 188, 28)); }
    s.tags.forEach((g: any, i: number) => { const at = cueOf(T, `s.demand.tags.${i}.cue`), x = X0 + (X1 - X0) * g.at, y = Y0 - (Y0 - Y1) * f(g.at) + (g.dy ?? -70 - (i % 2) * 70); popAt(ctx, t, at, x, y, () => chip(ctx, g.t, x, y, i % 2 ? 'ink' : 'ivory', 'center', 180 + i, 28)); });
    noteLine(ctx, s.note, easeOut(prog(t, dc + 0.4, dc + 0.8)));
  } },
  balance: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 16); header(ctx, s, t, t0);
    const lv = cueOf(T, 's.balance.levelCue'), wob = (1 - easeInOut(prog(t, lv - 0.2, lv + 0.9))), a = wob * 0.16 * Math.sin((t - t0) * 3.2);
    popAt(ctx, t, t0 + 0.3, 960, 600, () => {
      K.piece(ctx, K.shape([{ x: 960, y: 560 }, { x: 1040, y: 760 }, { x: 880, y: 760 }]), { kind: 'ink', lift: 0.5 });
      ctx.save(); ctx.translate(960, 560); ctx.rotate(a);
      K.piece(ctx, K.rect(-560, -16, 1120, 32, { seed: 191 }), { kind: 'shade', lift: 0.4 });
      K.piece(ctx, K.rect(-540, -150, 300, 134, { seed: 192 }), { kind: 'signal', lift: 0.5 }); K.text(ctx, s.left, -390, -70, { font: BARLOW(60), align: 'center', color: C().ink });
      K.piece(ctx, K.rect(240, -150, 300, 134, { seed: 193 }), { kind: 'ivory', lift: 0.5 }); K.text(ctx, s.right, 390, -70, { font: BARLOW(60), align: 'center', color: C().ink });
      ctx.restore();
    });
    popAt(ctx, t, lv + 0.9, 960, 840, () => chip(ctx, 'SUPPLY = DEMAND', 960, 810, 'ink', 'center', 194));
  } },
  frequency: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 17); header(ctx, s, t, t0);
    const dc = cueOf(T, 's.frequency.dialCue'), c5 = cueOf(T, 's.frequency.cue50'), c6 = cueOf(T, 's.frequency.cue60');
    const wu = easeOut(prog(t, t0 + 0.4, t0 + 1.0));
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath();
    for (let x = ML; x <= 1100; x += 6) { const y = 560 + 120 * Math.sin((x - ML) / 60 - (t - t0) * 6); if (x === ML) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.globalAlpha = wu; ctx.stroke(); ctx.restore();
    popAt(ctx, t, dc - 0.1, 1450, 540, () => {
      K.piece(ctx, torn(1450, 540, 220, 201, 18), { kind: 'ivory', lift: 0.6 });
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(1450, 580, 160, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      for (let k = 0; k <= 8; k++) { const a = Math.PI * (1.1 + 0.1 * k); ctx.beginPath(); ctx.moveTo(1450 + Math.cos(a) * 140, 580 + Math.sin(a) * 140); ctx.lineTo(1450 + Math.cos(a) * 160, 580 + Math.sin(a) * 160); ctx.stroke(); }
      const jitter = 0.018 * Math.sin(t * 1.7) + 0.009 * Math.sin(t * 4.3), na = Math.PI * 1.5 + jitter * 6;
      ctx.strokeStyle = C().signal; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(1450, 580); ctx.lineTo(1450 + Math.cos(na) * 140, 580 + Math.sin(na) * 140); ctx.stroke();
      ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(1450, 580, 14, 0, 7); ctx.fill(); ctx.restore();
      K.text(ctx, `${(50 + jitter).toFixed(2)} Hz`, 1450, 680, { font: MONO(44), align: 'center', color: C().ink });
      K.text(ctx, s.nominal, 1450, 732, { font: MONO(28), tracking: 2, align: 'center', color: GREY() });
    });
    popAt(ctx, t, c5, 380, 800, () => chip(ctx, s.c50, 300, 770, 'signal', 'left', 205, 34));
    popAt(ctx, t, c6, 620, 800, () => chip(ctx, s.c60, 540, 770, 'ink', 'left', 206, 34));
    noteLine(ctx, s.note, easeOut(prog(t, c6, c6 + 0.4)));
  } },
  control: { back(ctx, t, s, T, _A, _M, t0) { sheet(ctx, 18); header(ctx, s, t, t0); controlRoom(ctx, t, 220, 300, 0.8, t0 + 0.3); noteLine(ctx, s.note, easeOut(prog(t, t0 + 1, t0 + 1.4))); },
    front(ctx, t, s, T) { s.chips.forEach((c: any, i: number) => { const at = cueOf(T, `s.control.chips.${i}.cue`); popAt(ctx, t, at, 1500, 360 + i * 110, () => chip(ctx, c.t, 1420, 330 + i * 110, i === 2 ? 'signal' : 'ink', 'left', 210 + i)); }); } },
  india: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 19); header(ctx, s, t, t0);
    const oc = cueOf(T, 's.india.orgCue'), nc = cueOf(T, 's.india.nldcCue'), rc = cueOf(T, 's.india.regionsCue');
    const C0 = [960, 570], pos = [[960, 360], [560, 570], [960, 800], [1360, 570], [1520, 400]];
    pos.forEach(([x, y], i) => { ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 5; strokePartial(ctx, [C0, [x, y]], easeOut(prog(t, rc + i * 0.15, rc + i * 0.15 + 0.4))); ctx.restore(); });
    pos.forEach(([x, y], i) => popAt(ctx, t, rc + i * 0.15 + 0.2, x, y, () => { const w = width(ctx, s.regions[i], MONO(28), 2) + 40; K.piece(ctx, K.rect(x - w / 2, y - 32, w, 64, { seed: 220 + i }), { kind: 'ivory', lift: 0.4 }); K.text(ctx, s.regions[i], x, y + 10, { font: MONO(28), tracking: 2, align: 'center', color: C().ink }); }));
    popAt(ctx, t, nc - 0.1, C0[0], C0[1], () => { K.piece(ctx, torn(C0[0], C0[1], 92, 229), { kind: 'signal', lift: 0.6 }); K.text(ctx, 'NLDC', C0[0], C0[1] + 14, { font: BARLOW(56), align: 'center', color: C().ink }); });
    popAt(ctx, t, oc, 1580, 210, () => { const w = width(ctx, s.org, MONO(30), 3) + 40; chip(ctx, s.org, MR - w, 160, 'ink', 'left', 231); });
    popAt(ctx, t, nc + 0.3, 960, 690, () => chip(ctx, s.nldc, 960, 664, 'ink', 'center', 232, 28));
    popAt(ctx, t, rc + 1.0, 1500, 880, () => chip(ctx, s.rldc, MR - (width(ctx, s.rldc, MONO(28), 3) + 40), 850, 'signal', 'left', 233, 28));
    noteLine(ctx, s.note, easeOut(prog(t, rc, rc + 0.4)));
  } },
  operation: { full: true, front(ctx, t, s, T) { s.chips.forEach((c: any, i: number) => { const at = cueOf(T, `s.operation.chips.${i}.cue`); slip(ctx, c.t, ML, 700 + i * 90, easeOut(prog(onTwos(t), at, at + 0.3)), 86 + i, i ? 'signal' : 'ivory'); }); } },
  dark: { dark: true, back(ctx, t, s, T, _A, _M, t0) {
    const oc = cueOf(T, 's.dark.offCue'), off = t > oc + 0.05 && !(t > oc + 0.18 && t < oc + 0.26);
    sheet(ctx, 20, 'ink');
    if (!off) { const g = ctx.createRadialGradient(960, 500, 30, 960, 500, 520); g.addColorStop(0, 'rgba(241,204,61,0.5)'); g.addColorStop(1, 'rgba(241,204,61,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    popAt(ctx, t, t0, 960, 520, () => { K.piece(ctx, torn(960, 520, 150, 241), { kind: off ? 'shade' : 'ivory', lift: 0.6 }); icon(ctx, 'bulb', 960, 530, 1.6, !off); });
  } },
  iberia: { back(ctx, t, s, T, _A, M, t0) {
    sheet(ctx, 21); header(ctx, s, t, t0);
    const dc = cueOf(T, 's.iberia.dateCue'), oc = cueOf(T, 's.iberia.outCue'), ou = prog(onTwos(t), oc, oc + 0.6);
    iberiaMap(ctx, M, easeOut(prog(t, t0 + 0.3, t0 + 0.9)), ou);
    // continental Spain and Portugal go dark: cities lit in signal yellow switch off one after another
    s.cities.forEach((c: number[], i: number) => { const [x, y] = projI(c), off = ou * s.cities.length > i; ctx.save(); ctx.fillStyle = off ? C().ink : C().signal; ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); });
    s.litCities.forEach((c: number[]) => { const [x, y] = projI(c); ctx.save(); ctx.fillStyle = C().signal; ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); });
    const lbl = (txt: string, lon: number, lat: number, a: number) => withAlpha(ctx, a, () => { const [x, y] = projI([lon, lat]); K.text(ctx, txt, x, y, { font: MONO(30), tracking: 4, align: 'center', color: C().ink }); });
    const la = easeOut(prog(t, t0 + 0.8, t0 + 1.2)); lbl(s.spain, -3.0, 39.6, la); lbl(s.portugal, -7.6, 40.0, la);
    popAt(ctx, t, dc, 470, 470, () => chip(ctx, s.date, ML, 440, 'ink', 'left', 251));
    popAt(ctx, t, oc + 0.4, 470, 560, () => chip(ctx, 'BLACKOUT', ML, 530, 'signal', 'left', 252, 34));
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 1, t0 + 1.4)));
  } },
  report: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 22);
    const sc = cueOf(T, 's.report.showCue'), cc = cueOf(T, 's.report.chipCue');
    popAt(ctx, t, Math.min(sc, t0 + 0.4), 700, 560, () => {
      ctx.save(); ctx.translate(700, 560); ctx.rotate(-0.025); ctx.translate(-700, -560);
      K.piece(ctx, K.rect(400, 150, 600, 690, { right: true, amp: 5, seed: 261 }), { kind: 'ivory', lift: 0.7, texSeed: 262 });
      K.text(ctx, s.org, 450, 240, { font: MONO(28), tracking: 3, color: GREY() });
      ctx.fillStyle = C().ink; ctx.fillRect(450, 266, 500, 4);
      K.text(ctx, s.doc, 450, 360, { font: BARLOW(80), color: C().ink });
      s.title.forEach((l: string, i: number) => K.text(ctx, l, 450, 440 + i * 50, { font: PLAY(40, 600), color: C().ink }));
      for (let i = 0; i < 6; i++) { ctx.fillStyle = K.brand.mix(C().ivory, C().ink, 0.18); ctx.fillRect(450, 570 + i * 34, i === 5 ? 300 : 500, 12); }
      K.text(ctx, s.pub, 450, 800, { font: MONO(28), tracking: 2, color: C().ink });
      ctx.restore();
    });
    popAt(ctx, t, cc, 1400, 560, () => chip(ctx, s.chip, 1080, 530, 'signal', 'left', 263));
    noteLine(ctx, s.note, easeOut(prog(t, cc, cc + 0.4)));
  } },
  factors: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 23); header(ctx, s, t, t0);
    s.cards.forEach((c: any, i: number) => {
      const at = cueOf(T, `s.factors.cards.${i}.cue`), x = ML + 10 + i * 410, y = 330, w = 380, h = 420;
      popAt(ctx, t, at - 0.1, x + w / 2, y + h / 2, () => {
        ctx.save(); card(ctx, x, y, w, h, 270 + i * 3, i === 3 ? 'signal' : 'ivory', [0.015, -0.01, 0.012, -0.015][i]);
        const gx = x + 40, gy = y + 190, gw = w - 80, tt = t - at;
        ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
        if (c.g === 'osc') for (let k = 0; k <= 60; k++) { const u = k / 60, yy = gy - Math.sin(u * 14 - tt * 4) * 20 * (0.4 + u * 1.6); if (k) ctx.lineTo(gx + u * gw, yy); else ctx.moveTo(gx, yy); }
        if (c.g === 'volt') { ctx.moveTo(gx, gy + 40); ctx.lineTo(gx + gw * 0.45, gy + 36); ctx.lineTo(gx + gw, gy - 90 * clamp(tt / 1.2)); ctx.stroke(); ctx.beginPath(); ctx.setLineDash([10, 8]); ctx.moveTo(gx, gy - 30); ctx.lineTo(gx + gw, gy - 30); }
        if (c.g === 'drop') { ctx.stroke(); for (let k = 0; k < 5; k++) { const hh = 110 - k * 18 * clamp(tt / 1.2) - (k > 2 ? 30 * clamp(tt / 1.2) : 0); ctx.fillStyle = C().ink; ctx.fillRect(gx + k * 62, gy + 60 - hh, 40, hh); } ctx.beginPath(); }
        if (c.g === 'casc') { ctx.stroke(); for (let k = 0; k < 6; k++) { const fall = clamp((tt - k * 0.18) / 0.3); ctx.save(); ctx.translate(gx + 20 + k * 44, gy + 60); ctx.rotate(fall * 1.0); ctx.fillStyle = C().ink; ctx.fillRect(-9, -90, 18, 90); ctx.restore(); } ctx.beginPath(); }
        ctx.stroke(); ctx.setLineDash([]);
        K.text(ctx, String(i + 1).padStart(2, '0'), x + 30, y + 64, { font: MONO(28), tracking: 2, color: GREY() });
        const words = c.t.split(' '); words.forEach((wd: string, k: number) => K.text(ctx, wd, x + w / 2, y + 330 + k * 46, { font: BARLOW(46), align: 'center', color: C().ink }));
        ctx.restore();
      });
    });
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
  } },
  cascade: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 24); header(ctx, s, t, t0);
    const oc = cueOf(T, 's.cascade.oneCue'), cc = cueOf(T, 's.cascade.chainCue');
    const order = [2, 7, 1, 8, 3, 6, 11, 12, 0, 5, 4, 9, 10, 13];
    const dead = (i: number) => { const k = order.indexOf(i); return clamp((t - cc - k * 0.22) / 0.2); };
    graph(ctx, t, { appear: t0 - 5, links: t0 - 5, packets: t0 + 0.3, dead });
    const fu = easeOut(prog(onTwos(t), oc, oc + 0.3)), [x, y] = NODES[2];
    if (fu > 0 && t < cc) { ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, 72 + 6 * Math.sin(t * 9), 0, 7); ctx.stroke(); ctx.restore(); }
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 0.5, t0 + 0.9)));
  } },
  lesson: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 25); header(ctx, s, t, t0);
    s.stamps.forEach((st: any, i: number) => { const at = cueOf(T, `s.lesson.stamps.${i}.cue`), x = 260 + i * 500; popAt(ctx, t, at, x + 150, 560, () => { ctx.save(); ctx.translate(x + 150, 560); ctx.rotate([-0.04, 0.03, -0.02][i]); ctx.translate(-x - 150, -560); K.piece(ctx, K.rect(x, 470, 400, 180, { seed: 280 + i }), { kind: i === 2 ? 'signal' : 'ivory', lift: 0.5 }); K.text(ctx, st.t, x + 200, 585, { font: BARLOW(72), align: 'center', color: C().ink }); ctx.restore(); }); });
  } },
  resilience: { full: true, front(ctx, t, s, T) { slip(ctx, s.chip, ML, 790, easeOut(prog(onTwos(t), cueOf(T, 's.resilience.chipCue'), cueOf(T, 's.resilience.chipCue') + 0.3)), 87, 'signal'); } },
  protect: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 26); header(ctx, s, t, t0);
    const fc = cueOf(T, 's.protect.faultCue'), rc = cueOf(T, 's.protect.rerouteCue'), FL = [6, 7];
    const isoU = easeOut(prog(onTwos(t), fc - 0.6, fc - 0.2));
    graph(ctx, t, { appear: t0 - 5, links: t0 - 5, packets: t0 + 0.3, skip: (l) => isoU > 0.5 && ((l[0] === FL[0] && l[1] === FL[1]) || (l[0] === FL[1] && l[1] === FL[0])) });
    const [a, b] = [NODES[FL[0]], NODES[FL[1]]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (t > fc - 1.6) { ctx.save(); ctx.strokeStyle = isoU > 0.5 ? GREY() : C().ink; ctx.lineWidth = 5; ctx.setLineDash(isoU > 0.5 ? [8, 8] : []); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore(); }
    if (t > fc - 1.6 && isoU < 1) { ctx.save(); ctx.fillStyle = C().signal; ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 16 : 38, an = k * Math.PI / 5 + t * 3; ctx.lineTo(mx + Math.cos(an) * r, my + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    for (const p of [a, b]) { const bx = lerp(p[0], mx, 0.45), by = lerp(p[1], my, 0.45); if (isoU > 0) { ctx.save(); ctx.fillStyle = C().ink; ctx.fillRect(bx - 14, by - 14, 28, 28); ctx.fillStyle = C().signal; ctx.fillRect(bx - 8, by - 8, 16, 16); ctx.restore(); } }
    if (isoU > 0.5) popAt(ctx, t, fc - 0.1, mx, my - 80, () => chip(ctx, s.fault, mx, my - 110, 'ink', 'center', 291, 28));
    const RR = [NODES[6], NODES[11], NODES[7]], ru = easeInOut(prog(t, rc - 0.1, rc + 0.9));
    ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = 0.85; strokePartial(ctx, RR, ru); ctx.restore();
    const cx = chipRowX(ctx, s.chips, 28);
    s.chips.forEach((c: string, i: number) => { const at = cueOf(T, `s.protect.chipCues.${i}`); popAt(ctx, t, at, cx[i] + 100, 175, () => chip(ctx, c, cx[i], 150, i === 2 ? 'signal' : 'ivory', 'left', 295 + i, 28)); });
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 0.5, t0 + 0.9)));
  } },
  blackstart: { dark: true, back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 27); header(ctx, s, t, t0);
    const uc = cueOf(T, 's.blackstart.unitCue'), START = 4;
    const hop: Record<number, number> = { 4: 0, 3: 1, 9: 1, 8: 2, 13: 2, 2: 3, 12: 3, 7: 4, 1: 4, 11: 4, 6: 5, 0: 5, 10: 5, 5: 6 };
    const lit = (i: number) => clamp((t - uc - 0.4 - hop[i] * 0.55) / 0.2);
    graph(ctx, t, { appear: t0 - 5, links: t0 - 5, packets: 1e9, dead: (i) => 1 - lit(i), lit: (i) => (i === START ? lit(i) : 0) });
    popAt(ctx, t, uc + 0.4, NODES[START][0], NODES[START][1] + 90, () => chip(ctx, s.unit, NODES[START][0] - 220, NODES[START][1] + 70, 'signal', 'left', 301, 28));
    const cc = cueOf(T, 's.blackstart.chipCue'); popAt(ctx, t, cc, 960, 160, () => chip(ctx, s.chip, MR - 300, 150, 'ink', 'left', 302, 34));
    noteLine(ctx, s.note, easeOut(prog(t, cc, cc + 0.4)));
  } },
  recovery: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 28);
    s.chips.forEach((c: any, i: number) => { const at = cueOf(T, `s.recovery.chips.${i}.cue`), x = 330 + i * 630; popAt(ctx, t, at - 0.1, x, 520, () => { K.piece(ctx, torn(x, 500, 200, 310 + i), { kind: i === 2 ? 'signal' : 'ivory', lift: 0.55 }); K.text(ctx, c.t, x, 520, { font: BARLOW(60), align: 'center', color: C().ink }); }); });
    // the clock on the last chip
    const tc = cueOf(T, 's.recovery.chips.2.cue'); if (t > tc) { ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 5; const a = (t - tc) * 3; ctx.beginPath(); ctx.arc(1590, 380, 44, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1590, 380); ctx.lineTo(1590 + Math.cos(a - 1.57) * 34, 380 + Math.sin(a - 1.57) * 34); ctx.stroke(); ctx.restore(); }
    void t0;
  } },
  contain: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 29); header(ctx, s, t, t0);
    const fc = cueOf(T, 's.contain.failCue'), ZONE = [7, 8, 12], [lc] = [cueOf(T, 's.contain.stamps.0.cue')], rc = cueOf(T, 's.contain.stamps.2.cue');
    const dead = (i: number) => ZONE.includes(i) ? clamp((t - fc) / 0.3) * (1 - clamp((t - rc - 0.4 - ZONE.indexOf(i) * 0.4) / 0.2)) : 0;
    graph(ctx, t, { appear: t0 - 5, links: t0 - 5, packets: t0 + 0.3, dead });
    const zu = easeOut(prog(t, lc - 0.1, lc + 0.5)); if (zu > 0 && t < rc + 1.6) { ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 10; ctx.setLineDash([20, 12]); ctx.beginPath(); ctx.ellipse(1150, 720, 330 * zu, 230 * zu, -0.25, 0, 7); ctx.stroke(); ctx.restore(); }
    s.stamps.forEach((st: any, i: number) => { const at = cueOf(T, `s.contain.stamps.${i}.cue`); popAt(ctx, t, at, 360, 380 + i * 1, () => chip(ctx, st.t, [ML, 760, 1340][i], 860, i === 2 ? 'signal' : 'ink', 'left', 320 + i, 28)); });
  } },
  switch2: switchScene('s.switch2.flipCue'),
  montage: {
    back(ctx, t, s, T, _A, _M, t0) {
      sheet(ctx, 30);
      const ci = s.tiles.findIndex((x: any) => x.drawn), at = cueOf(T, `s.montage.tiles.${ci}.cue`), [bx, by, bw, bh] = TILE5(ci);
      popAt(ctx, t, Math.max(t0 + WIPE, at - 0.15), bx + bw / 2, by + bh / 2, () => { K.piece(ctx, K.rect(bx, by, bw, bh, { top: true, right: true, bottom: true, left: true, amp: 5, seed: 340 }), { kind: 'shade', lift: 0.6 }); ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip(); controlRoom(ctx, t, bx - 30, by - 20, 0.3, at); ctx.restore(); });
    },
    front(ctx, t, s, T, _A, _M, t0) {
      s.tiles.forEach((x: any, k: number) => { const [bx, by, , bh] = TILE5(k), at = Math.max(t0 + WIPE, cueOf(T, `s.montage.tiles.${k}.cue`) - 0.15); popAt(ctx, t, at + 0.1, bx + 150, by + bh + 50, () => chip(ctx, x.label, bx + 8, by + bh + 26, k === 4 ? 'signal' : 'ink', 'left', 350 + k, 28)); });
      const cc = cueOf(T, 's.montage.chipCue'); slip(ctx, s.chip, 960, 740, easeOut(prog(onTwos(t), cc, cc + 0.3)), 360, 'signal', 'center');
    } },
  light: { full: true },
  citylights: { full: true },
  close: { back(ctx, t, s, T, _A, _M, t0) {
    sheet(ctx, 31);
    const ts = onTwos(t), hc = cueOf(T, 's.close.highlightCue'), size = 104;
    s.lines.forEach((line: string, i: number) => {
      const at = i < 2 ? t0 + 0.1 + i * 0.45 : hc - 0.1, u = easeOut(prog(ts, at, at + 0.35)), y = 420 + i * 132;
      if (line === s.highlight) { const hp = easeInOut(prog(t, hc + 0.1, hc + 0.6)); if (hp > 0) { const w = width(ctx, line, PLAY(size)); ctx.save(); ctx.beginPath(); ctx.rect(ML - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, ML - 12, y - size * 0.8, w + 24, size, 13); ctx.restore(); } }
      withAlpha(ctx, u, () => K.text(ctx, line, ML, y + (1 - u) * 14, { font: PLAY(size), color: C().ink }));
    });
  } },
};

/** an illustrated control room (no footage of a real grid control room was available under a usable licence) */
function controlRoom(ctx: Ctx, t: number, x0: number, y0: number, k: number, t1: number) {
  const u = easeOut(prog(onTwos(t), t1, t1 + 0.4)); if (u <= 0) return;
  ctx.save(); ctx.translate(x0, y0); ctx.scale(k * 3.3, k * 3.3); ctx.globalAlpha *= u;
  K.piece(ctx, K.rect(0, 0, 330, 170, { seed: 401 }), { kind: 'ink', lift: 0.4 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const sx = 12 + i * 106, sy = 12 + j * 76; ctx.fillStyle = K.brand.mix(C().ink, C().ivory, 0.12); ctx.fillRect(sx, sy, 96, 66);
    ctx.strokeStyle = (i + j) % 2 ? C().signal : C().ivory; ctx.lineWidth = 2; ctx.beginPath();
    if ((i + j) % 3 === 0) for (let q = 0; q <= 20; q++) { const xx = sx + 6 + q * 4.2, yy = sy + 33 + 12 * Math.sin(q / 2 + t * 2 + i); if (q) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
    else if ((i + j) % 3 === 1) { for (const [a, b] of [[0, 1], [1, 2], [0, 2], [2, 3]]) { const P = [[20, 20], [50, 15], [70, 45], [30, 50]]; ctx.moveTo(sx + P[a][0], sy + P[a][1]); ctx.lineTo(sx + P[b][0], sy + P[b][1]); } }
    else for (let q = 0; q < 5; q++) { const h = 10 + 30 * Math.abs(Math.sin(q + t * 0.8 + j)); ctx.rect(sx + 10 + q * 16, sy + 58 - h, 9, h); }
    ctx.stroke();
  }
  K.piece(ctx, K.rect(-10, 190, 350, 26, { seed: 402 }), { kind: 'shade', lift: 0.3 });
  for (const hx of [70, 170, 270]) { ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(hx, 172, 13, 0, 7); ctx.fill(); ctx.fillRect(hx - 18, 184, 36, 10); }
  ctx.restore();
}

// ---------------------------------------------------------------- frame
function chrome(ctx: Ctx, d: DocData, sc: { chapter: number }, full: boolean) {
  K.badge(ctx, d.masthead.badge, ML, 58, { size: 28 });
  const issue = `${d.masthead.issue} · CH ${String(sc.chapter).padStart(2, '0')}`;
  if (full) { const w = width(ctx, issue, MONO(28), 3) + 36; K.piece(ctx, K.rect(MR - w, 60, w, 48, { seed: 9 }), { kind: 'ivory', lift: 0.2 }); K.text(ctx, issue, MR - 18, 92, { font: MONO(28), tracking: 3, align: 'right', color: C().ink }); }
  else K.text(ctx, issue, MR, 92, { font: MONO(28), tracking: 3, align: 'right', color: C().ink });
}
function chapterCard(ctx: Ctx, d: DocData, c: { n: number; from: number; to: number }, t: number) {
  const ts = onTwos(t), inU = easeOut(prog(ts, c.from, c.from + 0.4)), outU = easeInOut(prog(ts, c.to - 0.35, c.to));
  if (inU <= 0 || outU >= 1) return;
  const ch = d.chapters.find((x: any) => x.n === c.n), dx = (1 - inU) * -900 + outU * -1100;
  ctx.save(); ctx.translate(dx, 0);
  const tw = width(ctx, ch.title, PLAY(84)), w = Math.max(640, tw + 120);
  K.piece(ctx, K.shape([{ x: -40, y: 640 }, { x: ML + w, y: 630, torn: true, amp: 14, core: 12, seed: 600 + c.n }, { x: ML + w + 30, y: 830 }, { x: -40, y: 840 }]), { kind: 'ink', lift: 0.8, texSeed: 601 + c.n });
  chip(ctx, ch.label, ML + 50, 662, 'signal', 'left', 610 + c.n, 28);
  K.text(ctx, ch.title, ML + 50, 790, { font: PLAY(84), color: C().ivory });
  ctx.restore();
}

/** the vertical bumpers, uniformly scaled to fill the width; y0 = the vertical frame's row at the top of this frame */
function bumper(ctx: Ctx, draw: () => void, y0: number) { ctx.save(); ctx.setTransform(BUMPER_SCALE, 0, 0, BUMPER_SCALE, 0, -y0 * BUMPER_SCALE); draw(); ctx.restore(); }
function footerStrip(ctx: Ctx, rise: number) {
  const dy = (1 - rise) * 260; if (dy > 250) return;
  K.piece(ctx, K.shape([{ x: 1180, y: 1120 + dy }, { x: 1380, y: 990 + dy, torn: true, amp: 16, core: 14, seed: 141 }, { x: 1980, y: 930 + dy }, { x: 1980, y: 1120 + dy }]), { kind: 'signal', lift: 0.5, texSeed: 12 });
  K.piece(ctx, K.shape([{ x: -40, y: 1010 + dy, torn: true, amp: 18, core: 15, seed: 142 }, { x: 1980, y: 1050 + dy }, { x: 1980, y: 1120 + dy }, { x: -40, y: 1120 + dy }]), { kind: 'ivory', lift: 0.8, texSeed: 13 });
}

export type BackFn = (ctx: Ctx, t: number) => void;
export type DocDrawOptions = { preview?: boolean; cover?: boolean; subs?: boolean };
/** back canvas: the current scene's paper sheet and diagrams (nothing for full-bleed footage scenes) */
export function drawBack(ctx: Ctx, t: number, d: DocData, T: DTimeline, A: Assets, M: Map) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  if (t < T.intro || t >= T.hit) { ctx.fillStyle = C().ink; ctx.fillRect(0, 0, W, H); return; }
  const sc = sceneAt(T, t), fn = SCENES[sc.name];
  if (fn.full) { ctx.fillStyle = C().ink; ctx.fillRect(0, 0, W, H); return; }
  fn.back?.(ctx, t, d.scenes[sc.name], T, A, M, sc.start, sc.end);
}
const sceneAt = (T: DTimeline, t: number) => T.scenes.find((s) => t >= s.start && t < s.end) ?? (t < T.scenes[0].start ? T.scenes[0] : T.scenes[T.scenes.length - 1]);
/** front canvas: overlays, transitions, chapter cards, chrome, subtitles, intro and outro */
export function drawFront(ctx: Ctx, t: number, d: DocData, T: DTimeline, A: Assets, M: Map, subs: Subtitle[], o: DocDrawOptions = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  const B = window.OFFPAGE_BUMPERS;
  if (t < T.intro) {                                              // OFFPAGE FILES intro (2.5 s), approved artwork, landscape crop
    bumper(ctx, () => B.intro.draw(ctx, A, t), 600);
    const cfg = window.OFFPAGE_BUMPER_CONFIG.BUMPERS.intro.beats; footerStrip(ctx, easeOut(prog(onTwos(t), cfg.footerIn[0], cfg.footerIn[1])));
    if (o.preview) previewMark(ctx); return;
  }
  if (t >= T.hit) {
    // the vertical outro, cropped: the lock-up and tagline band as is; the handle band (which would sit under the
    // landscape footer strip) drawn 70 vertical px higher so @offpagemedia lands inside the safe zone
    const ob = () => B.outro.draw(ctx, A, t - T.hit, { seconds: T.end - T.hit });
    const HB = [560, 852, 800, H - 852] as const;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(HB[0] + HB[2], HB[1], -HB[2], HB[3]); ctx.clip('evenodd'); bumper(ctx, ob, 590); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(...HB); ctx.clip(); bumper(ctx, ob, 660); ctx.restore();
    footerStrip(ctx, 0.85 + 0.15 * easeOut(prog(t - T.hit, 0, 0.35)));
    if (o.preview) previewMark(ctx); return;
  }
  const i = T.scenes.indexOf(sceneAt(T, t)), sc = T.scenes[i], prev = T.scenes[i - 1], fn = SCENES[sc.name], pfn = prev && SCENES[prev.name];
  const s = d.scenes[sc.name];
  const wu = prog(onTwos(t), sc.start, sc.start + WIPE);
  if (prev && wu < 1 && !fn.full) {                               // a new paper sheet tears up over whatever was there
    const ey = lerp(H + 60, -80, easeInOut(wu)), sh = K.shape([{ x: -40, y: ey + 30, torn: true, amp: 16, core: 14, seed: 300 + i }, { x: 1980, y: ey }, { x: 1980, y: H + 200 }, { x: -40, y: H + 200 }]);
    if (!pfn.full) { pfn.back?.(ctx, t, d.scenes[prev.name], T, A, M, prev.start, prev.end); pfn.front?.(ctx, t, d.scenes[prev.name], T, A, M, prev.start, prev.end); }
    else pfn.front?.(ctx, t, d.scenes[prev.name], T, A, M, prev.start, prev.end);   // the old footage itself stays visible (DOM, until the wipe ends)
    K.piece(ctx, sh, { kind: 'ivory', lift: 0.7, texSeed: 61 + i * 3 });
    ctx.save(); K.trace(ctx, sh.pts); ctx.clip(); fn.back?.(ctx, t, s, T, A, M, sc.start, sc.end); fn.front?.(ctx, t, s, T, A, M, sc.start, sc.end); ctx.restore();
  } else {
    fn.front?.(ctx, t, s, T, A, M, sc.start, sc.end);
    if (prev && wu < 1 && !pfn.full) {                            // the old sheet is pulled up and off, revealing the footage
      const ey = lerp(H + 60, -120, easeInOut(wu)), sh = K.shape([{ x: -40, y: -300 }, { x: 1980, y: -300 }, { x: 1980, y: ey, torn: true, amp: 16, core: 14, seed: 330 + i }, { x: -40, y: ey + 30 }]);
      K.piece(ctx, sh, { kind: 'ivory', lift: 0.7, texSeed: 61 });
      ctx.save(); K.trace(ctx, sh.pts); ctx.clip(); pfn.back?.(ctx, t, d.scenes[prev.name], T, A, M, prev.start, prev.end); ctx.restore();
    }
  }
  // the intro's last frame is torn away upwards over the first scene
  const iu = prog(onTwos(t), T.intro, T.intro + 0.45);
  if (iu < 1) {
    const ey = lerp(H + 60, -160, easeInOut(iu)), sh = K.shape([{ x: -40, y: -300 }, { x: 1980, y: -300 }, { x: 1980, y: ey, torn: true, amp: 22, core: 16, seed: 151 }, { x: -40, y: ey + 50 }]);
    K.piece(ctx, sh, { kind: 'ink', lift: 0.9, texSeed: 41 });
    ctx.save(); K.trace(ctx, sh.pts); ctx.clip(); bumper(ctx, () => B.intro.draw(ctx, A, T.intro - 1e-3), 600); footerStrip(ctx, 1); ctx.restore();
  }
  for (const c of T.chapters) chapterCard(ctx, d, c, t);
  if (t > T.intro + 0.45) chrome(ctx, d, sc, !!fn.full);
  const si = subs.findIndex((x) => t >= x.start && t < x.end);
  if (o.subs !== false && si >= 0 && t < T.tearOut[0] && !o.cover) subtitle(ctx, subs[si], si, { subs: SUBS } as any, Math.min(1, (t - subs[si].start) / 0.08));
  const tu = prog(onTwos(t), T.tearOut[0], T.tearOut[1]);
  if (tu > 0) { const y = lerp(H + 80, -120, easeInOut(tu)); K.piece(ctx, K.shape([{ x: -40, y: y + 60, torn: true, amp: 26, core: 18, seed: 151 }, { x: 1980, y }, { x: 1980, y: H + 200 }, { x: -40, y: H + 200 }]), { kind: 'ink', lift: 0.9, texSeed: 43 }); }
  if (o.preview) previewMark(ctx);
}
function previewMark(ctx: Ctx) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const s = 'PREVIEW · NOT FOR PUBLICATION', f = MONO(22); ctx.font = f; const w = ctx.measureText(s).width + 24;
  ctx.fillStyle = 'rgba(23,23,23,0.72)'; ctx.fillRect(960 - w / 2, 18, w, 32); ctx.fillStyle = '#F1CC3D'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 960, 35); ctx.restore();
}
