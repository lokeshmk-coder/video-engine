/*
 * HIDDEN TECH #1 (ATM) overlays. Additive; each update(t) is a pure function of t.
 *
 *   slotCard         the generic card composited over the slip in the slot shot. Slices of a card texture
 *                    drawn between keyed top / bottom edges, clipped by the finger on the left.
 *   codeFlight       L3: the gold one-time code leaves the chip, flies to the bank icon, gets a tick.
 *   codeClone        L3: the same code on the copy, stamped red "ALREADY USED".
 *   bankChecklist    L6: CODE / PIN / BALANCE / DAILY LIMIT / FRAUD CHECK, ticking gold on the words.
 *   thicknessReadout L8: live thickness readout; green-less: gold tick, red cross + "DOUBLE".
 * ✓ / ✕ are drawn (the bundled faces have no such glyphs).
 */
import { HIDDEN } from './series-hidden.js';
import { clamp01, easeOut, env, lerp } from '../core/util.js';

const P = HIDDEN.palette, F = HIDDEN.fonts;
const SHADOW = '0 2px 4px rgba(5,9,20,0.9), 0 0 16px rgba(5,9,20,0.7)';
const SVGNS = 'http://www.w3.org/2000/svg';
const vis = (t, o) => t >= o.start && t <= o.end;
const back = (x) => { x = clamp01(x); return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); };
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
function icon(kind, size, color) {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('width', size); s.setAttribute('height', size);
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', kind === 'tick' ? 'M16 54 L40 78 L86 24' : 'M22 22 L78 78 M78 22 L22 78');
  p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', '15'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.appendChild(p);
  return s;
}
function lerpKeys(keys, t) {
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) {
      const u = (t - a.t) / (b.t - a.t), o = {};
      for (const k of Object.keys(a)) o[k] = lerp(a[k], b[k], u);
      return o;
    }
  }
  return keys[keys.length - 1];
}

// ---------------------------------------------------------------- the card over the slip
/**
 * overlay: { type: 'slotCard', start, end, keys: [{ t, xL, xR, topL, botL, topR, botR, uL, uR }] }
 * x / top / bot in frame px; uL / uR = which part of the card (0..1 along its length) is showing.
 */
export class SlotCard {
  constructor(mountEl, o) {
    this.o = o;
    this.c = document.createElement('canvas'); this.c.width = 1080; this.c.height = 1920;
    Object.assign(this.c.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', opacity: '0', filter: `blur(${o.blur != null ? o.blur : 1.2}px) brightness(${o.dim != null ? o.dim : 1})` });
    layer(mountEl, 3).appendChild(this.c);
    this.g = this.c.getContext('2d');
    const T = this.tex = document.createElement('canvas'); T.width = 1024; T.height = 640;
    const g = T.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 1024, 640); bg.addColorStop(0, '#c6cedd'); bg.addColorStop(0.5, '#8f9db8'); bg.addColorStop(1, '#2a3c68');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#0b1530'; g.fillRect(0, 440, 1024, 200);
    const gl = g.createLinearGradient(0, 200, 0, 380); gl.addColorStop(0, '#ffd27a'); gl.addColorStop(1, '#c98a16');
    g.fillStyle = gl; g.beginPath(); g.roundRect(150, 170, 210, 170, 22); g.fill();
    g.strokeStyle = 'rgba(90,60,10,0.8)'; g.lineWidth = 7;
    for (const [a, b, c, d] of [[150, 225, 360, 225], [150, 285, 360, 285], [225, 170, 225, 225], [285, 170, 285, 225], [225, 285, 225, 340], [285, 285, 285, 340]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.c.style.opacity = '0'; return; }
    this.c.style.opacity = '1';
    const k = lerpKeys(o.keys, t), g = this.g;
    g.clearRect(0, 0, 1080, 1920);
    const N = 48, TW = this.tex.width, TH = this.tex.height;
    for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N;
      const x0 = lerp(k.xL, k.xR, a), x1 = lerp(k.xL, k.xR, b);
      const top = lerp(k.topL, k.topR, a), bot = lerp(k.botL, k.botR, a);
      const u0 = lerp(k.uL, k.uR, a), u1 = lerp(k.uL, k.uR, b);
      g.drawImage(this.tex, u0 * TW, 0, Math.max(1, (u1 - u0) * TW), TH, x0, top, x1 - x0 + 1, bot - top);
    }
    // top edge highlight
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(k.xL, k.topL); g.lineTo(k.xR, k.topR); g.stroke();
  }
}

// ---------------------------------------------------------------- L3: the code
const SCR = '0123456789ABCDEF';
const h01 = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
function scramble(text, t, doneAt) {
  if (t >= doneAt) return text;
  const left = clamp01((doneAt - t) / 0.45);
  return text.split('').map((c, i) => (c === '…' || h01(i + 1) > left ? c : SCR[Math.floor(h01(i * 3.1 + Math.floor(t * 18)) * 16)])).join('');
}
/**
 * overlay: { type:'codeFlight', start, end, text, from:[x,y] | fromWorld, bank:[x,y], popAt, settleAt, flyAt, landAt, tickAt }
 */
