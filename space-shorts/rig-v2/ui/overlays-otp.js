/*
 * EPISODE 3 (OTP) overlays — DOM, series style v2, every update(t) a pure function of t.
 * Constructed by rig2 as new C(mountEl, o, ctx) (ctx: W, H, fps, layers, projectAt, ...).
 * Generic UI only: fictional names (ABCBNK, ABC STORE), no app / OS elements, no faces.
 *
 *   screenUI       our phone UI composited onto a footage layer's tracked screen (CSS homography,
 *                  mix-blend multiply: the real glass, glare and fingers stay on top of it)
 *                  { layer, start, end, ui: 'sms' | 'pay', lit: [{ t, v }], notifyAt, sender, body, code }
 *   digitRoll      six gold reels spin and settle into the code { start, end, settle: [6 times], code, top, label }
 *   validTimer     "VALID 3:00" countdown pill { start, end, top, from = 180, t0 = start (clock origin) }
 *   templateCheck  the DLT hero: message over its registered template, characters light gold one
 *                  by one, MATCH; then a copy with ONE extra space (red) -> BLOCKED stamp
 *                  { start, end, top, msg, tpl, tplAt, sweep: [t0, t1], matchAt, extraAt, msgExtra, extraIndex,
 *                    extraSweep: [t0, t1], blockAt }
 *   senderReject   an unregistered sender vs the registered-sender list -> REJECTED stamp
 *                  { start, end, top, sender, rejectAt, listAt }
 *   towerRings     gold rings dropping from a point in the frame { start, end, x, y, every, fall, life }
 *   senderName     huge sender ID, its last letter pulses, four category chips
 *                  { start, end, top, name, pulseAt, chips: [{ at, k, text }] }
 *   otpBoxes       six input boxes, digits typed at times { start, end, top, code, at: [6] }
 *   checkList      ticks that land on words { start, end, top, items: [{ at, text }] }
 *   keyBubble      the code as a gold key; a generic chat bubble asking for it; a giant red X
 *                  { start, end, top, code, keyAt, bubbleAt, crossAt, bubble }
 *   scrim          navy veil over the 3D for hero cards { start, end, peak = 0.7, fade = 0.35, blur = 0 (px) }
 *                  blur: a CSS blur + darken on the WebGL canvas, so no sign behind a card stays readable
 *   captionShade   a soft navy band behind the caption zone, for captions over lit 3D / bright footage
 *                  { start, end, top = 1130, bottom = 1600, peak = 0.84, fade = 0.2 }
 *   smsCard        the OTP SMS, large, in its own floating card (gold outline; sender and body >= 40 px,
 *                  the code >= 90 px) { start, end, left, top, width, sender, code, body, popAt?, fadeOut? }
 */
import { PHONE2 } from './series-v2.js';
import { clamp01, easeOut, easeInOut, env, track } from '../core/util.js';

