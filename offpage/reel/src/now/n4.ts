/**
 * OFFPAGE NOW 004: "The AI boom is being built on borrowed money" — scene set "n4." for the Explainer
 * composition (reels/now-004-ai-borrowed-money.json). Narration lines that share a scene name share one
 * paper sheet; every element waits for a word of the narration.
 *
 * Editorial rules built into the drawing:
 * - photographs are licensed Pexels plates (assets/imagery/now-004/manifest.json), shown in the OFFPAGE
 *   ink-and-ivory halftone; they illustrate, they do not depict a named company or site;
 * - every figure on screen is the Bank of England's (FSR, 26 Nov 2026): more than $305 billion, around 8%;
 *   the 8% grid is labelled as investment-grade bond issuance (not all debt); the wider ecosystem's
 *   share is drawn without a value and labelled as unquantified;
 * - no market charts, prices, tickers or company marks; the risk scene asks a question, it shows no crash.
 *
 * All text goes through tx(), so the layout check can draw every scene once off-screen and test each
 * text box against the safe zone and the minimum size (LAYOUT_CHECKS["n4."]).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, clamp, lerp, prog, easeOut, easeInOut, onTwos, MONO, BARLOW, width, withAlpha } from '../draw';
import { SCENES, LAYOUT_CHECKS, PLAY, header, noteLine, pop, torn, strokePartial, cueOf, type SceneFn, type Box, type XTimeline, type Map } from '../discover/scenes';

const C = () => K.C;
const MUTED = () => K.brand.mix(C().ink, C().ivory, 0.35);
const RAIL = F.RAIL;
type Edges = { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };

// ---------------------------------------------------------------- text, recorded for the layout check
let REC: Box[] | null = null;
const vis = (u: number) => (REC ? 1 : u);   // fades never hide text from the layout check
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
/** A Barlow word on a torn paper tag. */
function tag(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, kind: 'signal' | 'ink' | 'ivory', seed: number) {
  const tw = width(ctx, s, BARLOW(px)), padX = Math.round(px * 0.32), h = Math.round(px * 1.18);
  K.piece(ctx, K.rect(x, y, tw + padX * 2, h, { left: true, right: true, amp: 4, seed }), { kind, lift: 0.4, texSeed: seed + 1 });
  tx(ctx, s, x + padX, y + h * 0.83, { font: BARLOW(px), px, color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
const fit = (ctx: CanvasRenderingContext2D, lines: string[], max: number, maxW: number) => Math.min(max, Math.floor(max * maxW / Math.max(...lines.map((l) => width(ctx, l, BARLOW(max))))));
const rot = (ctx: CanvasRenderingContext2D, cx: number, cy: number, a: number, fn: () => void) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.translate(-cx, -cy); fn(); ctx.restore(); };
/** Yellow marker sweeping across a text run (clip-revealed left to right). */
function sweep(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, px: number, hp: number, seed: number) {
  if (hp <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - px, (w + 40) * hp, px * 1.4); ctx.clip(); K.highlight(ctx, x - 12, y - px * 0.8, w + 24, px * 0.98, seed); ctx.restore();
}

// ---------------------------------------------------------------- photo plates
type PlateO = { seed: number; edges?: Edges; scale?: number; align?: [number, number]; dark?: number; vignette?: number; lift?: number };
/** A licensed photo on a torn paper plate (duotone made once in paper.ts); scale/align animate the camera. */
function plate(ctx: CanvasRenderingContext2D, A: Assets | null, key: string, x: number, y: number, w: number, h: number, o: PlateO) {
  const e = o.edges ?? { top: true, bottom: true }, sh = K.rect(x, y, w, h, { ...e, amp: 6, seed: o.seed });
  if (A && A.portraits[key]) K.piece(ctx, sh, { image: A.portraits[key], lift: o.lift ?? 0.55, imageScale: o.scale ?? 1, imageAlign: o.align ?? [0.5, 0.5] });
  else K.piece(ctx, sh, { kind: 'shade', lift: o.lift ?? 0.55, texSeed: o.seed });
  if ((o.dark ?? 0) > 0 || (o.vignette ?? 0) > 0) {
    ctx.save(); K.trace(ctx, sh.pts); ctx.clip();
    const v = o.vignette ?? 0, d = o.dark ?? 0, g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, K.inkA(clamp(d + v))); g.addColorStop(0.35, K.inkA(d)); g.addColorStop(0.6, K.inkA(d)); g.addColorStop(1, K.inkA(clamp(d + v * 1.3)));
    ctx.fillStyle = g; ctx.fillRect(x - 30, y - 30, w + 60, h + 60); ctx.restore();
  }
  return sh;
}
/** The image placement K.piece uses for a rect (cover-fit, scaled, aligned), for drawing fragments by hand. */
function coverRect(im: HTMLCanvasElement, x: number, y: number, w: number, h: number, scale: number, align: [number, number]) {
  const s = Math.max(w / im.width, h / im.height) * scale;
  return [x + (w - im.width * s) * align[0], y + (h - im.height * s) * align[1], im.width * s, im.height * s];
}

// ---------------------------------------------------------------- map (scene impact)
const MV = { lon0: -140, lon1: 150, lat0: 68, x0: -10, x1: 1090, y0: 440 };
const MK = (MV.x1 - MV.x0) / (MV.lon1 - MV.lon0);
const proj = ([lon, lat]: number[]) => [MV.x0 + (lon - MV.lon0) * MK, MV.y0 + (MV.lat0 - lat) * MK];
let landPath: Path2D | null = null, inkPattern: CanvasPattern | null = null;
function land(ctx: CanvasRenderingContext2D, M: Map, a: number) {
  if (!M.rings.length || a <= 0) return;
  if (!landPath) {
    landPath = new Path2D();
    for (const r of M.rings) {
      if (Math.max(...r.map((p) => p[1])) < -55) continue;                                    // Antarctica
      const crosses = r.some((p, i) => i && Math.abs(p[0] - r[i - 1][0]) > 180);              // rings across 180°
      r.forEach((p, i) => { const lon = crosses && p[0] < -150 ? p[0] + 360 : p[0]; const [x, y] = proj([lon, p[1]]); if (i) landPath!.lineTo(x, y); else landPath!.moveTo(x, y); });
      landPath.closePath();
    }
  }
  if (!inkPattern) inkPattern = ctx.createPattern(K.texture(512, 512, 'ink', 77), 'repeat');
  withAlpha(ctx, a, () => { ctx.save(); const [lx, ly] = K.lightDir; ctx.shadowColor = K.inkA(0.3); ctx.shadowBlur = 8; ctx.shadowOffsetX = lx * 5; ctx.shadowOffsetY = ly * 5; ctx.fillStyle = inkPattern!; ctx.fill(landPath!); ctx.restore(); });
}
// an illustrative network of financial and technology centres (unlabelled except Silicon Valley)
const HUBS: Record<string, number[]> = {
  sv: [-122.1, 37.4], ny: [-74, 40.7], tor: [-79.4, 43.7], sp: [-46.6, -23.5], lon: [-0.1, 51.5], fra: [8.7, 50.1], jnb: [28, -26.2],
  dxb: [55.3, 25.2], bom: [72.9, 19.1], sin: [103.8, 1.35], hk: [114.2, 22.3], sha: [121.5, 31.2], tyo: [139.7, 35.7],
};
const LINKS = [['sv', 'ny'], ['sv', 'tor'], ['sv', 'sp'], ['ny', 'lon'], ['tor', 'lon'], ['ny', 'sp'], ['lon', 'fra'], ['lon', 'jnb'], ['fra', 'dxb'], ['dxb', 'bom'], ['bom', 'sin'], ['sin', 'hk'], ['hk', 'sha'], ['sha', 'tyo'], ['jnb', 'dxb'], ['sp', 'jnb']];
const DEPTH: Record<string, number> = (() => { const d: Record<string, number> = { sv: 0 }, q = ['sv']; while (q.length) { const a = q.shift()!; for (const [u, v] of LINKS) for (const [p, n] of [[u, v], [v, u]]) if (p === a && d[n] == null) { d[n] = d[a] + 1; q.push(n); } } return d; })();
function arc(a: number[], b: number[]) {
  const [x0, y0] = proj(a), [x1, y1] = proj(b), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) * 0.18, pts: number[][] = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([(1 - u) ** 2 * x0 + 2 * (1 - u) * u * mx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * my + u * u * y1]); }
  return pts;
}
function hub(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
}

