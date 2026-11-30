/*
 * EPISODE 3 (OTP) world modules — additive; the phone-02 modules are reused unchanged
 * (three AppBank instances: YOUR BANK / SMS COMPANY / YOUR MOBILE OPERATOR).
 *
 *   MessageToken  the OTP as a gold message: a rounded gold envelope with a glowing seal,
 *                 a halo, its own small light and a light trail (its own past path,
 *                 re-sampled every frame -> pure function of t). Faces the camera.
 *                 world: { module: 'messageToken', keys: (B) => [{ t, p, s, glow, trail, ease, hold }],
 *                          trailSpan = 0.8, show }
 *   BankExterior      "YOUR BANK": a solid stone block on steps with a huge round gold vault door
 *                     (ring, bolts, turning wheel). Door centre = local (0, 11.6, 11.6).
 *   SmsOffice         "SMS COMPANY": a slim glass office tower, gold message bubbles streaming out
 *                     of its face (sprites, pure function of t).
 *   OperatorBuilding  "YOUR MOBILE OPERATOR": a low wide exchange with a tall lattice mast (CC0 tower +
 *                     dish, already in assets/phone-02/models) and blue network lines radiating out,
 *                     pulses running along them.
 * Local frame of all three: base at y = 0, front faces +z; the sign reads from the street.
 */
import * as THREE from 'three';
import { Module, roundedBox, glowTex, emissiveBasic, canvasTex, signPlane, GOLD } from './kit.js';
import { model } from './models.js';
import { pathTrack, track, makeRng } from '../core/util.js';

const TRAIL_N = 80;

