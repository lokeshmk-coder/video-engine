/*
 * LONG-FORM (16:9) OVERLAYS — rig v2, "Inside Your Phone" long-form episodes.
 * DOM over the WebGL canvas, every update(t) a pure function of t (no CSS
 * transitions), same palette / fonts / shadow as ui/overlays-v2.js.
 * No burned-in captions in long-form: these are the on-screen KEY CALLOUTS
 * (facts, labels, numbers), chapter cards and diagrams. Layout is in 1920x1080
 * page px; configs keep key info left of x = 1824 (right 5 %) and above
 * y = 950 (bottom 12 %: player controls / end screen).
 *
 *   chapterCard   "01 · THE QR CODE" — number gold, title white, rule draws in
 *   callout       kicker + lines ({gold}) + optional items revealed at times
 *   addressCard   UPI ID chip -> dotted line -> locked, blurred account card
 *   stepDiagram   ① DEBIT -> ② CREDIT nodes with an order arrow
 *   calendarFlip  page flips TODAY -> NEXT DAY
 *   tag           boxed label (optional flicker / stamp-in / rotation)
 *   crossMark     big red ✕ drawn with two bars
 *   journeyStrip  row of stops lighting in sequence
 *   requestCard   generic payment-request card, stamped at `stampAt`
 *   heroText      big Bebas line(s), pop-in
 */
import { PHONE2 } from './series-v2.js';
import { clamp01, easeOut, env } from '../core/util.js';

const P = PHONE2.palette, F = PHONE2.fonts;
const SHADOW = '0 2px 4px rgba(5,9,20,0.9), 0 0 16px rgba(5,9,20,0.7)';
const BIG_SHADOW = '0 4px 6px rgba(5,9,20,0.9), 0 0 30px rgba(5,9,20,0.85)';
const BED = 'radial-gradient(ellipse 70% 70% at 50% 50%, rgba(5,9,20,0.78) 0%, rgba(5,9,20,0.5) 55%, rgba(5,9,20,0) 100%)';
const visible = (t, o) => t >= o.start && t <= o.end;