// ---------------------------------------------------------------- scenes
const N4: Record<string, SceneFn> = {
  hook(ctx, t, s, T, A, _M, _t0, t1) {
    const ts = onTwos(t);
    // the corridor fills the page on frame 0; a slow push forward through the scene
    plate(ctx, A, 'corridor', -40, 214, 1160, 1330, { seed: 4001, scale: lerp(1.0, 1.13, clamp(t / (t1 + 0.5))), align: [0.5, 0.52], dark: 0.12, vignette: 0.32, lift: 0.7 });
    const size = fit(ctx, s.lines, 250, RAIL - F.M - 40), lh = Math.round(size * 0.9), y0 = 1010, tc = cueOf(T, 's.hook.titleCue'), hc = cueOf(T, 's.hook.highlightCue');
    s.lines.forEach((line: string, i: number) => {
      const at = i === 0 ? tc - 0.3 : tc + 0.05, u = easeOut(prog(ts, at, at + 0.35)), y = y0 + i * lh;
      if (line === s.highlight) sweep(ctx, F.M, y, width(ctx, line, BARLOW(size)), size, easeInOut(prog(t, hc, hc + 0.45)), 4010);
      const onHl = line === s.highlight && t >= hc + 0.1;
      withAlpha(ctx, vis(u), () => tx(ctx, line, F.M, y + (1 - u) * 18, { font: BARLOW(size), px: size, color: onHl ? C().ink : C().ivory, id: `hook ${line}` }));
    });
    const sc = cueOf(T, 's.hook.strapCue');
    pop(ctx, vis(easeOut(prog(ts, sc - 0.1, sc + 0.3))), 400, 1290, () => {
      const tw = width(ctx, s.strap, MONO(30), 3);
      K.piece(ctx, K.rect(F.M, 1262, tw + 44, 58, { left: true, right: true, amp: 4, seed: 4012 }), { kind: 'ivory', lift: 0.45, texSeed: 4013 });
      tx(ctx, s.strap, F.M + 22, 1292, { font: MONO(30), px: 30, tracking: 3, baseline: 'middle' });
    });
  },

  infra(ctx, t, s, T, A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), dc = cueOf(T, 's.infra.dataCue'), cc = cueOf(T, 's.infra.chipsCue'), pc = cueOf(T, 's.infra.powerCue');
    // phase A: the server room fills the stage; phase B (on "Data"): it folds into the first of three strips
    const k = easeInOut(prog(t, dc - 0.2, dc + 0.45)), STR = [400, 720, 1040], SH = 300;
    const ry = lerp(400, STR[0], k), rh = lerp(940, SH, k);
    plate(ctx, A, 'racks', F.M, ry, F.R - F.M, rh, { seed: 4101, scale: lerp(1.0, 1.08, clamp((t - t0) / 10)), align: [0.5, lerp(0.45, 0.3, k)], dark: 0.08, lift: 0.5 });
    const u2 = easeOut(prog(ts, cc - 0.2, cc + 0.25));
    pop(ctx, vis(u2), 540, STR[1] + SH / 2, () => plate(ctx, A, 'chip', F.M, STR[1], F.R - F.M, SH, { seed: 4102, scale: lerp(1.08, 1.0, clamp((t - cc) / 4)), align: [0.5, 0.45], lift: 0.55 }));
    const u3 = easeOut(prog(ts, pc - 0.2, pc + 0.25)), u4 = easeOut(prog(ts, pc + 0.15, pc + 0.55));
    pop(ctx, vis(u3), 330, STR[2] + SH / 2, () => plate(ctx, A, 'substation', F.M, STR[2], 590, SH, { seed: 4103, scale: lerp(1.06, 1.0, clamp((t - pc) / 3)), align: [0.5, 0.4], edges: { top: true, bottom: true, right: true }, lift: 0.55 }));
    pop(ctx, vis(u4), 830, STR[2] + SH / 2, () => rot(ctx, 830, STR[2] + SH / 2, 0.02, () => plate(ctx, A, 'pylon', 660, STR[2] - 20, 364, SH + 40, { seed: 4104, scale: lerp(1.05, 1.0, clamp((t - pc) / 3)), align: [0.5, 0.35], edges: { left: true, top: true, bottom: true }, lift: 0.7 })));
    // the three words, each on its strip; the current one in signal yellow
    const sv = cueOf(T, 's.infra.serversCue');
    pop(ctx, vis(easeOut(prog(ts, sv - 0.1, sv + 0.25))), 790, STR[0] + 55, () => chip(ctx, s.servers, F.R - 20 - (width(ctx, s.servers, MONO(28), 3) + 36), STR[0] + 30, 'ink', 'left', 4110));
    s.tags.forEach((w: string, i: number) => {
      const at = cueOf(T, `s.infra.tagCues.${i}`), u = easeOut(prog(ts, at - 0.1, at + 0.25)), next = i < 2 ? cueOf(T, `s.infra.tagCues.${i + 1}`) : 1e9;
      pop(ctx, vis(u), 220, STR[i] + SH - 60, () => tag(ctx, w, F.M + 24, STR[i] + SH - 104, 72, t < next || REC ? 'signal' : 'ivory', 4120 + i * 3));
    });
  },

  invest(ctx, t, s, T, A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), bc = cueOf(T, 's.invest.blueprintCue'), dc = cueOf(T, 's.invest.docsCue'), nc = cueOf(T, 's.invest.bandCue'), tc = cueOf(T, 's.invest.teaseCue');
    const drift = (k: number) => lerp(1.06, 1.0, clamp((t - k) / 5));
    pop(ctx, vis(easeOut(prog(ts, t0 + 0.15, t0 + 0.55))), 330, 660, () => rot(ctx, 330, 660, -0.02, () => plate(ctx, A, 'cranes', F.M, 400, 560, 520, { seed: 4201, scale: drift(t0), align: [0.5, 0.4], edges: { top: true, right: true }, lift: 0.5 })));
    pop(ctx, vis(easeOut(prog(ts, bc - 0.15, bc + 0.3))), 750, 705, () => rot(ctx, 750, 705, 0.03, () => plate(ctx, A, 'blueprint', 480, 470, 544, 470, { seed: 4202, scale: drift(bc), align: [0.5, 0.45], edges: { left: true, bottom: true }, lift: 0.65 })));
    pop(ctx, vis(easeOut(prog(ts, dc - 0.15, dc + 0.3))), 560, 960, () => rot(ctx, 560, 960, -0.015, () => plate(ctx, A, 'bundles', 300, 770, 520, 380, { seed: 4203, scale: drift(dc), align: [0.5, 0.5], edges: { top: true, left: true, right: true }, lift: 0.75 })));
    // "Here's where things get interesting": the photographs dim (the band stays lit), the report arrives
    const l5 = tc - 0.95, dim = easeInOut(prog(t, l5, l5 + 0.8));
    if (dim > 0 && !REC) { ctx.save(); ctx.fillStyle = K.inkA(0.5 * dim); ctx.fillRect(0, 214, 1080, 1330); ctx.restore(); }
    // the band: BILLIONS IN INFRASTRUCTURE
    const nu = easeOut(prog(ts, nc - 0.15, nc + 0.3));
    pop(ctx, vis(nu), 540, 1270, () => {
      K.piece(ctx, K.shape([{ x: -40, y: 1178, torn: true, amp: 8, core: 8, seed: 4210 }, { x: 1120, y: 1170 }, { x: 1120, y: 1372, torn: true, amp: 8, core: 8, seed: 4211 }, { x: -40, y: 1380 }]), { kind: 'ink', lift: 0.6, texSeed: 4212 });
      tx(ctx, s.band[0], F.M, 1262, { font: BARLOW(84), px: 84, color: C().signal });
      tx(ctx, s.band[1], F.M, 1346, { font: BARLOW(84), px: 84, color: C().ivory });
    });
    pop(ctx, vis(easeOut(prog(ts, tc - 0.2, tc + 0.25))), 540, 710, () => rot(ctx, 540, 710, -0.015, () => {
      K.piece(ctx, K.rect(150, 560, 780, 300, { top: true, amp: 5, seed: 4220 }), { kind: 'ivory', lift: 0.85, texSeed: 4221 });
      K.piece(ctx, K.rect(150, 574, 14, 272, { seed: 4222 }), { kind: 'signal', lift: 0.05 });
      tx(ctx, s.tease[0], 196, 680, { font: BARLOW(76), px: 76 });
      ctx.fillStyle = C().ink; ctx.fillRect(196, 712, 690, 3);
      tx(ctx, s.tease[1], 196, 772, { font: MONO(28), px: 28, tracking: 2, color: MUTED() });
    }));
  },

  reveal(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), sc = cueOf(T, 's.reveal.sourceCue'), hc = cueOf(T, 's.reveal.hyperCue'), mc = cueOf(T, 's.reveal.moreCue'), nc = cueOf(T, 's.reveal.numberCue'), lc = cueOf(T, 's.reveal.labelCue'), yc = cueOf(T, 's.reveal.yearCue');
    pop(ctx, vis(easeOut(prog(ts, sc - 0.1, sc + 0.3))), 300, 425, () => chip(ctx, s.sourceChip, F.M, 400, 'ink', 'left', 4301));
    pop(ctx, vis(easeOut(prog(ts, hc - 0.1, hc + 0.3))), 400, 495, () => chip(ctx, s.hyper, F.M, 470, 'ivory', 'left', 4302));
    withAlpha(ctx, vis(easeOut(prog(ts, mc - 0.1, mc + 0.25))), () => tx(ctx, s.more, F.M, 640, { font: BARLOW(72), px: 72 }));
    // the number: a signal-yellow sheet rises under it, the figure counts up once and settles
    const su = easeOut(prog(t, nc - 0.25, nc + 0.35));
    if (su > 0 || REC) {
      const dy = (1 - (REC ? 1 : su)) * 260;
      K.piece(ctx, K.shape([{ x: 20, y: 676 + dy, torn: true, amp: 10, core: 10, seed: 4310 }, { x: 1060, y: 664 + dy, torn: true, amp: 8, core: 8, seed: 4311 }, { x: 1060, y: 1128 + dy }, { x: 20, y: 1136 + dy, torn: true, amp: 8, seed: 4312 }]), { kind: 'signal', lift: 0.8, texSeed: 4313 });
      const cu = REC ? 1 : easeOut(prog(ts, nc - 0.05, nc + 0.7)), v = Math.round(s.figure * cu), np = 330, nb = 962;
      const pulse = 1 + 0.05 * (1 - easeOut(prog(t, nc + 0.7, nc + 1.0))) * (t >= nc + 0.7 ? 1 : 0);
      ctx.save(); ctx.translate(F.M, nb); ctx.scale(pulse, pulse); ctx.translate(-F.M, -nb); tx(ctx, `${s.prefix}${REC ? s.figure : v}`, F.M, nb, { font: BARLOW(np), px: np, id: 'figure' }); ctx.restore();
      withAlpha(ctx, vis(easeOut(prog(ts, nc + 0.75, nc + 1.05))), () => tx(ctx, s.unit, F.M + 4, 1100, { font: BARLOW(112), px: 112, id: 'unit' }));
    }
    const lu = easeOut(prog(ts, lc - 0.1, lc + 0.3));
    withAlpha(ctx, vis(lu), () => s.label.forEach((l: string, i: number) => tx(ctx, l, F.M, 1206 + i * 66 + (1 - lu) * 12, { font: BARLOW(64), px: 64 })));
    pop(ctx, vis(easeOut(prog(ts, yc - 0.1, yc + 0.3))), 690, 1195, () => rot(ctx, 690, 1195, -0.04, () => chip(ctx, s.year, 520, 1170, 'ink', 'left', 4320)));
    noteLine(ctx, DATA!.source, vis(easeOut(prog(t, sc, sc + 0.4))));
  },

  share(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), pc = cueOf(T, 's.share.pctCue'), lc = cueOf(T, 's.share.labelCue');
    pop(ctx, vis(easeOut(prog(ts, pc - 0.15, pc + 0.25))), 190, 560, () => tx(ctx, s.pct, F.M, 650, { font: BARLOW(260), px: 260, id: 'pct' }));
    withAlpha(ctx, vis(easeOut(prog(ts, lc - 0.1, lc + 0.3))), () => s.pctLabel.forEach((l: string, i: number) => tx(ctx, l, 380, 560 + i * 62, { font: BARLOW(52), px: 52 })));
    // 100 squares = all global investment-grade bond issuance; 8 fill signal yellow on "8%"
    const X0 = F.M, Y0 = 740, CS = 52, G = 6;
    for (let i = 0; i < 100; i++) {
      const r = Math.floor(i / 10), c = i % 10, x = X0 + c * (CS + G), y = Y0 + r * (CS + G);
      const a = REC ? 1 : easeOut(prog(ts, t0 + 0.3 + r * 0.04, t0 + 0.6 + r * 0.04));
      if (a <= 0) continue;
      const hy = r === 9 && c < 8, f = REC ? 1 : easeOut(prog(ts, pc + c * 0.06, pc + c * 0.06 + 0.2));
      withAlpha(ctx, a, () => {
        ctx.fillStyle = C().ivory; ctx.strokeStyle = K.inkA(0.55); ctx.lineWidth = 2; ctx.fillRect(x, y, CS, CS); ctx.strokeRect(x + 1, y + 1, CS - 2, CS - 2);
        if (hy && f > 0) { ctx.fillStyle = C().signal; ctx.fillRect(x + 2, y + 2 + (CS - 4) * (1 - f), CS - 4, (CS - 4) * f); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, CS - 3, CS - 3); }
      });
    }
    const la = vis(easeOut(prog(t, t0 + 0.6, t0 + 1.0)));
    withAlpha(ctx, la, () => {
      ctx.fillStyle = C().signal; ctx.fillRect(670, 760, 34, 34); ctx.strokeStyle = C().ink; ctx.lineWidth = 3; ctx.strokeRect(670, 760, 34, 34);
      tx(ctx, s.legend[0][0], 718, 788, { font: MONO(28), px: 28, tracking: 3 });
      ctx.fillStyle = C().ivory; ctx.fillRect(670, 834, 34, 34); ctx.strokeStyle = K.inkA(0.55); ctx.lineWidth = 2; ctx.strokeRect(670, 834, 34, 34);
      s.legend[1].forEach((l: string, i: number) => tx(ctx, l, 718, 862 + i * 38, { font: MONO(28), px: 28, tracking: 3 }));
      tx(ctx, 'EACH SQUARE', 670, 1000, { font: MONO(28), px: 28, tracking: 3, color: MUTED() });
      tx(ctx, '= 1%', 670, 1038, { font: MONO(28), px: 28, tracking: 3, color: MUTED() });
    });
    noteLine(ctx, s.note, vis(easeOut(prog(t, lc, lc + 0.4))));
  },

  ecosystem(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), rc = cueOf(T, 's.ecosystem.riseCue'), wc = cueOf(T, 's.ecosystem.wideCue'), hc = cueOf(T, 's.ecosystem.headlineCue');
    const size = fit(ctx, s.headline, 96, 1040 - F.M - 20);
    withAlpha(ctx, vis(easeOut(prog(ts, hc - 0.15, hc + 0.3))), () => s.headline.forEach((l: string, i: number) => tx(ctx, l, F.M, 480 + i * Math.round(size * 0.98), { font: BARLOW(size), px: size })));
    // two bars, no axis and no scale: the hyperscalers' ~8%, and the same plus the wider ecosystem (unquantified)
    const BASE = 1180, HY = 160, X1 = 120, X2 = 540, BW = 300;
    const a1 = vis(easeOut(prog(ts, t0 + 0.2, t0 + 0.6)));
    withAlpha(ctx, a1, () => {
      K.piece(ctx, K.rect(X1, BASE - HY, BW, HY, { top: true, amp: 4, seed: 4401 }), { kind: 'signal', lift: 0.4, texSeed: 4402 });
      tx(ctx, s.hyperPct, X1 + BW / 2, BASE - 52, { font: BARLOW(72), px: 72, align: 'center' });
      tx(ctx, s.bars[0], X1, BASE + 50, { font: MONO(28), px: 28, tracking: 3 });
    });
    const grow = REC ? 1 : easeInOut(prog(t, rc, wc + 0.7)), HX = 380 * grow;
    withAlpha(ctx, vis(easeOut(prog(ts, rc - 0.2, rc + 0.2))), () => {
      K.piece(ctx, K.rect(X2, BASE - HY, BW, HY, { seed: 4410 }), { kind: 'signal', lift: 0.4, texSeed: 4411 });
      if (HX > 4) {
        // hatched ink, its top fading out: the wider share has no value in the report
        const top = BASE - HY - HX;
        ctx.save(); ctx.beginPath(); ctx.rect(X2, top, BW, HX); ctx.clip();
        const g = ctx.createLinearGradient(0, top, 0, BASE - HY); g.addColorStop(0, K.inkA(0)); g.addColorStop(0.45, K.inkA(0.85)); g.addColorStop(1, K.inkA(0.95));
        // the hatching drifts slowly upwards (no fixed value; also keeps the page from holding still)
        const drift = REC ? 0 : -((t * 14) % 22);
        ctx.strokeStyle = g; ctx.lineWidth = 7; for (let k = -BW - 22; k < HX + BW + 22; k += 22) { ctx.beginPath(); ctx.moveTo(X2 - 10, top + k + drift); ctx.lineTo(X2 + BW + 10, top + k + drift - BW); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.moveTo(X2, BASE - HY); ctx.lineTo(X2, top + HX * 0.35); ctx.moveTo(X2 + BW, BASE - HY); ctx.lineTo(X2 + BW, top + HX * 0.35); ctx.stroke(); ctx.restore();
      }
      (s.bars[1] as string).split(' ').reduce((acc: string[], w: string) => { const l = acc.length ? acc[acc.length - 1] + ' ' + w : w; if (acc.length && width(ctx, l, MONO(28), 3) > RAIL - X2 - 10) acc.push(w); else if (acc.length) acc[acc.length - 1] = l; else acc.push(w); return acc; }, [] as string[])
        .forEach((l: string, i: number) => tx(ctx, l, X2, BASE + 50 + i * 38, { font: MONO(28), px: 28, tracking: 3, id: `bar2 label ${i}` }));
    });
    const qa = vis(easeOut(prog(ts, wc + 0.4, wc + 0.8)));
    withAlpha(ctx, qa, () => {
      const qx = X2 + BW / 2, qy = BASE - HY - 380 - 20 - (REC ? 0 : 8 * Math.sin((t - wc) * 2.2));
      ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(qx, qy + 120); ctx.lineTo(qx, qy + 10); ctx.moveTo(qx - 26, qy + 38); ctx.lineTo(qx, qy + 10); ctx.lineTo(qx + 26, qy + 38); ctx.stroke(); ctx.restore();
    });
    noteLine(ctx, s.note, vis(easeOut(prog(t, wc, wc + 0.4))));
  },

  bet(ctx, t, s, T, A, _M, t0) {
    const ts = onTwos(t), qc = cueOf(T, 's.bet.hlCue'), ic = cueOf(T, 's.bet.investorsCue'), l10 = ic - 0.33;
    // L9: the question, then it lifts away
    const out = REC ? 0 : easeInOut(prog(t, l10, l10 + 0.4));
    if (out < 1) withAlpha(ctx, 1 - out, () => {
      const qs = Math.min(124, Math.floor(124 * (RAIL - F.M - 10) / Math.max(...s.question.map((l: string) => width(ctx, l, PLAY(124))))));
      s.question.forEach((l: string, i: number) => {
        const y = 760 + i * Math.round(qs * 1.18) - out * 120, u = easeOut(prog(ts, t0 + 0.1 + i * 0.3, t0 + 0.45 + i * 0.3));
        if (l === s.questionHighlight) sweep(ctx, F.M, y, width(ctx, l, PLAY(qs)), qs, easeInOut(prog(t, qc, qc + 0.45)), 4501);
        withAlpha(ctx, vis(u), () => tx(ctx, l, F.M, y + (1 - u) * 14, { font: PLAY(qs), px: qs, id: `question ${i}` }));
      });
    });
    // L10: investors, today's spending, tomorrow's profits
    const tc = cueOf(T, 's.bet.titleCue'), dc = cueOf(T, 's.bet.todayCue'), pc = cueOf(T, 's.bet.tomorrowCue');
    pop(ctx, vis(easeOut(prog(ts, ic - 0.15, ic + 0.3))), 286, 620, () => rot(ctx, 286, 620, -0.015, () => {
      plate(ctx, A, 'towers', F.M, 400, 460, 440, { seed: 4510, scale: lerp(1.08, 1.0, clamp((t - ic) / 5)), align: [0.5, 0.5], edges: { top: true, right: true }, lift: 0.55 });
      chip(ctx, s.investors, F.M + 20, 770, 'ink', 'left', 4511);
    }));
    s.title.forEach((l: string, i: number) => {
      const u = easeOut(prog(ts, tc + i * 0.18, tc + i * 0.18 + 0.3)), y = 520 + i * 100;
      if (i === 2) sweep(ctx, 560, y, width(ctx, l, BARLOW(100)), 100, easeInOut(prog(t, pc, pc + 0.45)), 4520);
      withAlpha(ctx, vis(u), () => tx(ctx, l, 560, y + (1 - u) * 12, { font: BARLOW(100), px: 100, id: `bet title ${i}` }));
    });
    pop(ctx, vis(easeOut(prog(ts, dc - 0.15, dc + 0.3))), 276, 1100, () => rot(ctx, 276, 1100, 0.012, () => {
      plate(ctx, A, 'board', F.M, 910, 440, 400, { seed: 4530, scale: lerp(1.06, 1.0, clamp((t - dc) / 4)), align: [0.5, 0.45], edges: { bottom: true, left: true }, lift: 0.55 });
      s.today.forEach((l: string, i: number) => tag(ctx, l, F.M + 18, 1150 + i * 70, 52, i ? 'ivory' : 'ink', 4531 + i * 2));
    }));
    const au = REC ? 1 : easeOut(prog(t, pc - 0.6, pc - 0.1));
    if (au > 0) { ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([12, 10]); strokePartial(ctx, [[520, 1110], [620, 1110]], au); ctx.setLineDash([]); if (au >= 1) { ctx.beginPath(); ctx.moveTo(600, 1092); ctx.lineTo(624, 1110); ctx.lineTo(600, 1128); ctx.stroke(); } ctx.restore(); }
    pop(ctx, vis(easeOut(prog(ts, pc - 0.15, pc + 0.3))), 780, 1110, () => rot(ctx, 780, 1110, -0.03, () => {
      K.piece(ctx, torn(780, 1110, 150, 4540, 16), { kind: 'signal', lift: 0.6, texSeed: 4541 });
      tx(ctx, s.tomorrow[0], 780, 1090, { font: BARLOW(46), px: 46, align: 'center' });
      tx(ctx, s.tomorrow[1], 780, 1160, { font: BARLOW(64), px: 64, align: 'center' });
    }));
  },

  risk(ctx, t, s, T, A, _M, t0, t1) {
    const ts = onTwos(t), fc = cueOf(T, 's.risk.fractureCue'), lc = cueOf(T, 's.risk.linesCue'), hc = cueOf(T, 's.risk.highlightCue');
    const R = { x: -40, y: 214, w: 1160, h: 1330 }, sc = lerp(1.03, 1.1, clamp((t - t0) / Math.max(1, t1 - t0)));
    // underneath: the paperwork; on top: the data centre, breaking into drifting torn strips
    plate(ctx, A, 'papers', R.x, R.y, R.w, R.h, { seed: 4601, scale: lerp(1.12, 1.04, clamp((t - t0) / 4)), align: [0.5, 0.5], dark: 0.3, vignette: 0.3, lift: 0.7 });
    const f = REC ? 0 : easeInOut(prog(t, fc, fc + 1.8)), im = A?.portraits['corridor2'];
    if (im && f < 1) {
      const [ix, iy, iw, ih] = coverRect(im, R.x, R.y, R.w, R.h, sc, [0.5, 0.5]), N = 6, sh = R.h / N;
      for (let i = 0; i < N; i++) {
        const y = R.y + i * sh, gone = clamp(f * 1.6 - (i % 3) * 0.3), dx = (i % 2 ? 1 : -1) * f * (30 + i * 9), dy = (i - (N - 1) / 2) * f * 16;
        if (gone >= 1) continue;
        const st = K.shape([{ x: R.x, y, torn: i > 0, amp: 10, core: 6, seed: 4610 + i }, { x: R.x + R.w, y }, { x: R.x + R.w, y: y + sh + 2, torn: i < N - 1, amp: 10, core: 6, seed: 4620 + i }, { x: R.x, y: y + sh + 2 }]);
        ctx.save(); ctx.globalAlpha = 1 - gone; ctx.translate(dx, dy); K.trace(ctx, st.pts); ctx.clip(); ctx.drawImage(im, ix, iy, iw, ih);
        ctx.fillStyle = K.inkA(lerp(0.08, 0.3, clamp((t - t0) / 3))); ctx.fillRect(R.x - 40, y - 20, R.w + 80, sh + 40); ctx.restore();
      }
    }
    // reduced light over the whole page
    if (!REC) { ctx.save(); ctx.fillStyle = K.inkA(lerp(0.0, 0.22, clamp((t - t0) / 3))); ctx.fillRect(0, 214, 1080, 1330); ctx.restore(); }
    const size = fit(ctx, s.lines, 140, RAIL - F.M - 30), lh = Math.round(size * 0.98);
    s.lines.forEach((l: string, i: number) => {
      const at = lc - 0.1 + i * 0.35, u = easeOut(prog(ts, at, at + 0.35)), y = 960 + i * lh;
      if (l === s.highlight) sweep(ctx, F.M, y, width(ctx, l, BARLOW(size)), size, easeInOut(prog(t, hc, hc + 0.5)), 4630);
      const onHl = l === s.highlight && t >= hc + 0.1;
      withAlpha(ctx, vis(u), () => tx(ctx, l, F.M, y + (1 - u) * 14, { font: BARLOW(size), px: size, color: onHl ? C().ink : C().ivory, id: `risk ${i}` }));
    });
  },

  impact(ctx, t, s, T, _A, M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), mc = cueOf(T, 's.impact.mapCue'), wc = cueOf(T, 's.impact.worldCue'), sc = cueOf(T, 's.impact.svCue'), lc = cueOf(T, 's.impact.svLabelCue'), rc = cueOf(T, 's.impact.rippleCue'), hc = cueOf(T, 's.impact.headlineCue');
    land(ctx, M, easeOut(prog(t, Math.min(mc, t0 + 0.3), Math.min(mc, t0 + 0.3) + 0.6)));
    // the network: ivory under-stroke and ink dashes; then, from Silicon Valley, a signal-yellow ripple outwards
    LINKS.forEach(([a, b], i) => {
      const pts = arc(HUBS[a], HUBS[b]), u = easeInOut(prog(t, wc - 0.4 + i * 0.05, wc + 0.3 + i * 0.05));
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = C().ivory; ctx.lineWidth = 6; strokePartial(ctx, pts, u); ctx.strokeStyle = C().ink; ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]); strokePartial(ctx, pts, u); ctx.restore();
      const d = Math.min(DEPTH[a], DEPTH[b]), from = DEPTH[a] <= DEPTH[b] ? pts : [...pts].reverse(), r = easeInOut(prog(t, rc + d * 0.32, rc + d * 0.32 + 0.45));
      if (r > 0) { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = C().signal; ctx.lineWidth = 7; strokePartial(ctx, from, r); ctx.restore(); }
    });
    for (const [k, ll] of Object.entries(HUBS)) {
      const [x, y] = proj(ll), u = easeOut(prog(ts, wc - 0.3, wc + 0.1)), lit = k === 'sv' ? prog(t, sc, sc + 0.3) : prog(t, rc + DEPTH[k] * 0.32 + 0.2, rc + DEPTH[k] * 0.32 + 0.45);
      if (u <= 0) continue;
      withAlpha(ctx, u, () => hub(ctx, x, y, k === 'sv' ? 13 : 9, lit > 0.5 ? C().signal : C().ivory));
      if (k === 'sv' && lit > 0) { const g = (t - sc) % 1.4 / 1.4; ctx.save(); ctx.strokeStyle = K.inkA(0.6 * (1 - g)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 14 + g * 46, 0, 7); ctx.stroke(); ctx.restore(); }
    }
    const [sx, sy] = proj(HUBS.sv);
    pop(ctx, vis(easeOut(prog(ts, lc - 0.1, lc + 0.25))), sx + 140, sy + 70, () => chip(ctx, s.sv, Math.max(F.M, sx - 10), sy + 40, 'signal', 'left', 4701));
    const size = fit(ctx, s.headline, 88, RAIL - F.M - 20);
    withAlpha(ctx, vis(easeOut(prog(ts, hc - 0.15, hc + 0.3))), () => s.headline.forEach((l: string, i: number) => tx(ctx, l, F.M, 1120 + i * Math.round(size * 1.0), { font: BARLOW(size), px: size })));
    noteLine(ctx, s.note, vis(easeOut(prog(t, wc, wc + 0.4))));
  },

  close(ctx, t, s, T, A, _M, t0) {
    const ts = onTwos(t), hc = cueOf(T, 's.close.highlightCue');
    // revision 2 has no spoken sign-off: no markCue/taglineCue, the card drifts slowly while the music resolves
    const signed = s.markCue != null, drift = signed || REC ? 1 : 1 + 0.025 * easeInOut(clamp((t - t0) / 7));
    ctx.save(); ctx.translate(540, 700); ctx.scale(drift, drift); ctx.translate(-540, -700);
    const size = fit(ctx, s.lines, 120, F.R - F.M - 10), lh = Math.round(size * 1.02), y0 = signed ? 560 : 700;
    s.lines.forEach((l: string, i: number) => {
      const at = cueOf(T, `s.close.lineCues.${i}`) - 0.15, u = easeOut(prog(ts, at, at + 0.35)), y = y0 + i * lh;
      const k = l.indexOf(s.highlight);
      if (k >= 0) sweep(ctx, F.M + width(ctx, l.slice(0, k), BARLOW(size)), y, width(ctx, s.highlight, BARLOW(size)), size, easeInOut(prog(t, hc, hc + 0.5)), 4801);
      withAlpha(ctx, vis(u), () => tx(ctx, l, F.M, y + (1 - u) * 14, { font: BARLOW(size), px: size, id: `close ${i}` }));
    });
    ctx.restore();
    if (!signed) return;
    // the signature: the traced wordmark (never typeset), then the tagline
    const mc = cueOf(T, 's.close.markCue'), gc = cueOf(T, 's.close.taglineCue');
    const wu = vis(easeOut(prog(ts, mc - 0.15, mc + 0.3)));
    if (wu > 0 && A?.wordmark) withAlpha(ctx, wu, () => { const w = 560, h = w * A.wordmark.height / A.wordmark.width; ctx.drawImage(A.wordmark, (1080 - w) / 2, 900 + (1 - wu) * 16, w, h); });
    const wh = A?.wordmark ? 560 * A.wordmark.height / A.wordmark.width : 120;
    withAlpha(ctx, vis(easeOut(prog(ts, gc - 0.1, gc + 0.3))), () => tx(ctx, s.tagline, 540, 900 + wh + 80, { font: MONO(34), px: 34, tracking: 4, align: 'center', id: 'tagline' }));
  },
};

// ---------------------------------------------------------------- registration
let DATA: any = null;
export function registerN4(d: any) {
  DATA = d;
  for (const [k, fn] of Object.entries(N4)) SCENES[`n4.${k}`] = fn;
  LAYOUT_CHECKS['n4.'] = (ctx, data) => {
    // draw every scene once, fully revealed, off-screen, recording each text box
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!, T = { cue: new Proxy({}, { get: () => 0 }), scenes: [], hit: 1e9, end: 1e9, tearOut: [1e9, 1e9] } as unknown as XTimeline;
    REC = [];
    try {
      for (const name of Object.keys(data.scenes)) {
        const start = REC.length;
        N4[name](x, 100, data.scenes[name], T, null as unknown as Assets, { rings: [] }, 0, 100);
        for (const b of REC.slice(start)) b.id = `${name}: ${b.id}`;
      }
      return REC;
    } finally { REC = null; void ctx; }
  };
}