export class MessageToken extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'messageToken');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.scale = track(keys.map((k) => ({ t: k.t, v: k.s != null ? k.s : 1, ease: k.ease })));
    this.glow = track(keys.map((k) => ({ t: k.t, v: k.glow != null ? k.glow : 1, ease: k.ease })));
    this.trailAmt = track(keys.map((k) => ({ t: k.t, v: k.trail || 0, ease: k.ease })));
    this.trailSpan = o.trailSpan || 0.8;
    this.body = new THREE.Group(); this.group.add(this.body);
    const gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.9, roughness: 0.25, emissive: GOLD.clone().multiplyScalar(0.35), envMap: ctx.env, envMapIntensity: 1.2 });
    const env = new THREE.Mesh(roundedBox(1.6, 1.05, 0.14, 0.12, 0.02), gold);
    env.userData.bloom = true; env.userData.bloomMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.55) });
    this.body.add(env);
    // envelope flap lines (V) + seal
    const lineMat = emissiveBasic('#fff1c8', 2.2);
    if (o.face) {
      const f = signPlane(1.5, 0.95, 160, (g, W, H) => { g.fillStyle = '#0b1530'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(H * 0.74)}px "Barlow Condensed"`; g.fillText(o.face, W / 2, H * 0.53); });
      f.position.z = 0.085; this.body.add(f);
    } else for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.02), lineMat);
      l.position.set(s * 0.4, 0.2, 0.085); l.rotation.z = s * -0.62; l.userData.bloom = true; this.body.add(l);
    }
    if (!o.face) {
      const seal = new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), emissiveBasic('#ffffff', 3));
      seal.position.set(0, -0.06, 0.09); seal.userData.bloom = true; this.body.add(seal);
    }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone().multiplyScalar(0.9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.halo.scale.set(4.2, 4.2, 1); this.halo.userData.noDepth = true; this.group.add(this.halo);
    this.light = new THREE.PointLight(0xffb627, 60, 18, 2); this.group.add(this.light);
    // trail: a ribbon of points along the past path, fading toward the tail
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    this.trail = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex() }));
    this.trail.userData.bloom = true; this.trail.frustumCulled = false; this.group.add(this.trail);
    this.v = new THREE.Vector3();
  }
  update(t, ctx) {
    const p = this.pos(t), s = this.scale(t), g = this.glow(t);
    this.body.position.fromArray(p); this.halo.position.fromArray(p); this.light.position.fromArray(p);
    this.body.scale.setScalar(s);
    this.body.quaternion.copy(ctx.camera.quaternion);
    this.body.rotateZ(Math.sin(t * 1.7) * 0.06); this.body.rotateY(Math.sin(t * 1.1) * 0.15);
    this.halo.scale.setScalar(4.2 * s * (0.6 + 0.4 * g));
    this.halo.material.opacity = Math.min(1, g);
    this.light.intensity = 60 * g;
    this.body.visible = this.halo.visible = s > 0.01;
    const amt = this.trailAmt(t);
    const pa = this.trail.geometry.attributes.position, ca = this.trail.geometry.attributes.color;
    for (let i = 0; i < TRAIL_N; i++) {
      const u = i / (TRAIL_N - 1), q = this.pos(Math.max(0, t - u * this.trailSpan));
      pa.setXYZ(i, q[0], q[1], q[2]);
      const k = amt * Math.pow(1 - u, 1.6) * 1.6;
      ca.setXYZ(i, k, k * 0.71, k * 0.15);
    }
    pa.needsUpdate = true; ca.needsUpdate = true;
    this.trail.material.size = 0.55 * s;
    this.trail.visible = amt > 0.01 && s > 0.01;
  }
}

function sign(text, w, h = 3) {
  return signPlane(w, h, 90, (g, W, H) => {
    g.fillStyle = 'rgba(5,9,20,0.92)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffb627'; g.fillRect(0, H * 0.92, W, H * 0.08);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    g.font = `700 ${Math.round(H * 0.66)}px "Barlow Condensed"`; g.fillText(text, W / 2, H * 0.47);
  });
}
const stone = (hex = 0x24335c) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.82, metalness: 0.05 });
function uplight(G, x, z, ty, tx = 0, col = 0xa8bcff, power = 3000) {
  const s = new THREE.SpotLight(col, power, 0, 0.6, 0.7, 2);
  s.position.set(x, 0.6, z); s.target.position.set(tx, ty, 0); G.add(s, s.target);
}

export class BankExterior extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'bankExterior');
    const G = this.group;
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); G.add(b); return b; };
    const St = stone(), Dk = stone(0x141e3c);
    [[42, 28, 0.8], [39, 26, 1.6], [36, 24, 2.4]].forEach(([w, d, y]) => box(w, 0.8, d, 0, y - 0.4, 0, Dk));   // steps
    box(34, 26, 22, 0, 15.4, 0, St);                                                                         // the block
    box(36, 1.6, 24, 0, 29, 0, Dk);                                                                          // cornice
    box(36.4, 0.2, 24.4, 0, 28.1, 0, emissiveBasic('#ffb627', 1.1));
    for (const x of [-15.2, 15.2]) box(2.2, 26, 1, x, 15.4, 11.3, Dk);                                        // corner piers
    // the vault door
    const D = new THREE.Group(); D.position.set(0, 11.6, 11.6); G.add(D);
    const gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.3, emissive: GOLD.clone().multiplyScalar(0.28), envMap: ctx.env, envMapIntensity: 1.3 });
    const cyl = (r, d, z, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 96), m); c.rotation.x = Math.PI / 2; c.position.z = z; D.add(c); return c; };
    cyl(10.2, 0.5, -0.2, stone(0x070c1c));
    cyl(9.1, 0.9, 0.2, gold);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(9.3, 0.55, 24, 128), gold); lip.position.z = 0.5; D.add(lip);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(9.95, 0.1, 10, 128), emissiveBasic('#ffb627', 2.2)); rim.position.z = 0.1; rim.userData.bloom = true; D.add(rim);
    cyl(6.4, 0.3, 0.72, new THREE.MeshStandardMaterial({ color: 0xb9841f, metalness: 1, roughness: 0.42, envMap: ctx.env, envMapIntensity: 1 }));
    for (let i = 0; i < 16; i++) {                                                                             // bolts
      const a = (i / 16) * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), gold);
      b.position.set(Math.cos(a) * 7.8, Math.sin(a) * 7.8, 0.75); D.add(b);
    }
    this.wheel = new THREE.Group(); this.wheel.position.z = 1.2; D.add(this.wheel);
    const wr = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.36, 16, 64), gold); this.wheel.add(wr);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 0.42), gold); sp.rotation.z = (i / 3) * Math.PI; this.wheel.add(sp); }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 16), gold); this.wheel.add(hub);
    for (const y of [5.2, -5.2]) box(2.2, 1.7, 1.4, 10.7, 11.6 + y, 11.8, gold);                               // hinges
    const sg = sign(o.label || 'YOUR BANK', 18); sg.position.set(0, 24.6, 11.1); G.add(sg);
    uplight(G, -12, 30, 16, 0, 0xffd9a0, 3600); uplight(G, 12, 30, 16, 0, 0xa8bcff, 3600);
  }
  update(t) { this.wheel.rotation.z = t * 0.35; }
}

export class SmsOffice extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'smsOffice');
    const G = this.group, rng = makeRng(2207);
    const COLS = 22, ROWS = 64;
    const paint = (g, W, H) => {
      g.fillStyle = '#16305e'; g.fillRect(0, 0, W, H);
      const cw = W / COLS, ch = H / ROWS;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const v = rng.next();
        g.fillStyle = v > 0.88 ? '#bcd8ff' : v > 0.62 ? '#4f86cc' : '#1b4178';
        g.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
      }
    };
    const tex = canvasTex(1024, 2048, paint);
    const glass = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0.8, 0.9, 1), emissiveIntensity: 0.62, metalness: 0.75, roughness: 0.12, envMap: ctx.env, envMapIntensity: 1.5 });
    const dark = stone(0x0d1530);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(18, 52, 15), [glass, glass, dark, dark, glass, glass]); tower.position.y = 26; G.add(tower);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 10), [glass, glass, dark, dark, glass, glass]); crown.position.y = 54.5; G.add(crown);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.25, 15.4), emissiveBasic('#ffb627', 1.4)); edge.position.y = 52; edge.userData.bloom = true; G.add(edge);
    const base = new THREE.Mesh(new THREE.BoxGeometry(22, 5, 19), dark); base.position.y = 2.5; G.add(base);
    const sg = sign(o.label || 'SMS COMPANY', 20); sg.position.set(0, 20.5, 7.7); G.add(sg);
    // message bubbles: gold speech bubbles leave the glass and stream out toward the street
    const bt = canvasTex(256, 220, (g) => {
      g.fillStyle = '#ffb627'; g.beginPath(); g.roundRect(10, 10, 236, 150, 44); g.fill();
      g.beginPath(); g.moveTo(60, 150); g.lineTo(50, 212); g.lineTo(118, 150); g.fill();
      g.fillStyle = '#0b1530'; for (const x of [78, 128, 178]) { g.beginPath(); g.arc(x, 85, 15, 0, 7); g.fill(); }
    });
    this.bubbles = Array.from({ length: o.bubbles === false ? 0 : 34 }, () => {
      const m = new THREE.SpriteMaterial({ map: bt, transparent: true, depthWrite: false, color: new THREE.Color(1.15, 1.15, 1.15) });
      const sp = new THREE.Sprite(m); sp.userData.bloom = true; sp.userData.noDepth = true; G.add(sp);
      return { sp, ph: rng.next(), x: rng.range(-8, 8), y: rng.range(14, 50), dx: rng.range(-20, 26), dy: rng.range(-6, 14), dz: rng.range(16, 34), life: rng.range(1.9, 3.0), size: rng.range(1.5, 3.0) };
    });
    uplight(G, -10, 24, 30, 0, 0x9fc4ff, 3000); uplight(G, 10, 24, 30, 0, 0x9fc4ff, 3000);
  }
  update(t) {
    for (const b of this.bubbles) {
      const u = (t / b.life + b.ph) % 1, e = u * u * 0.4 + u * 0.6;
      b.sp.position.set(b.x + b.dx * e, b.y + b.dy * e + Math.sin(u * 6 + b.ph * 9) * 0.5, 7.8 + b.dz * e);
      const a = Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.25), s = b.size * (0.5 + 0.6 * u);
      b.sp.scale.set(s, s * 0.86, 1); b.sp.material.opacity = a;
    }
  }
}

export class OperatorBuilding extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'operatorBuilding');
    const G = this.group, rng = makeRng(3301);
    const St = stone(0x1d2c55), Dk = stone(0x0f1832);
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); G.add(b); return b; };
    box(32, 22, 22, 0, 11, 0, St);
    for (let i = 0; i < 5; i++) box(30.2, 0.5, 0.3, 0, 3 + i * 2.6, 11.1, Dk);                                  // louvre bands
    box(33, 0.8, 23, 0, 22.4, 0, Dk);
    for (const [x, z] of [[-11, -5], [-5, -6], [10, -5], [12, 4]]) box(4, 2.2, 4, x, 23.9, z, Dk);              // roof plant
    const sg = sign('YOUR MOBILE OPERATOR', 25); sg.position.set(0, 18.4, 11.1); G.add(sg);
    const jobs = [];
    jobs.push(model('U2UQoR0jlR', { height: 36, style: 'tower' }).then((m) => {
      m.traverse((x) => { if (x.isMesh) x.material = new THREE.MeshStandardMaterial({ color: 0xa8b6d4, metalness: 0.75, roughness: 0.42, envMap: ctx.env, envMapIntensity: 0.7 }); });
      m.position.y = 22.8; G.add(m);
    }));
    jobs.push(model('IDRrztoAMB', { width: 3.2, style: 'dish' }).then((d) => { d.position.set(1.6, 44, 1.6); d.rotation.y = 0.8; G.add(d); }));
    jobs.push(model('IDRrztoAMB', { width: 2.6, style: 'dish' }).then((d) => { d.position.set(-1.4, 38, 1.2); d.rotation.y = -0.9; G.add(d); }));
    this.ready = Promise.all(jobs);
    this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), emissiveBasic('#9fc4ff', 4));
    this.beacon.position.y = 59.4; this.beacon.userData.bloom = true; G.add(this.beacon);
    // network lines: arcs from the mast head out over the city
    const lineMat = emissiveBasic('#5b9bff', 1.15), pulseMat = emissiveBasic('#d6e8ff', 5), head = new THREE.Vector3(0, 54, 0);
    this.lines = [];
    for (let i = 0; i < 20; i++) {
      const a = Math.PI * (0.98 + 1.04 * (i / 19)) + rng.range(-0.04, 0.04), r = rng.range(40, 62);
      const end = new THREE.Vector3(Math.cos(a) * r, rng.range(2, 14), Math.sin(a) * r);
      const mid = head.clone().lerp(end, 0.5); mid.y += rng.range(8, 20);
      const curve = new THREE.QuadraticBezierCurve3(head, mid, end);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.11, 5, false), lineMat); tube.userData.bloom = true; G.add(tube);
      const ps = [0, 1].map(() => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), pulseMat); p.userData.bloom = true; G.add(p); return p; });
      this.lines.push({ curve, ps, ph: rng.next(), sp: rng.range(0.35, 0.6) });
    }
    uplight(G, -13, 32, 16, 0, 0xa8bcff, 3200); uplight(G, 13, 32, 16, 0, 0xa8bcff, 3200);
    const ml = new THREE.SpotLight(0x9fb8ff, 2600, 0, 0.5, 0.6, 2); ml.position.set(6, 23, 14); ml.target.position.set(0, 48, 0); G.add(ml, ml.target);
  }
  update(t) {
    this.beacon.material.color.setRGB(0.62, 0.77, 1).multiplyScalar(1.5 + 3 * (0.5 + 0.5 * Math.sin(t * 3)));
    for (const L of this.lines) L.ps.forEach((p, i) => { L.curve.getPoint((t * L.sp + L.ph + i * 0.5) % 1, p.position); });
  }
}

export const OTP_WORLD = { messageToken: MessageToken, bankExterior: BankExterior, smsOffice: SmsOffice, operatorBuilding: OperatorBuilding };
