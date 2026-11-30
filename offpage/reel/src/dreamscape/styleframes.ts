/**
 * DISCOVER 002 v2: the six style frames (storyboard v2 revision 5, LOCKED).
 * Each frame is one moment of the locked storyboard, drawn at 1080x1920 with the production elements.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, C, W, H, M, SG, BARLOW, SIZE, rgba, mix, lerp, rng, layer, withLayer, trace, smooth, tornCircle, night, rim, glow, text, textW, finish } from './kit';
import { sky, moon, cloud, sleeperHead, headPts, HEAD, EYE, door, scrapLine, scraps, water, lightColumn, reflect, chamber, brainPlate, REGION, labelChip, disclaimer, sourceId, subtitle, ink, trace2, paperStar, pulse } from './elements';

const unit = (x: number, y: number) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// ---------------------------------------------------------------- dream objects
/** A floating island (upright: ground on top). Warm dream light from within (C2). */
export function island(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, light: number[]) {
  const r = rng(77);
  // rocky underside: a torn cone
  const und: any[] = [{ x: cx - s, y: cy }, { x: cx + s, y: cy, torn: true, amp: 6, core: 6 }];
  for (let i = 1; i < 14; i++) { const t = i / 14, d = s * (0.18 + 0.9 * Math.pow(Math.sin(Math.PI * t), 0.9)) * (0.75 + r() * 0.5); und.push({ x: cx + s * (1 - 2 * t) + (r() - 0.5) * s * 0.06, y: cy + d * (t > 0.35 && t < 0.7 ? 1.15 : 1), torn: true, amp: 7, core: 6 }); }
  const cone = K.shape(und, 71);
  K.piece(ctx, cone, { kind: 'ivory', lift: 0.5, texSeed: 72 }); night(ctx, cone, 0.72); rim(ctx, cone.pts, light, 4, C().ivory, 0.3);
  // ground: a low hill
  const hill = K.shape([{ x: cx - s * 1.02, y: cy + 4 }, { x: cx - s * 0.6, y: cy - s * 0.28, torn: true, amp: 5 }, { x: cx + s * 0.2, y: cy - s * 0.4, torn: true, amp: 5 }, { x: cx + s * 1.02, y: cy + 4, torn: true, amp: 4 }], 73);
  K.piece(ctx, hill, { kind: 'ivory', lift: 0.4, texSeed: 74 }); night(ctx, hill, 0.55); rim(ctx, hill.pts, light, 4, C().ivory, 0.4);
  // tree
  const tx = cx - s * 0.62, ty = cy - s * 0.3;
  ctx.save(); ctx.fillStyle = mix(C().ink, C().ivory, 0.25); ctx.fillRect(tx - 4, ty - s * 0.3, 8, s * 0.3); ctx.restore();
  const crown = tornCircle(tx, ty - s * 0.42, s * 0.2, 75, 16, 3); K.piece(ctx, crown, { kind: 'ivory', lift: 0.4, texSeed: 76 }); night(ctx, crown, 0.62); rim(ctx, crown.pts, light, 3, C().ivory, 0.4);
  // house with one warm window
  const hx = cx + s * 0.05, hy = cy - s * 0.38, hw = s * 0.42, hh = s * 0.3;
  glow(ctx, hx + hw * 0.5, hy + hh * 0.5, s * 0.9, C().signal, 0.22);
  const walls = K.rect(hx, hy, hw, hh, { seed: 81 }); K.piece(ctx, walls, { kind: 'ivory', lift: 0.4, texSeed: 82 }); night(ctx, walls, 0.45);
  const roof = K.shape([{ x: hx - hw * 0.12, y: hy + 2 }, { x: hx + hw * 0.5, y: hy - hh * 0.75, torn: true, amp: 3 }, { x: hx + hw * 1.12, y: hy + 2 }], 83);
  K.piece(ctx, roof, { kind: 'ivory', lift: 0.5, texSeed: 84 }); night(ctx, roof, 0.68); rim(ctx, roof.pts, light, 3, C().ivory, 0.45);
  const win = K.rect(hx + hw * 0.3, hy + hh * 0.3, hw * 0.3, hh * 0.38, { seed: 85 }); K.piece(ctx, win, { kind: 'signal', lift: 0.1 });
  glow(ctx, hx + hw * 0.45, hy + hh * 0.5, s * 0.35, C().signal, 0.45);
  void r;
}
function objectPaper(ctx: CanvasRenderingContext2D, sh: any, dark: number, light: number[], w = 3) { K.piece(ctx, sh, { kind: 'ivory', lift: 0.5, texSeed: 90 }); night(ctx, sh, dark); rim(ctx, sh.pts, light, w, C().ivory, 0.5); }
export function dayObject(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number, rot: number, light: number[], dark = 0.5) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const L = [light[0] * Math.cos(-rot) - light[1] * Math.sin(-rot), light[0] * Math.sin(-rot) + light[1] * Math.cos(-rot)];
  if (kind === 'bus') {
    objectPaper(ctx, K.rect(-80, -32, 160, 58, { seed: 91 }), dark, L);
    ctx.fillStyle = rgba(C().ink, 0.7); for (let i = 0; i < 4; i++) ctx.fillRect(-66 + i * 34, -22, 24, 18);
    for (const wx of [-48, 48]) { const wh = tornCircle(wx, 28, 13, 92 + wx, 12, 1.5); K.piece(ctx, wh, { kind: 'ink', lift: 0.3 }); }
  }
  if (kind === 'cup') {
    objectPaper(ctx, K.shape([{ x: -30, y: -36 }, { x: 30, y: -36 }, { x: 22, y: 34 }, { x: -22, y: 34 }], 93), dark, L);
    ink(ctx, 7, () => { ctx.beginPath(); ctx.arc(34, -2, 14, -1.2, 1.2); ctx.stroke(); }, mix(C().ivory, C().ink, dark + 0.1));
  }
  if (kind === 'key') {
    const bow = tornCircle(-40, 0, 22, 94, 14, 1.5); objectPaper(ctx, bow, dark, L);
    ctx.fillStyle = rgba(C().ink, 0.9); ctx.beginPath(); ctx.arc(-40, 0, 8, 0, 7); ctx.fill();
    objectPaper(ctx, K.shape([{ x: -20, y: -6 }, { x: 52, y: -6 }, { x: 52, y: 20 }, { x: 42, y: 20 }, { x: 42, y: 6 }, { x: 32, y: 6 }, { x: 32, y: 16 }, { x: 24, y: 16 }, { x: 24, y: 6 }, { x: -20, y: 6 }], 95), dark, L, 2);
  }
  if (kind === 'letter') {
    objectPaper(ctx, K.rect(-44, -28, 88, 56, { seed: 96 }), dark, L);
    ink(ctx, 2.5, () => { ctx.beginPath(); ctx.moveTo(-44, -28); ctx.lineTo(0, 6); ctx.lineTo(44, -28); ctx.stroke(); }, rgba(C().ink, 0.5));
  }
  if (kind === 'umbrella') {
    const pts: number[][] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; pts.push([Math.cos(a) * 62, Math.sin(a) * 40]); }
    for (let i = 4; i >= 0; i--) { const x0 = -62 + i * 31; pts.push([x0 + 31, 0], [x0 + 15.5, -8]); }
    objectPaper(ctx, K.shape(pts.map(([px, py]) => ({ x: px, y: py })), 97), dark, L);
    ink(ctx, 5, () => { ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 54); ctx.arc(-9, 54, 9, 0, Math.PI); ctx.stroke(); }, mix(C().ivory, C().ink, dark + 0.1));
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the frames
export type Frame = { id: string; shot: string; time: string; draw: (ctx: CanvasRenderingContext2D) => void };