const P = PHONE2.palette, F = PHONE2.fonts;
const SHADOW = '0 2px 4px rgba(5,9,20,0.9), 0 0 16px rgba(5,9,20,0.7)';
const RED = P.red;
const vis = (t, o) => t >= o.start && t <= o.end;
const back = (x) => { x = clamp01(x); return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); };   // easeOutBack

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
/** 'a {gold} b' -> spans */
function rich(el, s, gold = P.gold) {
  for (const part of String(s).split(/(\{[^}]*\})/)) {
    if (!part) continue;
    const sp = document.createElement('span');
    if (part[0] === '{') { sp.textContent = part.slice(1, -1); sp.style.color = gold; } else sp.textContent = part;
    el.appendChild(sp);
  }
}
/** deterministic hash -> 0..1 */
const h01 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- homography (canvas rect -> quad)
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < 8; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const h = new Array(8);
  for (let r = 7; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < 8; k++) s -= A[r][k] * h[k]; h[r] = s / A[r][r]; }
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}
const matrix3d = (H) => `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, H[8]].map((x) => +x.toFixed(9)).join(',')})`;

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function wrap(g, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width > maxW && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- screen UI on a tracked screen
export class ScreenUI {
  constructor(mountEl, o, ctx) {
    this.o = { ui: 'sms', sender: 'AX-ABCBNK-T', code: '482913', ...o };
    this.ctx = ctx;
    this.UW = 540; this.UH = 1170;
    this.el = document.createElement('canvas');
    this.el.width = this.UW; this.el.height = this.UH;
    Object.assign(this.el.style, { position: 'absolute', left: '0', top: '0', width: this.UW + 'px', height: this.UH + 'px', transformOrigin: '0 0', mixBlendMode: 'multiply', opacity: '0' });
    layer(mountEl, o.z || 2).appendChild(this.el);
    this.g = this.el.getContext('2d');
    this.lit = o.lit ? track(o.lit.map((k) => ({ ease: 'linear', ...k }))) : () => 1;
    this._key = null;
  }
  _draw(lit, note) {
    const key = lit.toFixed(3) + '|' + note.toFixed(3);
    if (key === this._key) return;
    this._key = key;
    const g = this.g, W = this.UW, H = this.UH, o = this.o;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    // multiply over a white screen: white = the real screen, darker = our pixels
    const bg = g.createLinearGradient(0, 0, 0, H);
    if (o.ui === 'pay') { bg.addColorStop(0, '#f4f6fb'); bg.addColorStop(1, '#e9eef8'); }
    else { bg.addColorStop(0, '#c9d6f2'); bg.addColorStop(0.55, '#e3e9f6'); bg.addColorStop(1, '#f1e6cf'); }
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';
    if (o.ui === 'pay') {
      g.fillStyle = '#0b1530'; g.textAlign = 'left';
      g.font = '700 46px "Barlow Condensed"'; g.fillText('ABC STORE', 44, 140);
      g.font = '600 30px "Barlow Condensed"'; g.fillStyle = '#56627e'; g.fillText('Checkout', 44, 182);
      g.fillStyle = '#ffffff'; rr(g, 34, 236, W - 68, 330, 26); g.fill();
      g.fillStyle = '#0b1530'; g.font = '600 34px "Barlow Condensed"'; g.fillText('Wireless earbuds', 70, 306);
      g.fillStyle = '#56627e'; g.font = '600 28px "Barlow Condensed"'; g.fillText('Qty 1', 70, 350);
      g.fillStyle = '#0b1530'; g.font = '700 96px "Barlow Condensed"'; g.fillText('₹1,499', 66, 500);
      g.fillStyle = '#ffb627'; rr(g, 34, H - 300, W - 68, 130, 65); g.fill();
      g.fillStyle = '#0b1530'; g.textAlign = 'center'; g.font = '700 64px "Barlow Condensed"'; g.fillText('PAY', W / 2, H - 213);
    } else {
      g.fillStyle = '#16213f'; g.textAlign = 'center';
      g.font = '600 150px "Barlow Condensed"'; g.fillText('10:24', W / 2, 300);
      g.font = '600 34px "Barlow Condensed"'; g.fillText('WEDNESDAY 4 NOV', W / 2, 352);
      if (note > 0) {
        // notification card (generic message icon, fictional sender)
        const y = 430 + 40 * (1 - easeOut(note)), a = clamp01(note * 1.4);
        g.globalAlpha = a;
        g.fillStyle = '#ffffff'; rr(g, 24, y, W - 48, 330, 30); g.fill();
        g.fillStyle = '#ffb627'; rr(g, 50, y + 30, 64, 64, 16); g.fill();
        g.fillStyle = '#0b1530'; rr(g, 64, y + 46, 36, 26, 6); g.fill();
        g.beginPath(); g.moveTo(70, y + 72); g.lineTo(70, y + 82); g.lineTo(80, y + 72); g.fill();
        g.textAlign = 'left'; g.fillStyle = '#0b1530'; g.font = '700 42px "Barlow Condensed"'; g.fillText(o.sender, 134, y + 76);
        g.textAlign = 'right'; g.fillStyle = '#56627e'; g.font = '600 28px "Barlow Condensed"'; g.fillText('now', W - 52, y + 72);
        g.textAlign = 'left'; g.font = '600 38px "Barlow Condensed"';
        const body = o.bodyText || `${o.code} is your OTP. Valid for 3 minutes. Do not share it with anyone.`;
        const lines = wrap(g, body, W - 110);
        lines.forEach((ln, i) => {
          const yy = y + 146 + i * 46;
          if (i === 0 && ln.startsWith(o.code)) {
            g.fillStyle = '#0b1530'; g.font = '700 38px "Barlow Condensed"'; g.fillText(o.code, 52, yy);
            const w0 = g.measureText(o.code).width; g.font = '600 38px "Barlow Condensed"'; g.fillStyle = '#2a3554'; g.fillText(ln.slice(o.code.length), 52 + w0, yy);
          } else { g.fillStyle = '#2a3554'; g.fillText(ln, 52, yy); }
        });
        g.globalAlpha = 1;
      }
    }
    // screen off -> black (multiply: the real screen goes dark)
    if (lit < 1) { g.globalAlpha = 1 - lit; g.fillStyle = '#000000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  update(t) {
    const o = this.o, L = this.ctx.layers[o.layer];
    if (!L || !vis(t, o) || !L.quadT || !L.active(t)) { this.el.style.opacity = '0'; return; }
    const note = o.notifyAt != null ? clamp01((t - o.notifyAt) / 0.35) : 1;
    this._draw(this.lit(t), note);
    const q = L.quadAt(t).map(([x, y]) => L.toFrame(t, x, y));
    const Hm = homography([[0, 0], [this.UW, 0], [this.UW, this.UH], [0, this.UH]], q);
    this.el.style.transform = matrix3d(Hm);
    this.el.style.opacity = String(((L._alpha != null ? L._alpha : 1) * (1 - (L._open || 0))).toFixed(4));
  }
}

// ---------------------------------------------------------------- digit roll
export class DigitRoll {
  constructor(mountEl, o) {
    this.o = { code: '482913', top: 520, label: 'ONE-TIME PASSWORD', ...o };
    const root = layer(mountEl, 14);
    this.el = div(root, { position: 'absolute', left: '0', right: '0', top: this.o.top + 'px', textAlign: 'center', opacity: '0' });
    this.lab = div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '36px', letterSpacing: '6px', color: P.dim, textShadow: SHADOW, marginBottom: '14px' }, this.o.label);
    const row = div(this.el, { display: 'inline-flex', gap: '14px' });
    this.cells = [...this.o.code].map(() => {
      const c = div(row, { width: '118px', height: '160px', borderRadius: '18px', background: 'rgba(5,9,20,0.78)', boxShadow: `inset 0 0 0 3px rgba(255,182,39,0.55), 0 0 30px rgba(5,9,20,0.8)`, overflow: 'hidden', position: 'relative' });
      const d = div(c, { position: 'absolute', left: '0', right: '0', top: '0', fontFamily: F.title, fontSize: '150px', lineHeight: '160px', color: P.gold, textShadow: '0 0 24px rgba(255,182,39,0.45)' });
      return { c, d };
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.25, 0.3));
    this.el.style.transform = `scale(${(0.92 + 0.08 * easeOut((t - o.start) / 0.35)).toFixed(4)})`;
    this.cells.forEach((cell, i) => {
      const s = o.settle[i];
      if (t >= s) {
        const p = clamp01((t - s) / 0.25);
        cell.d.textContent = o.code[i];
        cell.d.style.transform = `translateY(${(-40 * (1 - easeOut(p))).toFixed(2)}px)`;
        cell.c.style.boxShadow = `inset 0 0 0 3px rgba(255,182,39,${(0.55 + 0.45 * (1 - p)).toFixed(3)}), 0 0 ${Math.round(30 + 30 * (1 - p))}px rgba(255,182,39,${(0.35 * (1 - p)).toFixed(3)})`;
      } else {
        const f = Math.floor(t * 30);                        // a new random digit every frame (seeded)
        cell.d.textContent = String(Math.floor(h01(f, i + 1) * 10));
        cell.d.style.transform = `translateY(${((h01(f, i + 7) - 0.5) * 60).toFixed(2)}px)`;
      }
    });
  }
}