function layer(mountEl, z) {
  const d = document.createElement('div');
  Object.assign(d.style, { position: 'absolute', inset: '0', zIndex: String(z), pointerEvents: 'none' });
  mountEl.appendChild(d);
  return d;
}
/** '{gold} plain {gold}' -> spans; '|' = line break */
function rich(el, text, gold = P.gold) {
  for (const part of String(text).split(/(\{[^}]*\}|\[[^\]]*\]|\|)/)) {
    if (!part) continue;
    if (part === '|') { el.appendChild(document.createElement('br')); continue; }
    const s = document.createElement('span');
    if (part[0] === '{') { s.textContent = part.slice(1, -1); s.style.color = gold; }
    else if (part[0] === '[') { s.textContent = part.slice(1, -1); s.style.color = P.red; }
    else s.textContent = part;
    el.appendChild(s);
  }
  return el;
}
/** in/out: fade + rise; returns eased 0..1 entry for extra motion */
function inOut(el, t, o, rise = 18, fi = 0.3, fo = 0.3) {
  if (!visible(t, o)) { el.style.opacity = '0'; return 0; }
  const e = easeOut((t - o.start) / fi);
  el.style.opacity = String(Math.min(e, clamp01((o.end - t) / fo)));
  el.style.transform = `translateY(${(rise * (1 - e)).toFixed(2)}px)`;
  return e;
}
function place(el, o, defX = 120, defY = 200) {
  const s = { position: 'absolute' };
  if (o.right != null) s.right = o.right + 'px'; else s.left = (o.x != null ? o.x : defX) + 'px';
  if (o.bottom != null) s.bottom = o.bottom + 'px'; else s.top = (o.y != null ? o.y : defY) + 'px';
  if (o.width) s.width = o.width + 'px';
  Object.assign(el.style, s);
}
// icons drawn with CSS (the bundled faces have no ✓ / ✕ glyphs)
function icon(kind, size, color) {
  const d = document.createElement('span');
  Object.assign(d.style, { display: 'inline-block', position: 'relative', width: size + 'px', height: size + 'px', marginRight: Math.round(size * 0.45) + 'px', verticalAlign: '-0.12em', flex: '0 0 auto' });
  const bar = (w, h, x, y, rot, c) => {
    const b = document.createElement('span');
    Object.assign(b.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', background: c, borderRadius: h + 'px', transform: `rotate(${rot}deg)`, transformOrigin: '0 50%', boxShadow: `0 0 10px ${c}` });
    d.appendChild(b);
  };
  const s = size, th = Math.max(4, Math.round(s * 0.16));
  if (kind === 'check') { bar(s * 0.42, th, s * 0.1, s * 0.5, 45, color || P.gold); bar(s * 0.78, th, s * 0.36, s * 0.78, -55, color || P.gold); }
  else if (kind === 'cross') { bar(s * 1.05, th, s * 0.13, s * 0.1, 45, color || P.red); bar(s * 1.05, th, s * 0.13, s * 0.85, -45, color || P.red); }
  else if (kind === 'dot') { const c = document.createElement('span'); Object.assign(c.style, { position: 'absolute', left: s * 0.3 + 'px', top: s * 0.3 + 'px', width: s * 0.4 + 'px', height: s * 0.4 + 'px', borderRadius: '50%', background: color || P.gold }); d.appendChild(c); }
  else if (kind === 'phone') {             // phone outline
    Object.assign(d.style, { width: Math.round(s * 0.62) + 'px', border: `${th * 0.7}px solid ${color || P.white}`, borderRadius: Math.round(s * 0.12) + 'px', boxSizing: 'border-box' });
    const n = document.createElement('span'); Object.assign(n.style, { position: 'absolute', left: '30%', right: '30%', bottom: '8%', height: th * 0.6 + 'px', background: color || P.white, borderRadius: '2px' }); d.appendChild(n);
  } else if (kind === 'sim') {             // SIM card: clipped corner + gold chip
    Object.assign(d.style, { width: Math.round(s * 0.76) + 'px', background: color || P.white, clipPath: 'polygon(0 0, 68% 0, 100% 26%, 100% 100%, 0 100%)', borderRadius: '4px' });
    const c = document.createElement('span'); Object.assign(c.style, { position: 'absolute', left: '22%', top: '38%', width: '56%', height: '40%', background: P.gold, borderRadius: '3px', outline: '2px solid #0b1530' }); d.appendChild(c);
  } else if (typeof kind === 'string') {   // a number / short glyph in a ring (digit >= 36 px: the ring grows to fit)
    const rs = Math.max(s, 58), bw = Math.max(3, Math.round(rs * 0.08));
    Object.assign(d.style, { width: rs + 'px', height: rs + 'px', border: `${bw}px solid ${color || P.gold}`, borderRadius: '50%', boxSizing: 'border-box', textAlign: 'center',
      fontFamily: F.caption, fontWeight: '700', fontSize: Math.max(36, Math.round(rs * 0.62)) + 'px', lineHeight: (rs - 2 * bw) + 'px', color: color || P.gold });
    d.textContent = kind;
  }
  return d;
}

// ---------------------------------------------------------------- chapter card
/** { type:'chapterCard', start, end (<= start + 2.5), num:'01', title:'THE QR CODE', x=120, y=700 } */
export class ChapterCard {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    place(this.el, o, 120, 690);
    Object.assign(this.el.style, { padding: '34px 60px 34px 44px', marginLeft: '-44px', background: 'radial-gradient(ellipse 80% 80% at 30% 50%, rgba(5,9,20,0.72) 0%, rgba(5,9,20,0.4) 55%, rgba(5,9,20,0) 100%)' });
    this.kick = document.createElement('div');
    Object.assign(this.kick.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '38px', letterSpacing: '8px', color: P.dim, textShadow: SHADOW });
    this.kick.textContent = 'CHAPTER';
    this.row = document.createElement('div');
    Object.assign(this.row.style, { fontFamily: F.title, fontSize: (o.size || 132) + 'px', lineHeight: '0.95', letterSpacing: '3px', whiteSpace: 'nowrap', textShadow: BIG_SHADOW });
    const n = document.createElement('span'); n.textContent = o.num; n.style.color = P.gold;
    const dot = document.createElement('span'); dot.textContent = ' · '; dot.style.color = P.gold;
    const tt = document.createElement('span'); tt.textContent = o.title.toUpperCase(); tt.style.color = P.white;
    this.row.append(n, dot, tt);
    this.rule = document.createElement('div');
    Object.assign(this.rule.style, { height: '7px', width: '100%', marginTop: '12px', background: P.gold, borderRadius: '4px', transformOrigin: '0 50%', boxShadow: `0 0 18px ${P.goldGlow}` });
    this.el.append(this.kick, this.row, this.rule);
    layer(mountEl, 24).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    const lt = t - o.start, e = easeOut(lt / 0.35);
    this.el.style.opacity = String(Math.min(e, clamp01((o.end - t) / 0.35)));
    this.row.style.transform = `translateX(${(-40 * (1 - e)).toFixed(2)}px)`;
    this.rule.style.transform = `scaleX(${easeOut((lt - 0.15) / 0.6).toFixed(4)})`;
  }
}

// ---------------------------------------------------------------- callout
/**
 * { type:'callout', start, end, x, y | right, bottom, width, align, kicker, text ('{gold}' '[red]' '|'),
 *   size = 64, kickerSize = 30, items: [{ at, text, icon: 'check'|'cross'|'dot'|'1'.., size }], itemSize = 50, bed = true }
 */
