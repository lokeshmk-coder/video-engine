/*
 * EPISODE 4 (FASTag) overlays — DOM, series style v2, every update(t) a pure function of t.
 * Fictional names only (ABCBNK, Plaza 12); no real FASTag / bank / NHAI marks.
 *
 *   windscreenTag  our generic sticker on the windscreen of footage C { start, end, x, y, w, rot }
 *   idString       the gold tag ID leaves the chip and lands big { start, end, flyAt, landAt, text, from: [x,y], top }
 *   justNumber     crossed-out BALANCE / NAME, gold ID, hero text { start, end, top, balanceAt, nameAt, idAt, heroAt, hero }
 *   lookupCard     fields tick gold as the VO names them { start, end, top, title, fields: [{ k, v, at }] }
 *   laneSparks     gold sparks flowing along road lanes in footage { start, end, lanes: [{ near:[x,y], far:[x,y] }], n, speed, drift }
 *   splitCost      two prices side by side, the cash side red { start, end, top, tagAt, cashAt, doubleAt }
 */
import { PHONE2 } from './series-v2.js';
import { clamp01, easeOut, env } from '../core/util.js';

const P = PHONE2.palette, F = PHONE2.fonts;
const SHADOW = '0 2px 4px rgba(5,9,20,0.9), 0 0 16px rgba(5,9,20,0.7)';
const vis = (t, o) => t >= o.start && t <= o.end;
const back = (x) => { x = clamp01(x); return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); };
const h01 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function layer(mountEl, z) {
  const d = document.createElement('div');
  Object.assign(d.style, { position: 'absolute', inset: '0', zIndex: String(z), pointerEvents: 'none' });
  mountEl.appendChild(d);
  return d;
}
function div(parent, style, text) {
  const d = document.createElement('div');
  Object.assign(d.style, style);
  if (text != null) d.textContent = text;
  parent.appendChild(d);
  return d;
}

export class WindscreenTag {
  constructor(mountEl, o) {
    this.o = { w: 230, rot: -2, ...o };
    this.el = div(layer(mountEl, 3), { position: 'absolute', left: this.o.x + 'px', top: this.o.y + 'px', width: this.o.w + 'px', height: Math.round(this.o.w * 0.625) + 'px', borderRadius: '14px', background: 'rgba(238,241,247,0.93)', boxShadow: '0 0 0 3px #FFB627, 0 0 26px rgba(255,182,39,0.65)', transform: `rotate(${this.o.rot}deg)`, opacity: '0', overflow: 'hidden', boxSizing: 'border-box', padding: '8px 12px' });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '40px', lineHeight: '1', letterSpacing: '1px', color: '#0b1530', textAlign: 'center' }, 'TOLL TAG');
    div(this.el, { height: '5px', background: P.gold, margin: '6px 0' });
    const bars = div(this.el, { display: 'flex', justifyContent: 'center', gap: '3px', height: '44px' });
    for (let i = 0; i < 26; i++) div(bars, { width: 2 + ((i * 7) % 4) + 'px', background: '#0b1530' });
  }
  update(t) { const o = this.o; this.el.style.opacity = vis(t, o) ? String(env(t, o.start, o.end, o.fade || 0.01, 0.01).toFixed(3)) : '0'; }
}

export class IdString {
  constructor(mountEl, o) {
    this.o = { top: 410, from: [540, 900], ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '70px', right: '150px', top: this.o.top + 'px', textAlign: 'center', opacity: '0', transformOrigin: '50% 50%', padding: '14px 10px', borderRadius: '20px', background: 'rgba(5,9,20,0.82)', boxShadow: `inset 0 0 0 3px ${P.gold}, 0 0 34px rgba(255,182,39,0.45)` });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '34px', letterSpacing: '6px', color: P.dim, marginBottom: '2px' }, 'TAG ID');
    div(this.el, { fontFamily: F.mono, fontWeight: '700', fontSize: '60px', lineHeight: '1.08', color: P.gold, whiteSpace: 'nowrap', textShadow: '0 0 20px rgba(255,182,39,0.5)' }, this.o.text);
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o) || t < o.flyAt) { this.el.style.opacity = '0'; return; }
    const q = easeOut((t - o.flyAt) / Math.max(0.01, o.landAt - o.flyAt));
    this.el.style.opacity = String(Math.min(clamp01((t - o.flyAt) / 0.12), clamp01((o.end - t) / 0.25)).toFixed(3));
    const y0 = o.from[1] - o.top - 60, x0 = o.from[0] - 470;
    this.el.style.transform = `translate(${(x0 * (1 - q)).toFixed(2)}px, ${(y0 * (1 - q)).toFixed(2)}px) scale(${(0.22 + 0.78 * q).toFixed(4)})`;
  }
}