// ---------------------------------------------------------------- validity countdown
export class ValidTimer {
  constructor(mountEl, o) {
    this.o = { top: 760, from: 180, ...o };
    const root = layer(mountEl, 14);
    this.el = div(root, { position: 'absolute', left: '0', right: '0', top: this.o.top + 'px', textAlign: 'center', opacity: '0' });
    this.pill = div(this.el, { display: 'inline-block', padding: '8px 26px 6px', borderRadius: '40px', background: 'rgba(5,9,20,0.8)', boxShadow: 'inset 0 0 0 2px rgba(255,182,39,0.7)', fontFamily: F.caption, fontWeight: '700', fontSize: '46px', letterSpacing: '2px', color: P.white, fontVariantNumeric: 'tabular-nums' });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.25, 0.3));
    const left = Math.max(0, o.from - Math.floor(Math.max(0, t - (o.t0 != null ? o.t0 : o.start))));
    const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
    this.pill.innerHTML = `<span style="color:${P.dim}">VALID </span><span style="color:${P.gold}">${mm}:${ss}</span>`;
  }
}

// ---------------------------------------------------------------- DLT template check (hero)
export class TemplateCheck {
  constructor(mountEl, o) {
    this.o = { top: 330, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '74px', width: '868px', top: this.o.top + 'px', opacity: '0' });
    const card = (label) => {
      const c = div(this.el, { position: 'relative', padding: '18px 26px 22px', borderRadius: '22px', background: 'rgba(5,9,20,0.86)', boxShadow: 'inset 0 0 0 2px rgba(214,224,240,0.22), 0 10px 40px rgba(0,0,0,0.5)', marginBottom: '26px' });
      div(c, { fontFamily: F.caption, fontWeight: '700', fontSize: '30px', letterSpacing: '5px', color: P.dim, marginBottom: '8px' }, label);
      const body = div(c, { fontFamily: F.caption, fontWeight: '600', fontSize: '50px', lineHeight: '1.18', color: 'rgba(214,224,240,0.55)', whiteSpace: 'pre-wrap', wordBreak: 'normal' });
      return { c, body };
    };
    this.msg = card('MESSAGE FROM ABCBNK');
    this.tpl = card('REGISTERED TEMPLATE');
    const spans = (body, text, varChip) => [...text].map((ch, i) => {
      const s = document.createElement('span'); s.textContent = ch; body.appendChild(s); return s;
    });
    this.msgSpans = spans(this.msg.body, this.o.msg);
    // template: {#var#} as one gold chip, the rest per character
    this.tplSpans = [];
    for (const part of this.o.tpl.split(/(\{#var#\})/)) {
      if (!part) continue;
      if (part === '{#var#}') {
        const chip = document.createElement('span'); chip.textContent = '{#var#}';
        Object.assign(chip.style, { color: P.navyDeep || '#050914', background: 'rgba(255,182,39,0.85)', borderRadius: '10px', padding: '0 8px', fontWeight: '700' });
        this.tpl.body.appendChild(chip); this.tplSpans.push(chip); this.varChip = chip;
      } else for (const ch of part) { const s = document.createElement('span'); s.textContent = ch; this.tpl.body.appendChild(s); this.tplSpans.push(s); }
    }
    // MATCH badge, BLOCKED stamp
    this.match = div(this.el, { position: 'absolute', right: '22px', top: '-34px', padding: '6px 22px 4px', borderRadius: '14px', background: P.gold, color: '#050914', fontFamily: F.caption, fontWeight: '700', fontSize: '52px', letterSpacing: '2px', opacity: '0', boxShadow: '0 0 40px rgba(255,182,39,0.6)' }, '✓ MATCH');
    this.stamp = div(this.el, { position: 'absolute', left: '50%', top: '46%', fontFamily: F.title, fontSize: '230px', lineHeight: '1', color: RED, letterSpacing: '6px', padding: '6px 40px 0', border: `12px solid ${RED}`, borderRadius: '24px', opacity: '0', background: 'rgba(5,9,20,0.55)', textShadow: '0 0 30px rgba(255,77,77,0.45)' }, 'BLOCKED');
    // which message index holds the extra space
    this.varLen = this.o.code ? this.o.code.length : 6;
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.3, 0.35));
    const tq = o.tplAt != null ? clamp01((t - o.tplAt) / 0.35) : 1;
    this.tpl.c.style.opacity = String(tq.toFixed(3));
    this.tpl.c.style.transform = `translateY(${(30 * (1 - easeOut(tq))).toFixed(2)}px)`;
    const extra = o.extraAt != null && t >= o.extraAt;
    const text = extra ? o.msgExtra : o.msg;
    // rebuild message spans when switching to the extra-space copy
    if (extra !== this._extra) {
      this._extra = extra;
      this.msg.body.textContent = '';
      this.msgSpans = [...text].map((ch, i) => { const s = document.createElement('span'); s.textContent = ch; this.msg.body.appendChild(s); return s; });
      if (extra) { const i = o.extraIndex; Object.assign(this.msgSpans[i].style, { background: 'rgba(255,77,77,0.9)', borderRadius: '6px' }); }
    }
    const [s0, s1] = extra ? o.extraSweep : o.sweep;
    const n = this.msgSpans.length;
    const lit = Math.floor(n * clamp01((t - s0) / Math.max(0.01, s1 - s0)));
    const stopAt = extra ? o.extraIndex : n;           // the mismatch stops the sweep
    this.msgSpans.forEach((s, i) => {
      const on = i < Math.min(lit, stopAt + (extra ? 1 : 0));
      const bad = extra && i === o.extraIndex && lit > i;
      s.style.color = bad ? RED : on ? P.gold : 'rgba(214,224,240,0.55)';
      s.style.textShadow = on && !bad ? '0 0 14px rgba(255,182,39,0.5)' : 'none';
    });
    // template lights in step (its first token is the {#var#} chip = the 6 code digits)
    let k = 0;
    this.tplSpans.forEach((s, i) => {
      const span = s === this.varChip ? this.varLen : 1;
      const on = lit >= Math.min(stopAt, k + span) && (!extra || k + span <= o.extraIndex);
      if (s !== this.varChip) { s.style.color = on ? P.gold : 'rgba(214,224,240,0.55)'; s.style.textShadow = on ? '0 0 14px rgba(255,182,39,0.5)' : 'none'; }
      else s.style.boxShadow = on ? '0 0 20px rgba(255,182,39,0.8)' : 'none';
      k += span;
    });
    const m = clamp01((t - o.matchAt) / 0.25) * (extra ? 0 : 1);
    this.match.style.opacity = String(m.toFixed(3));
    this.match.style.transform = `scale(${(0.6 + 0.4 * back(m)).toFixed(4)})`;
    const b = o.blockAt != null ? clamp01((t - o.blockAt) / 0.2) : 0;
    this.stamp.style.opacity = String(b.toFixed(3));
    this.stamp.style.transform = `translate(-50%, -50%) rotate(-8deg) scale(${(1.6 - 0.6 * easeOut(b)).toFixed(4)})`;
    this.msg.c.style.boxShadow = extra && t >= o.blockAt ? `inset 0 0 0 3px ${RED}, 0 10px 40px rgba(0,0,0,0.5)` : 'inset 0 0 0 2px rgba(214,224,240,0.22), 0 10px 40px rgba(0,0,0,0.5)';
  }
}

