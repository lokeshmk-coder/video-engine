/**
 * OFFPAGE DISCOVER explainer: one scene per narration line, each a fresh paper sheet torn in over
 * the last. Every element waits for a word of the narration (data: reels/<id>.json "scenes");
 * the outro starts on the music's logo hit. Drawing is a pure function of time, seeded throughout.
 *
 * Persistent chrome (never wiped): top ink strip, masthead, bottom ink sheet, subtitles.
 * Text boxes are recorded and checked against the 9:16 safe zone and the 28 px minimum.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, BRAND, type Assets } from '../paper';
import { F, SAFE, clamp, lerp, prog, easeOut, easeInOut, onTwos, MONO, INTER, BARLOW, width, inkLabel, withAlpha, subtitle, previewMark } from '../draw';
import { cueTime, type NarrationTiming, type MusicPlan, type Subtitle } from '../timeline';

export const W = 1080, H = 1920;
export const PLAY = (px: number) => `italic 700 ${px}px "Playfair Display"`;
const MIN_PX: number = BRAND.STANDARDS.text.minPx;
const C = () => K.C;
const SUBS = { px: 44, cx: Math.round((F.M + F.RAIL) / 2), y: SAFE.bottom - Math.round(44 * 0.42), maxW: F.RAIL - F.M - 40, font: INTER(44, 600) };
export const STAGE = { top: 400, bottom: 1370 };
const WIPE = 0.5;

export type Map = { rings: number[][][] };
export type ExplainerData = any;

// ---------------------------------------------------------------- timing
export function resolveExplainer(d: ExplainerData, nt: NarrationTiming, plan: MusicPlan) {
  if (plan.narration.sha256 !== nt.sha256) throw new Error('the music plan was fitted to a different narration');
  const at = (q: string[]) => cueTime(nt, q);
  const perLine = nt.lines.map((l, i) => ({ name: l.scene, start: i === 0 ? 0 : l.clipStart, end: i + 1 < nt.lines.length ? nt.lines[i + 1].clipStart : plan.hit }));
  // consecutive lines with the same scene name share one sheet (DISCOVER 002); no-op when every line has its own scene
  const scenes: typeof perLine = [];
  for (const s of perLine) { const last = scenes[scenes.length - 1]; if (last && last.name === s.name) last.end = s.end; else scenes.push({ ...s }); }
  for (const s of scenes) if (!d.scenes[s.name]) throw new Error(`no scene data for narration scene "${s.name}"`);
  const S = d.scenes, cue: Record<string, number> = {};
  const walk = (o: any, path: string) => { for (const [k, v] of Object.entries(o)) { if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && /^L\d+$/.test(v[0])) cue[`${path}.${k}`] = at(v as string[]); else if (v && typeof v === 'object') walk(v, `${path}.${k}`); } };
  walk(S, 's');
  return { scenes, cue, hit: plan.hit, end: plan.end, tearOut: [plan.hit - 0.3, plan.hit] as [number, number] };
}
export type XTimeline = ReturnType<typeof resolveExplainer>;

// ---------------------------------------------------------------- layout check
export type Box = { id: string; x: number; y: number; w: number; h: number; px: number };
export function checkLayout(ctx: CanvasRenderingContext2D, d: ExplainerData): string[] {
  const boxes: Box[] = [], S = d.scenes;
  const add = (id: string, x: number, base: number, s: string, f: string, px: number, tracking = 0) => boxes.push({ id, x, y: base - px * 0.8, w: width(ctx, s, f, tracking), h: px, px });
  add('badge', F.M, 166, d.masthead.badge, BRAND.cssFont('ui', 28), 28);
  const iw = width(ctx, d.masthead.issue, MONO(28), 3); boxes.push({ id: 'issue', x: F.R - iw, y: 144, w: iw, h: 28, px: 28 });
  for (const [k, s] of Object.entries<any>(S)) {
    if (s.kicker) add(`${k}.kicker`, F.M, 262, s.kicker, MONO(28), 28, 3);
    if (s.head) add(`${k}.head`, F.M, 342, s.head, PLAY(60), 60);
    for (const key of ['note', 'source', 'map']) if (s[key]) add(`${k}.${key}`, F.M, STAGE.bottom - 4, s[key], MONO(28), 28, 1);
  }
  // a scene set registered by another module adds its own text boxes (reels/<id>.json "sceneSet")
  if (d.sceneSet) { const extra = LAYOUT_CHECKS[d.sceneSet]; if (!extra) throw new Error(`unknown scene set "${d.sceneSet}"`); boxes.push(...extra(ctx, d)); }
  const p: string[] = [];
  for (const b of boxes) {
    if (b.px < MIN_PX) p.push(`${b.id}: ${b.px}px < ${MIN_PX}px`);
    if (b.y < SAFE.top || b.y + b.h > SAFE.bottom) p.push(`${b.id}: y outside the safe zone`);
    if (b.x < 40 || b.x + b.w > 1040) p.push(`${b.id}: x ${Math.round(b.x)}-${Math.round(b.x + b.w)} outside 40-1040`);
    if (b.y + b.h > SAFE.railY && b.x + b.w > F.RAIL) p.push(`${b.id}: under the action rail (x ${Math.round(b.x + b.w)} > ${F.RAIL})`);
  }
  return p;
}
/** Extra layout checks per scene set (registered by the module that defines the scenes). */
export const LAYOUT_CHECKS: Record<string, (ctx: CanvasRenderingContext2D, d: ExplainerData) => Box[]> = {};
/** Optional masthead per scene set (OFFPAGE WEEKLY: the kit's series badge). Scene sets without one keep chrome(). */
export const CHROMES: Record<string, (ctx: CanvasRenderingContext2D, d: ExplainerData, A: Assets) => void> = {};