export class Callout {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    place(this.el, o);
    Object.assign(this.el.style, { textAlign: o.align || 'left', opacity: '0' });
    this.inner = document.createElement('div');
    Object.assign(this.inner.style, { display: 'inline-block', textAlign: o.align || 'left', padding: '30px 56px', margin: '-30px -56px', background: o.bed === false ? 'none' : BED });
    this.el.appendChild(this.inner);
    if (o.kicker) {
      const k = document.createElement('div'); rich(k, o.kicker);
      Object.assign(k.style, { fontFamily: F.caption, fontWeight: '700', fontSize: (o.kickerSize || 36) + 'px', letterSpacing: '6px', color: P.dim, textShadow: SHADOW, marginBottom: '6px', textTransform: 'uppercase' });
      this.inner.appendChild(k);
    }
    if (o.text) {
      const m = document.createElement('div'); rich(m, o.text);
      Object.assign(m.style, { fontFamily: o.font === 'title' ? F.title : F.caption, fontWeight: o.font === 'title' ? '400' : '700', fontSize: (o.size || 64) + 'px', lineHeight: o.font === 'title' ? '0.95' : '1.08',
        letterSpacing: o.font === 'title' ? '2px' : '0.5px', color: P.white, textShadow: o.font === 'title' ? BIG_SHADOW : SHADOW, textTransform: o.upper === false ? 'none' : 'uppercase' });
      if (o.mono) Object.assign(m.style, { fontFamily: F.mono, textTransform: 'none', letterSpacing: '0' });
      this.inner.appendChild(m);
    }
    this.items = (o.items || []).map((it) => {
      const r = document.createElement('div');
      const sz = it.size || o.itemSize || 50;
      Object.assign(r.style, { display: 'flex', alignItems: 'center', justifyContent: o.align === 'center' ? 'center' : 'flex-start', marginTop: (o.itemGap != null ? o.itemGap : 14) + 'px',
        fontFamily: F.caption, fontWeight: '700', fontSize: sz + 'px', lineHeight: '1.05', color: P.white, textShadow: SHADOW, textTransform: 'uppercase', letterSpacing: '0.5px', opacity: '0' });
      for (const k of [].concat(it.icon || [])) r.appendChild(icon(k, Math.round(sz * 0.8), it.iconColor));
      r.appendChild(rich(document.createElement('span'), it.text));
      this.inner.appendChild(r);
      return { it, r };
    });
    layer(mountEl, o.z || 18).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    inOut(this.el, t, o, o.rise != null ? o.rise : 18);
    for (const { it, r } of this.items) {
      const a = it.at != null ? it.at : o.start, e = easeOut((t - a) / 0.3);
      r.style.opacity = String(t < a ? 0 : e);
      r.style.transform = `translateX(${(-24 * (1 - e)).toFixed(2)}px)`;
      if (it.dimAt != null) r.style.opacity = String((t < a ? 0 : e) * (1 - 0.6 * clamp01((t - it.dimAt) / 0.3)));
    }
  }
}

// ---------------------------------------------------------------- address card (CH1)
/**
 * { type:'addressCard', start, end, x=150, y=330, lineAt, cardAt, labelAt,
 *   id:'murugan.tea@bank', account:'●●●● ●●●● 4821', label:'Address, not account number' }
 */