/** 1 · S1 at 0.6 s: the title, complete at frame 0, made of the dream's paper scraps (C1). */
const f1: Frame = { id: '01-s1-opening-title', shot: 'S1 · The title rises from the sleeper', time: '0.6 s (title complete from frame 0)', draw(ctx) {
  const HZ = 1080, MOON = [858, 905, 108];
  sky(ctx, { horizon: HZ, seed: 101, stars: 300, paperStars: 6 });
  withLayer(ctx, (x) => { cloud(x, 140, HZ - 40, 150, 141, { dark: 0.86, flat: true }); cloud(x, 560, HZ - 20, 110, 143, { dark: 0.88, flat: true }); }, { blur: 3 });
  moon(ctx, MOON[0], MOON[1], MOON[2], 501);
  water(ctx, HZ, 103); lightColumn(ctx, MOON[0], HZ, 120, C().ivory, 0.55, 105, 520);
  const head = [300, 1300], L = unit(MOON[0] - head[0], MOON[1] - head[1]);
  // the pillow and the sleeper, close, in the foreground
  const pil = K.shape([{ x: -80, y: 1600, torn: true, amp: 12, core: 8 }, { x: 260, y: 1560, torn: true, amp: 12 }, { x: 640, y: 1640, torn: true, amp: 10 }, { x: 720, y: 2000 }, { x: -80, y: 2000 }], 111);
  K.piece(ctx, pil, { kind: 'ivory', lift: 0.6, texSeed: 112 }); night(ctx, pil, 0.86); rim(ctx, pil.pts, L, 5, C().ivory, 0.35);
  sleeperHead(ctx, head[0], head[1], 600, -0.46, L, { rimA: 0.6 });
  // scraps rising from the head toward the title
  scraps(ctx, 151, 34, { x: 160, y: 760, w: 420, h: 300 }, { size: [5, 16], dark: 0.35, signal: 0.18, light: L });
  // THE TITLE: every letter fully formed at frame 0 (C1); moon right of and below it, never behind a letter
  scrapLine(ctx, 'WHY DO', 66, 520, SIZE.title, { kinds: ['ivory'], seed: 121, id: 'title line 1' });
  scrapLine(ctx, 'WE DREAM?', 66, 676, SIZE.title, { kinds: ['ivory', 'ivory', 'ivory', 'signal'], seed: 131, id: 'title line 2' });
  text(ctx, 'OFFPAGE DISCOVER', 72, 752, { font: SG(SIZE.mark, 500), px: SIZE.mark, color: C().ivory, alpha: 0.85, tracking: 4, id: 'mark' });
  scraps(ctx, 161, 12, { x: 40, y: 330, w: 760, h: 120 }, { size: [3, 9], dark: 0.3, signal: 0.2, light: L });
  // foreground: two large out-of-focus scraps close to the lens
  withLayer(ctx, (x) => scraps(x, 171, 3, { x: 860, y: 1220, w: 220, h: 300 }, { size: [40, 70], dark: 0.55, signal: 0, light: L }), { blur: 9 });
  withLayer(ctx, (x) => scraps(x, 173, 2, { x: -40, y: 160, w: 160, h: 160 }, { size: [30, 50], dark: 0.6, signal: 0, light: L }), { blur: 8 });
  finish(ctx, { vignette: 0.5, grain: 0.06 });
  subtitle(ctx, 'Your brain creates');
} };