// ---------------------------------------------------------------- small pieces
export function chip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, kind: 'signal' | 'ink' | 'ivory', align: 'left' | 'center' = 'left', seed = 7) {
  const tw = width(ctx, text, MONO(28), 3), padX = 18, h = 50, x0 = align === 'center' ? x - (tw + padX * 2) / 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed }), { kind, lift: 0.25 });
  K.text(ctx, text, x0 + padX, y + h / 2 + 1, { font: MONO(28), tracking: 3, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
export const pop = (ctx: CanvasRenderingContext2D, u: number, cx: number, cy: number, fn: () => void) => {
  if (u <= 0) return;
  withAlpha(ctx, Math.min(1, u * 2.2), () => { const s = 0.92 + 0.08 * u; ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy + (1 - u) * 24); fn(); ctx.restore(); });
};
export function torn(cx: number, cy: number, r: number, seed: number, sides = 14) {
  return K.shape(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2, rr = r * (0.9 + 0.1 * Math.sin(seed + i * 1.7)); return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, torn: true, amp: 3, core: 4 }; }), seed);
}
export function inkX(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, u: number) {
  ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 12; ctx.lineCap = 'round';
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
export function strokePartial(ctx: CanvasRenderingContext2D, pts: number[][], f: number) {
  if (f <= 0) return; const L = polyLen(pts) * clamp(f); let acc = 0;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= L) { const k = d ? (L - acc) / d : 0; ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); break; } ctx.lineTo(pts[i][0], pts[i][1]); acc += d; }
  ctx.stroke();
}
function packet(ctx: CanvasRenderingContext2D, x: number, y: number, r = 8) {
  ctx.save(); ctx.fillStyle = C().signal; ctx.strokeStyle = C().ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
}
export function header(ctx: CanvasRenderingContext2D, s: any, t: number, t0: number) {
  const u = easeOut(prog(onTwos(t), t0 + 0.15, t0 + 0.55));
  if (s.kicker) withAlpha(ctx, u, () => K.text(ctx, s.kicker, F.M, 262, { font: MONO(28), tracking: 3, color: K.brand.mix(C().ink, C().ivory, 0.3) }));
  if (s.head) withAlpha(ctx, u, () => K.text(ctx, s.head, F.M, 342 + (1 - u) * 14, { font: PLAY(60), color: C().ink }));
}
export function noteLine(ctx: CanvasRenderingContext2D, text: string, a: number) { withAlpha(ctx, a, () => K.text(ctx, text, F.M, STAGE.bottom - 4, { font: MONO(28), tracking: 1, color: K.brand.mix(C().ink, C().ivory, 0.35) })); }

