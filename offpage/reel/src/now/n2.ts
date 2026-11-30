/**
 * OFFPAGE NOW 002: "Shenzhen: what did they actually agree on?" — scene set "n2." for the Explainer
 * composition (reels/now-002-shenzhen-agreement.json). One scene per narration line, each a fresh
 * paper sheet torn in over the last (scenes.ts). Every element waits for a word of the narration.
 *
 * Editorial rules built into the drawing:
 * - portraits are the three 2025 file photographs, always tagged FILE PHOTO and credited;
 * - every quotation on screen is verbatim from the declaration (Xinhua / gov.cn) or the Chinese MFA
 *   readout, and is labelled with its source; the declaration and the readout are separate cards.
 *
 * All text goes through tx(), so the layout check can draw every scene once off-screen and test
 * each text box against the safe zone and the minimum size (LAYOUT_CHECKS["n2."]).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { K, type Assets } from '../paper';
import { F, clamp, prog, easeOut, easeInOut, onTwos, MONO, BARLOW, wrap, width, withAlpha } from '../draw';
import { SCENES, LAYOUT_CHECKS, PLAY, STAGE, header, noteLine, pop, torn, strokePartial, cueOf, type SceneFn, type Box, type XTimeline } from '../discover/scenes';

const C = () => K.C;
const MUTED = () => K.brand.mix(C().ink, C().ivory, 0.35);
const QUOTE = (px: number) => `italic 500 ${px}px "Playfair Display"`;
const TEXT_R = F.RAIL;   // right edge for text that may sit below the rail line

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
function label(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, kind: 'ink' | 'signal' | 'ivory' = 'ink', size = 28, seed = 57) {
  const tw = width(ctx, s, MONO(size), size * 0.12), padX = size * 0.7, h = size * 1.9;
  K.piece(ctx, K.rect(x, y, tw + padX * 2, h, { seed }), { kind, lift: 0.18 });
  tx(ctx, s, x + padX, y + h * 0.5 + 1, { font: MONO(size), px: size, tracking: size * 0.12, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
function chip(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, kind: 'signal' | 'ink' | 'ivory', align: 'left' | 'center' = 'left', seed = 7) {
  const tw = width(ctx, s, MONO(28), 3), padX = 18, h = 50, x0 = align === 'center' ? x - (tw + padX * 2) / 2 : x;
  K.piece(ctx, K.rect(x0, y, tw + padX * 2, h, { seed }), { kind, lift: 0.25 });
  tx(ctx, s, x0 + padX, y + h / 2 + 1, { font: MONO(28), px: 28, tracking: 3, baseline: 'middle', color: kind === 'ink' ? C().ivory : C().ink });
  return tw + padX * 2;
}
/** Large Playfair lines, scaled down to fit the column; one line can carry a highlight. */
function bigLines(ctx: CanvasRenderingContext2D, lines: string[], at: (i: number) => number, t: number, o: { max: number; y0: number; hl?: string; hlAt?: number; color?: string; hlSeed?: number }) {
  const ts = onTwos(t), maxW = TEXT_R - F.M - 10;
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
/** A wrapped quotation; phrases in hl are highlighted (word by word, merged per line) from their cue on. */
function quote(ctx: CanvasRenderingContext2D, text: string, x: number, y0: number, maxW: number, px: number, lh: number, t: number, at: number, hl: { t: string; at: number }[] = []) {
  const f = QUOTE(px), space = width(ctx, ' ', f), words = text.split(' ');
  // greedy layout
  const pos: { w: string; x: number; line: number; width: number }[] = []; let line = 0, cx = 0;
  for (const w of words) { const ww = width(ctx, w, f); if (cx > 0 && cx + ww > maxW) { line++; cx = 0; } pos.push({ w, x: cx, line, width: ww }); cx += ww + space; }
  // highlights
  const lower = words.map((w) => w.toLowerCase());
  for (const h of hl) {
    const hw = h.t.toLowerCase().split(' ');
    for (let i = 0; i + hw.length <= words.length; i++) if (hw.every((w, k) => lower[i + k] === w)) {
      const hp = easeInOut(prog(t, h.at, h.at + 0.45)); if (hp <= 0) break;
      const seg = pos.slice(i, i + hw.length), lines = [...new Set(seg.map((p) => p.line))];
      lines.forEach((ln, k) => { const ps = seg.filter((p) => p.line === ln), a = ps[0].x, b = ps[ps.length - 1].x + ps[ps.length - 1].width, yy = y0 + ln * lh; const frac = clamp(hp * lines.length - k); if (frac > 0) K.highlight(ctx, x + a - 8, yy - px * 0.82, (b - a + 16) * frac, px * 1.08, 70 + i + k); });
      break;
    }
  }
  const n = line + 1;
  for (let ln = 0; ln < n; ln++) {
    const u = easeOut(prog(onTwos(t), at + ln * 0.12, at + ln * 0.12 + 0.35)), s = pos.filter((p) => p.line === ln).map((p) => p.w).join(' ');
    withAlpha(ctx, u, () => tx(ctx, s, x, y0 + ln * lh, { font: f, px, id: `quote line ${ln}` }));
  }
  return n;
}
function quoteLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, px: number) { return wrap(ctx, text, QUOTE(px), maxW).length; }
function tick(ctx: CanvasRenderingContext2D, x: number, y: number, s = 26) {
  ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.35); ctx.lineTo(x + s * 0.35, y); ctx.lineTo(x + s, y - s * 0.8); ctx.stroke(); ctx.restore();
}
const rot = (ctx: CanvasRenderingContext2D, cx: number, cy: number, a: number, fn: () => void) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.translate(-cx, -cy); fn(); ctx.restore(); };