/** 2 · S4 at 6.95 s: the impossible stairs, before the roll. One night sky; the island hangs upside down above (C2). */
const f2: Frame = { id: '02-s4-impossible-stairs', shot: 'S4 · Somewhere that doesn\'t exist', time: '6.95 s', draw(ctx) {
  const MOON = [860, 1060, 92];
  sky(ctx, { horizon: H, seed: 201, stars: 340, paperStars: 8 });
  withLayer(ctx, (x) => { cloud(x, 140, 1330, 170, 211, { dark: 0.9, light: unit(1, -0.3), rimA: 0.3 }); cloud(x, 930, 1500, 180, 213, { dark: 0.9, light: unit(-0.2, -1), rimA: 0.3 }); cloud(x, 760, 700, 110, 215, { dark: 0.92, light: unit(0.3, 1), rimA: 0.3 }); }, { blur: 4, alpha: 0.9 });
  moon(ctx, MOON[0], MOON[1], MOON[2], 503);
  // the dream island, upside down above us, its window still lit
  withLayer(ctx, (x) => { x.translate(0, 560); x.scale(1, -1); island(x, 470, 250, 230, unit(1, 0.4)); }, {});
  // the staircase: steps shrinking into the sky toward the door
  const steps: { x: number; y: number; s: number }[] = []; let sx = 120, sy = 1900, s = 1;
  for (let i = 0; i < 12; i++) { steps.push({ x: sx, y: sy, s }); const rh = 84 * s, td = 70 * s; sy -= rh + td * 0.55; sx += (70 - i * 3.5) * s + 12; s *= 0.855; }
  const L = unit(MOON[0] - 400, MOON[1] - 1200), Ldoor = [0, 1];
  const drawStep = (x: CanvasRenderingContext2D, st: { x: number; y: number; s: number }, i: number) => {
    const tw = 500 * st.s, rh = 84 * st.s, td = 70 * st.s, d = i / 11, haze = 0.7 + d * 0.16;
    const sk = td * 0.42, L2 = st.x - tw / 2, R2 = st.x + tw / 2, T = st.y - rh;
    const side = K.shape([{ x: R2, y: T }, { x: R2 + sk, y: T - td }, { x: R2 + sk, y: st.y - td, torn: true, amp: 2 * st.s + 1 }, { x: R2, y: st.y }], 290 + i);
    K.piece(x, side, { kind: 'ivory', lift: 0.5, texSeed: 291 + i }); night(x, side, Math.min(0.9, haze + 0.12)); rim(x, side.pts, L, 2 + 4 * st.s, C().ivory, 0.55);
    const riser = K.shape([{ x: L2, y: T }, { x: R2, y: T }, { x: R2, y: st.y, torn: true, amp: 3 * st.s + 1 }, { x: L2, y: st.y }], 230 + i);
    K.piece(x, riser, { kind: 'ivory', lift: 0.6, texSeed: 231 + i }); night(x, riser, Math.min(0.92, haze + 0.32));
    const tread = K.shape([{ x: L2, y: T }, { x: L2 + sk, y: T - td, torn: true, amp: 2 }, { x: R2 + sk, y: T - td }, { x: R2, y: T }], 260 + i);
    K.piece(x, tread, { kind: 'ivory', lift: 0.3, texSeed: 261 + i }); night(x, tread, haze); rim(x, tread.pts, L, 2 + 4 * st.s, C().ivory, 0.75);
    rim(x, tread.pts, Ldoor, 3 + 6 * d, C().signal, 0.1 + d * 0.3);   // warm light falling from the door above
  };
  // far steps first; the two nearest are drawn last, out of focus
  for (let i = steps.length - 1; i >= 2; i--) drawStep(ctx, steps[i], i);
  const top = steps[steps.length - 1];
  door(ctx, top.x - 28, top.y - 84 * top.s - 70 * top.s - 132, 72, { dark: 0.3, light: 1, lit: L, seed: 611 });
  withLayer(ctx, (x) => cloud(x, 300, 820, 95, 217, { dark: 0.9, light: L, rimA: 0.5 }), { blur: 2 });
  scraps(ctx, 251, 26, { x: 80, y: 500, w: 900, h: 900 }, { size: [4, 12], dark: 0.4, signal: 0.15, light: L });
  withLayer(ctx, (x) => { drawStep(x, steps[1], 1); drawStep(x, steps[0], 0); }, { blur: 5 });
  withLayer(ctx, (x) => cloud(x, 1000, 1560, 230, 219, { dark: 0.7, light: L }), { blur: 10 });
  finish(ctx, { vignette: 0.55, grain: 0.06 });
  subtitle(ctx, 'old memories, or find yourself');
} };

