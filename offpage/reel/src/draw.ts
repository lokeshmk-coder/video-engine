/**
 * OFFPAGE Reel: one editorial paper-collage page, revealed piece by piece under a slow camera,
 * then the brand outro. layout() measures the copy once; drawFrame() is a pure function of time.
 *
 * Page coordinates are the 1080x1920 output frame at camera scale 1. Every piece of text sits
 * inside the 9:16 safe zone of brand/formats.mjs, and nothing is smaller than STANDARDS.text.minPx.
 */
import { K, BRAND, type Assets } from './paper';
import type { ReelData, Line } from './reels';
import type { Timeline, Subtitle } from './timeline';

export const W = 1080, H = 1920;
const F = { M: 56, R: 1024, RAIL: 936 };                 // margins; right edge of anything below the rail line (y > 900)
const SAFE = { top: 130, bottom: Math.round(H * 0.78), railY: 900 };
const MIN_PX: number = BRAND.STANDARDS.text.minPx;

// ---------- timing helpers ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const STEP = 1 / (BRAND.STYLE.cadence.fps / BRAND.STYLE.cadence.stepOn);   // paper moves "on twos"
const onTwos = (t: number) => Math.floor(t / STEP + 1e-6) * STEP;

// ---------- type ----------
const font = (role: string, px: number) => BRAND.cssFont(role, px);
const MONO = (px: number) => `500 ${px}px "IBM Plex Mono"`;
const INTER = (px: number, w = 400) => `${w} ${px}px "Inter"`;
const BARLOW = (px: number) => `800 ${px}px "Barlow Condensed"`;

function wrap(ctx: CanvasRenderingContext2D, text: string, f: string, maxW: number): string[] {
  ctx.save(); ctx.font = f;
  const out: string[] = []; let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxW || !line) line = next; else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  ctx.restore();
  return out;
}
const width = (ctx: CanvasRenderingContext2D, s: string, f: string, tracking = 0) => { ctx.save(); ctx.font = f; ctx.letterSpacing = `${tracking}px`; const w = ctx.measureText(s).width; ctx.restore(); return w; };

/** A box recorded for QA: every piece of text with its font size. */
export type TextBox = { id: string; x: number; y: number; w: number; h: number; px: number };