export class AddressCard {
  constructor(mountEl, o) {
    this.o = o;
    const x0 = o.x != null ? o.x : 150, y0 = o.y != null ? o.y : 330;
    this.root = document.createElement('div');
    Object.assign(this.root.style, { position: 'absolute', left: '0', top: '0', width: '1920px', height: '1080px', opacity: '0' });
    // left: the UPI ID chip
    this.chip = document.createElement('div');
    Object.assign(this.chip.style, { position: 'absolute', left: x0 + 'px', top: y0 + 'px', padding: '22px 34px 20px', borderRadius: '18px', background: 'rgba(7,13,31,0.88)',
      border: `3px solid ${P.gold}`, boxShadow: `0 0 34px ${P.goldGlow}, inset 0 0 18px rgba(255,182,39,0.18)` });
    const k = document.createElement('div'); k.textContent = 'UPI ID';
    Object.assign(k.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '38px', letterSpacing: '6px', color: P.dim, marginBottom: '4px' });
    const id = document.createElement('div'); id.textContent = o.id || 'murugan.tea@bank';
    Object.assign(id.style, { fontFamily: F.mono, fontWeight: '700', fontSize: '58px', color: P.gold, whiteSpace: 'nowrap', textShadow: '0 0 18px rgba(255,182,39,0.45)' });
    this.chip.append(k, id);
    // right: the locked, blurred account card
    const cx = x0 + 930, cy = y0 - 40;
    this.card = document.createElement('div');
    Object.assign(this.card.style, { position: 'absolute', left: cx + 'px', top: cy + 'px', width: '640px', height: '300px', borderRadius: '26px', overflow: 'hidden',
      background: 'linear-gradient(135deg, #1a2a55 0%, #0d1838 60%, #0a1230 100%)', border: '2px solid rgba(214,224,240,0.28)', boxShadow: '0 20px 60px rgba(0,0,0,0.55)', opacity: '0' });
    const body = document.createElement('div');
    Object.assign(body.style, { position: 'absolute', inset: '0', padding: '40px 46px', filter: 'blur(7px)', opacity: '0.85' });
    const l1 = document.createElement('div'); l1.textContent = 'Account no.';
    Object.assign(l1.style, { fontFamily: F.caption, fontWeight: '600', fontSize: '38px', color: P.dim });
    const l2 = document.createElement('div'); l2.textContent = o.account || '●●●● ●●●● 4821';
    Object.assign(l2.style, { fontFamily: F.mono, fontWeight: '700', fontSize: '54px', color: P.white, margin: '6px 0 26px', letterSpacing: '2px' });
    const l3 = document.createElement('div'); l3.textContent = 'Bank: hidden';
    Object.assign(l3.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '44px', color: P.white });
    body.append(l1, l2, l3);
    this.card.appendChild(body);
    // lock badge on top of the blur (sharp)
    this.lock = document.createElement('div');
    Object.assign(this.lock.style, { position: 'absolute', left: '50%', top: '50%', width: '120px', height: '120px', marginLeft: '-60px', marginTop: '-60px', borderRadius: '50%',
      background: 'rgba(5,9,20,0.82)', border: `4px solid ${P.gold}`, boxShadow: `0 0 30px ${P.goldGlow}` });
    const shackle = document.createElement('div');
    Object.assign(shackle.style, { position: 'absolute', left: '38px', top: '22px', width: '44px', height: '40px', border: `8px solid ${P.gold}`, borderBottom: 'none', borderRadius: '26px 26px 0 0', boxSizing: 'border-box' });
    const lbody = document.createElement('div');
    Object.assign(lbody.style, { position: 'absolute', left: '30px', top: '56px', width: '60px', height: '44px', background: P.gold, borderRadius: '8px' });
    this.lock.append(shackle, lbody);
    this.card.appendChild(this.lock);
    // dotted line chip -> card (SVG, draws itself)
    const chipW = 600;
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    Object.assign(this.svg.style, { position: 'absolute', left: '0', top: '0', width: '1920px', height: '1080px', overflow: 'visible' });
    this.svg.setAttribute('viewBox', '0 0 1920 1080');
    const xA = x0 + chipW + 20, yA = y0 + 66, xB = cx - 24, yB = cy + 150;
    this.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    this.path.setAttribute('d', `M ${xA} ${yA} C ${xA + 120} ${yA}, ${xB - 140} ${yB}, ${xB} ${yB}`);
    Object.assign(this.path.style, { fill: 'none', stroke: P.gold, strokeWidth: '7', strokeLinecap: 'round', strokeDasharray: '2 20', filter: 'drop-shadow(0 0 6px rgba(255,182,39,0.7))' });
    this.head = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    this.head.setAttribute('r', '11'); this.head.style.fill = P.gold;
    this.svg.append(this.path, this.head);
    this.len = null;
    // label under it all
    this.label = document.createElement('div');
    rich(this.label, o.label || 'Address, {not} account number');
    Object.assign(this.label.style, { position: 'absolute', left: x0 + 'px', top: (cy + 360) + 'px', width: (cx + 640 - x0) + 'px', textAlign: 'center', fontFamily: F.title, fontSize: '96px', letterSpacing: '2px', color: P.white, textShadow: BIG_SHADOW, opacity: '0', textTransform: 'uppercase' });
    this.root.append(this.svg, this.chip, this.card, this.label);
    layer(mountEl, 18).appendChild(this.root);
    this.ends = [xA, yA, xB, yB];
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.root.style.opacity = '0'; return; }
    this.root.style.opacity = String(env(t, o.start, o.end, 0.3, 0.35));
    const ce = easeOut((t - o.start) / 0.35);
    this.chip.style.transform = `scale(${(0.9 + 0.1 * ce).toFixed(4)})`;
    if (this.len == null) this.len = this.path.getTotalLength();
    const u = easeOut(clamp01((t - o.lineAt) / 0.9));
    this.path.style.strokeDasharray = `2 20`;
    this.path.style.opacity = u > 0 ? '1' : '0';
    // reveal by clipping the dash pattern with a growing mask: dashoffset trick on a solid copy is not
    // needed — draw the visible part only
    this.path.setAttribute('stroke-dasharray', '2 20');
    this.path.style.strokeDasharray = `${Array.from({ length: Math.ceil(this.len * u / 22) }, () => '2 20').join(' ')} 0 ${this.len + 40}`;
    const p = this.path.getPointAtLength(this.len * u);
    this.head.setAttribute('cx', p.x); this.head.setAttribute('cy', p.y);
    this.head.style.opacity = u > 0 && u < 1 ? '1' : '0';
    const c = easeOut((t - o.cardAt) / 0.4);
    this.card.style.opacity = String(c);
    this.card.style.transform = `translateX(${(30 * (1 - c)).toFixed(2)}px)`;
    const lk = Math.sin(Math.PI * clamp01((t - o.cardAt - 0.3) / 0.4));
    this.lock.style.transform = `scale(${(1 + 0.15 * lk).toFixed(4)})`;
    const l = easeOut((t - o.labelAt) / 0.35);
    this.label.style.opacity = String(l);
    this.label.style.transform = `translateY(${(20 * (1 - l)).toFixed(2)}px)`;
  }
}

// ---------------------------------------------------------------- step diagram (CH5)
/**
 * { type:'stepDiagram', start, end, y = 150, steps: [{ x, num, title, sub, color: 'red'|'gold', at }], arrowAt, arrowLabel }
 * Two nodes; the arrow between them draws at arrowAt (shows the ORDER).
 */