/** 3 · S8 at 18.7 s: the brain plate. Neutral pulses (never on V1); only visual association areas and amygdala rise (C12). */
const f3: Frame = { id: '03-s8-brain', shot: 'S8 · Vision and emotion', time: '18.7 s', draw(ctx) {
  const box = { x: 110, y: 440, w: 860, h: 680 };
  chamber(ctx, { x: 540, y: 820, r: 720 });
  ctx.save(); ctx.translate(540, 800); ctx.rotate(-0.035); ctx.translate(-540, -800);
  const { bp } = brainPlate(ctx, box, { pulses: true, visual: 1, amygdala: 1, prefrontalDim: 0, cutaway: 1 }, 31, 'S8 brain plate (in focus)');
  ctx.restore();
  const rotP = ([x, y]: number[]) => { const a = -0.035, dx = x - 540, dy = y - 800; return [540 + dx * Math.cos(a) - dy * Math.sin(a), 800 + dx * Math.sin(a) + dy * Math.cos(a)]; };
  const vis = rotP(bp(REGION.visual.c)), amy = rotP(bp(REGION.amygdala.c));
  // labels with clean leaders (science language)
  const leader = (from: number[], to: number[]) => ink(ctx, 2.5, () => { ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(from[0], to[1] + (from[1] > to[1] ? 0 : 0)); ctx.lineTo(to[0], to[1]); ctx.stroke(); ctx.fillStyle = C().ivory; ctx.beginPath(); ctx.arc(to[0], to[1], 6, 0, 7); ctx.fill(); }, rgba(C().ivory, 0.9));
  const lv = labelChip(ctx, 'VISUAL AREAS', 936, 1196, { align: 'right' });
  const la = labelChip(ctx, 'AMYGDALA · EMOTION', M, 1270);
  leader([vis[0], lv.y], vis); leader([amy[0], la.y], amy);
  disclaimer(ctx, 'ILLUSTRATION · NOT A BRAIN SCAN');
  sourceId(ctx, 'Braun et al. 1998 · Maquet et al. 1996');
  finish(ctx, { vignette: 0.35, grain: 0.035 });
  subtitle(ctx, 'and emotion are engaged,');
} };