// ---------------------------------------------------------------- unregistered sender
export class SenderReject {
  constructor(mountEl, o) {
    this.o = { top: 380, sender: 'XY-ABCBNK', ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '74px', width: '868px', top: this.o.top + 'px', opacity: '0' });
    const card = div(this.el, { padding: '22px 28px 26px', borderRadius: '22px', background: 'rgba(5,9,20,0.86)', boxShadow: 'inset 0 0 0 2px rgba(214,224,240,0.22)' });
    div(card, { fontFamily: F.caption, fontWeight: '700', fontSize: '30px', letterSpacing: '5px', color: P.dim }, 'NEW SENDER');
    this.chip = div(card, { display: 'inline-block', marginTop: '10px', fontFamily: F.mono, fontWeight: '700', fontSize: '74px', color: P.white, padding: '4px 20px', borderRadius: '12px', boxShadow: 'inset 0 0 0 3px rgba(214,224,240,0.5)' }, this.o.sender);
    div(card, { fontFamily: F.caption, fontWeight: '600', fontSize: '40px', color: 'rgba(214,224,240,0.6)', marginTop: '14px' }, '"Your ABC Bank account is blocked. Click here…"');
    this.list = div(this.el, { marginTop: '22px', padding: '18px 28px 20px', borderRadius: '22px', background: 'rgba(5,9,20,0.86)', boxShadow: 'inset 0 0 0 2px rgba(214,224,240,0.22)', opacity: '0' });
    div(this.list, { fontFamily: F.caption, fontWeight: '700', fontSize: '30px', letterSpacing: '5px', color: P.dim, marginBottom: '6px' }, 'REGISTERED SENDERS · ABCBNK');
    for (const s of ['AX-ABCBNK', 'AD-ABCBNK', 'JM-ABCBNK']) div(this.list, { fontFamily: F.mono, fontWeight: '700', fontSize: '50px', color: P.gold, lineHeight: '1.25' }, s + '  ✓');
    this.stamp = div(this.el, { position: 'absolute', left: '50%', top: '116%', fontFamily: F.caption, fontWeight: '700', fontSize: '84px', lineHeight: '1.0', textAlign: 'center', color: RED, padding: '14px 30px 10px', border: `9px solid ${RED}`, borderRadius: '20px', background: 'rgba(5,9,20,0.7)', whiteSpace: 'nowrap', opacity: '0' });
    this.stamp.innerHTML = 'REJECTED<div style="font-size:44px;font-weight:600;letter-spacing:1px">not registered</div>';
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.3, 0.3));
    this.list.style.opacity = String(easeOut((t - o.listAt) / 0.3).toFixed(3));
    const r = clamp01((t - o.rejectAt) / 0.2);
    this.stamp.style.opacity = String(r.toFixed(3));
    this.stamp.style.transform = `translate(-50%, -50%) rotate(-7deg) scale(${(1.5 - 0.5 * easeOut(r)).toFixed(4)})`;
    this.chip.style.boxShadow = r > 0 ? `inset 0 0 0 3px ${RED}` : 'inset 0 0 0 3px rgba(214,224,240,0.5)';
    this.chip.style.color = r > 0 ? RED : P.white;
  }
}