// ---------------------------------------------------------------- network graph (scenes networks, bgp, resilience)
const NODES = [[170, 540], [430, 480], [700, 530], [900, 660], [150, 830], [420, 760], [680, 860], [880, 980], [240, 1100], [520, 1080], [760, 1180]];
const LINKS = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 6], [3, 7], [4, 5], [5, 6], [6, 7], [4, 8], [5, 9], [6, 9], [7, 10], [8, 9], [9, 10], [1, 6], [5, 8]];
function graph(ctx: CanvasRenderingContext2D, t: number, o: { appear: number; links: number; packets: number; dead?: number; deadU?: number; skipLinks?: (l: number[]) => boolean; scale?: number }) {
  const ts = onTwos(t);
  // links
  ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
  LINKS.forEach((l, i) => {
    if (o.skipLinks?.(l)) return;
    const u = easeInOut(prog(t, o.links + i * 0.06, o.links + i * 0.06 + 0.5));
    if (u <= 0) return;
    const [a, b] = [NODES[l[0]], NODES[l[1]]];
    ctx.globalAlpha = o.dead != null && l.includes(o.dead) ? 1 - (o.deadU ?? 0) : 1;
    strokePartial(ctx, [a, b], u);
  });
  ctx.restore();
  // networks: torn paper discs with routers inside
  NODES.forEach(([x, y], i) => {
    const u = easeOut(prog(ts, o.appear + i * 0.07, o.appear + i * 0.07 + 0.4));
    pop(ctx, u, x, y, () => {
      K.piece(ctx, torn(x, y, 58 + (i % 3) * 10, 31 + i), { kind: i % 4 === 1 ? 'shade' : 'ivory', lift: 0.45, texSeed: 40 + i });
      for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, rr = 22 + (k % 2) * 12; ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 5.5, 0, 7); ctx.fill(); }
    });
  });
  // packets
  if (t >= o.packets) LINKS.forEach((l, i) => {
    if (o.skipLinks?.(l) || (o.dead != null && l.includes(o.dead) && (o.deadU ?? 0) > 0.5)) return;
    const f = ((t - o.packets) * 0.45 + i * 0.37) % 1, [a, b] = i % 2 ? [NODES[l[0]], NODES[l[1]]] : [NODES[l[1]], NODES[l[0]]];
    packet(ctx, lerp(a[0], b[0], f), lerp(a[1], b[1], f), 7);
  });
}

// ---------------------------------------------------------------- map (scenes cables, cut)
const MAPV = { lon0: -100, lon1: 150, lat0: 72, lat1: -46, x0: -10, x1: 1090, y0: 470 };
const MAPK = (MAPV.x1 - MAPV.x0) / (MAPV.lon1 - MAPV.lon0);
const proj = ([lon, lat]: number[]) => [MAPV.x0 + (lon - MAPV.lon0) * MAPK, MAPV.y0 + (MAPV.lat0 - lat) * MAPK];
const ROUTES: Record<string, number[][]> = {
  atl1: [[-74, 40.5], [-40, 46], [-5.5, 50.1]],
  atl2: [[-76, 36.8], [-40, 40], [-3, 43.6]],
  brz: [[-80, 25.8], [-60, 12], [-38.5, -3.7]],
  med: [[5.4, 43.3], [18, 35], [31, 31.5], [33, 28], [38, 20], [43, 12.5], [55, 14], [72.8, 19], [80, 6], [95, 5], [103.8, 1.3]],
  asia: [[103.8, 1.3], [110, 10], [114.2, 22.3], [125, 28], [139.7, 35]],
  aus: [[103.8, 1.3], [110, -15], [115.8, -32]],
  wafr: [[-9.1, 38.7], [-17, 20], [-15, 10], [-5, 4], [3.4, 6.4], [8, -2], [12, -15], [18.4, -33.9]],
  eafr: [[43, 12.5], [45, 10], [39.7, -4], [40, -20], [30, -36], [18.4, -33.9]],
};
const REROUTE = [[-9.1, 38.7], [-5.5, 36], [5, 38], [18, 35], [31, 31.5], [33, 28], [38, 20], [43, 12.5], [45, 10], [39.7, -4], [40, -20], [30, -36], [18.4, -33.9]];
let landPath: Path2D | null = null, inkPattern: CanvasPattern | null = null;
function map(ctx: CanvasRenderingContext2D, M: Map, a: number) {
  if (!landPath) {
    landPath = new Path2D();
    for (const r of M.rings) {
      if (Math.max(...r.map((p) => p[1])) < -55) continue;            // Antarctica: outside this view
      // rings crossing the 180° meridian (eastern Russia, Fiji): move their far-west points east by 360°,
      // so the outline stays continuous instead of streaking across the map
      const crosses = r.some((p, i) => i && Math.abs(p[0] - r[i - 1][0]) > 180);
      r.forEach((p, i) => { const lon = crosses && p[0] < -150 ? p[0] + 360 : p[0]; const [x, y] = proj([lon, p[1]]); if (i) landPath!.lineTo(x, y); else landPath!.moveTo(x, y); });
      landPath.closePath();
    }
  }
  if (!inkPattern) inkPattern = ctx.createPattern(K.texture(512, 512, 'ink', 77), 'repeat');
  withAlpha(ctx, a, () => {
    ctx.save(); const [lx, ly] = K.lightDir; ctx.shadowColor = K.inkA(0.35); ctx.shadowBlur = 10; ctx.shadowOffsetX = lx * 6; ctx.shadowOffsetY = ly * 6;
    ctx.fillStyle = inkPattern!; ctx.fill(landPath!); ctx.restore();
  });
}
function route(ctx: CanvasRenderingContext2D, pts: number[][], f: number, style: { color: string; w: number; dash?: number[] }) {
  ctx.save(); ctx.strokeStyle = style.color; ctx.lineWidth = style.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (style.dash) ctx.setLineDash(style.dash);
  strokePartial(ctx, pts.map(proj), f); ctx.restore();
}
function pulses(ctx: CanvasRenderingContext2D, pts: number[][], t: number, n: number, speed = 0.12, limit = 1) {
  const P = pts.map(proj);
  for (let k = 0; k < n; k++) { const f = ((t * speed) + k / n) % 1; if (f > limit) continue; const [x, y] = pointAt(P, f); packet(ctx, x, y, 7); }
}