/** 4 · S11 at 28.9 s: the sleep chart, low over a non-REM stretch. REM bands of similar length (C11); diagram icons only. */
const f4: Frame = { id: '04-s11-non-rem-dreams', shot: 'S11 · Dreams in non-REM sleep', time: '28.9 s', draw(ctx) {
  chamber(ctx, { x: 620, y: 860, r: 760 });
  // the brain plate above, out of focus, in its S9 state (back regions raised, prefrontal dimmed, V1 neutral)
  withLayer(ctx, (x) => brainPlate(x, { x: 430, y: 252, w: 460, h: 364 }, { pulses: true, visual: 1, amygdala: 1, prefrontalDim: 1, cutaway: 1 }, 33, 'S11 background brain plate (out of focus, inherited S9 state)'), { blur: 9, alpha: 0.85 });
  // chart drawn flat, then projected as a long plate receding to the right
  const CW = 2600, CH = 560, chart = layer(CW, CH), cx = chart.getContext('2d')!;
  cx.drawImage(K.texture(CW, CH, 'ivory', 401), 0, 0);
  const REM_Y = 170, NREM_Y = 400, SEG: [number, number, 'R' | 'N'][] = [[0, 0.14, 'N'], [0.14, 0.22, 'R'], [0.22, 0.36, 'N'], [0.36, 0.44, 'R'], [0.44, 0.58, 'N'], [0.58, 0.66, 'R'], [0.66, 0.8, 'N'], [0.8, 0.88, 'R'], [0.88, 1, 'N']];
  for (const [a, b, k] of SEG) if (k === 'R') { const x0 = a * CW, w = (b - a) * CW; K.piece(cx, K.rect(x0, REM_Y - 26, w, 52, { seed: 410 + a * 100 }), { kind: 'signal', lift: 0.7 }); }
  ink(cx, 9, () => { cx.beginPath(); SEG.forEach(([a, b, k], i) => { const y = k === 'R' ? REM_Y : NREM_Y; if (i) cx.lineTo(a * CW, y); else cx.moveTo(a * CW, y); cx.lineTo(b * CW, y); }); cx.stroke(); });
  ink(cx, 2, () => { cx.globalAlpha = 0.35; for (const y of [REM_Y, NREM_Y]) { cx.beginPath(); cx.moveTo(0, y); cx.lineTo(CW, y); cx.stroke(); } }, C().ink, [6, 10]);
  const VP = [1030, 880], XN = -170, z = (u: number) => 1 + 5.2 * u, sx = (u: number) => VP[0] + (XN - VP[0]) / z(u), top = (u: number) => VP[1] - (VP[1] - 650) / z(u), bot = (u: number) => VP[1] + (1240 - VP[1]) / z(u);
  const plate = layer(), px = plate.getContext('2d')!;
  // shadow on the chamber floor
  px.save(); px.fillStyle = rgba('#000000', 0.45); px.filter = 'blur(14px)'; px.beginPath(); px.moveTo(sx(0), bot(0) + 30); for (let u = 0; u <= 1.001; u += 0.05) px.lineTo(sx(u), bot(u) + 30 / z(u)); px.lineTo(sx(1), bot(1)); px.lineTo(sx(0), bot(0)); px.fill(); px.restore();
  // plate board edge, then the face in strips
  for (let c = 0; c < CW; c += 3) {
    const u0 = c / CW, u1 = (c + 3) / CW, x0 = sx(u0), x1 = sx(u1); if (x1 < -40) continue;
    px.drawImage(chart, c, 0, 3, CH, x0, top(u0), Math.max(1, x1 - x0 + 0.7), bot(u0) - top(u0));
  }
  px.save(); px.fillStyle = mix(C().ivory, C().ink, 0.55); px.beginPath(); px.moveTo(sx(0), bot(0)); for (let u = 0; u <= 1.001; u += 0.02) px.lineTo(sx(u), bot(u)); for (let u = 1; u >= -0.001; u -= 0.02) px.lineTo(sx(u), bot(u) + 14 / z(u)); px.fill(); px.restore();
  // depth of field: the far end of the plate softens
  const far = layer(), fx = far.getContext('2d')!; fx.filter = 'blur(6px)'; fx.drawImage(plate, 0, 0); fx.filter = 'none';
  const gm = fx.createLinearGradient(640, 0, 900, 0); gm.addColorStop(0, 'rgba(0,0,0,0)'); gm.addColorStop(1, 'rgba(0,0,0,1)'); fx.globalCompositeOperation = 'destination-in'; fx.fillStyle = gm; fx.fillRect(0, 0, W, H);
  ctx.drawImage(plate, 0, 0); ctx.drawImage(far, 0, 0);
  // dream icons (diagram style: clean outlines, not paper): bright over REM, fewer and fainter over non-REM
  const icon = (u: number, lift: number, size: number, a: number) => {
    const x = sx(u), y = top(u) - lift / z(u), s = size / z(u);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C().ivory; ctx.lineWidth = Math.max(2, 5 / z(u)); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.35); ctx.arc(x - s * 0.55, y, s * 0.45, Math.PI * 0.9, Math.PI * 1.75); ctx.arc(x + s * 0.05, y - s * 0.2, s * 0.6, Math.PI * 1.15, Math.PI * 1.95); ctx.arc(x + s * 0.62, y + s * 0.02, s * 0.38, Math.PI * 1.45, Math.PI * 0.4); ctx.closePath(); ctx.stroke(); ctx.restore();
  };
  // symbols, not data: exactly one identical icon per sleep period, REM and non-REM alike (same size, brightness and height)
  for (const [a, b] of SEG) icon((a + b) / 2, 62, 50, 0.85);
  // labels at the near end
  const yAt = (u: number, cy: number) => lerp(top(u), bot(u), cy / CH);
  labelChip(ctx, 'REM', M, yAt(0.07, REM_Y) - 32 - 70);
  labelChip(ctx, 'NON-REM', M, yAt(0.07, NREM_Y) + 40);
  labelChip(ctx, 'DREAMS IN NON-REM SLEEP TOO', M, 1262, { px: SIZE.claimTag, kind: 'signal' });
  disclaimer(ctx, 'ILLUSTRATIVE NIGHT · NOT REAL DATA');
  sourceId(ctx, 'Siclari et al. 2017 · Nielsen 2000');
  finish(ctx, { vignette: 0.4, grain: 0.035 });
  subtitle(ctx, 'during non-REM sleep.', ['non-REM sleep']);
} };