// ---------------------------------------------------------------- tower rings (over footage)
export class TowerRings {
  constructor(mountEl, o) {
    this.o = { every: 0.32, fall: 520, life: 1.1, ...o };
    this.root = layer(mountEl, 6);
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('width', '1080'); this.svg.setAttribute('height', '1920');
    Object.assign(this.svg.style, { position: 'absolute', left: '0', top: '0' });
    this.svg.innerHTML = '<defs><filter id="trg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>';
    this.rings = Array.from({ length: 8 }, () => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const glow = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      glow.setAttribute('fill', 'none'); glow.setAttribute('stroke', 'rgba(255,182,39,0.7)'); glow.setAttribute('stroke-width', '12'); glow.setAttribute('filter', 'url(#trg)');
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      e.setAttribute('fill', 'none'); e.setAttribute('stroke', P.gold); e.setAttribute('stroke-width', '4');
      g.append(glow, e); this.svg.appendChild(g); return { g, glow, e };
    });
    this.root.appendChild(this.svg);
  }
  update(t) {
    const o = this.o;
    this.rings.forEach((r, i) => {
      if (!vis(t, o)) { r.g.style.opacity = '0'; return; }
      // ring i of the train currently alive
      const k = Math.floor((t - o.start) / o.every) - i;
      const born = o.start + k * o.every, u = (t - born) / o.life;
      if (k < 0 || u < 0 || u > 1 || born > o.end - 0.2) { r.g.style.opacity = '0'; return; }
      const y = o.y + o.fall * easeOut(u), rx = 30 + 330 * u, ry = 10 + 70 * u;
      for (const el of [r.e, r.glow]) { el.setAttribute('cx', String(o.x)); el.setAttribute('cy', y.toFixed(2)); el.setAttribute('rx', rx.toFixed(2)); el.setAttribute('ry', ry.toFixed(2)); }
      r.g.style.opacity = String((Math.sin(Math.PI * u) * env(t, o.start, o.end, 0.15, 0.25)).toFixed(3));
    });
  }
}