export class JustNumber {
  constructor(mountEl, o) {
    this.o = { top: 380, hero: 'JUST A NUMBER', ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '110px', width: '820px', top: this.o.top + 'px', opacity: '0', textAlign: 'center' });
    const chip = (text, good) => {
      const c = div(this.el, { position: 'relative', display: 'block', margin: '0 auto 22px', width: '640px', padding: '14px 24px 10px', boxSizing: 'border-box', borderRadius: '18px', background: 'rgba(5,9,20,0.86)', boxShadow: good ? `inset 0 0 0 4px ${P.gold}, 0 0 30px rgba(255,182,39,0.5)` : 'inset 0 0 0 2px rgba(214,224,240,0.32)', fontFamily: F.caption, fontWeight: '700', fontSize: '72px', lineHeight: '1', letterSpacing: '2px', color: good ? P.gold : P.dim, opacity: '0' }, text);
      const mark = div(c, { position: 'absolute', right: '26px', top: '10px', color: good ? P.gold : P.red, fontSize: '78px', lineHeight: '1' }, good ? '✓' : '✕');
      let strike = null;
      if (!good) strike = div(c, { position: 'absolute', left: '22px', right: '110px', top: '50%', height: '6px', background: P.red, transformOrigin: '0 50%', transform: 'scaleX(0)' });
      return { c, mark, strike };
    };
    this.a = chip('BALANCE'); this.b = chip('NAME'); this.c = chip('ID', true);
    this.h = div(this.el, { marginTop: '34px', fontFamily: F.title, fontSize: '150px', lineHeight: '0.95', color: P.gold, letterSpacing: '2px', whiteSpace: 'nowrap', textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 40px rgba(255,182,39,0.4)', opacity: '0' }, this.o.hero);
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.25));
    for (const [c, at] of [[this.a, o.balanceAt], [this.b, o.nameAt], [this.c, o.idAt]]) {
      const q = clamp01((t - at) / 0.22);
      c.c.style.opacity = String(q.toFixed(3));
      c.c.style.transform = `scale(${(0.86 + 0.14 * back(q)).toFixed(4)})`;
      if (c.strike) c.strike.style.transform = `scaleX(${easeOut((t - at - 0.3) / 0.25).toFixed(4)})`;
    }
    const h = clamp01((t - o.heroAt) / 0.28);
    this.h.style.opacity = String(h.toFixed(3));
    this.h.style.transform = `scale(${(0.7 + 0.3 * back(h)).toFixed(4)})`;
  }
}

export class LookupCard {
  constructor(mountEl, o) {
    this.o = { top: 380, title: 'NPCI · NETC LOOKUP', ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '84px', width: '846px', top: this.o.top + 'px', opacity: '0', padding: '26px 34px 22px', boxSizing: 'border-box', borderRadius: '24px', background: 'rgba(5,9,20,0.9)', boxShadow: 'inset 0 0 0 3px rgba(255,182,39,0.7), 0 14px 44px rgba(0,0,0,0.6)' });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '36px', letterSpacing: '5px', color: P.dim, marginBottom: '16px' }, this.o.title);
    this.rows = this.o.fields.map((f) => {
      const r = div(this.el, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '2px solid rgba(214,224,240,0.16)', padding: '14px 2px 8px', opacity: '0.28' });
      div(r, { fontFamily: F.caption, fontWeight: '600', fontSize: '50px', color: P.white, flex: '0 0 230px' }, f.k);
      const v = div(r, { flex: '1', textAlign: 'left', fontFamily: F.caption, fontWeight: '700', fontSize: '64px', letterSpacing: '1px', color: P.white }, f.v);
      const m = div(r, { fontFamily: F.caption, fontWeight: '700', fontSize: '64px', color: P.gold, opacity: '0' }, '✓');
      return { r, v, m, at: f.at };
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.25, 0.3));
    for (const r of this.rows) {
      const q = clamp01((t - r.at) / 0.22);
      r.r.style.opacity = String((0.28 + 0.72 * q).toFixed(3));
      r.v.style.color = q > 0 ? P.gold : P.white;
      r.m.style.opacity = String(q.toFixed(3));
      r.m.style.transform = `scale(${(0.5 + 0.5 * back(q)).toFixed(4)})`;
    }
  }
}