/** 5 · Cover: the lake (S13 artwork at its fullest) with the restrained headline. No subtitles, tags or identifiers. */
const f5: Frame = { id: '05-cover-lake', shot: 'Cover · S13 artwork (A reflection)', time: 'dedicated still', draw(ctx) {
  const HZ = 1010, MOON = [770, 938, 66], Lm = (x: number, y: number) => unit(MOON[0] - x, MOON[1] - y);
  sky(ctx, { horizon: HZ, seed: 501, stars: 360, paperStars: 4 });
  // constellations (S12, still in the sky): cloud, photograph frame, wave; dashed links
  const star = (x: number, y: number, r = 4) => paperStar(ctx, x, y, r, C().ivory, 0.95);
  const dash = (pts: number[][], a = 0.55) => ink(ctx, 2, () => { ctx.globalAlpha = a; trace2(ctx, pts); }, C().ivory, [8, 9]);
  const cl = [[120, 700], [150, 650], [205, 630], [250, 600], [310, 615], [350, 650], [395, 665], [400, 712], [120, 712]]; dash([...cl, cl[0]], 0.5); cl.forEach(([x, y]) => star(x, y, 4));
  const ph = [[470, 560], [610, 548], [622, 660], [482, 672]]; dash([...ph, ph[0]], 0.5); ph.forEach(([x, y]) => star(x, y, 5)); star(546, 610, 3);
  const wv: number[][] = []; for (let i = 0; i <= 6; i++) wv.push([690 + i * 45, 640 + Math.sin(i * 1.1) * 32]); dash(wv, 0.5); wv.forEach(([x, y]) => star(x, y, 3.5));
  dash([[400, 680], [482, 650]], 0.35); dash([[622, 620], [690, 640]], 0.35);
  // the moon, low on the horizon; far shore
  moon(ctx, MOON[0], MOON[1], MOON[2], 505, { glow: 1.2 });
  const shore = K.shape([{ x: -20, y: HZ - 26 }, { x: 260, y: HZ - 40, torn: true, amp: 4 }, { x: 520, y: HZ - 18, torn: true, amp: 3 }, { x: 1100, y: HZ - 30, torn: true, amp: 3 }, { x: 1100, y: HZ + 2 }, { x: -20, y: HZ + 2 }], 511);
  K.piece(ctx, shore, { kind: 'ink', lift: 0.2 });
  // the door, far off in the shallows (S5 landing), its thin light on
  door(ctx, 330, HZ - 46, 25, { dark: 0.5, light: 0.85, seed: 613 });
  const skySnap = layer(); skySnap.getContext('2d')!.drawImage(ctx.canvas, 0, 0);   // before the objects: they reflect only rearranged
  // the day falling toward the water
  dayObject(ctx, 'letter', 140, 800, 1.15, 0.3, Lm(140, 800), 0.34);
  dayObject(ctx, 'bus', 330, 890, 1.25, -0.22, Lm(330, 890), 0.34);
  dayObject(ctx, 'cup', 610, 790, 1.15, 0.42, Lm(610, 790), 0.34);
  dayObject(ctx, 'umbrella', 520, 930, 1.0, -0.35, Lm(520, 930), 0.34);
  dayObject(ctx, 'key', 930, 790, 1.2, -0.75, Lm(930, 790), 0.34);
  // water: the sky reflects; the day's objects reflect rearranged into a dream (bus -> stairs, key -> door, umbrella -> roof)
  water(ctx, HZ, 521);
  reflect(ctx, skySnap, HZ, { depth: 420, alpha: 0.32, tint: 0.4, seed: 523, amp: 7 });
  lightColumn(ctx, MOON[0], HZ, 110, C().ivory, 0.6, 525, 760);
  const dream = layer(), dx = dream.getContext('2d')!, Lr = unit(1, -0.4);
  // upright composite, later flipped into the water
  let sx2 = 300, sy2 = 980; for (let i = 0; i < 7; i++) { const w = 120 - i * 9, h = 22; const st = K.rect(sx2, sy2 - h, w, h, { seed: 540 + i }); K.piece(dx, st, { kind: 'ivory', lift: 0.3, texSeed: 541 + i }); night(dx, st, 0.45); rim(dx, st.pts, Lr, 3, C().ivory, 0.5); sx2 += 34; sy2 -= 26; }
  door(dx, sx2 + 10, sy2 - 92, 50, { dark: 0.35, light: 1, seed: 615 });
  const hx = 610, hy = 905;
  const walls = K.rect(hx, hy, 120, 75, { seed: 551 }); K.piece(dx, walls, { kind: 'ivory', lift: 0.3 }); night(dx, walls, 0.5);
  const roofPts: number[][] = []; for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; roofPts.push([hx + 60 + Math.cos(a) * 78, hy + 4 + Math.sin(a) * 50]); }
  const roof = K.shape(roofPts.map(([x, y]) => ({ x, y })), 553); K.piece(dx, roof, { kind: 'ivory', lift: 0.4 }); night(dx, roof, 0.6); rim(dx, roof.pts, Lr, 3, C().ivory, 0.5);
  K.piece(dx, K.rect(hx + 44, hy + 22, 32, 34, { seed: 555 }), { kind: 'signal', lift: 0.1 }); glow(dx, hx + 60, hy + 40, 90, C().signal, 0.4);
  const flipped = layer(), fl = flipped.getContext('2d')!; fl.translate(0, HZ * 2 + 8); fl.scale(1, -1); fl.drawImage(dream, 0, 0);
  reflect(ctx, flipped, HZ + 1, { depth: 0, alpha: 0, tint: 0, seed: 1 });
  const r = rng(561);
  for (let y = HZ + 6; y < HZ + 330; y += 3) { const d = (y - HZ) / 330, off = Math.sin(y * 0.11 + r()) * 6 * (0.3 + d); ctx.save(); ctx.globalAlpha = 0.95 * (1 - d * 0.6); ctx.drawImage(flipped, 0, y, W, 3, off, y, W, 3); ctx.restore(); }
  // the warm ripple spreads through the reflection only
  ctx.save(); ctx.beginPath(); ctx.rect(250, HZ + 4, 600, 330); ctx.clip();
  for (let i = 0; i < 6; i++) { ctx.strokeStyle = rgba(C().signal, 0.55 - i * 0.08); ctx.lineWidth = 3.5 - i * 0.4; ctx.beginPath(); ctx.ellipse(560, HZ + 120, 70 + i * 52, 14 + i * 10, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  // near water and a foreground scrap
  withLayer(ctx, (x) => scraps(x, 571, 2, { x: 820, y: 1500, w: 200, h: 200 }, { size: [50, 80], dark: 0.65, signal: 0, light: Lm(900, 1600) }), { blur: 10 });
  finish(ctx, { vignette: 0.45, grain: 0.06 });
  // headline: restrained (Barlow ~120 px, ivory) with a thin yellow underline under "DREAM?"
  const f = BARLOW(SIZE.coverTitle), line = 'WHY DO WE DREAM?', tw = textW(ctx, line, f, 2), x0 = (W - tw) / 2, base = 432;
  const pre = textW(ctx, 'WHY DO WE ', f, 2), dw = textW(ctx, 'DREAM?', f, 2);
  K.piece(ctx, K.rect(x0 + pre + 2, base + 24, dw - 8, 8, { top: true, bottom: true, amp: 1.2, seed: 581 }), { kind: 'signal', lift: 0.2 });
  text(ctx, line, x0, base, { font: f, px: SIZE.coverTitle, color: C().ivory, tracking: 2, shadow: 18, id: 'cover headline' });
  text(ctx, 'OFFPAGE DISCOVER', W / 2, 520, { font: SG(SIZE.mark, 500), px: SIZE.mark, color: C().ivory, alpha: 0.85, tracking: 4, align: 'center', id: 'cover mark' });
} };

/** 6 · S18 at 61.0 s: home to the closed eye. The door's light is out; moonlight on the eyelid echoes it. No text. */
const f6: Frame = { id: '06-s18-closed-eye', shot: 'S18 · Home to the closed eye', time: '61.0 s (the 1.5 s hold)', draw(ctx) {
  const HZ = 930, MOON = [836, 852, 128];
  sky(ctx, { horizon: HZ, seed: 601, stars: 260, paperStars: 3 });
  moon(ctx, MOON[0], MOON[1], MOON[2], 507, { glow: 1.3 });
  water(ctx, HZ, 603); lightColumn(ctx, MOON[0], HZ, 140, C().ivory, 0.5, 605, 400);
  door(ctx, 1004, HZ - 30, 15, { dark: 0.7, light: 0, seed: 617 });        // far off, its light now out
  // the scraps above the head have settled: a few, still
  scraps(ctx, 621, 9, { x: 120, y: 330, w: 620, h: 360 }, { size: [4, 10], dark: 0.45, signal: 0.1, light: unit(1, 0.2) });
  // the sleeper, very close: the moon behind the brow
  const cx = 391, cy = 1449, s = 1500, rot = -0.5, L = unit(MOON[0] - 600, MOON[1] - 1000);
  const { map } = headPts(cx, cy, s, rot);
  sleeperHead(ctx, cx, cy, s, rot, L, { rimA: 0.75, eyeLine: false });
  // a person peacefully asleep: a soft closed-lid contour and a delicate warm moonlit edge along the brow (no lashes, no icon)
  const [ex, ey] = map([0.835, 0.405]), lr = s * 0.026, warm = mix(C().ivory, C().signal, 0.3);   // just behind the bridge of the nose, under the brow
  const norm = smooth(HEAD, { x: 0, y: 0, w: 1, h: 1 }, 10), hp = headPts(cx, cy, s, rot).pts;
  const brow = hp.filter((_, i) => norm[i][0] > 0.8 && norm[i][1] > 0.18 && norm[i][1] < 0.47);
  ctx.save(); trace(ctx, hp); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = rgba(warm, 0.5); ctx.lineWidth = 7; ctx.filter = 'blur(3px)'; trace2(ctx, brow); ctx.filter = 'none';
  ctx.strokeStyle = rgba(warm, 0.45); ctx.lineWidth = 2; trace2(ctx, brow); ctx.restore();
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot + 0.35); ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(warm, 0.42); ctx.lineWidth = 2.6; ctx.shadowColor = rgba(warm, 0.55); ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(-lr * 1.25, -lr * 0.05); ctx.bezierCurveTo(-lr * 0.6, lr * 0.45, lr * 0.55, lr * 0.42, lr * 1.15, -lr * 0.12); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = rgba(warm, 0.15); ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-lr * 1.0, -lr * 0.55); ctx.bezierCurveTo(-lr * 0.3, -lr * 0.25, lr * 0.5, -lr * 0.28, lr * 1.0, -lr * 0.62); ctx.stroke();
  ctx.restore();
  glow(ctx, ex + lr, ey - lr * 0.5, lr * 4, warm, 0.035);
  finish(ctx, { vignette: 0.62, grain: 0.06 });
} };

export const FRAMES: Frame[] = [f1, f2, f3, f4, f5, f6];
void pulse; void M;