// ---------------------------------------------------------------- sender name breakdown
export class SenderName {
  constructor(mountEl, o) {
    this.o = { top: 420, name: 'AX-ABCBNK-T', ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '40px', right: '40px', top: this.o.top + 'px', textAlign: 'center', opacity: '0' });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '36px', letterSpacing: '6px', color: P.dim, textShadow: SHADOW, marginBottom: '4px' }, 'SENDER');
    const name = div(this.el, { fontFamily: F.title, fontSize: '176px', lineHeight: '1', color: P.gold, letterSpacing: '4px', whiteSpace: 'nowrap', textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 30px rgba(5,9,20,0.85), 0 0 50px rgba(255,182,39,0.3)' });
    const cut = this.o.name.lastIndexOf('-');
    name.appendChild(document.createTextNode(this.o.name.slice(0, cut)));
    this.tail = document.createElement('span'); this.tail.textContent = this.o.name.slice(cut);
    Object.assign(this.tail.style, { display: 'inline-block', transformOrigin: '50% 60%' });
    name.appendChild(this.tail);
    const grid = div(this.el, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '22px', width: '860px', margin: '46px auto 0' });
    this.chips = this.o.chips.map((c, i) => {
      const el = div(grid, { display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 20px', borderRadius: '18px', background: 'rgba(5,9,20,0.82)', boxShadow: i === 0 ? `inset 0 0 0 3px ${P.gold}` : 'inset 0 0 0 2px rgba(214,224,240,0.35)', opacity: '0' });
      div(el, { width: '78px', height: '78px', borderRadius: '14px', background: i === 0 ? P.gold : 'rgba(214,224,240,0.18)', color: i === 0 ? '#050914' : P.white, fontFamily: F.title, fontSize: '70px', lineHeight: '84px', textAlign: 'center' }, c.k);
      div(el, { fontFamily: F.caption, fontWeight: '700', fontSize: '46px', color: i === 0 ? P.gold : P.white, letterSpacing: '1px', textAlign: 'left' }, c.text);
      return { el, at: c.at };
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.3, 0.35));
    const p = clamp01((t - o.pulseAt) / 1.2);
    const pulse = p > 0 && p < 1 ? Math.abs(Math.sin(p * Math.PI * 2)) : 0;
    this.tail.style.transform = `scale(${(1 + 0.22 * pulse + (t >= o.pulseAt ? 0.06 : 0)).toFixed(4)})`;
    this.tail.style.color = t >= o.pulseAt ? '#FFE2A0' : P.gold;
    this.tail.style.textShadow = t >= o.pulseAt ? `0 0 ${Math.round(30 + 50 * pulse)}px rgba(255,182,39,0.9), 0 4px 6px rgba(5,9,20,0.9)` : '';
    for (const c of this.chips) {
      const q = clamp01((t - c.at) / 0.3);
      c.el.style.opacity = String(q.toFixed(3));
      c.el.style.transform = `translateY(${(30 * (1 - easeOut(q))).toFixed(2)}px) scale(${(0.9 + 0.1 * back(q)).toFixed(4)})`;
    }
  }
}

// ---------------------------------------------------------------- OTP input boxes
export class OtpBoxes {
  constructor(mountEl, o) {
    this.o = { top: 300, code: '482913', ...o };
    const root = layer(mountEl, 14);
    this.el = div(root, { position: 'absolute', left: '0', right: '0', top: this.o.top + 'px', textAlign: 'center', opacity: '0' });
    div(this.el, { fontFamily: F.caption, fontWeight: '700', fontSize: '36px', letterSpacing: '6px', color: P.white, textShadow: SHADOW, marginBottom: '12px' }, 'ENTER OTP');
    const row = div(this.el, { display: 'inline-flex', gap: '12px' });
    this.cells = [...this.o.code].map(() => {
      const c = div(row, { width: '104px', height: '134px', borderRadius: '16px', background: 'rgba(5,9,20,0.82)', boxShadow: 'inset 0 0 0 3px rgba(214,224,240,0.4)', fontFamily: F.title, fontSize: '118px', lineHeight: '140px', color: P.gold });
      return c;
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.25));
    this.cells.forEach((c, i) => {
      const on = t >= o.at[i];
      c.textContent = on ? o.code[i] : '';
      const p = on ? clamp01((t - o.at[i]) / 0.18) : 0;
      c.style.transform = `scale(${(1 + 0.12 * Math.sin(Math.PI * p)).toFixed(4)})`;
      c.style.boxShadow = on ? `inset 0 0 0 3px ${P.gold}` : 'inset 0 0 0 3px rgba(214,224,240,0.4)';
    });
  }
}

// ---------------------------------------------------------------- check list
export class CheckList {
  constructor(mountEl, o) {
    this.o = { top: 420, ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '110px', width: '829px', top: this.o.top + 'px', opacity: '0' });
    this.rows = this.o.items.map((it) => {
      const r = div(this.el, { display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '26px', padding: '12px 26px', borderRadius: '20px', background: 'rgba(5,9,20,0.8)', opacity: '0' });
      const tick = div(r, { width: '92px', height: '92px', borderRadius: '50%', background: P.gold, color: '#050914', fontFamily: F.caption, fontWeight: '700', fontSize: '72px', lineHeight: '96px', textAlign: 'center' }, '✓');
      div(r, { fontFamily: F.caption, fontWeight: '700', fontSize: '76px', color: P.white, letterSpacing: '1px', textShadow: SHADOW }, it.text);
      return { r, tick, at: it.at };
    });
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.3));
    for (const r of this.rows) {
      const q = clamp01((t - r.at) / 0.28);
      r.r.style.opacity = String(q.toFixed(3));
      r.r.style.transform = `translateX(${(-40 * (1 - easeOut(q))).toFixed(2)}px)`;
      r.tick.style.transform = `scale(${(0.4 + 0.6 * back(clamp01((t - r.at - 0.08) / 0.3))).toFixed(4)})`;
    }
  }
}

