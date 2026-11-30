/*
 * THE CUSTOMER'S PHONE (S2 scan, S3 PIN, S9 "Payment successful").
 * Body: CC0 Quaternius "Phone" restyled graphite; held by a stylized hand.
 * Screen: generic UI drawn live on a canvas (no iOS / Android elements):
 *   'pay'      ₹20 to Murugan Tea Stall + PAY
 *   'pin'      ENTER UPI PIN, 4 dots that fill on opts.pinTaps[i], keypad
 *   'sent'     dots locked, "Secured"
 *   'success'  gold ✓ "Payment successful" ₹20
 * S3 x-ray: between opts.xray[0..1] the body and screen fade to glass and the
 * gold PIN lock module inside (world/vault.js buildPinLock, 2 cm) shows; at
 * opts.dotsFly the 4 PIN dots leave the screen and fly into it; at
 * opts.lockAt its shackle snaps shut.
 * Pose: opts.keys(B) -> [{ t, p:[x,y,z], r:[rx,ry,rz], ease?, hold? }] (world).
 */
import * as THREE from 'three';
import { Module, materials, canvasTex, emissiveBasic, GOLD } from './kit.js';
import { model } from './models.js';
import { buildPinLock } from './vault.js';
import { pathTrack, clamp01, easeOut, easeInOut, smooth } from '../core/util.js';

const SW = 540, SH = 1120;