// ---------------------------------------------------------------- scenes
const point: SceneFn = (ctx, t, s, T, _A, _M, t0) => {
  header(ctx, s, t, t0);
  const ts = onTwos(t), key = `p${s.n}`;
  // progress: four torn squares, the current one in signal yellow
  withAlpha(ctx, easeOut(prog(ts, t0 + 0.2, t0 + 0.5)), () => {
    for (let k = 1; k <= 4; k++) {
      const x = F.M + (k - 1) * 74, y = 392, kind = k === s.n ? 'signal' : k < s.n ? 'ink' : 'shade';
      K.piece(ctx, K.rect(x, y, 58, 58, { seed: 400 + k }), { kind, lift: 0.2, texSeed: 401 + k });
      tx(ctx, String(k), x + 29, y + 31, { font: BARLOW(40), px: 40, align: 'center', baseline: 'middle', color: k < s.n ? C().ivory : C().ink });
    }
  });
  // the numeral
  pop(ctx, easeOut(prog(ts, t0 + 0.25, t0 + 0.6)), 150, 680, () => tx(ctx, String(s.n), F.M - 6, 810, { font: BARLOW(330), px: 330, color: C().ink }));
  // keyword chips
  s.chips.forEach((c: any, j: number) => {
    const at = cueOf(T, `s.${key}.chips.${j}.cue`), u = easeOut(prog(ts, at - 0.1, at + 0.25)), y = 540 + j * 82;
    pop(ctx, u, 520, y + 25, () => chip(ctx, c.t, 290, y, j === 0 ? 'signal' : 'ink', 'left', 410 + j));
  });
  // the quotation card
  const px = quoteLines(ctx, s.quote, 800, 40) <= 6 ? 40 : 36, lh = Math.round(px * 1.34), n = quoteLines(ctx, s.quote, 800, px);
  const top = 850, h = 110 + n * lh, qa = cueOf(T, `s.${key}.quoteCue`);
  pop(ctx, easeOut(prog(ts, qa - 0.25, qa + 0.15)), 496, top + h / 2, () => {
    K.piece(ctx, K.rect(F.M, top, TEXT_R - F.M, h, { top: true, bottom: true, amp: 4, seed: 420 + s.n }), { kind: 'ivory', lift: 0.5, texSeed: 421 + s.n });
    K.piece(ctx, K.rect(F.M, top + 14, 12, h - 28, { seed: 430 }), { kind: 'signal', lift: 0.05 });
    tx(ctx, 'FROM THE DECLARATION', 96, top + 52, { font: MONO(28), px: 28, tracking: 3, color: MUTED() });
    quote(ctx, s.quote, 96, top + 52 + lh + 4, 800, px, lh, t, qa);
  });
  noteLine(ctx, s.source, easeOut(prog(t, qa, qa + 0.4)));
};