// ---------------------------------------------------------------- key + scam bubble + red X
export class KeyBubble {
  constructor(mountEl, o) {
    this.o = { top: 330, code: '482913', bubble: 'Sir, please share the OTP', ...o };
    const root = layer(mountEl, 15);
    this.el = div(root, { position: 'absolute', left: '0', right: '0', top: this.o.top + 'px', height: '1100px', opacity: '0' });
    // gold key (SVG), the code engraved on its bow
    this.key = div(this.el, { position: 'absolute', left: '50%', top: '0', width: '760px', height: '330px', transformOrigin: '50% 50%' });
    this.key.innerHTML = `<svg width="760" height="330" viewBox="0 0 760 330"><defs>
      <linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2A0"/><stop offset="0.5" stop-color="#FFB627"/><stop offset="1" stop-color="#B9790C"/></linearGradient>
      <filter id="kgl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter></defs>
      <g filter="url(#kgl)" opacity="0.55"><circle cx="165" cy="165" r="150" fill="#FFB627"/><rect x="300" y="135" width="420" height="60" rx="20" fill="#FFB627"/></g>
      <circle cx="165" cy="165" r="150" fill="url(#kg)"/><circle cx="165" cy="165" r="104" fill="#0B1530"/>
      <rect x="300" y="135" width="430" height="60" rx="22" fill="url(#kg)"/>
      <rect x="610" y="190" width="38" height="80" rx="8" fill="url(#kg)"/><rect x="676" y="190" width="38" height="58" rx="8" fill="url(#kg)"/><rect x="540" y="190" width="30" height="46" rx="8" fill="url(#kg)"/>
      <text x="165" y="190" text-anchor="middle" font-family="Bebas Neue" font-size="78" fill="#FFB627" letter-spacing="2">${this.o.code}</text></svg>`;
    this.keyLab = div(this.el, { position: 'absolute', left: '0', right: '0', top: '350px', textAlign: 'center', fontFamily: F.caption, fontWeight: '700', fontSize: '50px', letterSpacing: '3px', color: P.white, textShadow: SHADOW, opacity: '0' });
    rich(this.keyLab, 'THE KEY TO {YOUR ACCOUNT}');
    // generic chat bubble: grey, no app chrome, an initial instead of a face
    this.bubble = div(this.el, { position: 'absolute', left: '100px', width: '840px', top: '470px', opacity: '0', display: 'flex', alignItems: 'flex-end', gap: '20px' });
    div(this.bubble, { flex: '0 0 96px', height: '96px', borderRadius: '50%', background: 'rgba(214,224,240,0.25)', color: P.white, fontFamily: F.caption, fontWeight: '700', fontSize: '50px', lineHeight: '98px', textAlign: 'center' }, '?');
    const b = div(this.bubble, { padding: '26px 34px 28px', borderRadius: '34px 34px 34px 8px', background: '#e4e9f3', color: '#0b1530', fontFamily: F.caption, fontWeight: '600', fontSize: '62px', lineHeight: '1.1' }, this.o.bubble);
    this.cross = div(this.el, { position: 'absolute', left: '50%', top: '560px', width: '620px', height: '620px', opacity: '0' });
    this.cross.innerHTML = `<svg width="620" height="620" viewBox="0 0 620 620"><g stroke="${RED}" stroke-width="64" stroke-linecap="round" fill="none" style="filter:drop-shadow(0 0 22px rgba(255,77,77,0.6))">
      <line id="x1" x1="90" y1="90" x2="530" y2="530" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><line id="x2" x1="530" y1="90" x2="90" y2="530" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></g></svg>`;
    this.x1 = this.cross.querySelector('#x1'); this.x2 = this.cross.querySelector('#x2');
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.25, 0.35));
    const k = clamp01((t - o.keyAt) / 0.4), m = clamp01((t - o.bubbleAt + 0.3) / 0.5);
    const glow = Math.sin(Math.PI * clamp01((t - o.keyAt - 0.2) / 0.8));
    this.key.style.transform = `translateX(-50%) translateY(${(-60 * easeInOut(m)).toFixed(2)}px) scale(${((0.55 + 0.45 * back(k)) * (1 - 0.3 * easeInOut(m))).toFixed(4)}) rotate(${(-10 + 10 * easeOut(k)).toFixed(2)}deg)`;
    this.key.style.opacity = String(k.toFixed(3));
    this.key.style.filter = `drop-shadow(0 0 ${Math.round(10 + 40 * glow)}px rgba(255,182,39,0.7))`;
    this.keyLab.style.opacity = String((clamp01((t - o.keyAt - 0.25) / 0.3) * (1 - easeInOut(m))).toFixed(3));
    const bq = clamp01((t - o.bubbleAt) / 0.3);
    this.bubble.style.opacity = String(bq.toFixed(3));
    this.bubble.style.transform = `translateY(${(40 * (1 - easeOut(bq))).toFixed(2)}px) scale(${(0.9 + 0.1 * back(bq)).toFixed(4)})`;
    const c = clamp01((t - o.crossAt) / 0.18), c2 = clamp01((t - o.crossAt - 0.12) / 0.18);
    this.cross.style.opacity = c > 0 ? '1' : '0';
    this.cross.style.transform = `translate(-50%, -50%) scale(${(1.15 - 0.15 * easeOut(c)).toFixed(4)})`;
    this.x1.setAttribute('stroke-dashoffset', String((1 - easeOut(c)).toFixed(4)));
    this.x2.setAttribute('stroke-dashoffset', String((1 - easeOut(c2)).toFixed(4)));
    this.bubble.style.filter = c > 0 ? `grayscale(${c.toFixed(3)}) brightness(${(1 - 0.35 * c).toFixed(3)})` : 'none';
  }
}