export class StepDiagram {
  constructor(mountEl, o) {
    this.o = o;
    this.root = document.createElement('div');
    Object.assign(this.root.style, { position: 'absolute', inset: '0', opacity: '0' });
    const y = o.y != null ? o.y : 150;
    this.nodes = o.steps.map((s) => {
      const col = s.color === 'red' ? P.red : P.gold;
      const n = document.createElement('div');
      Object.assign(n.style, { position: 'absolute', left: (s.x - 260) + 'px', top: y + 'px', width: '520px', textAlign: 'center', opacity: '0' });
      const badge = document.createElement('div');
      Object.assign(badge.style, { display: 'inline-flex', alignItems: 'center', gap: '18px', padding: '14px 34px 12px', borderRadius: '16px', background: 'rgba(7,13,31,0.86)', border: `4px solid ${col}`,
        boxShadow: `0 0 36px ${s.color === 'red' ? 'rgba(255,77,77,0.55)' : P.goldGlow}` });
      badge.appendChild(icon(s.num, 66, col));
      const tt = document.createElement('span'); tt.textContent = s.title;
      Object.assign(tt.style, { fontFamily: F.title, fontSize: '104px', lineHeight: '1', color: col, letterSpacing: '3px' });
      badge.appendChild(tt);
      const sub = document.createElement('div'); sub.textContent = s.sub;
      Object.assign(sub.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '48px', color: P.white, textShadow: SHADOW, marginTop: '14px', letterSpacing: '1px', textTransform: 'uppercase' });
      n.append(badge, sub);
      this.root.appendChild(n);
      return { s, n };
    });
    // arrow
    const [a, b] = o.steps;
    this.arrow = document.createElement('div');
    const ax = a.x + 250, bx = b.x - 250, ay = y + 62;
    Object.assign(this.arrow.style, { position: 'absolute', left: ax + 'px', top: ay + 'px', width: (bx - ax) + 'px', height: '12px', transformOrigin: '0 50%' });
    const shaft = document.createElement('div');
    Object.assign(shaft.style, { position: 'absolute', left: '0', right: '30px', top: '0', height: '12px', borderRadius: '6px', background: `linear-gradient(90deg, ${P.red}, ${P.gold})`, boxShadow: `0 0 20px ${P.goldGlow}` });
    const headEl = document.createElement('div');
    Object.assign(headEl.style, { position: 'absolute', right: '-6px', top: '-22px', width: '0', height: '0', borderTop: '28px solid transparent', borderBottom: '28px solid transparent', borderLeft: `46px solid ${P.gold}` });
    this.arrow.append(shaft, headEl);
    if (o.arrowLabel) {
      const al = document.createElement('div'); al.textContent = o.arrowLabel;
      Object.assign(al.style, { position: 'absolute', left: '0', right: '0', top: '-62px', textAlign: 'center', fontFamily: F.caption, fontWeight: '700', fontSize: '38px', letterSpacing: '4px', color: P.white, textShadow: SHADOW });
      this.arrow.appendChild(al);
    }
    this.root.appendChild(this.arrow);
    layer(mountEl, 18).appendChild(this.root);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.root.style.opacity = '0'; return; }
    this.root.style.opacity = String(env(t, o.start, o.end, 0.25, 0.35));
    for (const { s, n } of this.nodes) {
      const e = easeOut((t - s.at) / 0.35);
      n.style.opacity = String(t < s.at ? 0 : e);
      n.style.transform = `translateY(${(26 * (1 - e)).toFixed(2)}px) scale(${(0.92 + 0.08 * e).toFixed(4)})`;
    }
    const u = easeOut((t - o.arrowAt) / 0.6);
    this.arrow.style.opacity = t < o.arrowAt ? '0' : '1';
    this.arrow.style.transform = `scaleX(${u.toFixed(4)})`;
  }
}

// ---------------------------------------------------------------- calendar flip (CH7)
/** { type:'calendarFlip', start, end, x, y, flipAt, from:'TODAY', to:'NEXT DAY', label? } */
export class CalendarFlip {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    place(this.el, o, 1300, 220);
    Object.assign(this.el.style, { width: '380px', height: '400px', perspective: '1400px', opacity: '0' });
    const card = (txt, gold) => {
      const c = document.createElement('div');
      Object.assign(c.style, { position: 'absolute', left: '0', top: '60px', width: '380px', height: '340px', borderRadius: '24px', background: gold ? '#151f40' : '#111a36', border: `4px solid ${gold ? P.gold : 'rgba(214,224,240,0.4)'}`,
        boxShadow: gold ? `0 0 40px ${P.goldGlow}` : '0 16px 40px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', backfaceVisibility: 'hidden', transformOrigin: '50% 0' });
      const s = document.createElement('div'); s.textContent = txt;
      Object.assign(s.style, { fontFamily: F.title, fontSize: '110px', lineHeight: '0.9', textAlign: 'center', color: gold ? P.gold : P.white, letterSpacing: '3px', padding: '0 20px' });
      c.appendChild(s);
      return c;
    };
    this.back = card(o.to || 'NEXT DAY', true);
    this.front = card(o.from || 'TODAY', false);
    // binding rings
    const bind = document.createElement('div');
    Object.assign(bind.style, { position: 'absolute', left: '0', top: '30px', width: '380px', height: '56px', borderRadius: '20px 20px 0 0', background: P.red, zIndex: '3' });
    for (const x of [80, 280]) { const r = document.createElement('div'); Object.assign(r.style, { position: 'absolute', left: x + 'px', top: '-26px', width: '22px', height: '58px', borderRadius: '11px', background: '#d6dcea' }); bind.appendChild(r); }
    this.el.append(this.back, this.front, bind);
    layer(mountEl, 18).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    inOut(this.el, t, o, 20);
    const u = clamp01((t - o.flipAt) / 0.7), e = u * u * (3 - 2 * u);
    this.front.style.transform = `rotateX(${(-180 * e).toFixed(2)}deg)`;
    this.front.style.opacity = e < 0.5 ? '1' : '0';
    this.back.style.opacity = e >= 0.5 ? '1' : '0';
    this.back.style.transform = `scale(${(1 + 0.06 * Math.sin(Math.PI * clamp01((t - o.flipAt - 0.6) / 0.4))).toFixed(4)})`;
  }
}