const N2: Record<string, SceneFn> = {
  hook(ctx, t, s, T, A, _M, t0) {
    void t0;
    const ts = onTwos(t), d = DATA!, cw = 300, ch = 380, gap = 28, y = 236;
    d.portraits.forEach((p: any, i: number) => {
      const at = cueOf(T, `s.hook.portraitCues.${i}`), x = F.M + i * (cw + gap), a0 = i === 0 ? 0 : at - 0.1, u = easeOut(prog(ts, a0, a0 + 0.55));   // the first portrait is already arriving on frame 0
      pop(ctx, u, x + cw / 2, y + ch / 2, () => rot(ctx, x + cw / 2, y + ch / 2, [-0.014, 0.008, 0.015][i], () => {
        if (A) K.piece(ctx, K.rect(x, y, cw, ch, { top: true, bottom: true, amp: 5, seed: 90 + i * 7 }), { image: A.portraits[p.key], lift: 0.6, imageAlign: [0.5, 0.5] });
        label(ctx, d.photoTag, x + 12, y + 12, 'ivory', 28, 58 + i);
        label(ctx, p.name, x, y + ch + 14, 'ink', 28, 61 + i);
      }));
    });
    const hc = cueOf(T, 's.hook.headlineCue');
    const size = Math.min(92, Math.floor(92 * (TEXT_R - F.M - 10) / width(ctx, s.headline, PLAY(92)))), hy = 790;
    const hp = easeInOut(prog(t, hc + 0.3, hc + 0.8)), pre = s.headline.slice(0, s.headline.indexOf(s.headlineHighlight));
    if (hp > 0) { const hx = F.M + width(ctx, pre, PLAY(size)), hw = width(ctx, s.headlineHighlight, PLAY(size)); ctx.save(); ctx.beginPath(); ctx.rect(hx - 14, hy - size, (hw + 28) * hp, size * 1.4); ctx.clip(); K.highlight(ctx, hx - 10, hy - size * 0.8, hw + 20, size, 21); ctx.restore(); }
    const hu = easeOut(prog(ts, hc - 0.1, hc + 0.3));
    withAlpha(ctx, hu, () => tx(ctx, s.headline, F.M, hy + (1 - hu) * 14, { font: PLAY(size), px: size }));
    const dc = cueOf(T, 's.hook.declCue');
    pop(ctx, easeOut(prog(ts, dc - 0.1, dc + 0.25)), 250, 905, () => chip(ctx, s.declChip, F.M, 880, 'ink', 'left', 22));
    const cc = cueOf(T, 's.hook.countCue'), cu = easeOut(prog(ts, cc - 0.1, cc + 0.3));
    pop(ctx, cu, 190, 1140, () => {
      K.piece(ctx, torn(190, 1140, 135, 23, 16), { kind: 'signal', lift: 0.55, texSeed: 24 });
      tx(ctx, s.count, 190, 1215, { font: BARLOW(230), px: 230, align: 'center' });
    });
    pop(ctx, easeOut(prog(ts, cc + 0.15, cc + 0.5)), 560, 1140, () => tx(ctx, s.countLabel, 360, 1170, { font: BARLOW(96), px: 96 }));
    const pn = cueOf(T, 's.hook.portraitCues.2');
    withAlpha(ctx, easeOut(prog(t, pn, pn + 0.4)), () => tx(ctx, d.photoNote, F.M, STAGE.bottom - 4, { font: MONO(28), px: 28, tracking: 1, color: MUTED(), id: 'photo note' }));
  },
  meeting(ctx, t, s, T, A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), d = DATA!;
    d.portraits.forEach((p: any, i: number) => {
      const at = cueOf(T, `s.meeting.rowCues.${i}`), y = 420 + i * 150, u = easeOut(prog(ts, at - 0.15, at + 0.3));
      pop(ctx, u, 300, y + 65, () => {
        if (A) K.piece(ctx, K.rect(F.M, y, 130, 130, { seed: 500 + i }), { image: A.portraits[p.key], lift: 0.45, imageAlign: [0.5, 0.35] });
        tx(ctx, p.name, 212, y + 66, { font: BARLOW(66), px: 66 });
        tx(ctx, `${p.country} · ${d.photoTag}`, 214, y + 112, { font: MONO(28), px: 28, tracking: 2, color: MUTED() });
      });
    });
    const fc = cueOf(T, 's.meeting.firstCue'), fp = easeInOut(prog(t, fc, fc + 0.45)), fw = width(ctx, s.first, BARLOW(130));
    if (fp > 0) { ctx.save(); ctx.beginPath(); ctx.rect(F.M - 20, 900, (fw + 50) * fp, 140); ctx.clip(); K.highlight(ctx, F.M - 12, 922, fw + 26, 120, 31); ctx.restore(); }
    withAlpha(ctx, easeOut(prog(ts, fc - 0.1, fc + 0.25)), () => {
      tx(ctx, s.first, F.M, 1030, { font: BARLOW(130), px: 130 });
      tx(ctx, s.firstLabel, F.M, 1120, { font: BARLOW(72), px: 72 });
    });
    const cr = wrap(ctx, d.credits, `400 28px "Inter"`, TEXT_R - F.M - 4);
    withAlpha(ctx, easeOut(prog(t, t0 + 0.8, t0 + 1.2)), () => cr.forEach((l, i) => tx(ctx, l, F.M, 1222 + i * 38, { font: `400 28px "Inter"`, px: 28, color: MUTED(), id: `credits ${i}` })));
    noteLine(ctx, s.source, easeOut(prog(t, fc, fc + 0.4)));
  },
  declaration(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), x = 110, y = 410, w = 800, h = 900;
    pop(ctx, easeOut(prog(ts, t0 + 0.15, t0 + 0.5)), x + w / 2, y + h / 2, () => rot(ctx, x + w / 2, y + h / 2, -0.018, () => {
      K.piece(ctx, K.rect(x, y, w, h, { top: true, amp: 4, seed: 600 }), { kind: 'ivory', lift: 0.75, texSeed: 601 });
      tx(ctx, s.docDate, x + 48, y + 72, { font: MONO(28), px: 28, tracking: 2, color: MUTED() });
      ctx.fillStyle = C().ink; ctx.fillRect(x + 48, y + 100, w - 96, 3);
      const tl = wrap(ctx, s.docTitle, PLAY(46), w - 96);
      tl.forEach((l, i) => tx(ctx, l, x + 48, y + 170 + i * 58, { font: PLAY(46), px: 46, id: `doc title ${i}` }));
      const by = y + 170 + tl.length * 58; ctx.fillStyle = C().ink; ctx.fillRect(x + 48, by - 10, w - 96, 3);
      for (let k = 0; k < 4; k++) {
        const ly = by + 70 + k * 112;
        tx(ctx, `${k + 1}.`, x + 48, ly + 20, { font: BARLOW(52), px: 52 });
        ctx.save(); ctx.fillStyle = K.inkA(0.16);
        ctx.fillRect(x + 120, ly - 8, w - 180 - (k % 2) * 60, 16); ctx.fillRect(x + 120, ly + 22, w - 300 + (k % 3) * 50, 16);
        ctx.restore();
      }
    }));
    const sc = cueOf(T, 's.declaration.stampCue');
    pop(ctx, easeOut(prog(ts, sc - 0.1, sc + 0.25)), 600, 1240, () => rot(ctx, 600, 1240, -0.07, () => chip(ctx, s.stamp, 600, 1215, 'signal', 'center', 602)));
    noteLine(ctx, s.source, easeOut(prog(t, t0 + 0.5, t0 + 0.9)));
  },
  p1: point, p2: point, p3: point, p4: point,
  pivot(ctx, t, s, T, _A, _M, t0) {
    K.piece(ctx, K.rect(-40, 236, 1160, 1150, { top: true, bottom: true, amp: 10, seed: 700 }), { kind: 'ink', lift: 0.4, texSeed: 701 });
    const hc = cueOf(T, 's.pivot.highlightCue');
    bigLines(ctx, s.lines, (i) => (i < 2 ? t0 + 0.15 + i * 0.35 : hc - 0.35), t, { max: 124, y0: 660, hl: s.highlight, hlAt: hc - 0.2, color: C().ivory, hlSeed: 702 });
  },
  missing(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t), nc = cueOf(T, 's.missing.neitherCue');
    // card A: the declaration
    pop(ctx, easeOut(prog(ts, t0 + 0.15, t0 + 0.5)), 496, 580, () => {
      K.piece(ctx, K.rect(F.M, 400, TEXT_R - F.M, 360, { top: true, amp: 4, seed: 800 }), { kind: 'ivory', lift: 0.5, texSeed: 801 });
      label(ctx, s.declLabel, 80, 420, 'ink', 28, 802);
      s.rows.forEach((r: any, i: number) => {
        const at = cueOf(T, `s.missing.rows.${i}.cue`), y = 590 + i * 120, u = easeOut(prog(ts, t0 + 0.4 + i * 0.25, t0 + 0.75 + i * 0.25));   // the rows arrive with the card; the stamps wait for the words
        withAlpha(ctx, u, () => tx(ctx, r.t, 96, y, { font: BARLOW(84), px: 84 }));
        const su = easeOut(prog(ts, at + 0.5, at + 0.8));
        pop(ctx, su, 720, y - 30, () => rot(ctx, 720, y - 30, [-0.05, 0.04][i], () => chip(ctx, s.absent, 720, y - 58, 'ink', 'center', 803 + i)));
        const lu = easeInOut(prog(t, nc + 0.2 + i * 0.15, nc + 0.6 + i * 0.15));
        if (lu > 0) { ctx.save(); ctx.strokeStyle = C().signal; ctx.lineWidth = 10; ctx.lineCap = 'round'; strokePartial(ctx, [[96, y + 18], [96 + width(ctx, r.t, BARLOW(84)), y + 18]], lu); ctx.restore(); }
      });
    });
    // card B: the separate readout
    const rc = cueOf(T, 's.missing.readoutCue'), px = 36, lh = 48, n = quoteLines(ctx, s.readout, 800, px), top = 800, h = 120 + n * lh;
    pop(ctx, easeOut(prog(ts, rc - 0.25, rc + 0.15)), 496, top + h / 2, () => {
      K.piece(ctx, K.rect(F.M, top, TEXT_R - F.M, h, { top: true, bottom: true, amp: 4, seed: 810 }), { kind: 'ivory', lift: 0.55, texSeed: 811 });
      K.piece(ctx, K.rect(F.M, top + 14, 12, h - 28, { seed: 812 }), { kind: 'signal', lift: 0.05 });
      label(ctx, s.readoutLabel, 80, top + 20, 'ink', 28, 813);
      const hl = s.readoutHl.map((x: any, i: number) => ({ t: x.t, at: cueOf(T, `s.missing.readoutHl.${i}.cue`) }));
      quote(ctx, s.readout, 96, top + 20 + 54 + lh, 800, px, lh, t, rc + 0.1, hl);
    });
    pop(ctx, easeOut(prog(ts, nc - 0.1, nc + 0.25)), 496, top + h + 46, () => chip(ctx, s.neither, 496, top + h + 22, 'signal', 'center', 820));
    noteLine(ctx, s.source, easeOut(prog(t, rc, rc + 0.4)));
  },
  question(ctx, t, s, T, _A, _M, t0) {
    const hc = cueOf(T, 's.question.highlightCue');
    bigLines(ctx, s.lines, (i) => (i === 0 ? t0 + 0.1 : hc - 0.2), t, { max: 120, y0: 760, hl: s.highlight, hlAt: hc + 0.1, hlSeed: 901 });
  },
  verdict(ctx, t, s, T, _A, _M, t0) {
    header(ctx, s, t, t0);
    const ts = onTwos(t);
    pop(ctx, easeOut(prog(ts, t0 + 0.15, t0 + 0.5)), 496, 560, () => {
      K.piece(ctx, K.rect(F.M, 400, TEXT_R - F.M, 300, { top: true, amp: 4, seed: 1000 }), { kind: 'ivory', lift: 0.5, texSeed: 1001 });
      label(ctx, s.paperLabel, 80, 420, 'ink', 28, 1002);
      s.points.forEach((p: string, i: number) => {
        const x = 96 + (i % 2) * 420, y = 560 + Math.floor(i / 2) * 80;
        tick(ctx, x, y - 4); tx(ctx, p, x + 46, y, { font: MONO(30), px: 30, tracking: 2 });
      });
    });
    const mc = cueOf(T, 's.verdict.momentCue');
    pop(ctx, easeOut(prog(ts, mc - 0.1, mc + 0.25)), 496, 755, () => chip(ctx, s.moment, 496, 730, 'signal', 'center', 1003));
    const ac = cueOf(T, 's.verdict.arrowCue');
    ctx.save(); ctx.strokeStyle = C().ink; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([14, 12]);
    strokePartial(ctx, [[496, 810], [496, 960]], easeOut(prog(t, ac, ac + 0.6))); ctx.setLineDash([]);
    const au = easeOut(prog(t, ac + 0.45, ac + 0.65)); if (au > 0) { ctx.globalAlpha = au; ctx.beginPath(); ctx.moveTo(470, 935); ctx.lineTo(496, 965); ctx.lineTo(522, 935); ctx.stroke(); }
    ctx.restore();
    const cc = cueOf(T, 's.verdict.actionCue');
    pop(ctx, easeOut(prog(ts, cc - 0.2, cc + 0.2)), 496, 1100, () => {
      K.piece(ctx, K.rect(156, 985, 680, 250, { left: true, right: true, amp: 5, seed: 1010 }), { kind: 'ivory', lift: 0.6, texSeed: 1011 });
      tx(ctx, s.actionLabel, 496, 1080, { font: BARLOW(84), px: 84, align: 'center' });
      tx(ctx, '?', 496, 1210, { font: BARLOW(120), px: 120, align: 'center' });
    });
    const ch = cueOf(T, 's.verdict.challengeCue');
    pop(ctx, easeOut(prog(ts, ch - 0.1, ch + 0.25)), 496, 1280, () => chip(ctx, s.challenge, 496, 1258, 'ink', 'center', 1012));
  },
  close(ctx, t, s, T) {
    const hc = cueOf(T, 's.close.highlightCue');
    bigLines(ctx, s.lines.map((l: any) => l.t), (i) => cueOf(T, `s.close.lines.${i}.cue`) - 0.15, t, { max: 104, y0: 720, hl: s.highlight, hlAt: hc - 0.3, hlSeed: 1101 });
  },
};

// ---------------------------------------------------------------- registration
let DATA: any = null;
export function registerN2(d: any) {
  DATA = d;
  for (const [k, fn] of Object.entries(N2)) SCENES[`n2.${k}`] = fn;
  LAYOUT_CHECKS['n2.'] = (ctx, data) => {
    // draw every scene once, fully revealed, off-screen, recording each text box
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!, T = { cue: new Proxy({}, { get: () => 0 }), scenes: [], hit: 1e9, end: 1e9, tearOut: [1e9, 1e9] } as unknown as XTimeline;
    REC = [];
    try {
      for (const name of Object.keys(data.scenes)) {
        const start = REC.length;
        N2[name](x, 100, data.scenes[name], T, null as unknown as Assets, { rings: [] }, 0, 100);
        for (const b of REC.slice(start)) b.id = `${name}: ${b.id}`;
      }
      return REC;
    } finally { REC = null; void ctx; }
  };
}