// ---------------------------------------------------------------- scenes
export type SceneFn = (ctx: CanvasRenderingContext2D, t: number, s: any, T: XTimeline, A: Assets, M: Map, t0: number, t1: number) => void;
export const cueOf = (T: XTimeline, k: string) => { const v = T.cue[k]; if (v == null) throw new Error(`missing cue ${k}`); return v; };

/** Scene drawers by name; other modules register scene sets under a prefix (reels/<id>.json "sceneSet"). */
export const SCENES: Record<string, SceneFn> = {
  hook(ctx, t, s, T) {
    const ts = onTwos(t), size = 104, lh = 112, y0 = 470;
    s.title.forEach((line: string, i: number) => {
      const u = easeOut(prog(ts, -0.2 + i * 0.35, 0.1 + i * 0.35)), y = y0 + i * lh;
      if (line === s.titleHighlight) { const hp = easeInOut(prog(t, 1.0, 1.5)); if (hp > 0) { const w = width(ctx, line, PLAY(size)); ctx.save(); ctx.beginPath(); ctx.rect(F.M - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, F.M - 12, y - size * 0.8, w + 24, size * 1.0, 9); ctx.restore(); } }
      withAlpha(ctx, u, () => K.text(ctx, line, F.M, y + (1 - u) * 16, { font: PLAY(size), color: C().ink }));
    });
    s.cards.forEach((c: any, i: number) => {
      const at = cueOf(T, `s.hook.cards.${i}.cue`), x = F.M + i * 300, y = 850, w = 270, h = 300;
      const u = easeOut(prog(ts, at - 0.15, at + 0.3));
      pop(ctx, u, x + w / 2, y + h / 2, () => {
        ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate([-0.03, 0.02, -0.015][i]); ctx.translate(-x - w / 2, -y - h / 2);
        K.piece(ctx, K.rect(x, y, w, h, { top: true, amp: 5, seed: 60 + i }), { kind: 'ivory', lift: 0.5, texSeed: 61 + i });
        ctx.strokeStyle = C().ink; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; const cx = x + w / 2, cy = y + 115;
        if (c.icon === 'bubble') { ctx.beginPath(); ctx.roundRect(cx - 62, cy - 48, 124, 84, 22); ctx.moveTo(cx - 20, cy + 36); ctx.lineTo(cx - 34, cy + 62); ctx.lineTo(cx + 4, cy + 36); ctx.stroke(); }
        if (c.icon === 'card') { ctx.beginPath(); ctx.roundRect(cx - 70, cy - 46, 140, 92, 12); ctx.stroke(); ctx.fillStyle = C().ink; ctx.fillRect(cx - 70, cy - 22, 140, 18); ctx.fillRect(cx - 52, cy + 18, 46, 10); }
        if (c.icon === 'feed') { for (let k = 0; k < 3; k++) { ctx.strokeRect(cx - 66, cy - 52 + k * 38, 30, 26); ctx.beginPath(); ctx.moveTo(cx - 22, cy - 42 + k * 38); ctx.lineTo(cx + 66, cy - 42 + k * 38); ctx.moveTo(cx - 22, cy - 30 + k * 38); ctx.lineTo(cx + 36, cy - 30 + k * 38); ctx.stroke(); } }
        K.text(ctx, c.label, cx, y + 232, { font: MONO(30), tracking: 3, align: 'center', color: C().ink });
        const ou = easeOut(prog(ts, at + 0.35, at + 0.6));
        if (ou > 0) withAlpha(ctx, ou, () => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.18); inkLabel(ctx, s.offline, -88, -26, 28, 'ink'); ctx.restore(); });
        ctx.restore();
      });
    });
  },
  networks(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    graph(ctx, t, { appear: t0 + 0.3, links: cueOf(T, 's.networks.linksCue') - 0.2, packets: cueOf(T, 's.networks.packetsCue') - 0.4 });
    const cu = easeOut(prog(onTwos(t), cueOf(T, 's.networks.chipCue'), cueOf(T, 's.networks.chipCue') + 0.35));
    pop(ctx, cu, 496, 1300, () => chip(ctx, s.chip, 496, 1270, 'signal', 'center'));
    s.tags.forEach((g: any, i: number) => { const at = cueOf(T, `s.networks.tags.${i}.cue`), u = easeOut(prog(onTwos(t), at, at + 0.3)), [x, y] = [[110, 640], [560, 600]][i]; pop(ctx, u, x, y, () => chip(ctx, g.t, x, y, 'ink', 'left', 70 + i)); });
  },
  cables(ctx, t, s, T, _A, M, t0) {
    header(ctx, s, t, t0);
    map(ctx, M, easeOut(prog(t, t0 + 0.2, t0 + 0.8)));
    const pc = cueOf(T, 's.cables.pulsesCue');
    Object.values(ROUTES).forEach((r, i) => route(ctx, r, easeInOut(prog(t, t0 + 0.6 + i * 0.12, t0 + 1.6 + i * 0.12)), { color: C().ivory, w: 5 }));
    Object.values(ROUTES).forEach((r, i) => route(ctx, r, easeInOut(prog(t, t0 + 0.6 + i * 0.12, t0 + 1.6 + i * 0.12)), { color: C().ink, w: 2.5, dash: [10, 6] }));
    if (t >= pc) Object.values(ROUTES).forEach((r) => pulses(ctx, r, t - pc, 3, 0.16));
    const cu = easeOut(prog(onTwos(t), cueOf(T, 's.cables.chipCue'), cueOf(T, 's.cables.chipCue') + 0.35));
    pop(ctx, cu, 496, 1150, () => chip(ctx, s.chip, 496, 1130, 'signal', 'center'));
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 1.2, t0 + 1.6)));
    withAlpha(ctx, easeOut(prog(t, t0 + 1.2, t0 + 1.6)), () => K.text(ctx, s.map, F.M, STAGE.bottom - 44, { font: MONO(28), tracking: 1, color: K.brand.mix(C().ink, C().ivory, 0.35) }));
  },
  dns(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), look = cueOf(T, 's.dns.lookupCue'), addr = cueOf(T, 's.dns.addressCue'), fail = cueOf(T, 's.dns.failCue'), lost = cueOf(T, 's.dns.lostCue');
    const failU = easeOut(prog(ts, fail, fail + 0.5));
    // browser card
    pop(ctx, easeOut(prog(ts, t0 + 0.3, t0 + 0.7)), 496, 500, () => {
      K.piece(ctx, K.rect(F.M + 40, 430, 800, 150, { top: true, amp: 4, seed: 81 }), { kind: 'ivory', lift: 0.45, texSeed: 82 });
      ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(F.M + 80, 470, 720, 70, 35); ctx.stroke();
      const n = Math.round(clamp((t - t0 - 0.6) / 1.2) * s.name.length);
      K.text(ctx, s.name.slice(0, n) + (failU > 0.5 ? '  ?' : ''), F.M + 120, 518, { font: MONO(36), color: C().ink });
    });
    // arrows
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.lineCap = 'round';
    strokePartial(ctx, [[496, 600], [496, 680]], easeOut(prog(t, look, look + 0.4)));
    ctx.globalAlpha = 1 - failU; strokePartial(ctx, [[496, 900], [496, 980]], easeOut(prog(t, addr, addr + 0.4))); ctx.restore();
    // DNS card: the address book
    pop(ctx, easeOut(prog(ts, look - 0.1, look + 0.35)), 496, 790, () => {
      ctx.save(); if (failU > 0) { ctx.translate(496, 790); ctx.rotate(0.06 * failU); ctx.translate(-496, -790); }
      K.piece(ctx, K.rect(F.M + 80, 700, 720, 180, { left: true, right: true, amp: 5, seed: 83 }), { kind: 'ivory', lift: 0.55, texSeed: 84 });
      inkLabel(ctx, 'DNS', F.M + 110, 720, 28, 'ink');
      K.text(ctx, 'ADDRESS BOOK', F.M + 260, 752, { font: MONO(28), tracking: 3, color: K.brand.mix(C().ink, C().ivory, 0.35) });
      const au = easeOut(prog(ts, addr, addr + 0.4));
      withAlpha(ctx, au, () => { K.text(ctx, `${s.name}  →`, F.M + 110, 840, { font: MONO(34), color: C().ink }); const nx = F.M + 110 + width(ctx, `${s.name}  →  `, MONO(34)); K.highlight(ctx, nx - 8, 840 - 32, width(ctx, s.address, MONO(34)) + 16, 44, 85); K.text(ctx, s.address, nx, 840, { font: MONO(34), color: C().ink }); });
      if (failU > 0) inkX(ctx, 496, 790, 90, failU);
      ctx.restore();
    });
    // server
    pop(ctx, easeOut(prog(ts, addr + 0.2, addr + 0.6)), 496, 1090, () => {
      K.piece(ctx, K.rect(F.M + 160, 1000, 560, 170, { bottom: true, amp: 4, seed: 86 }), { kind: 'ivory', lift: 0.45, texSeed: 87 });
      ctx.fillStyle = C().ink; for (let k = 0; k < 3; k++) { ctx.fillRect(F.M + 200, 1030 + k * 40, 120, 26); ctx.fillStyle = C().signal; ctx.beginPath(); ctx.arc(F.M + 300, 1043 + k * 40, 6, 0, 7); ctx.fill(); ctx.fillStyle = C().ink; }
      K.text(ctx, s.address, F.M + 360, 1060, { font: MONO(30), color: C().ink });
      K.text(ctx, `${s.online} ✓`, F.M + 360, 1110, { font: MONO(30), tracking: 2, color: C().ink });
    });
    const lu = easeOut(prog(ts, lost, lost + 0.35));
    pop(ctx, lu, 496, 1250, () => chip(ctx, s.lost, 496, 1225, 'signal', 'center', 88));
  },
  bgp(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), ann = cueOf(T, 's.bgp.announceCue'), wd = cueOf(T, 's.bgp.withdrawCue'), FOCUS = 2;
    const wu = easeInOut(prog(t, wd, wd + 1.2));
    graph(ctx, t, { appear: t0 - 5, links: t0 - 5, packets: t0 - 5, dead: FOCUS, deadU: wu });
    // announcements: yellow routes out from the focus network, withdrawn after the faulty change
    const au = easeInOut(prog(t, ann, ann + 0.9));
    ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 10; ctx.lineCap = 'round';
    LINKS.filter((l) => l.includes(FOCUS)).forEach((l) => { const o = NODES[l[0] === FOCUS ? l[1] : l[0]]; strokePartial(ctx, [NODES[FOCUS], o], au * (1 - wu)); });
    ctx.restore();
    if (wu > 0) withAlpha(ctx, wu * 0.55, () => { ctx.fillStyle = C().ink; ctx.beginPath(); ctx.arc(NODES[FOCUS][0], NODES[FOCUS][1], 82, 0, 7); ctx.fill(); });
    pop(ctx, easeOut(prog(ts, ann - 0.2, ann + 0.2)), NODES[FOCUS][0], NODES[FOCUS][1] - 110, () => chip(ctx, s.focus, NODES[FOCUS][0] - 60, NODES[FOCUS][1] - 135, 'ink', 'center', 90));
    const dc = cueOf(T, 's.bgp.dateCue');
    pop(ctx, easeOut(prog(ts, dc, dc + 0.35)), 300, 425, () => chip(ctx, s.dateChip, F.M, 395, 'signal', 'left', 91));
    const ap = cueOf(T, 's.bgp.appsCue'), hc = cueOf(T, 's.bgp.hoursCue');
    s.apps.forEach((name: string, i: number) => {
      const u = easeOut(prog(ts, ap + i * 0.35, ap + i * 0.35 + 0.3)), y = 1190 + (i % 2) * 0, x = F.M + i * 300;
      pop(ctx, u, x + 130, y, () => {
        K.piece(ctx, K.rect(x, y - 40, 270, 76, { seed: 92 + i }), { kind: 'ink', lift: 0.35 });
        K.text(ctx, name, x + 135, y + 12, { font: BARLOW(46), align: 'center', color: C().ivory });
        const su = easeOut(prog(t, hc + i * 0.12, hc + i * 0.12 + 0.35));
        if (su > 0) { ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 7; strokePartial(ctx, [[x + 14, y - 2], [x + 256, y - 2]], su); ctx.restore(); }
      });
    });
    pop(ctx, easeOut(prog(ts, hc, hc + 0.35)), 496, 1290, () => chip(ctx, s.hoursChip, 496, 1262, 'signal', 'center', 95));
    noteLine(ctx, s.source, easeOut(prog(t, dc, dc + 0.4)));
  },
  cut(ctx, t, s, T, _A, M, t0) {
    header(ctx, s, t, t0);
    map(ctx, M, 1);
    const cu = cueOf(T, 's.cut.cutCue'), rr = cueOf(T, 's.cut.rerouteCue'), sl = cueOf(T, 's.cut.slowCue');
    Object.entries(ROUTES).forEach(([k, r]) => route(ctx, r, 1, { color: k === 'wafr' ? C().signal : C().ivory, w: k === 'wafr' ? 8 : 5 }));
    Object.entries(ROUTES).forEach(([k, r]) => { if (k !== 'wafr') route(ctx, r, 1, { color: C().ink, w: 2.5, dash: [10, 6] }); });
    // pulses on the west African route stop at the cut
    const cutU = easeOut(prog(onTwos(t), cu, cu + 0.4)), CUTF = 0.42;
    pulses(ctx, ROUTES.wafr, t, 4, 0.18, cutU > 0 ? CUTF - 0.03 : 1);
    if (cutU > 0) { const [x, y] = pointAt(ROUTES.wafr.map(proj), CUTF); ctx.save(); ctx.fillStyle = C().ivory; ctx.beginPath(); ctx.arc(x, y, 18 * cutU, 0, 7); ctx.fill(); ctx.restore(); inkX(ctx, x, y, 22, cutU); }
    // reroute: the long way round
    const ru = easeInOut(prog(t, rr, rr + 1.4));
    route(ctx, REROUTE, ru, { color: C().signal, w: 7 }); route(ctx, REROUTE, ru, { color: C().ink, w: 2, dash: [8, 6] });
    if (ru >= 1) pulses(ctx, REROUTE, t - rr, 5, 0.09);
    const su = easeOut(prog(onTwos(t), sl, sl + 0.4));
    if (su > 0) { const [x, y] = proj([2, 8]); withAlpha(ctx, su * 0.4, () => { const g = ctx.createRadialGradient(x, y, 10, x, y, 150); g.addColorStop(0, K.inkA(0.9)); g.addColorStop(1, K.inkA(0)); ctx.fillStyle = g; ctx.fillRect(x - 160, y - 160, 320, 320); }); pop(ctx, su, x, y, () => chip(ctx, s.slow, x - 90, y - 25, 'ink', 'left', 97)); }
    noteLine(ctx, s.note, easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
    withAlpha(ctx, easeOut(prog(t, t0 + 0.6, t0 + 1.0)), () => K.text(ctx, s.map, F.M, STAGE.bottom - 44, { font: MONO(28), tracking: 1, color: K.brand.mix(C().ink, C().ivory, 0.35) }));
  },
  resilience(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const dm = cueOf(T, 's.resilience.damageCue'), DEAD = 5, du = easeOut(prog(onTwos(t), dm - 0.3, dm + 0.2));
    graph(ctx, t, { appear: t0 - 5, links: t0 - 5, packets: 1e9, dead: DEAD, deadU: du });
    const A0 = [0, 5, 9, 10].map((i) => NODES[i]), A1 = [0, 4, 8, 9, 10].map((i) => NODES[i]);
    ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalAlpha = 1 - du; strokePartial(ctx, A0, easeInOut(prog(t, t0 + 0.5, t0 + 1.6)));
    ctx.globalAlpha = 1; strokePartial(ctx, A1, easeInOut(prog(t, dm + 0.2, dm + 1.4)));
    ctx.restore();
    const path = du < 1 ? A0 : A1, k = ((t - t0) * 0.35) % 1; if (t > t0 + 1.6) { const [x, y] = pointAt(path, k); packet(ctx, x, y, 11); }
    if (du > 0) { const [x, y] = NODES[DEAD]; inkX(ctx, x, y, 46, du); }
    s.stamps.forEach((st: any, i: number) => {
      const at = cueOf(T, `s.resilience.stamps.${i}.cue`), u = easeOut(prog(onTwos(t), at, at + 0.3)), x = F.M + 20 + i * 290, y = 1230;
      pop(ctx, u, x + 110, y + 25, () => { ctx.save(); ctx.translate(x + 110, y + 25); ctx.rotate([-0.05, 0.03, -0.02][i]); ctx.translate(-x - 110, -y - 25); chip(ctx, st.t, x, y, i === 2 ? 'signal' : 'ivory', 'left', 100 + i); ctx.restore(); });
    });
    noteLine(ctx, s.source, easeOut(prog(t, dm, dm + 0.4)));
  },
  close(ctx, t, s, T, _A, _M, t0) {
    const ts = onTwos(t), hc = cueOf(T, 's.close.highlightCue');
    const size = Math.min(100, Math.floor(100 * (F.R - F.M - 10) / Math.max(...s.lines.map((l: string) => width(ctx, l, PLAY(100))))));
    s.lines.forEach((line: string, i: number) => {
      const at = i < 2 ? t0 + 0.2 + i * 0.5 : hc - 0.1, u = easeOut(prog(ts, at, at + 0.35)), y = 640 + i * (size * 1.15);
      if (line === s.highlight) { const hp = easeInOut(prog(t, hc + 0.1, hc + 0.6)); if (hp > 0) { const w = width(ctx, line, PLAY(size)); ctx.save(); ctx.beginPath(); ctx.rect(F.M - 20, y - size, (w + 40) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, F.M - 12, y - size * 0.8, w + 24, size, 13); ctx.restore(); } }
      withAlpha(ctx, u, () => K.text(ctx, line, F.M, y + (1 - u) * 14, { font: PLAY(size), color: C().ink }));
    });
  },
};