// ---------------------------------------------------------------- tag / stamp
/**
 * { type:'tag', start, end, x, y | right, bottom, text, color: 'red'|'gold'|'white', size = 64, font: 'title'|'caption',
 *   flicker: [a, b] (glitchy on/off window), stamp: true (slams in), rotate (deg), box = true, sub }
 */
export class Tag {
  constructor(mountEl, o) {
    this.o = o;
    const col = o.color === 'red' ? P.red : o.color === 'white' ? P.white : P.gold;
    this.el = document.createElement('div');
    place(this.el, o, 800, 300);
    Object.assign(this.el.style, { opacity: '0', textAlign: 'center' });
    this.box = document.createElement('div');
    Object.assign(this.box.style, { display: 'inline-block', padding: o.box === false ? '0' : '12px 34px 8px', border: o.box === false ? 'none' : `${o.border || 6}px solid ${col}`, borderRadius: '14px',
      background: o.box === false ? 'none' : 'rgba(7,13,31,0.8)', fontFamily: o.font === 'caption' ? F.caption : F.title, fontWeight: o.font === 'caption' ? '700' : '400',
      fontSize: (o.size || 64) + 'px', lineHeight: '1', letterSpacing: '4px', color: col, whiteSpace: 'nowrap', textTransform: 'uppercase',
      textShadow: `${BIG_SHADOW}, 0 0 26px ${o.color === 'red' ? 'rgba(255,77,77,0.6)' : P.goldGlow}`,
      boxShadow: o.box === false ? 'none' : `0 0 30px ${o.color === 'red' ? 'rgba(255,77,77,0.45)' : P.goldGlow}` });
    rich(this.box, o.text);
    this.el.appendChild(this.box);
    if (o.sub) {
      const s = document.createElement('div'); rich(s, o.sub);
      Object.assign(s.style, { fontFamily: F.caption, fontWeight: '700', fontSize: (o.subSize || 40) + 'px', color: P.white, textShadow: SHADOW, marginTop: '12px', letterSpacing: '1px', textTransform: 'uppercase' });
      this.el.appendChild(s);
    }
    layer(mountEl, o.z || 20).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    const lt = t - o.start;
    let a = Math.min(easeOut(lt / (o.stamp ? 0.12 : 0.25)), clamp01((o.end - t) / 0.3));
    if (o.flicker && t >= o.flicker[0] && t <= o.flicker[1]) {
      const k = Math.floor((t - o.flicker[0]) * 30);                    // per-frame glitch, deterministic
      const h = Math.sin(k * 12.9898) * 43758.5453; a *= (h - Math.floor(h)) > 0.35 ? 1 : 0.15;
      this.el.style.transform = `translateX(${((((h * 7) % 1) - 0.5) * 14).toFixed(1)}px) rotate(${o.rotate || 0}deg)`;
    } else {
      const s = o.stamp ? 1 + 0.6 * (1 - easeOut(lt / 0.18)) : 1;
      this.el.style.transform = `scale(${s.toFixed(4)}) rotate(${o.rotate || 0}deg)`;
    }
    this.el.style.opacity = String(a);
  }
}

// ---------------------------------------------------------------- big red cross
/** { type:'crossMark', start, end, cx, cy, size = 420 } — two red bars draw in, then hold */
export class CrossMark {
  constructor(mountEl, o) {
    this.o = o;
    const s = o.size || 420;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', left: (o.cx - s / 2) + 'px', top: (o.cy - s / 2) + 'px', width: s + 'px', height: s + 'px', opacity: '0' });
    this.bars = [45, -45].map((r) => {
      const b = document.createElement('div');
      Object.assign(b.style, { position: 'absolute', left: (-s * 0.06) + 'px', top: (s / 2 - s * 0.06) + 'px', width: (s * 1.12) + 'px', height: (s * 0.12) + 'px', background: P.red, borderRadius: (s * 0.06) + 'px',
        transform: `rotate(${r}deg) scaleX(0)`, boxShadow: '0 0 40px rgba(255,77,77,0.8), 0 0 90px rgba(255,77,77,0.45)' });
      this.el.appendChild(b); return { b, r };
    });
    layer(mountEl, 22).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(clamp01((o.end - t) / 0.3));
    this.bars.forEach(({ b, r }, i) => { b.style.transform = `rotate(${r}deg) scaleX(${easeOut((t - o.start - i * 0.14) / 0.2).toFixed(4)})`; });
  }
}