export type Layout = ReturnType<typeof layout>;
export function layout(ctx: CanvasRenderingContext2D, reel: ReelData) {
  const c = reel.copy, boxes: TextBox[] = [], problems0: string[] = [];
  const box = (id: string, x: number, baseline: number, w: number, px: number) => boxes.push({ id, x, y: baseline - px * 0.8, w, h: px, px });

  // masthead
  const badge = { x: F.M, y: 132, size: 28 };
  const bw = width(ctx, c.badge, font('ui', badge.size), badge.size * 0.02) + badge.size * 1.2;
  box('badge', badge.x, badge.y + 34, bw, badge.size);
  const dateline = { x: F.R, y: 166, size: 28, tracking: 3 };
  const dw = width(ctx, c.dateline, MONO(28), 3);
  box('dateline', F.R - dw, 166, dw, 28);
  const rule1 = 200, strap = { x: F.M, y: 244, size: 28, tracking: 3 }, rule2 = 266;
  box('strap', F.M, 244, width(ctx, c.strap, MONO(28), 3), 28);

  // headline: Barlow Condensed ExtraBold, fitted to the column
  const tracking = -1;
  const at100 = Math.max(...c.headline.map((l) => width(ctx, l.t, BARLOW(100), tracking)));
  const hs = Math.min(124, Math.floor((F.R - F.M) / at100 * 100));
  const hlh = Math.round(hs * 0.98), hy0 = rule2 + 18 + Math.round(hs * 0.72);
  const headline = c.headline.map((l, i) => ({ ...l, x: F.M, y: hy0 + i * hlh, w: width(ctx, l.t, BARLOW(hs), tracking) }));
  headline.forEach((l, i) => box(`headline-${i}`, l.x, l.y, l.w, hs));

  // summary (silent reels only: in a narrated reel the narration carries it)
  const sPx = 30, sLh = 40, sLines = c.summary ? wrap(ctx, c.summary, INTER(sPx), F.RAIL - F.M - 2) : [];
  const sy0 = headline[headline.length - 1].y + Math.round(hs * 0.2) + 36;
  const summary = sLines.map((t, i) => ({ t, x: F.M, y: sy0 + i * sLh }));
  summary.forEach((l, i) => box(`summary-${i}`, l.x, l.y, width(ctx, l.t, INTER(sPx)), sPx));
  const afterTop = summary.length ? summary[summary.length - 1].y : headline[headline.length - 1].y + Math.round(hs * 0.2) - 10;

  // portraits on an ink band
  const cardW = 278, cardH = 214, gap = Math.floor((F.RAIL - F.M - cardW * 3) / 2);
  const pTop = afterTop + 50;
  const cards = reel.portraits.map((p, i) => ({ ...p, x: F.M + i * (cardW + gap), y: pTop - (p.key === 'xi' ? 8 : 0), w: cardW, h: cardH, rot: [-0.012, 0.006, 0.013][i] }));
  const cY = pTop + cardH + 40, nY = cY + 44;
  const names = cards.map((p) => {
    const cw = width(ctx, p.country, MONO(28), 2), nPx = Math.min(46, Math.floor(46 * cardW / Math.max(cardW, width(ctx, p.name, BARLOW(46), 0))));
    box(`country-${p.key}`, p.x, cY, cw, 28); box(`name-${p.key}`, p.x, nY, width(ctx, p.name, BARLOW(nPx)), nPx);
    return { key: p.key, x: p.x, country: p.country, name: p.name, cY, nY, nPx };
  });
  const tagSize = 28;
  cards.forEach((p) => box(`tag-${p.key}`, p.x - 8 + 19.6, p.y - 27 + 26.6 + 11, width(ctx, c.photoTag, MONO(tagSize), tagSize * 0.12) + tagSize * 1.4, tagSize));
  const noteY = nY + 38;
  box('photo-note', F.M, noteY, width(ctx, c.photoNote, INTER(28)), 28);
  const band = { top: pTop - 32, bottom: noteY + 18 };

  // WHAT TO WATCH: a torn ivory note
  const wTop = band.bottom + 16, pad = 20, wPx = 30, wLh = 40;
  let y = wTop + pad + 53;                                   // under the title label
  const groups = c.watch.groups.map((g) => {
    y += 36; const label = { t: g.label, y };
    box(`watch-label-${g.label}`, F.M + pad, y, width(ctx, g.label, MONO(28), 2), 28);
    const lines = g.lines.flatMap((ln: Line) => wrap(ctx, ln.t, INTER(wPx, 500), F.RAIL - F.M - pad * 2).map((t) => ({ t, hl: Array.isArray(ln.hl) ? ln.hl : [], src: ln.t })));
    const placed = lines.map((ln) => { y += wLh; box(`watch-${ln.t.slice(0, 18)}`, F.M + pad, y, width(ctx, ln.t, INTER(wPx, 500)), wPx); return { ...ln, y }; });
    y += 4;
    return { label, lines: placed };
  });
  const watch = { x: F.M, top: wTop, w: F.RAIL - F.M, bottom: y + pad - 4, pad, title: { t: c.watch.title, y: wTop + pad } };

  // credits
  const crPx = 28, crLh = 34;
  const credits = wrap(ctx, c.credits, INTER(crPx), F.RAIL - F.M - 2).map((t, i) => ({ t, y: watch.bottom + 30 + i * crLh }));
  credits.forEach((l, i) => box(`credits-${i}`, F.M, l.y, width(ctx, l.t, INTER(crPx)), crPx));

  // subtitles: one line, centred in the column left of the action rail, on its own ink strip
  const subPx: number = reel.subtitles?.px ?? 44, subMaxW = F.RAIL - F.M - 40;
  const subs = { px: subPx, cx: Math.round((F.M + F.RAIL) / 2), y: SAFE.bottom - Math.round(subPx * 0.42), maxW: subMaxW, font: INTER(subPx, 600) };
  box('subtitle-zone', F.M + 20, subs.y, subMaxW, subPx);
  const lastText = credits.length ? credits[credits.length - 1].y : watch.bottom;
  if (subs.y - subPx * 0.8 - 28 < lastText + 8) problems0.push(`subtitle zone (top ${Math.round(subs.y - subPx * 0.8 - 28)}) overlaps the page text (bottom ${Math.round(lastText + 8)})`);

  // safe-zone and size checks (also run by scripts/verify.mjs)
  const problems: string[] = [...problems0];
  for (const b of boxes) {
    if (b.px < MIN_PX) problems.push(`${b.id}: ${b.px}px < ${MIN_PX}px`);
    if (b.y < SAFE.top || b.y + b.h > SAFE.bottom) problems.push(`${b.id}: y ${Math.round(b.y)}-${Math.round(b.y + b.h)} outside ${SAFE.top}-${SAFE.bottom}`);
    if (b.x < 40 || b.x + b.w > 1040) problems.push(`${b.id}: x ${Math.round(b.x)}-${Math.round(b.x + b.w)} outside 40-1040`);
    if (b.y + b.h > SAFE.railY && b.x + b.w > F.RAIL) problems.push(`${b.id}: under the action rail (x ${Math.round(b.x + b.w)} > ${F.RAIL})`);
  }
  return { badge, dateline, rule1, strap, rule2, hs, headline, sPx, summary, cards, names, noteY, band, watch, groups, credits, crPx, subs, boxes, problems };
}