export class LaneSparks {
  constructor(mountEl, o, ctx) {
    this.o = { n: 26, speed: 0.55, drift: 0, ...o };
    this.W = ctx.W; this.H = ctx.H;
    this.c = document.createElement('canvas'); this.c.width = ctx.W; this.c.height = ctx.H;
    Object.assign(this.c.style, { position: 'absolute', left: '0', top: '0', opacity: '0', mixBlendMode: 'screen' });
    layer(mountEl, o.z || 4).appendChild(this.c);
    this.g = this.c.getContext('2d');
  }
  update(t) {
    const o = this.o, g = this.g;
    if (!vis(t, o)) { this.c.style.opacity = '0'; return; }
    this.c.style.opacity = String(env(t, o.start, o.end, 0.3, 0.3).toFixed(3));
    g.clearRect(0, 0, this.W, this.H);
    g.globalCompositeOperation = 'lighter';
    o.lanes.forEach((L, li) => {
      for (let i = 0; i < o.n; i++) {
        const ph = h01(i, li + 1), sp = o.speed * (0.8 + 0.4 * h01(i, li + 9));
        // u: 0 near .. 1 far; perspective compresses spacing toward the vanishing point
        const pos = (u) => { const e = 1 - Math.pow(1 - u, 2.2); return [L.near[0] + (L.far[0] - L.near[0]) * e, L.near[1] + (L.far[1] - L.near[1]) * e]; };
        const dir = L.reverse ? -1 : 1, base = (t * sp * dir + ph) % 1, u = base < 0 ? base + 1 : base;
        const [x, y] = pos(u), [x2, y2] = pos(Math.max(0, Math.min(1, u - dir * 0.05)));
        const a = Math.sin(Math.PI * u) * 0.95, w = 1.2 + 6.5 * (1 - u);
        const gr = g.createLinearGradient(x, y, x2, y2);
        gr.addColorStop(0, `rgba(255,214,120,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,182,39,0)');
        g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        g.fillStyle = `rgba(255,240,200,${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, w * 0.72, 0, 7); g.fill();
      }
    });
  }
}

export class SplitCost {
  constructor(mountEl, o) {
    this.o = { top: 400, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '76px', width: '854px', top: this.o.top + 'px', display: 'flex', gap: '22px', opacity: '0' });
    const side = (head, price, col, extra) => {
      const c = div(this.el, { flex: '1', padding: '26px 16px 24px', boxSizing: 'border-box', textAlign: 'center', borderRadius: '24px', background: 'rgba(5,9,20,0.9)', boxShadow: `inset 0 0 0 4px ${col}, 0 0 34px ${col}55`, opacity: '0' });
      div(c, { fontFamily: F.caption, fontWeight: '700', fontSize: '56px', color: P.white, letterSpacing: '2px' }, head);
      div(c, { fontFamily: F.title, fontSize: '170px', lineHeight: '1', color: col, letterSpacing: '2px', marginTop: '8px' }, price);
      const ex = div(c, { fontFamily: F.caption, fontWeight: '700', fontSize: '64px', lineHeight: '1', color: col, opacity: extra ? '0' : '1', height: '64px' }, extra || ' ');
      return { c, ex };
    };
    this.a = side('FASTag', '₹85', P.gold); this.b = side('CASH', '₹170', P.red, '2×');
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.25));
    for (const [s, at] of [[this.a, o.tagAt], [this.b, o.cashAt]]) {
      const q = clamp01((t - at) / 0.22);
      s.c.style.opacity = String(q.toFixed(3));
      s.c.style.transform = `translateY(${(30 * (1 - easeOut(q))).toFixed(2)}px) scale(${(0.9 + 0.1 * back(q)).toFixed(4)})`;
    }
    const d = clamp01((t - o.doubleAt) / 0.2);
    this.b.ex.style.opacity = String(d.toFixed(3));
    this.b.ex.style.transform = `scale(${(0.6 + 0.4 * back(d) + 0.1 * Math.sin(Math.PI * clamp01((t - o.doubleAt) / 0.4))).toFixed(4)})`;
  }
}

export const FASTAG_OVERLAYS = { windscreenTag: WindscreenTag, idString: IdString, justNumber: JustNumber, lookupCard: LookupCard, laneSparks: LaneSparks, splitCost: SplitCost };