export class CodeFlight {
  constructor(mountEl, o, ctx) {
    this.o = o; this.ctx = ctx;
    const root = layer(mountEl, 14);
    // the bank icon
    this.bank = div(root, { position: 'absolute', left: (o.bank[0] - 120) + 'px', top: (o.bank[1] - 96) + 'px', width: '240px', textAlign: 'center', opacity: '0' });
    this.bank.innerHTML = '<svg viewBox="0 0 120 80" width="170" height="113" style="display:block;margin:0 auto"><path d="M60 6 L112 30 L8 30 Z" fill="#FFB627"/><rect x="16" y="35" width="14" height="30" fill="#FFB627"/><rect x="41" y="35" width="14" height="30" fill="#FFB627"/><rect x="66" y="35" width="14" height="30" fill="#FFB627"/><rect x="91" y="35" width="14" height="30" fill="#FFB627"/><rect x="8" y="68" width="104" height="8" fill="#FFB627"/></svg>';
    div(this.bank, { fontFamily: F.caption, fontWeight: '700', fontSize: '40px', letterSpacing: '1.5px', color: P.white, textShadow: SHADOW, marginTop: '6px' }, 'YOUR BANK');
    this.tick = div(root, { position: 'absolute', left: (o.bank[0] + 58) + 'px', top: (o.bank[1] - 112) + 'px', width: '74px', height: '74px', borderRadius: '50%', background: P.gold, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: '0' });
    this.tick.appendChild(icon('tick', 52, '#050914'));
    // the code
    this.el = div(root, { position: 'absolute', left: '0', top: '0', fontFamily: F.mono, fontWeight: '700', fontSize: '68px', letterSpacing: '2px', color: P.gold, whiteSpace: 'nowrap', opacity: '0', padding: '10px 22px', borderRadius: '14px', background: 'rgba(5,9,20,0.72)', boxShadow: `0 0 34px ${P.goldGlow}` }, o.text);
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; this.bank.style.opacity = '0'; this.tick.style.opacity = '0'; return; }
    this.bank.style.opacity = String(env(t, o.bankAt != null ? o.bankAt : o.start, o.end, 0.25, 0.3));
    const fx = o.from[0], fy = o.from[1];
    const pop = back((t - o.popAt) / 0.3);
    const u = easeOut((t - o.flyAt) / (o.landAt - o.flyAt));
    const x = lerp(fx, o.bank[0], u), y = lerp(fy, o.bank[1] + 8, u) - Math.sin(Math.PI * u) * 90;
    const s = lerp(pop, 0.42, u);
    const gone = clamp01((t - o.landAt) / 0.15);
    this.el.textContent = scramble(o.text, t, o.settleAt);
    this.el.style.opacity = t < o.popAt ? '0' : String(1 - gone);
    this.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) scale(${s.toFixed(4)})`;
    const q = clamp01((t - o.tickAt) / 0.25);
    this.tick.style.opacity = String(q * env(t, o.start, o.end, 0.01, 0.3));
    this.tick.style.transform = `scale(${(0.4 + 0.6 * back(q)).toFixed(4)})`;
  }
}

/** overlay: { type:'codeClone', start, end, text, at:[x,y] (or anchor world), showAt, stampAt } */
export class CodeClone {
  constructor(mountEl, o, ctx) {
    this.o = o; this.ctx = ctx;
    const root = layer(mountEl, 14);
    this.code = div(root, { position: 'absolute', left: (o.at[0] - 300) + 'px', width: '600px', top: (o.at[1] - 46) + 'px', textAlign: 'center', fontFamily: F.mono, fontWeight: '700', fontSize: '64px', letterSpacing: '2px', color: '#d6dcea', opacity: '0', textShadow: SHADOW }, o.text);
    this.stamp = div(root, { position: 'absolute', left: (o.at[0] - 340) + 'px', width: '680px', top: (o.at[1] + 44) + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', padding: '10px 0', borderRadius: '16px', background: 'rgba(30,6,10,0.92)', border: `5px solid ${P.red}`, opacity: '0', transformOrigin: '50% 50%' });
    this.stamp.appendChild(icon('cross', 66, P.red));
    div(this.stamp, { fontFamily: F.caption, fontWeight: '700', fontSize: '68px', letterSpacing: '2px', color: P.red, lineHeight: '1' }, 'ALREADY USED');
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.code.style.opacity = '0'; this.stamp.style.opacity = '0'; return; }
    this.code.style.opacity = String(clamp01((t - o.showAt) / 0.2) * env(t, o.start, o.end, 0.01, 0.3));
    const q = clamp01((t - o.stampAt) / 0.22);
    this.stamp.style.opacity = String(q * env(t, o.start, o.end, 0.01, 0.3));
    this.stamp.style.transform = `scale(${(1.5 - 0.5 * easeOut(q)).toFixed(4)}) rotate(${(-3 * (1 - q) - 1.5).toFixed(2)}deg)`;
    this.code.style.color = t >= o.stampAt ? P.red : '#d6dcea';
  }
}

// ---------------------------------------------------------------- L6
/** overlay: { type:'bankChecklist', start, end, top, title, items:[{ text, at }] } */
export class BankChecklist {
  constructor(mountEl, o) {
    this.o = { top: 300, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '100px', width: '839px', top: this.o.top + 'px', opacity: '0', padding: '26px 34px 16px', boxSizing: 'border-box', borderRadius: '26px', background: 'rgba(5,9,20,0.86)', borderTop: `6px solid ${P.gold}` });
    div(this.el, { fontFamily: F.title, fontSize: '76px', letterSpacing: '2px', color: P.white, lineHeight: '1', marginBottom: '16px' }, o.title);
    this.rows = o.items.map((it) => {
      const r = div(this.el, { display: 'flex', alignItems: 'center', gap: '26px', height: '132px', borderTop: '2px solid rgba(214,224,240,0.16)' });
      const box = div(r, { width: '74px', height: '74px', borderRadius: '50%', border: '4px solid rgba(214,224,240,0.45)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 74px' });
      const tick = icon('tick', 50, '#050914'); tick.style.opacity = '0'; box.appendChild(tick);
      const label = div(r, { fontFamily: F.caption, fontWeight: '700', fontSize: '74px', letterSpacing: '1px', color: 'rgba(214,224,240,0.6)', lineHeight: '1' }, it.text);
      return { box, tick, label, at: it.at };
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.3));
    for (const r of this.rows) {
      const q = clamp01((t - r.at) / 0.18), on = t >= r.at;
      r.box.style.background = on ? P.gold : 'transparent';
      r.box.style.borderColor = on ? P.gold : 'rgba(214,224,240,0.45)';
      r.box.style.transform = `scale(${(on ? 0.5 + 0.5 * back(q) : 1).toFixed(4)})`;
      r.tick.style.opacity = on ? '1' : '0';
      r.label.style.color = on ? P.gold : 'rgba(214,224,240,0.6)';
    }
  }
}

// ---------------------------------------------------------------- L8
/** overlay: { type:'thicknessReadout', start, end, top, keys:[{ at, v, bad }] } */
export class ThicknessReadout {
  constructor(mountEl, o) {
    this.o = { top: 270, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '60px', right: '60px', top: this.o.top + 'px', textAlign: 'center', opacity: '0' });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '42px', letterSpacing: '6px', color: 'rgba(214,224,240,0.85)', textShadow: SHADOW, marginBottom: '6px' }, 'NOTE THICKNESS');
    this.line = div(this.el, { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '20px', padding: '8px 30px', borderRadius: '22px', background: 'rgba(5,9,20,0.78)', border: `4px solid ${P.gold}` });
    this.val = div(this.line, { fontFamily: F.mono, fontWeight: '700', fontSize: '112px', letterSpacing: '0', color: P.gold, lineHeight: '1.05', fontVariantNumeric: 'tabular-nums' }, '0.00 mm');
    this.tickI = icon('tick', 92, P.gold); this.crossI = icon('cross', 92, P.red);
    this.line.append(this.tickI, this.crossI);
    this.dbl = div(this.el, { fontFamily: F.title, fontSize: '108px', letterSpacing: '3px', color: P.red, lineHeight: '1', marginTop: '-6px',   /* clear of the sensor gantry below (>= 16 px) */ opacity: '0', textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 40px rgba(255,77,77,0.55)' }, 'DOUBLE');
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.3));
    let k = null;
    for (const c of o.keys) if (t >= c.at - 0.14) k = c;
    if (!k) { this.val.textContent = '0.00 mm'; this.tickI.style.display = 'none'; this.crossI.style.display = 'none'; this.dbl.style.opacity = '0'; this.val.style.color = P.gold; this.line.style.borderColor = P.gold; return; }
    const x = clamp01((t - (k.at - 0.14)) / 0.14);
    this.val.textContent = (k.v * x).toFixed(2) + ' mm';
    const done = t >= k.at;
    this.tickI.style.display = done && !k.bad ? 'block' : 'none';
    this.crossI.style.display = done && k.bad ? 'block' : 'none';
    const col = done && k.bad ? P.red : P.gold;
    this.val.style.color = col; this.line.style.borderColor = col;
    this.dbl.style.opacity = done && k.bad ? String(clamp01((t - k.at) / 0.1)) : '0';
    const s = done ? 1 + 0.07 * (1 - clamp01((t - k.at) / 0.22)) : 1;
    this.line.style.transform = `scale(${s.toFixed(4)})`;
  }
}

export const ATM_OVERLAYS = { slotCard: SlotCard, codeFlight: CodeFlight, codeClone: CodeClone, bankChecklist: BankChecklist, thicknessReadout: ThicknessReadout };
