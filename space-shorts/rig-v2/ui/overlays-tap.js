/*
 * HIDDEN TECH #2 (Tap to Pay) overlays. Additive; each update(t) is a pure function of t.
 *
 *   distanceReadout  L4: "2 cm ✓ POWERED" -> the card pulls back -> "10 cm ✕ NO POWER".
 *                    { start, end, top, keys: [{ t, v (cm) }], okUntil (cm; <= is powered) }
 *   codeStamp        L5 / L6: a mono code pops in (scrambling, then settling), then a stamp slams on.
 *                    { start, end, text, at: [x, y], popAt, settleAt, stampAt, stamp, color ('gold' | 'red'), codeColor, icon }
 *   routeStrip       L8: STORE'S BANK -> CARD NETWORK -> YOUR BANK, each node lighting gold on its time.
 *                    { start, end, top, nodes: [{ text, at }] }
 *   checkPop         L8: a gold circle + tick popping on a frame point, ring burst. { at, end, x, y, size }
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
function icon(kind, size, color, sw = 15) {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.style.display = 'block'; s.style.flex = `0 0 ${size}px`;
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', kind === 'tick' ? 'M16 54 L40 78 L86 24' : 'M22 22 L78 78 M78 22 L22 78');
  p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', String(sw)); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.appendChild(p);
  return s;
}
function lin(keys, t) {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) { const u = (t - a.t) / (b.t - a.t); const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; return lerp(a.v, b.v, e); }
  }
  return keys[keys.length - 1].v;
}

// ---------------------------------------------------------------- L4
export class DistanceReadout {
  constructor(mountEl, o) {
    this.o = { top: 260, okUntil: 4, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '60px', right: '60px', top: this.o.top + 'px', textAlign: 'center', opacity: '0' });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '42px', letterSpacing: '6px', color: 'rgba(214,224,240,0.88)', textShadow: SHADOW, marginBottom: '8px' }, 'CARD DISTANCE');
    this.line = div(this.el, { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '22px', padding: '8px 32px', borderRadius: '22px', background: 'rgba(5,9,20,0.8)', border: `4px solid ${P.gold}` });
    this.val = div(this.line, { fontFamily: F.mono, fontWeight: '700', fontSize: '112px', color: P.gold, lineHeight: '1.05', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }, '2 cm');
    this.tickI = icon('tick', 92, P.gold); this.crossI = icon('cross', 92, P.red);
    this.line.append(this.tickI, this.crossI);
    this.status = div(this.el, { fontFamily: F.title, fontSize: '104px', letterSpacing: '3px', lineHeight: '1', marginTop: '10px', textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 30px rgba(5,9,20,0.8)' }, 'POWERED');
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.3));
    const v = lin(o.keys, t), ok = Math.round(v) <= o.okUntil;
    this.val.textContent = Math.round(v) + ' cm';
    const col = ok ? P.gold : P.red;
    this.val.style.color = col; this.line.style.borderColor = col;
    this.tickI.style.display = ok ? 'block' : 'none'; this.crossI.style.display = ok ? 'none' : 'block';
    this.status.textContent = ok ? 'POWERED' : 'NO POWER';
    this.status.style.color = col;
  }
}

// ---------------------------------------------------------------- L5 / L6
const SCR = '0123456789ABCDEF';
const h01 = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
function scramble(text, t, doneAt) {
  if (t >= doneAt) return text;
  const left = clamp01((doneAt - t) / 0.5);
  return text.split('').map((c, i) => (c === '…' || h01(i + 1) > left ? c : SCR[Math.floor(h01(i * 3.1 + Math.floor(t * 18)) * 16)])).join('');
}
export class CodeStamp {
  constructor(mountEl, o) {
    this.o = { color: 'gold', icon: 'tick', ...o };
    const red = this.o.color === 'red', C = red ? P.red : P.gold;
    const root = layer(mountEl, 15);
    const [x, y] = o.at;
    this.box = div(root, { position: 'absolute', left: (x - 400) + 'px', width: '800px', top: (y - 70) + 'px', textAlign: 'center', opacity: '0' });
    if (o.label) div(this.box, { fontFamily: F.caption, fontWeight: '700', fontSize: '40px', letterSpacing: '5px', color: 'rgba(214,224,240,0.9)', textShadow: SHADOW, marginBottom: '8px' }, o.label);
    this.code = div(this.box, { display: 'inline-block', fontFamily: F.mono, fontWeight: '700', fontSize: '88px', letterSpacing: '3px', color: o.codeColor || P.gold, padding: '10px 28px', borderRadius: '18px', background: 'rgba(5,9,20,0.82)', boxShadow: red ? 'none' : `0 0 36px ${P.goldGlow}`, whiteSpace: 'nowrap' }, o.text);
    this.stamp = div(root, { position: 'absolute', left: (x - 330) + 'px', width: '660px', top: (y + 70 + (o.label ? 56 : 0)) + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', padding: '12px 0', boxSizing: 'border-box', borderRadius: '18px', background: red ? 'rgba(30,6,10,0.93)' : 'rgba(5,9,20,0.9)', border: `6px solid ${C}`, opacity: '0', transformOrigin: '50% 50%' });
    this.stamp.appendChild(icon(this.o.icon, 72, C, 16));
    div(this.stamp, { fontFamily: F.caption, fontWeight: '700', fontSize: '76px', letterSpacing: '2px', color: C, lineHeight: '1' }, o.stamp);
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.box.style.opacity = '0'; this.stamp.style.opacity = '0'; return; }
    const out = env(t, o.start, o.end, 0.01, 0.3);
    const q = clamp01((t - o.popAt) / 0.3);
    this.box.style.opacity = String((t < o.popAt ? 0 : clamp01(q * 2)) * out);
    this.box.style.transform = `scale(${(0.6 + 0.4 * back(q)).toFixed(4)})`;
    this.code.textContent = o.settleAt != null ? scramble(o.text, t, o.settleAt) : o.text;
    if (o.color === 'red' && t >= o.stampAt) this.code.style.color = P.red;
    const s = clamp01((t - o.stampAt) / 0.2);
    this.stamp.style.opacity = String(s * out);
    this.stamp.style.transform = `scale(${(1.6 - 0.6 * easeOut(s)).toFixed(4)}) rotate(${(-4 * (1 - s) - 2).toFixed(2)}deg)`;
  }
}

// ---------------------------------------------------------------- L8
export class RouteStrip {
  constructor(mountEl, o) {
    this.o = { top: 250, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '70px', right: '70px', top: this.o.top + 'px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0px', opacity: '0' });
    this.nodes = o.nodes.map((n, i) => {
      if (i) {
        const arrow = div(this.el, { width: '6px', height: '34px', background: 'rgba(214,224,240,0.35)', borderRadius: '3px' });
        n.arrow = arrow;
      }
      const box = div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '66px', letterSpacing: '2px', lineHeight: '1', padding: '12px 30px 10px', borderRadius: '16px', background: 'rgba(5,9,20,0.82)', border: '4px solid rgba(214,224,240,0.35)', color: 'rgba(214,224,240,0.6)', whiteSpace: 'nowrap', transformOrigin: '50% 50%' }, n.text);
      return { ...n, box };
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.15, 0.25));
    for (const n of this.nodes) {
      const on = t >= n.at, q = clamp01((t - n.at) / 0.2);
      n.box.style.color = on ? '#0b1530' : 'rgba(214,224,240,0.6)';
      n.box.style.background = on ? P.gold : 'rgba(5,9,20,0.82)';
      n.box.style.borderColor = on ? P.gold : 'rgba(214,224,240,0.35)';
      n.box.style.boxShadow = on ? `0 0 34px ${P.goldGlow}` : 'none';
      n.box.style.transform = `scale(${(on ? 1 + 0.12 * Math.sin(Math.PI * q) : 1).toFixed(4)})`;
      if (n.arrow) n.arrow.style.background = on ? P.gold : 'rgba(214,224,240,0.35)';
    }
  }
}

export class CheckPop {
  constructor(mountEl, o) {
    this.o = { size: 230, ...o };
    const root = layer(mountEl, 16);
    const S = this.o.size;
    this.ring = div(root, { position: 'absolute', left: (o.x - S) + 'px', top: (o.y - S) + 'px', width: (2 * S) + 'px', height: (2 * S) + 'px', borderRadius: '50%', border: `8px solid ${P.gold}`, boxSizing: 'border-box', opacity: '0' });
    this.el = div(root, { position: 'absolute', left: (o.x - S / 2) + 'px', top: (o.y - S / 2) + 'px', width: S + 'px', height: S + 'px', borderRadius: '50%', background: P.gold, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: '0', boxShadow: `0 0 60px ${P.goldGlow}, 0 8px 30px rgba(0,0,0,0.6)` });
    this.el.appendChild(icon('tick', Math.round(S * 0.66), '#050914', 16));
  }
  update(t) {
    const o = this.o;
    if (t < o.at || t > o.end) { this.el.style.opacity = '0'; this.ring.style.opacity = '0'; return; }
    const q = clamp01((t - o.at) / 0.28), out = clamp01((o.end - t) / 0.25);
    this.el.style.opacity = String(Math.min(clamp01(q * 3), out));
    this.el.style.transform = `scale(${(0.3 + 0.7 * back(q)).toFixed(4)})`;
    const r = clamp01((t - o.at) / 0.6);
    this.ring.style.opacity = String(0.9 * (1 - r) * out);
    this.ring.style.transform = `scale(${(0.5 + 0.8 * easeOut(r)).toFixed(4)})`;
  }
}

export const TAP_OVERLAYS = { distanceReadout: DistanceReadout, codeStamp: CodeStamp, routeStrip: RouteStrip, checkPop: CheckPop };