// ---------------------------------------------------------------- journey strip (CH6 recap)
/** { type:'journeyStrip', start, end, y = 820, x0 = 120, x1 = 1780, stops: [{ label, at }], size = 40 } */
export class JourneyStrip {
  constructor(mountEl, o) {
    this.o = o;
    const x0 = o.x0 || 120, x1 = o.x1 || 1780, y = o.y || 820, n = o.stops.length;
    this.root = document.createElement('div');
    Object.assign(this.root.style, { position: 'absolute', left: (x0 - 60) + 'px', top: (y - 70) + 'px', width: (x1 - x0 + 120) + 'px', height: '190px', opacity: '0',
      background: 'radial-gradient(ellipse 60% 70% at 50% 50%, rgba(5,9,20,0.75) 0%, rgba(5,9,20,0.45) 60%, rgba(5,9,20,0) 100%)' });
    this.line = document.createElement('div');
    Object.assign(this.line.style, { position: 'absolute', left: '60px', top: '68px', height: '6px', width: (x1 - x0) + 'px', background: 'rgba(214,224,240,0.22)', borderRadius: '3px' });
    this.fill = document.createElement('div');
    Object.assign(this.fill.style, { position: 'absolute', left: '0', top: '0', bottom: '0', width: '0', background: P.gold, borderRadius: '3px', boxShadow: `0 0 14px ${P.goldGlow}` });
    this.line.appendChild(this.fill);
    this.root.appendChild(this.line);
    this.stops = o.stops.map((s, i) => {
      const x = 60 + (x1 - x0) * (i / (n - 1));
      const dot = document.createElement('div');
      Object.assign(dot.style, { position: 'absolute', left: (x - 15) + 'px', top: '56px', width: '30px', height: '30px', borderRadius: '50%', background: '#1a2647', border: '4px solid rgba(214,224,240,0.4)', boxSizing: 'border-box' });
      const lab = document.createElement('div'); lab.textContent = s.label;
      Object.assign(lab.style, { position: 'absolute', left: (x - 110) + 'px', width: '220px', top: '100px', textAlign: 'center', fontFamily: F.caption, fontWeight: '700', fontSize: (o.size || 38) + 'px', lineHeight: '1', color: P.dim, textShadow: SHADOW, textTransform: 'uppercase' });
      this.root.append(dot, lab);
      return { s, dot, lab, x };
    });
    layer(mountEl, 18).appendChild(this.root);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.root.style.opacity = '0'; return; }
    this.root.style.opacity = String(env(t, o.start, o.end, 0.3, 0.4));
    let reach = 0;
    this.stops.forEach(({ s, dot, lab, x }, i) => {
      const e = easeOut((t - s.at) / 0.25), on = t >= s.at;
      dot.style.background = on ? P.gold : '#1a2647';
      dot.style.borderColor = on ? P.gold : 'rgba(214,224,240,0.4)';
      dot.style.boxShadow = on ? `0 0 ${Math.round(10 + 20 * (1 - e))}px ${P.goldGlow}` : 'none';
      dot.style.transform = `scale(${(1 + 0.5 * Math.sin(Math.PI * clamp01((t - s.at) / 0.3))).toFixed(3)})`;
      lab.style.color = on ? P.white : P.dim;
      if (on) reach = Math.max(reach, (x - 60) - (1 - e) * (i ? (x - this.stops[i - 1].x) : 0));
    });
    this.fill.style.width = Math.max(0, reach).toFixed(1) + 'px';
  }
}

// ---------------------------------------------------------------- request card (CH8)
/** { type:'requestCard', start, end, x, y, title, from, amount, stampAt, stamp:'DISCONTINUED', stampSub:'Oct 2025 (P2P)' } — generic UI, no app */
export class RequestCard {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    place(this.el, o, 1120, 200);
    Object.assign(this.el.style, { width: '620px', opacity: '0' });
    const card = document.createElement('div');
    Object.assign(card.style, { position: 'relative', borderRadius: '30px', padding: '40px 46px 44px', background: 'linear-gradient(180deg, #16244c 0%, #0b1530 100%)', border: '2px solid rgba(214,224,240,0.3)', boxShadow: '0 24px 70px rgba(0,0,0,0.6)' });
    const k = document.createElement('div'); k.textContent = o.title || 'PAYMENT REQUEST';
    Object.assign(k.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '38px', letterSpacing: '6px', color: P.dim });
    const f = document.createElement('div'); f.textContent = o.from || '"Refund desk" requests';
    Object.assign(f.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '44px', color: P.white, marginTop: '12px' });
    const a = document.createElement('div'); a.textContent = o.amount || '₹5,000';
    Object.assign(a.style, { fontFamily: F.title, fontSize: '150px', lineHeight: '1', color: P.white, marginTop: '6px' });
    const btns = document.createElement('div'); Object.assign(btns.style, { display: 'flex', gap: '22px', marginTop: '22px' });
    for (const [txt, gold] of [['DECLINE', false], ['PAY', true]]) {
      const b = document.createElement('div'); b.textContent = txt;
      Object.assign(b.style, { flex: '1', textAlign: 'center', padding: '16px 0 12px', borderRadius: '40px', fontFamily: F.caption, fontWeight: '700', fontSize: '40px', letterSpacing: '2px',
        background: gold ? P.gold : 'rgba(214,224,240,0.12)', color: gold ? '#0b1530' : P.white });
      btns.appendChild(b);
    }
    card.append(k, f, a, btns);
    this.dim = card;
    this.stamp = document.createElement('div');
    Object.assign(this.stamp.style, { position: 'absolute', left: '50%', top: '50%', width: '600px', marginLeft: '-300px', marginTop: '-95px', textAlign: 'center', padding: '16px 0 14px',
      border: `8px solid ${P.red}`, borderRadius: '18px', background: 'rgba(5,9,20,0.78)', color: P.red, opacity: '0', boxShadow: '0 0 40px rgba(255,77,77,0.5)' });
    const s1 = document.createElement('div'); s1.textContent = o.stamp || 'DISCONTINUED';
    Object.assign(s1.style, { fontFamily: F.title, fontSize: '104px', lineHeight: '1', letterSpacing: '5px' });
    const s2 = document.createElement('div'); s2.textContent = o.stampSub || 'Oct 2025 (P2P)';
    Object.assign(s2.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '44px', letterSpacing: '2px', color: P.white });
    this.stamp.append(s1, s2);
    card.appendChild(this.stamp);
    this.el.appendChild(card);
    layer(mountEl, 18).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    inOut(this.el, t, o, 26);
    const lt = t - o.stampAt, e = easeOut(lt / 0.16);
    this.stamp.style.opacity = String(lt < 0 ? 0 : e);
    this.stamp.style.transform = `rotate(-8deg) scale(${(1 + 0.7 * (1 - e)).toFixed(4)})`;
    this.dim.style.filter = lt > 0 ? `saturate(${(1 - 0.7 * e).toFixed(3)})` : 'none';
  }
}