// ---------------------------------------------------------------- scrim
const SCRIMS = [];   // every blurring scrim: the canvas filter is the strongest active one (pure fn of t)
export class Scrim {
  constructor(mountEl, o, ctx) {
    this.o = { peak: 0.7, fade: 0.35, ...o };
    this.ctx = ctx;
    if (this.o.blur) SCRIMS.push(this);
    this.el = div(layer(mountEl, o.z || 7), { position: 'absolute', inset: '0', opacity: '0',
      background: 'radial-gradient(ellipse at 50% 40%, rgba(5,9,20,0.55) 0%, rgba(5,9,20,0.92) 75%)' });
  }
  update(t) {
    const o = this.o;
    this.el.style.opacity = vis(t, o) ? String((o.peak * env(t, o.start, o.end, o.fade, o.fade)).toFixed(4)) : '0';
    if (!o.blur) return;
    let k = 0, r = 0;
    for (const s of SCRIMS) if (vis(t, s.o)) { const e = env(t, s.o.start, s.o.end, s.o.fade, s.o.fade); if (e > k) { k = e; r = s.o.blur; } }
    this.ctx.sceneEl.style.filter = k > 0 ? `blur(${(r * k).toFixed(2)}px) brightness(${(1 - 0.35 * k).toFixed(3)})` : '';
  }
}

export class CaptionShade {
  constructor(mountEl, o) {
    this.o = { top: 1130, bottom: 1600, peak: 0.84, fade: 0.2, ...o };
    this.el = div(layer(mountEl, o.z || 8), { position: 'absolute', left: '0', right: '0', top: this.o.top + 'px', height: (this.o.bottom - this.o.top) + 'px', opacity: '0',
      background: 'linear-gradient(to bottom, rgba(5,9,20,0) 0%, rgba(5,9,20,1) 34%, rgba(5,9,20,1) 72%, rgba(5,9,20,0) 100%)' });
  }
  update(t) {
    const o = this.o;
    this.el.style.opacity = vis(t, o) ? String((o.peak * env(t, o.start, o.end, o.fade, o.fade)).toFixed(4)) : '0';
  }
}

// ---------------------------------------------------------------- floating OTP SMS card
export class SmsCard {
  constructor(mountEl, o) {
    this.o = { sender: 'AX-ABCBNK-T', code: '482913', body: 'is your OTP. Valid for 3 minutes. Do not share it with anyone.', width: 460, ...o };
    this.el = div(layer(mountEl, o.z || 16), { position: 'absolute', left: this.o.left + 'px', top: this.o.top + 'px', width: this.o.width + 'px', boxSizing: 'border-box', opacity: '0', padding: '18px 26px 22px',
      borderRadius: '28px', background: 'rgba(5,9,20,0.93)', border: `4px solid ${P.gold}`, boxShadow: '0 0 34px rgba(255,182,39,0.42), 0 14px 44px rgba(0,0,0,0.6)', transformOrigin: '50% 50%' });
    const head = div(this.el, { display: 'flex', alignItems: 'center', gap: '14px' });
    const ic = div(head, { width: '52px', height: '52px', flex: '0 0 52px', borderRadius: '13px', background: P.gold, position: 'relative' });
    div(ic, { position: 'absolute', left: '11px', top: '13px', width: '30px', height: '21px', borderRadius: '5px', background: '#0b1530' });
    div(ic, { position: 'absolute', left: '15px', top: '32px', width: '0', height: '0', borderLeft: '9px solid #0b1530', borderBottom: '9px solid transparent' });
    div(head, { fontFamily: F.caption, fontWeight: '700', fontSize: '50px', lineHeight: '1', letterSpacing: '1px', color: P.white, whiteSpace: 'nowrap' }, this.o.sender);
    div(this.el, { fontFamily: F.title, fontSize: '118px', lineHeight: '1.02', letterSpacing: '5px', color: P.gold, margin: '10px 0 2px', textShadow: '0 0 26px rgba(255,182,39,0.45)' }, this.o.code);
    div(this.el, { fontFamily: F.caption, fontWeight: '600', fontSize: '42px', lineHeight: '1.14', color: P.white }, this.o.body);
  }
  update(t) {
    const o = this.o;
    if (!vis(t, o)) { this.el.style.opacity = '0'; return; }
    const q = o.popAt != null ? clamp01((t - o.popAt) / 0.28) : 1;
    const out = o.fadeOut ? clamp01((o.end - t) / o.fadeOut) : 1;
    this.el.style.opacity = String(Math.min(clamp01(q * 2.5), out).toFixed(3));
    this.el.style.transform = `scale(${(0.8 + 0.2 * back(q)).toFixed(4)})`;
  }
}

export const OTP_OVERLAYS = {
  screenUI: ScreenUI, digitRoll: DigitRoll, validTimer: ValidTimer, templateCheck: TemplateCheck, senderReject: SenderReject,
  towerRings: TowerRings, senderName: SenderName, otpBoxes: OtpBoxes, checkList: CheckList, keyBubble: KeyBubble, scrim: Scrim, smsCard: SmsCard, captionShade: CaptionShade,
};