export class Phone extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'phone');
    const keys = o.keys(ctx.B);
    this.posT = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.rotT = pathTrack(keys.map((k) => ({ t: k.t, p: k.r, ease: k.ease, hold: k.hold })));
    this.o = o;
    const M = materials(ctx);
    this.pivot = new THREE.Group();
    this.group.add(this.pivot);

    // screen (canvas, redrawn only when its state changes)
    this.screenTex = canvasTex(SW, SH, () => {});
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.screenTex, transparent: true, color: new THREE.Color(1, 1, 1).multiplyScalar(0.95) });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.137), this.screenMat);
    this.screen.position.z = 0.0062; this.screen.renderOrder = 4;
    this.pivot.add(this.screen);
    this._key = null;

    // body (CC0 model) — opacity animated for the x-ray
    this.ready = model('k2kgBepoMU', { height: 0.152, style: 'phone' }).then((m) => {
      m.rotation.y = 0;
      m.position.y = -0.076;
      this.bodyMats = [];
      m.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.transparent = true; this.bodyMats.push(x.material); } });
      this.pivot.add(m);
      const s = m.userData.size;
      this.screen.position.z = s.z / 2 + 0.0008;
    });

    // inside (x-ray): board with gold traces, battery, the PIN lock module
    this.inside = new THREE.Group();
    const traces = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#0d1838'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,182,39,0.55)'; g.lineWidth = 2;
      for (let i = 0; i < 46; i++) { const x = (i * 37) % w, y = (i * 91) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ((i % 3) - 1) * 60, y); g.lineTo(x + ((i % 3) - 1) * 60, y + 80); g.stroke(); }
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.13), new THREE.MeshBasicMaterial({ map: traces, transparent: true, opacity: 0 }));
    this.inside.add(board);
    const batt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.004), new THREE.MeshStandardMaterial({ color: 0x18244a, metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0 }));
    batt.position.set(0, -0.025, 0.002); this.inside.add(batt);
    this.insideMats = [board.material, batt.material];
    const lock = buildPinLock(M, GOLD);
    lock.group.scale.setScalar(0.024); lock.group.position.set(0, 0.035, 0.004);
    this.inside.add(lock.group);
    this.lock = lock;
    this.pivot.add(this.inside);

    // flying PIN dots
    this.dots = [0, 1, 2, 3].map(() => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 16, 12), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(5) }));
      d.userData.bloom = true; this.pivot.add(d); return d;
    });

    // hand as a dark silhouette (near-black navy + a subtle cool fresnel rim) — the phone is the
    // subject; no skin tone, no face anywhere in the episode
    const skin = new THREE.MeshStandardMaterial({ color: 0x060a16, roughness: 0.7, metalness: 0.0 });
    skin.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n  totalEmissiveRadiance += vec3(0.10, 0.16, 0.36) * rimF;');
    };
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin);
    palm.scale.set(0.045, 0.055, 0.022); palm.position.set(-0.02, -0.05, -0.024); hand.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.05, 6, 16), skin);
      f.rotation.z = Math.PI / 2 - 0.15; f.position.set(0.014, -0.01 - i * 0.022, -0.013); hand.add(f);
      const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0078, 0.012, 6, 12), skin);
      tip.position.set(0.043, -0.008 - i * 0.022, -0.003); tip.rotation.x = 0.6; hand.add(tip);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.05, 6, 16), skin);
    thumb.position.set(-0.047, -0.035, -0.004); thumb.rotation.z = -0.3; hand.add(thumb);   // along the edge, behind the screen plane
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.16, 24), skin);
    wrist.position.set(-0.045, -0.15, -0.03); wrist.rotation.z = 0.35; hand.add(wrist);
    hand.traverse((x) => { if (x.isMesh) x.castShadow = true; });
    this.hand = hand; this.pivot.add(hand);
    this.handMats = [skin];
  }

  state(t) {
    const o = this.o;
    if (o.successAt != null && t >= o.successAt) return { s: 'success', p: clamp01((t - o.successAt) / 0.5) };
    if (o.dotsFly != null && t >= o.dotsFly) return { s: 'sent', p: 0 };
    if (o.pinStart != null && t >= o.pinStart) return { s: 'pin', p: o.pinTaps.filter((x) => t >= x).length };
    return { s: 'pay', p: 0 };
  }

  draw(st) {
    const key = st.s + ':' + (st.s === 'success' ? Math.round(st.p * 20) : st.p);
    if (key === this._key) return;
    this._key = key;
    const g = this.screenTex.userData.canvas.getContext('2d'), w = SW, h = SH;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1d42'); gr.addColorStop(1, '#060b1a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const head = () => {
      g.fillStyle = '#c9d3ea'; g.font = '600 38px "Barlow Condensed"'; g.fillText('PAYING MURUGAN TEA STALL', w / 2, 170);
      g.fillStyle = '#8f9bb8'; g.font = '700 28px "JetBrains Mono"'; g.fillText('murugan.tea@bank', w / 2, 214);
      g.fillStyle = '#ffb627'; g.font = '400 150px "Bebas Neue"'; g.fillText('₹20', w / 2, 380);
    };
    if (st.s === 'pay') {
      head();
      g.fillStyle = '#ffb627'; rr(g, 90, 900, w - 180, 96, 48); g.fill();
      g.fillStyle = '#0b1530'; g.font = '700 46px "Barlow Condensed"'; g.fillText('PAY', w / 2, 963);
    } else if (st.s === 'pin' || st.s === 'sent') {
      head();
      g.fillStyle = '#ffffff'; g.font = '700 40px "Barlow Condensed"'; g.fillText(st.s === 'sent' ? 'PIN SECURED' : 'ENTER UPI PIN', w / 2, 470);
      for (let i = 0; i < 4; i++) {
        const x = w / 2 + (i - 1.5) * 72, y = 535;
        g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2);
        if (st.s === 'pin' && i < st.p) { g.fillStyle = '#ffb627'; g.fill(); } else { g.strokeStyle = 'rgba(214,224,240,0.7)'; g.lineWidth = 4; g.stroke(); }
      }
      if (st.s === 'pin') {
        g.font = '600 52px "Barlow Condensed"';
        const lab = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '✓'];
        lab.forEach((L, i) => {
          if (!L) return;
          const x = w / 2 + ((i % 3) - 1) * 150, y = 680 + Math.floor(i / 3) * 112;
          g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(x, y - 17, 44, 0, Math.PI * 2); g.fill();
          g.fillStyle = L === '✓' ? '#ffb627' : '#e6ecf8'; g.fillText(L === '✓' ? 'OK' : L, x, y);
        });
      }
    } else {
      const p = easeOut(st.p);
      g.strokeStyle = '#ffb627'; g.lineWidth = 14; g.lineCap = 'round';
      g.beginPath(); g.arc(w / 2, 420, 120, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); g.stroke();
      if (p > 0.5) {
        const q = clamp01((p - 0.5) / 0.5);
        g.beginPath(); g.moveTo(w / 2 - 52, 425); g.lineTo(w / 2 - 12, 465);
        g.lineTo(w / 2 - 12 + 74 * q, 465 - 84 * q); g.stroke();
      }
      g.fillStyle = '#ffffff'; g.font = '700 54px "Barlow Condensed"'; g.fillText('PAYMENT SUCCESSFUL', w / 2, 650);
      g.fillStyle = '#ffb627'; g.font = '400 130px "Bebas Neue"'; g.fillText('₹20', w / 2, 800);
      g.fillStyle = '#c9d3ea'; g.font = '600 36px "Barlow Condensed"'; g.fillText('TO MURUGAN TEA STALL', w / 2, 860);
    }
    this.screenTex.needsUpdate = true;
  }

  update(t) {
    const o = this.o;
    this.pivot.position.fromArray(this.posT(t));
    const r = this.rotT(t);
    this.pivot.rotation.set(r[0], r[1], r[2]);
    this.draw(this.state(t));
    // x-ray: body + screen fade, inside appears
    const x = o.xray ? Math.min(smooth((t - o.xray[0]) / 0.8), 1 - smooth((t - o.xray[1]) / 0.8)) : 0;
    if (this.bodyMats) for (const m of this.bodyMats) { m.opacity = 1 - 0.82 * x; m.depthWrite = x < 0.5; }
    this.screenMat.opacity = 1 - 0.7 * x;
    for (const m of this.insideMats) m.opacity = x * (m === this.insideMats[0] ? 0.9 : 0.8);
    this.lock.group.visible = x > 0.02;
    for (const m of this.handMats) { m.transparent = x > 0; m.opacity = 1 - 0.6 * x; }
    // lock: open while waiting, snaps shut at lockAt
    const sh = o.lockAt != null ? easeInOut(clamp01((t - o.lockAt) / 0.25)) : 1;
    this.lock.shackle.position.y = 0.52 + 0.3 * (1 - sh);
    for (const d of this.lock.dots) d.material.color.copy(GOLD).multiplyScalar(o.dotsFly != null && t >= o.dotsFly + 0.7 ? 6 : 1.2);
    // PIN dots: screen -> lock
    this.dots.forEach((d, i) => {
      const t0 = (o.dotsFly || 1e9) + i * 0.08, u = clamp01((t - t0) / 0.6);
      d.visible = t >= t0 && u < 1;
      const from = new THREE.Vector3((i - 1.5) * 0.0088, 0.0685 - (535 / SH) * 0.137, 0.008);
      const to = new THREE.Vector3(-0.0065 + i * 0.0043, 0.034, 0.009);
      d.position.lerpVectors(from, to, easeInOut(u)); d.position.z += 0.012 * Math.sin(Math.PI * u);
    });
  }
}

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