// ---------------------------------------------------------------- hero text
/** { type:'heroText', start, end, y = 360, x?, width?, text ('{gold}' '[red]' '|'), size = 220, color = 'white' } */
export class HeroText {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', left: (o.x != null ? o.x : 96) + 'px', width: (o.width || 1728) + 'px', top: (o.y != null ? o.y : 360) + 'px', textAlign: o.align || 'center', opacity: '0', transformOrigin: '50% 60%' });
    this.t = document.createElement('div');
    Object.assign(this.t.style, { display: 'inline-block', padding: '40px 90px', fontFamily: F.title, fontSize: (o.size || 220) + 'px', lineHeight: '0.9', letterSpacing: '4px', color: o.color === 'gold' ? P.gold : P.white,
      background: o.bed === false ? 'none' : BED, textShadow: `${BIG_SHADOW}, 0 0 70px rgba(255,182,39,0.35)` });
    rich(this.t, o.text);
    this.el.appendChild(this.t);
    if (o.sub) {
      const s = document.createElement('div'); rich(s, o.sub);
      Object.assign(s.style, { fontFamily: F.caption, fontWeight: '700', fontSize: (o.subSize || 54) + 'px', color: P.white, textShadow: SHADOW, marginTop: '-18px', letterSpacing: '1.5px', textTransform: 'uppercase' });
      this.el.appendChild(s);
    }
    layer(mountEl, 21).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    const lt = t - o.start, x = clamp01(lt / 0.32);
    const back = 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
    this.el.style.opacity = String(Math.min(clamp01(lt / 0.08), clamp01((o.end - t) / 0.3)));
    this.el.style.transform = `scale(${(0.6 + 0.4 * back).toFixed(4)})`;
  }
}

// ---------------------------------------------------------------- thumbnail type (static)
/**
 * { type:'thumbText', start, end, x, y, width, align, lines: [{ text ('{gold}' '[red]'), size, color }], gap = 0 }
 * Heavy Bebas with a dark outline + drop shadow so it survives a 160 px-wide preview. No animation.
 */
export class ThumbText {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    place(this.el, o, 80, 80);
    Object.assign(this.el.style, { textAlign: o.align || 'left', opacity: '0' });
    for (const l of o.lines) {
      const d = document.createElement('div');
      rich(d, l.text, P.gold);
      Object.assign(d.style, { fontFamily: F.title, fontSize: l.size + 'px', lineHeight: '0.9', letterSpacing: '2px', whiteSpace: 'nowrap', marginTop: (o.gap || 0) + 'px',
        color: l.color === 'gold' ? P.gold : l.color === 'red' ? P.red : P.white, WebkitTextStroke: `${Math.max(4, Math.round(l.size / 26))}px #050914`, paintOrder: 'stroke fill',
        textShadow: '0 8px 0 rgba(5,9,20,0.9), 0 0 40px rgba(5,9,20,0.9), 0 0 80px rgba(5,9,20,0.7)' });
      this.el.appendChild(d);
    }
    layer(mountEl, 40).appendChild(this.el);
  }
  update(t) { this.el.style.opacity = visible(t, this.o) ? '1' : '0'; }
}

export const LONG_OVERLAYS = {
  thumbText: ThumbText,
  chapterCard: ChapterCard, callout: Callout, addressCard: AddressCard, stepDiagram: StepDiagram, calendarFlip: CalendarFlip,
  tag: Tag, crossMark: CrossMark, journeyStrip: JourneyStrip, requestCard: RequestCard, heroText: HeroText,
};