// ---------- drawing ----------
const C = () => K.C;

/**
 * Camera: a slow pull-back anchored at the top centre of the page, so the page always fills the
 * frame. No push-in at the end: the layout uses the safe zone to its edge, and any scale above 1
 * would move text out of it. Deeper layers (the portrait band) drift a little for parallax.
 */
function camera(t: number, tm: Timeline) {
  const cam = tm.camera, p = easeInOut(prog(t, 0, cam.settle)), s = lerp(cam.startScale, 1, p);
  return (ctx: CanvasRenderingContext2D, depth = 0) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(540, depth * (1 - p) * 140); ctx.scale(s, s); ctx.translate(-540, 0);
  };
}

function inkLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: 'ink' | 'ivory') {
  const tw = width(ctx, text, MONO(size), size * 0.12), padX = size * 0.7, h = size * 1.9;
  K.piece(ctx, K.rect(x, y, tw + padX * 2, h, { seed: 57 }), { kind: fill, lift: 0.15 });
  K.text(ctx, text, x + padX, y + h * 0.5 + 1, { font: MONO(size), tracking: size * 0.12, baseline: 'middle', color: fill === 'ink' ? C().ivory : C().ink });
  return { w: tw + padX * 2, h };
}

function withAlpha(ctx: CanvasRenderingContext2D, a: number, fn: () => void) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(a); fn(); ctx.restore(); }

/** One line of the watch note, highlighting the listed words in signal yellow. */
function watchLine(ctx: CanvasRenderingContext2D, text: string, hl: string[], x: number, y: number, px: number, seed: number) {
  const f = INTER(px, 500);
  for (const word of hl) {
    const i = text.indexOf(word); if (i < 0) continue;
    const x0 = x + width(ctx, text.slice(0, i), f), w = width(ctx, word, f);
    K.highlight(ctx, x0 - 6, y - px * 0.86, w + 12, px * 1.12, seed + i);
  }
  K.text(ctx, text, x, y, { font: f, color: C().ink });
}

/** preview: the review mark; cover: no subtitles (a still for the Reel cover) */
export type DrawOptions = { preview?: boolean; cover?: boolean };

