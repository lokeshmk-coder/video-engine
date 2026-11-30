/*
 * LONG-FORM extras (phone-02-long) — additive modules; nothing here changes
 * the phone-02 modules they build on.
 *
 *   ScreenPhone  the customer's phone (world/phone.js) with extra generic
 *                screens on a timeline: opts.screens [{ at, s }] where s is
 *                'pending'  "Payment pending · ₹20 debited · shop: not received"
 *                'scam'     a fake prompt "Enter UPI PIN to RECEIVE ₹5,000" + keypad
 *                'pay' | 'pin' | 'success' fall through to the phone-02 screens.
 *                Generic UI only (no app, no OS elements).
 *   Flicker      a red glow + point light that glitches on/off in [start, end]
 *                (the timed-out token in CH7). opts: { at, start, end, size, color, steady }
 */
import * as THREE from 'three';
import { Module, glowTex, RED } from './kit.js';
import { Phone } from './phone.js';
import { clamp01, easeOut } from '../core/util.js';

const SW = 540, SH = 1120;

export class ScreenPhone extends Phone {
  constructor(ctx, o) {
    super(ctx, o);
    this.id = o.id || 'screenPhone';
    this.screens = (o.screens || []).slice().sort((a, b) => a.at - b.at);
  }
  state(t) {
    let cur = null;
    for (const s of this.screens) if (t >= s.at) cur = s;
    if (cur && (cur.s === 'pending' || cur.s === 'scam')) return { s: cur.s, p: cur.s === 'scam' && cur.tapAt != null ? (t >= cur.tapAt ? 1 : 0) : 0 };
    return super.state(t);
  }
  draw(st) {
    if (st.s !== 'pending' && st.s !== 'scam') return super.draw(st);
    const key = st.s + ':' + st.p;
    if (key === this._key) return;
    this._key = key;
    const g = this.screenTex.userData.canvas.getContext('2d'), w = SW, h = SH;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1d42'); gr.addColorStop(1, '#060b1a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (st.s === 'pending') {
      // hourglass
      g.strokeStyle = '#ffb627'; g.lineWidth = 12; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(w / 2 - 70, 250); g.lineTo(w / 2 + 70, 250); g.lineTo(w / 2 - 70, 470); g.lineTo(w / 2 + 70, 470); g.closePath(); g.stroke();
      g.fillStyle = '#ffffff'; g.font = '700 58px "Barlow Condensed"'; g.fillText('PAYMENT PENDING', w / 2, 600);
      g.fillStyle = '#ff4d4d'; g.font = '400 128px "Bebas Neue"'; g.fillText('−₹20', w / 2, 750);
      g.fillStyle = '#c9d3ea'; g.font = '600 40px "Barlow Condensed"'; g.fillText('DEBITED FROM YOUR ACCOUNT', w / 2, 810);
      g.fillStyle = '#8f9bb8'; g.font = '600 38px "Barlow Condensed"'; g.fillText('MURUGAN TEA STALL: NOT RECEIVED', w / 2, 900);
    } else {
      g.fillStyle = '#c9d3ea'; g.font = '700 40px "Barlow Condensed"'; g.fillText('RECEIVE MONEY', w / 2, 150);
      g.fillStyle = '#ffb627'; g.font = '400 150px "Bebas Neue"'; g.fillText('₹5,000', w / 2, 320);
      g.fillStyle = '#ffffff'; g.font = '700 44px "Barlow Condensed"';
      g.fillText('Enter UPI PIN to', w / 2, 410); g.fillText('RECEIVE ₹5,000', w / 2, 462);
      for (let i = 0; i < 4; i++) {
        const x = w / 2 + (i - 1.5) * 72, y = 535;
        g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.strokeStyle = 'rgba(214,224,240,0.7)'; g.lineWidth = 4; g.stroke();
      }
      g.font = '600 52px "Barlow Condensed"';
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'OK'].forEach((L, i) => {
        if (!L) return;
        const x = w / 2 + ((i % 3) - 1) * 150, y = 680 + Math.floor(i / 3) * 112;
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(x, y - 17, 44, 0, Math.PI * 2); g.fill();
        g.fillStyle = L === 'OK' ? '#ffb627' : '#e6ecf8'; g.fillText(L, x, y);
      });
    }
    this.screenTex.needsUpdate = true;
  }
}

export class Flicker extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'flicker');
    const col = new THREE.Color(o.color || RED);
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col.clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.sprite.scale.setScalar(o.size || 4);
    this.sprite.userData.bloom = true; this.sprite.userData.noDepth = true;
    this.light = new THREE.PointLight(col, 0, 0, 2);
    this.group.add(this.sprite, this.light);
    this.col = col;
  }
  update(t) {
    const o = this.o;
    const env = Math.min(clamp01((t - o.start) / 0.15), clamp01((o.end - t) / 0.3));
    const k = Math.floor(t * 30), h = Math.sin(k * 78.233) * 43758.5453, r = h - Math.floor(h);   // per-frame glitch
    const on = o.steady ? env : env * (r > 0.3 ? 1 : 0.1) * (0.7 + 0.3 * easeOut(r));   // steady: no glitch (thumbnails)
    this.sprite.material.color.copy(this.col).multiplyScalar(2.2 * on);
    this.light.intensity = 60 * on;
    this.group.visible = env > 0;
  }
}