// ---------------------------------------------------------------- frame
function chrome(ctx: CanvasRenderingContext2D, d: ExplainerData, A: Assets) {
  K.piece(ctx, K.shape([{ x: -40, y: -60 }, { x: 1120, y: -60 }, { x: 1120, y: 100, torn: true, amp: 7, core: 8, seed: 201 }, { x: -40, y: 108 }]), { kind: 'ink', lift: 0.35, texSeed: 5 });
  K.piece(ctx, K.shape([{ x: -40, y: 1548, torn: true, amp: 12, core: 12, seed: 203 }, { x: 1120, y: 1532 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
  K.piece(ctx, K.shape([{ x: 760, y: 2000 }, { x: 840, y: 1870, torn: true, amp: 14, core: 12, seed: 33 }, { x: 1120, y: 1740 }, { x: 1120, y: 2000 }]), { kind: 'signal', lift: 0.6, texSeed: 4 });
  K.badge(ctx, d.masthead.badge, F.M, 132, { size: 28 });
  K.text(ctx, d.masthead.issue, F.R, 166, { font: MONO(28), tracking: 3, align: 'right', color: C().ink });
  ctx.fillStyle = C().ink; ctx.fillRect(F.M, 200, F.R - F.M, 4);
  void A;
}

export type XDrawOptions = { preview?: boolean; cover?: boolean };
export function drawExplainer(ctx: CanvasRenderingContext2D, t: number, d: ExplainerData, T: XTimeline, A: Assets, M: Map, subs: Subtitle[], o: XDrawOptions = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  if (t >= T.hit) {
    ctx.clearRect(0, 0, W, H);
    window.OFFPAGE_BUMPERS.outro.draw(ctx, A, t - T.hit, { seconds: T.end - T.hit });
    K.piece(ctx, K.shape([{ x: -40, y: 1556, torn: true, amp: 12, core: 12, seed: 205 }, { x: 1120, y: 1538 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
    if (o.preview) previewMark(ctx);
    return;
  }
  const i = T.scenes.findIndex((s) => t >= s.start && t < s.end), cur = T.scenes[Math.max(0, i)], prev = T.scenes[i - 1];
  const sheet = (sc: typeof cur, idx: number) => { ctx.drawImage(K.texture(W, H, 'ivory', 61 + idx * 3), 0, 0); SCENES[(d.sceneSet ?? '') + sc.name](ctx, t, d.scenes[sc.name], T, A, M, sc.start, sc.end); };
  const wipe = prev ? prog(onTwos(t), cur.start, cur.start + WIPE) : 1;
  if (wipe < 1 && prev) {
    sheet(prev, i - 1);
    const ey = lerp(H + 60, -80, easeInOut(wipe)), sh = K.shape([{ x: -40, y: ey + 30, torn: true, amp: 16, core: 14, seed: 300 + i }, { x: 1120, y: ey }, { x: 1120, y: H + 200 }, { x: -40, y: H + 200 }]);
    K.piece(ctx, sh, { kind: 'ivory', lift: 0.7, texSeed: 61 + i * 3 });
    ctx.save(); K.trace(ctx, sh.pts); ctx.clip(); sheet(cur, i); ctx.restore();
  } else sheet(cur, i);
  (CHROMES[d.sceneSet ?? ''] ?? chrome)(ctx, d, A);
  const si = subs.findIndex((s) => t >= s.start && t < s.end);
  if (si >= 0 && t < T.tearOut[0] && !o.cover) subtitle(ctx, subs[si], si, { subs: SUBS }, Math.min(1, (t - subs[si].start) / 0.08));
  const tu = prog(onTwos(t), T.tearOut[0], T.tearOut[1]);
  if (tu > 0) { const y = lerp(H + 80, -120, easeInOut(tu)); K.piece(ctx, K.shape([{ x: -40, y: y + 60, torn: true, amp: 26, core: 18, seed: 151 }, { x: 1120, y }, { x: 1120, y: H + 200 }, { x: -40, y: H + 200 }]), { kind: 'ink', lift: 0.9, texSeed: 43 }); }
  if (o.preview) previewMark(ctx);
}
export const SUBTITLE_STYLE = SUBS;