/** Subtitle chunk on its own torn ink strip, in screen space (the camera never moves it). */
function subtitle(ctx: CanvasRenderingContext2D, s: Subtitle, i: number, L: { subs: Layout["subs"] }, a: number) {
  const S = L.subs, f = S.font, tw = width(ctx, s.text, f), padX = 22, h = S.px * 1.5, x0 = S.cx - tw / 2;
  withAlpha(ctx, a, () => {
    K.piece(ctx, K.rect(x0 - padX, S.y - S.px * 1.08, tw + padX * 2, h, { left: true, right: true, amp: 4, seed: 300 + i }), { kind: 'ink', lift: 0.3, texSeed: 31 });
    for (const p of s.hl) {
      const k = s.text.toLowerCase().indexOf(p.toLowerCase());
      if (k < 0) continue;
      const px = x0 + width(ctx, s.text.slice(0, k), f), pw = width(ctx, s.text.slice(k, k + p.length), f);
      K.highlight(ctx, px - 5, S.y - S.px * 0.86, pw + 10, S.px * 1.06, 400 + i);
    }
    // the text, word by word in one pass: highlighted phrases in ink on yellow, the rest in ivory
    let x = x0;
    const marks = s.hl.map((p) => { const k = s.text.toLowerCase().indexOf(p.toLowerCase()); return [k, k + p.length]; }).filter(([k]) => k >= 0);
    for (let j = 0; j < s.text.length;) {
      const m = marks.find(([a0]) => a0 === j), stop = m ? m[1] : Math.min(...marks.map(([a0]) => a0).filter((a0) => a0 > j), s.text.length);
      const run = s.text.slice(j, stop);
      K.text(ctx, run, x, S.y, { font: f, color: m ? C().ink : C().ivory });
      x += width(ctx, run, f); j = stop;
    }
  });
}

export function drawFrame(ctx: CanvasRenderingContext2D, t: number, reel: ReelData, L: Layout, A: Assets, T: Timeline, subs: Subtitle[], o: DrawOptions = {}) {
  const tm = T, c = reel.copy, ts = onTwos(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;

  // ---- outro ----
  if (t >= tm.outro) {
    ctx.clearRect(0, 0, W, H);
    window.OFFPAGE_BUMPERS.outro.draw(ctx, A, t - tm.outro, { seconds: tm.seconds - tm.outro });
    // Reels: the brand outro's footer is light paper exactly where Instagram writes its white caption.
    // Cover it with a torn ink sheet (approved 2026-11-16); the outro module itself is not changed.
    K.piece(ctx, K.shape([{ x: -40, y: 1556, torn: true, amp: 12, core: 12, seed: 205 }, { x: 1120, y: 1538 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
    if (o.preview) previewMark(ctx);
    return;
  }

  const cam = camera(t, tm);
  cam(ctx);
  // page
  ctx.fillStyle = C().ivory; ctx.fillRect(-200, -200, W + 400, H + 400);
  ctx.drawImage(K.texture(W, H, 'ivory', 61), 0, 0);
  // Ink paper behind the app's own interface (white text): a torn strip above the safe zone, and a
  // torn sheet under it, where Instagram puts the username, caption and audio line. No copy goes there.
  K.piece(ctx, K.shape([{ x: -40, y: -60 }, { x: 1120, y: -60 }, { x: 1120, y: 100, torn: true, amp: 7, core: 8, seed: 201 }, { x: -40, y: 108 }]), { kind: 'ink', lift: 0.35, texSeed: 5 });
  K.piece(ctx, K.shape([{ x: -40, y: 1548, torn: true, amp: 12, core: 12, seed: 203 }, { x: 1120, y: 1532 }, { x: 1120, y: 2000 }, { x: -40, y: 2000 }]), { kind: 'ink', lift: 0.5, texSeed: 9 });
  // signal-yellow torn corner, lower right (decoration)
  K.piece(ctx, K.shape([{ x: 760, y: 2000 }, { x: 840, y: 1870, torn: true, amp: 14, core: 12, seed: 33 }, { x: 1120, y: 1740 }, { x: 1120, y: 2000 }]), { kind: 'signal', lift: 0.6, texSeed: 4 });

  // masthead
  K.badge(ctx, c.badge, L.badge.x, L.badge.y, { size: L.badge.size });
  const dn = Math.round(easeOut(prog(ts, tm.dateline[0], tm.dateline[1])) * c.dateline.length);
  if (dn > 0) K.text(ctx, c.dateline.slice(0, dn), L.dateline.x - width(ctx, c.dateline, MONO(28), 3), L.dateline.y, { font: MONO(28), tracking: 3, color: C().ink });
  ctx.fillStyle = C().ink; ctx.fillRect(F.M, L.rule1, F.R - F.M, 4);
  withAlpha(ctx, easeOut(prog(t, tm.strap[0], tm.strap[1])), () => K.text(ctx, c.strap, L.strap.x, L.strap.y, { font: MONO(28), tracking: 3, color: C().ink }));
  withAlpha(ctx, easeOut(prog(t, tm.strap[0], tm.strap[1])), () => { ctx.fillStyle = C().ink; ctx.fillRect(F.M, L.rule2, F.R - F.M, 1.5); });

  // headline: each line is stamped down; the highlight strip runs in under ONE ROOM.
  L.headline.forEach((ln, i) => {
    const u = easeOut(prog(ts, tm.headline[i], tm.headline[i] + 0.25));
    if (ln.hl) {
      const hp = easeInOut(prog(t, tm.highlight[0], tm.highlight[1]));
      if (hp > 0) {
        const padX = L.hs * 0.09, top = ln.y - L.hs * 0.84, hgt = L.hs * 1.0, fullW = ln.w + padX * 2;
        ctx.save(); ctx.beginPath(); ctx.rect(ln.x - padX - 10, top - 20, fullW * hp + 20, hgt + 40); ctx.clip();
        K.highlight(ctx, ln.x - padX, top, fullW, hgt, 5);
        ctx.restore();
      }
    }
    withAlpha(ctx, u, () => {
      const s = 1.06 - 0.06 * u;
      ctx.save(); ctx.translate(ln.x, ln.y); ctx.scale(s, s);
      K.text(ctx, ln.t, 0, 0, { font: BARLOW(L.hs), tracking: -1, color: C().ink });
      ctx.restore();
    });
  });

  // portrait band (ink) and portraits, slightly deeper for parallax
  cam(ctx, 0.02);
  const bandU = easeOut(prog(ts, tm.portraits[0] - 0.3, tm.portraits[0] + 0.1));
  if (bandU > 0) {
    const dy = (1 - bandU) * 60;
    K.piece(ctx, K.shape([{ x: -40, y: L.band.top + 10 + dy, torn: true, amp: 12, core: 12, seed: 71 }, { x: 1120, y: L.band.top - 8 + dy }, { x: 1120, y: L.band.bottom + 6 + dy, torn: true, amp: 10, core: 10, seed: 73 }, { x: -40, y: L.band.bottom - 6 + dy }]), { kind: 'ink', lift: 0.45, texSeed: 7 });
  }
  L.cards.forEach((p, i) => {
    const u = easeOut(prog(ts, tm.portraits[i], tm.portraits[i] + 0.55));
    if (u <= 0) return;
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, dy = (1 - u) * 80, rot = p.rot + (1 - u) * (i % 2 ? 0.05 : -0.05);
    withAlpha(ctx, Math.min(1, u * 2.5), () => {
      ctx.save(); ctx.translate(cx, cy + dy); ctx.rotate(rot); ctx.translate(-cx, -cy);
      K.piece(ctx, K.rect(p.x, p.y, p.w, p.h, { top: true, bottom: true, amp: 5, seed: 90 + i * 7 }), { image: A.portraits[p.key], lift: 0.75 - 0.45 * u, imageAlign: [0.5, 0.5] });
      inkLabel(ctx, c.photoTag, p.x - 8, p.y - 27, 28, 'ink');   // straddles the top-left corner: over background, never a face
      ctx.restore();
    });
    const nu = easeOut(prog(t, tm.portraits[i] + tm.portraitNameDelay, tm.portraits[i] + tm.portraitNameDelay + 0.35));
    const n = L.names[i];
    withAlpha(ctx, nu, () => {
      K.text(ctx, n.country, n.x, n.cY + (1 - nu) * 8, { font: MONO(28), tracking: 2, color: K.brand.DERIVED.paper.shade2 });
      K.text(ctx, n.name, n.x, n.nY + (1 - nu) * 8, { font: BARLOW(n.nPx), color: C().ivory });
    });
  });
  withAlpha(ctx, easeOut(prog(t, tm.photoNote, tm.photoNote + 0.35)), () => K.text(ctx, c.photoNote, F.M, L.noteY, { font: INTER(28), color: C().ivory }));
  cam(ctx);

  // WHAT TO WATCH note
  const wu = easeOut(prog(ts, tm.watch, tm.watch + 0.45));
  if (wu > 0) {
    const Wt = L.watch, dy = (1 - wu) * 50;
    ctx.save(); ctx.translate(0, dy);
    withAlpha(ctx, Math.min(1, wu * 2.5), () => {
      K.piece(ctx, K.shape([{ x: Wt.x, y: Wt.top, torn: true, amp: 7, core: 9, seed: 81 }, { x: Wt.x + Wt.w, y: Wt.top + 4 }, { x: Wt.x + Wt.w + 2, y: Wt.bottom, torn: true, amp: 7, core: 9, seed: 83 }, { x: Wt.x - 2, y: Wt.bottom - 3 }]), { kind: 'ivory', lift: 0.85 - 0.5 * wu, texSeed: 21 });
      inkLabel(ctx, Wt.title.t, Wt.x + Wt.pad, Wt.title.y, 28, 'ink');
    });
    let k = 0;
    L.groups.forEach((g, gi) => {
      g.lines.forEach((ln, li) => {
        const at = tm.watchLines[Math.min(k, tm.watchLines.length - 1)]; k++;
        const lu = easeOut(prog(t, at, at + 0.3));
        if (li === 0) withAlpha(ctx, lu, () => K.text(ctx, g.label.t, Wt.x + Wt.pad, g.label.y, { font: MONO(28), tracking: 2, color: K.brand.mix(C().ink, C().ivory, 0.35) }));
        withAlpha(ctx, lu, () => watchLine(ctx, ln.t, ln.hl, Wt.x + Wt.pad, ln.y, 30, 40 + gi * 10 + li));
      });
    });
    ctx.restore();
  }

  // credits
  withAlpha(ctx, easeOut(prog(t, tm.credits, tm.credits + 0.5)), () => L.credits.forEach((l) => K.text(ctx, l.t, F.M, l.y, { font: INTER(L.crPx), color: K.brand.mix(C().ink, C().ivory, 0.25) })));

  // subtitles (screen space)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const si = subs.findIndex((s) => t >= s.start && t < s.end);
  if (si >= 0 && t < tm.tearOut[0] && !o.cover) subtitle(ctx, subs[si], si, L, Math.min(1, (t - subs[si].start) / 0.08));

  // tear out: an ink sheet rises over the page, its top edge torn
  const tu = prog(ts, tm.tearOut[0], tm.tearOut[1]);
  if (tu > 0) {
    const y = lerp(H + 80, -120, easeInOut(tu));
    K.piece(ctx, K.shape([{ x: -40, y: y + 60, torn: true, amp: 26, core: 18, seed: 151 }, { x: 1120, y }, { x: 1120, y: H + 200 }, { x: -40, y: H + 200 }]), { kind: 'ink', lift: 0.9, texSeed: 43 });
  }
  if (o.preview) previewMark(ctx);
}

function previewMark(ctx: CanvasRenderingContext2D) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const s = 'PREVIEW · NOT FOR PUBLICATION', f = MONO(22);
  ctx.font = f; const w = ctx.measureText(s).width + 24;
  ctx.fillStyle = 'rgba(23,23,23,0.72)'; ctx.fillRect(540 - w / 2, 46, w, 36);
  ctx.fillStyle = '#F1CC3D'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 540, 65);
  ctx.restore();
}

/** Shared with other OFFPAGE compositions (src/discover/). */
export { F, SAFE, clamp, lerp, prog, easeOut, easeInOut, onTwos, MONO, INTER, BARLOW, wrap, width, inkLabel, withAlpha, subtitle, previewMark };
