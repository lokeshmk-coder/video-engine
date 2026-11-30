/*
 * HIDDEN TECH #2 (Tap to Pay) world modules — additive; nothing existing is changed.
 * No terminal-maker, card-network, bank or phone-OS names or logos anywhere: the terminal,
 * the card, the phone and its screens are generic designs drawn here.
 *
 * Scale: 1 unit = 10 cm (the card is 0.856 x 0.54). Local frames: base at y = 0, front faces +z.
 *
 *   PayTerminal  an upright countertop card machine: screen (states below), keypad, a contactless mark.
 *                screens: (B) => [{ at, state }]  'tap' | 'wait' | 'approved' | 'declined'
 *                anchors: face (centre of the screen, on its surface)
 *   FieldLoops   gold rings leaving the screen face along +z, growing and fading with distance
 *                (the magnetic field). intensity: (B) => [{ t, v }]; range (units) = 1.4
 *   TapCard      the generic card (navy / silver, gold chip, drawn contactless mark, no network logo),
 *                its face toward +z. keys: (B) => [{ t, p, r? }], tracks (B) => { see: [{t,v}] (0 opaque ..
 *                1 see-through), coil, current, chip } (0..1). The coil is a 4-turn rectangular spiral
 *                round the edges; current = pulses running along it into the chip; chip = glow + "ON" pill.
 *   DataPulses   glowing pulses flying between points. pulses: (B) => [{ at, dur, from, to, color, size }]
 *   Recorder     a generic dark eavesdropping box (antenna, red LED). inAt, recAt: [[a,b]], fireAt
 *   VaultPhone   a generic phone (no OS UI): screens 'ready' ("Ready to pay") | 'vault' (padlock + masked number)
 *                + the gold stand-in number token sliding out (tokenKeys). screens: (B) => [{ at, state }]
 *   CafeBackdrop the dark warm café behind the 3D macro shots: counter top, bokeh lights, a back wall.
 */
import * as THREE from 'three';
import { Module, canvasTex, emissiveBasic, glowTex, roundedBox, GOLD, RED } from './kit.js';
import { clamp01, easeOut, easeInOut, pathTrack, track, makeRng } from '../core/util.js';

const FONT = '"Barlow Condensed"';
const MONO = '"JetBrains Mono"';
const tk = (keys, d = 0) => track((keys && keys.length ? keys : [{ t: 0, v: d }]).map((k) => ({ ease: 'inOut', ...k })));

/** generic contactless mark: four arcs (drawn, not any brand's artwork) */
function contactless(g, x, y, s, col, lw) {
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const r = s * (0.28 + i * 0.22); g.beginPath(); g.arc(x - s * 0.5, y, r, -0.62, 0.62); g.stroke(); }
}
function tick(g, x, y, s, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - s * 0.5, y); g.lineTo(x - s * 0.15, y + s * 0.35); g.lineTo(x + s * 0.55, y - s * 0.4); g.stroke(); }
function cross(g, x, y, s, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s / 2, y - s / 2); g.lineTo(x + s / 2, y + s / 2); g.moveTo(x + s / 2, y - s / 2); g.lineTo(x - s / 2, y + s / 2); g.stroke(); }

// ---------------------------------------------------------------- the card machine
function termScreen(state) {
  return canvasTex(640, 480, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#13234f'); bg.addColorStop(1, '#0a1433');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (state === 'tap' || state === 'wait') {
      contactless(g, W / 2 + 30, 190, 210, '#ffb627', 20);
      g.fillStyle = '#ffffff'; g.font = `700 92px ${FONT}`; g.fillText(state === 'tap' ? 'TAP HERE' : 'READING…', W / 2, 400);
    } else if (state === 'approved') {
      g.fillStyle = '#ffb627'; g.beginPath(); g.arc(W / 2, 175, 110, 0, 7); g.fill();
      tick(g, W / 2, 175, 130, '#0b1530', 26);
      g.fillStyle = '#ffb627'; g.font = `700 96px ${FONT}`; g.fillText('APPROVED', W / 2, 395);
    } else if (state === 'declined') {
      g.strokeStyle = '#ff4d4d'; g.lineWidth = 16; g.beginPath(); g.arc(W / 2, 175, 105, 0, 7); g.stroke();
      cross(g, W / 2, 175, 110, '#ff4d4d', 24);
      g.fillStyle = '#ff4d4d'; g.font = `700 96px ${FONT}`; g.fillText('DECLINED', W / 2, 395);
    }
  });
}
export class PayTerminal extends Module {
  constructor(ctx, o) {
    super(ctx, o, o.id || 'payTerminal');
    const G = this.inner = new THREE.Group(); this.group.add(G);
    G.rotation.x = o.tilt != null ? o.tilt : -0.12;
    const body = new THREE.MeshStandardMaterial({ color: 0x141b2e, metalness: 0.55, roughness: 0.38, envMap: ctx.env, envMapIntensity: 0.9 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x8e99b2, metalness: 0.95, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.0 });
    const shell = new THREE.Mesh(roundedBox(0.86, 1.72, 0.3, 0.12, 0.03), body); shell.position.y = 0.86; G.add(shell);
    const band = new THREE.Mesh(roundedBox(0.88, 0.05, 0.31, 0.02), trim); band.position.set(0, 0.25, 0); G.add(band);
    // screen + bezel
    this.screenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.35, 1.35) });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.51), this.screenMat); scr.position.set(0, 1.3, 0.152); G.add(scr);
    this.edge = emissiveBasic('#ffb627', 1.6);
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.01, 0.01), this.edge); e.position.set(0, 1.565, 0.153); e.userData.bloom = true; G.add(e);
    // keypad: 4 x 3 keys + a row of three function keys (plain colours, no labels beyond digits)
    const keyGeo = roundedBox(0.17, 0.085, 0.03, 0.025, 0.006);
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    digits.forEach((d, i) => {
      const x = ((i % 3) - 1) * 0.215, y = 0.92 - Math.floor(i / 3) * 0.11;
      const k = new THREE.Mesh(keyGeo, new THREE.MeshStandardMaterial({ color: 0x9aa3b8, metalness: 0.4, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.5 }));
      k.position.set(x, y, 0.158); G.add(k);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshBasicMaterial({ map: canvasTex(128, 90, (g, W, H) => { g.fillStyle = '#0a1226'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 70px ${FONT}`; g.fillText(d, W / 2, H * 0.55); }), transparent: true }));
      lab.position.set(x, y, 0.1745); G.add(lab);
    });
    [0x7a2a2a, 0x8a6a22, 0x276a48].forEach((c, i) => {
      const k = new THREE.Mesh(keyGeo, new THREE.MeshStandardMaterial({ color: c, metalness: 0.4, roughness: 0.45 }));
      k.position.set((i - 1) * 0.215, 0.43, 0.158); G.add(k);
    });
    // lights (local: they travel with the terminal)
    const key = new THREE.PointLight(0xffe6c4, 3.2, 6, 2); key.position.set(-0.9, 2.2, 1.6); this.group.add(key);
    const rim = new THREE.PointLight(0x7fa0ff, 2.4, 5, 2); rim.position.set(1.2, 1.6, -0.8); this.group.add(rim);
    this.group.add(new THREE.HemisphereLight(0x3a5bc0, 0x1a0e06, 0.55));
    this.states = {};
    this.screens = (o.screens ? o.screens(ctx.B) : [{ at: 0, state: 'tap' }]).slice().sort((a, b) => a.at - b.at);
    for (const s of this.screens) if (!this.states[s.state]) this.states[s.state] = termScreen(s.state);
    G.updateMatrixWorld(true); this.group.updateMatrixWorld(true);
    this.anchors = { face: G.localToWorld(new THREE.Vector3(0, 1.3, 0.16)).toArray() };
  }
  update(t) {
    let st = this.screens[0];
    for (const s of this.screens) if (t >= s.at) st = s;
    const tx = this.states[st.state];
    if (this.screenMat.map !== tx) { this.screenMat.map = tx; this.screenMat.needsUpdate = true; }
    const red = st.state === 'declined';
    this.edge.color.copy(red ? RED : GOLD).multiplyScalar(1.4 + 0.4 * Math.sin(t * 3));
  }
}

// ---------------------------------------------------------------- the field
export class FieldLoops extends Module {
  constructor(ctx, o) {
    super(ctx, o, o.id || 'fieldLoops');
    this.N = o.n || 7; this.period = o.period || 1.5; this.range = o.range || 1.4;
    this.I = tk(o.intensity ? o.intensity(ctx.B) : null, 1);
    this.rot = new THREE.Group(); this.group.add(this.rot);
    if (o.tilt) this.rot.rotation.x = o.tilt;
    const geo = new THREE.TorusGeometry(1, o.tube || 0.013, 8, 160);
    this.rings = Array.from({ length: this.N }, () => {
      const m = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(o.bright || 1.35), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const r = new THREE.Mesh(geo, m); r.userData.bloom = true; this.rot.add(r); return r;
    });
    this.core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.core.scale.set(1.0, 1.0, 1); this.core.userData.noDepth = true; this.rot.add(this.core);
  }
  update(t) {
    const I = this.I(t);
    this.rings.forEach((r, i) => {
      const u = ((t / this.period) + i / this.N) % 1;
      r.position.z = 0.02 + u * this.range;
      const s = 0.3 + 0.62 * u; r.scale.set(s, s * 0.82, s);
      r.material.opacity = 0.7 * I * Math.pow(1 - u, 1.6) * Math.min(1, u / 0.06);
    });
    this.core.material.opacity = 0.22 * I * (0.85 + 0.15 * Math.sin(t * 7));
  }
}

// ---------------------------------------------------------------- the card
function cardFace() {
  return canvasTex(1024, 646, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#2a3c68'); bg.addColorStop(0.55, '#6f7f9f'); bg.addColorStop(1, '#c6cedd');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(11,21,48,0.85)'; g.fillRect(0, H * 0.74, W, H * 0.26);
    g.fillStyle = '#ffb627'; g.fillRect(0, H * 0.74 - 5, W, 5);
    contactless(g, W * 0.43, H * 0.43, 120, 'rgba(255,255,255,0.85)', 11);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = `600 44px ${MONO}`; g.textAlign = 'left'; g.fillText('••••  ••••  ••••  4821', W * 0.08, H * 0.88);
  });
}
function spiralPoints(W, H, turns = 4, inset0 = 0.035, step = 0.02, chip = [-0.27, 0.03]) {
  const pts = [];
  pts.push(new THREE.Vector3(chip[0] - 0.02, chip[1] - 0.06, 0));                 // lead from the chip
  pts.push(new THREE.Vector3(-W / 2 + inset0, chip[1] - 0.06, 0));
  for (let i = 0; i < turns; i++) {
    const a = inset0 + i * step, b = inset0 + (i + 1) * step;
    pts.push(new THREE.Vector3(-W / 2 + a, -H / 2 + a, 0));
    pts.push(new THREE.Vector3(W / 2 - a, -H / 2 + a, 0));
    pts.push(new THREE.Vector3(W / 2 - a, H / 2 - a, 0));
    pts.push(new THREE.Vector3(-W / 2 + a, H / 2 - a, 0));
    pts.push(new THREE.Vector3(-W / 2 + b, chip[1] + 0.06, 0));
  }
  pts.push(new THREE.Vector3(chip[0] - 0.02, chip[1] + 0.06, 0));                  // lead back into the chip
  return pts;
}
export class TapCard extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, o.id || 'tapCard');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.rotK = pathTrack(keys.map((k) => ({ t: k.t, p: k.r || [0, 0, 0], ease: k.ease, hold: k.hold })));
    const T = o.tracks ? o.tracks(ctx.B) : {};
    this.see = tk(T.see, 0); this.coilT = tk(T.coil, 0); this.cur = tk(T.current, 0); this.chipT = tk(T.chip, 0);
    const W = 0.856, H = 0.54;
    this.body = new THREE.Group(); this.group.add(this.body);
    const face = cardFace();
    this.faceMat = new THREE.MeshStandardMaterial({ map: face, metalness: 0.5, roughness: 0.4, envMap: ctx.env, envMapIntensity: 0.6, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.05, transparent: true });
    this.backMat = new THREE.MeshStandardMaterial({ color: 0x1d2a4c, metalness: 0.5, roughness: 0.45, transparent: true });
    this.edgeMat = new THREE.MeshStandardMaterial({ color: 0x8e99b2, metalness: 0.9, roughness: 0.35, transparent: true });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.008), [this.edgeMat, this.edgeMat, this.edgeMat, this.edgeMat, this.faceMat, this.backMat]);
    // rounded look: the slab is a box; a thin silver outline sells the edge at macro distance
    this.body.add(slab);
    this.outline = new THREE.Mesh(roundedBox(W + 0.012, H + 0.012, 0.004, 0.035), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.6, 0.72), transparent: true, opacity: 0 }));
    this.outline.position.z = -0.003; this.body.add(this.outline);
    // the coil (inside the card, z = 0)
    const pts = spiralPoints(W, H);
    const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    this.path = path;
    this.coilMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.22, 0.08), transparent: true, opacity: 0, depthWrite: false });
    const coil = new THREE.Mesh(new THREE.TubeGeometry(path, 1400, 0.0055, 6, false), this.coilMat);
    coil.renderOrder = 3; coil.userData.bloom = true; this.body.add(coil);
    // current: pulses running along the coil toward the chip
    this.pulses = Array.from({ length: 18 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.6, 1.25, 0.6), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      s.scale.set(0.05, 0.05, 1); s.renderOrder = 4; s.userData.bloom = true; s.userData.noDepth = true; this.body.add(s); return s;
    });
    // the chip (front face, left)
    const CH = this.chipPos = [-0.27, 0.03];
    this.chipMat = new THREE.MeshStandardMaterial({ color: 0xd9a233, metalness: 1, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.1, emissive: GOLD.clone(), emissiveIntensity: 0.05 });
    const chip = new THREE.Mesh(roundedBox(0.115, 0.088, 0.006, 0.012), this.chipMat); chip.position.set(CH[0], CH[1], 0.006); this.body.add(chip);
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.084), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(220, 168, (g, w, h) => {
      g.strokeStyle = 'rgba(90,60,10,0.85)'; g.lineWidth = 5;
      for (const [a, b, c, d] of [[0, 56, 220, 56], [0, 112, 220, 112], [73, 0, 73, 56], [147, 0, 147, 56], [73, 112, 73, 168], [147, 112, 147, 168]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    }) }));
    lines.position.set(CH[0], CH[1], 0.0095); this.body.add(lines);
    this.chipHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.chipHalo.scale.set(0.42, 0.42, 1); this.chipHalo.position.set(CH[0], CH[1], 0.02); this.chipHalo.userData.noDepth = true; this.body.add(this.chipHalo);
    // "ON" pill above the chip
    this.onMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: new THREE.Color(1.3, 1.3, 1.3), map: canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#ffb627'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 56); g.fill();
      g.fillStyle = '#0b1530'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 92px ${FONT}`; g.fillText('ON', w / 2, h * 0.55);
    }) });
    this.onPill = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.05), this.onMat); this.onPill.position.set(CH[0], CH[1] + 0.1, 0.02); this.onPill.renderOrder = 5; this.body.add(this.onPill);
    const l = new THREE.PointLight(0xfff0d8, o.light != null ? o.light : 0.55, 2.5, 2); l.position.set(-0.4, 0.5, 0.9); this.body.add(l);
    this.anchors = { chip: () => this.body.localToWorld(new THREE.Vector3(CH[0], CH[1], 0.01)).toArray() };
  }
  update(t) {
    this.body.position.fromArray(this.pos(t));
    const r = this.rotK(t); this.body.rotation.set(r[0], r[1], r[2]);
    const see = this.see(t), coil = this.coilT(t), cur = this.cur(t), chip = this.chipT(t);
    const a = 1 - 0.8 * see;
    this.faceMat.opacity = a; this.backMat.opacity = a; this.edgeMat.opacity = Math.max(0.35, a);
    this.faceMat.depthWrite = this.backMat.depthWrite = a > 0.98;
    this.outline.material.opacity = 0.9 * see;
    this.coilMat.opacity = Math.max(see, coil > 0 ? 1 : 0) * (see > 0.02 || coil > 0 ? 1 : 0);
    this.coilMat.color.setRGB(0.1, 0.08, 0.06).lerp(GOLD.clone().multiplyScalar(2.3), coil);
    const len = this.pulses.length;
    this.pulses.forEach((s, i) => {
      const u = ((t * 0.55) + i / len) % 1;
      const p = this.path.getPointAt(u); s.position.set(p.x, p.y, 0.004);
      s.material.opacity = cur * Math.min(1, u / 0.05) * Math.min(1, (1 - u) / 0.05);
    });
    const pulse = 0.85 + 0.15 * Math.sin(t * 6);
    this.chipMat.emissiveIntensity = 0.05 + 0.9 * chip;
    this.chipHalo.material.opacity = 0.75 * chip * pulse;
    const on = clamp01(chip * 1.4 - 0.4);
    this.onMat.opacity = on; this.onPill.scale.setScalar(0.6 + 0.4 * easeOut(on));
  }
}

// ---------------------------------------------------------------- pulses between points
export class DataPulses extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, o.id || 'dataPulses');
    this.list = o.pulses(ctx.B).map((p) => {
      const col = p.color === 'red' ? RED.clone().multiplyScalar(2.2) : p.color === 'white' ? new THREE.Color(2, 2, 2) : GOLD.clone().multiplyScalar(2.2);
      const sprites = Array.from({ length: 5 }, (_, k) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
        const sz = (p.size || 0.16) * (1 - k * 0.16); s.scale.set(sz, sz, 1); s.userData.bloom = true; s.userData.noDepth = true; this.group.add(s); return s;
      });
      return { ...p, dur: p.dur || 0.35, sprites, A: new THREE.Vector3().fromArray(p.from), Bv: new THREE.Vector3().fromArray(p.to) };
    });
  }
  update(t) {
    for (const p of this.list) p.sprites.forEach((s, k) => {
      const u = (t - p.at - k * 0.025) / p.dur;
      if (u < 0 || u > 1.05) { s.material.opacity = 0; return; }
      const e = easeInOut(Math.min(1, u));
      s.position.lerpVectors(p.A, p.Bv, e); s.position.y += Math.sin(Math.PI * e) * (p.arc || 0);
      s.material.opacity = (1 - k * 0.18) * Math.min(1, u / 0.1) * (u > 1 ? 1 - (u - 1) / 0.05 : 1);
    });
  }
}

// ---------------------------------------------------------------- the eavesdropper
export class Recorder extends Module {
  constructor(ctx, o) {
    super(ctx, o, o.id || 'recorder');
    this.dev = new THREE.Group(); this.group.add(this.dev);
    if (o.yaw) this.dev.rotation.y = o.yaw;
    const m = new THREE.MeshStandardMaterial({ color: 0x1b2030, metalness: 0.5, roughness: 0.4, envMap: ctx.env, envMapIntensity: 0.9 });
    this.dev.add(new THREE.Mesh(roundedBox(0.5, 0.3, 0.16, 0.04, 0.01), m));
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 10), m); ant.position.set(0.17, 0.33, 0); this.dev.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), m); tip.position.set(0.17, 0.52, 0); this.dev.add(tip);
    const grill = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(240, 128, (g, w, h) => { g.fillStyle = 'rgba(40,46,60,0.9)'; for (let y = 10; y < h; y += 18) for (let x = 10; x < w; x += 18) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }) }));
    grill.position.set(-0.05, 0, 0.081); this.dev.add(grill);
    this.led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(3) })); this.led.position.set(0.17, 0.08, 0.085); this.led.userData.bloom = true; this.dev.add(this.led);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: RED.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.halo.scale.set(1.0, 0.7, 1); this.halo.userData.noDepth = true; this.dev.add(this.halo);
    const l = new THREE.PointLight(0xa8bcff, 3.0, 2.5, 2); l.position.set(-0.3, 0.5, 0.7); this.dev.add(l);
    const rl = new THREE.PointLight(0xff4d4d, 1.6, 1.5, 2); rl.position.set(0.4, 0.1, -0.3); this.dev.add(rl);
  }
  update(t) {
    const o = this.o, x = easeOut((t - o.inAt) / 0.4);
    this.dev.visible = x > 0;
    this.dev.position.x = 0.6 * (1 - x);
    const rec = (o.recAt || []).some(([a, b]) => t >= a && t <= b);
    const blink = rec ? (Math.sin(t * 18) > 0 ? 1 : 0.25) : 0.35;
    const fire = o.fireAt != null ? Math.max(0, 1 - Math.abs(t - o.fireAt - 0.15) / 0.35) : 0;
    this.led.material.color.copy(RED).multiplyScalar(0.6 + 3.2 * Math.max(blink, fire));
    this.halo.material.opacity = 0.45 * Math.max(rec ? 0.5 : 0, fire) * x;
  }
}

// ---------------------------------------------------------------- the phone + the stand-in number
function phoneScreen(state) {
  return canvasTex(600, 1240, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#14275a'); bg.addColorStop(1, '#070d22');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (state === 'ready') {
      // a generic wallet-free "Ready to pay" screen: a plain card tile + the drawn contactless mark
      const cg = g.createLinearGradient(80, 300, 520, 580); cg.addColorStop(0, '#2a3c68'); cg.addColorStop(1, '#8f9db8');
      g.fillStyle = cg; g.beginPath(); g.roundRect(70, 290, 460, 290, 30); g.fill();
      g.fillStyle = '#ffb627'; g.beginPath(); g.roundRect(120, 380, 80, 62, 10); g.fill();
      contactless(g, W / 2 + 40, 800, 170, '#ffb627', 16);
      g.fillStyle = '#ffffff'; g.font = `700 86px ${FONT}`; g.fillText('Ready to pay', W / 2, 1000);
    } else {
      // vault: padlock + the real number, masked
      g.strokeStyle = '#ffb627'; g.lineWidth = 30; g.beginPath(); g.arc(W / 2, 330, 105, Math.PI, 0); g.stroke();
      g.fillStyle = '#ffb627'; g.beginPath(); g.roundRect(W / 2 - 165, 320, 330, 260, 34); g.fill();
      g.fillStyle = '#0b1530'; g.beginPath(); g.arc(W / 2, 425, 34, 0, 7); g.fill(); g.fillRect(W / 2 - 13, 430, 26, 80);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.roundRect(40, 660, W - 80, 260, 26); g.fill();
      g.strokeStyle = 'rgba(255,182,39,0.7)'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `700 64px ${MONO}`; g.fillText('•••• ••••', W / 2, 745); g.fillText('•••• ••••', W / 2, 840);
      g.fillStyle = '#ffb627'; g.font = `700 64px ${FONT}`; g.fillText('LOCKED', W / 2, 1040);
    }
  });
}
export class VaultPhone extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, o.id || 'vaultPhone');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.rotK = pathTrack(keys.map((k) => ({ t: k.t, p: k.r || [0, 0, 0], ease: k.ease, hold: k.hold })));
    this.body = new THREE.Group(); this.group.add(this.body);
    const shell = new THREE.MeshStandardMaterial({ color: 0x1a2342, metalness: 0.8, roughness: 0.3, envMap: ctx.env, envMapIntensity: 0.9 });
    this.body.add(new THREE.Mesh(roundedBox(0.76, 1.56, 0.08, 0.1, 0.012), shell));
    const glass = new THREE.Mesh(roundedBox(0.72, 1.52, 0.004, 0.085), new THREE.MeshStandardMaterial({ color: 0x02040a, metalness: 0.2, roughness: 0.1, envMap: ctx.env, envMapIntensity: 0.6 }));
    glass.position.z = 0.041; this.body.add(glass);
    this.screenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.25, 1.25) });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.36), this.screenMat); scr.position.z = 0.044; this.body.add(scr);
    this.states = {};
    this.screens = (o.screens ? o.screens(ctx.B) : [{ at: 0, state: 'ready' }]).slice().sort((a, b) => a.at - b.at);
    for (const s of this.screens) if (!this.states[s.state]) this.states[s.state] = phoneScreen(s.state);
    const l = new THREE.PointLight(0xfff0d8, 2.2, 4, 2); l.position.set(-0.6, 0.8, 1.4); this.body.add(l);
    // the stand-in token: a gold card-shaped plate with a fictional number
    if (o.tokenKeys) {
      const tkeys = o.tokenKeys(ctx.B);
      this.tpos = pathTrack(tkeys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
      this.tvis = tk(tkeys.map((k) => ({ t: k.t, v: k.v != null ? k.v : 1, ease: k.ease })), 0);
      this.token = new THREE.Group(); this.group.add(this.token);
      const tex = canvasTex(860, 540, (g, W, H) => {
        const gg = g.createLinearGradient(0, 0, W, H); gg.addColorStop(0, '#ffd27a'); gg.addColorStop(1, '#c98a16');
        g.fillStyle = gg; g.beginPath(); g.roundRect(0, 0, W, H, 46); g.fill();
        g.fillStyle = '#0b1530'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `700 64px ${FONT}`; g.fillText('STAND-IN NUMBER', W / 2, 120);
        g.font = `700 78px ${MONO}`; g.fillText('8831 0042', W / 2, 270); g.fillText('7719 5506', W / 2, 380);
      });
      this.tokenMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(1.15, 1.15, 1.15) });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.54), this.tokenMat); plate.userData.bloom = true;
      plate.userData.bloomMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.18), transparent: true });
      this.token.add(plate);
      this.tokenHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      this.tokenHalo.scale.set(1.8, 1.3, 1); this.tokenHalo.position.z = -0.05; this.tokenHalo.userData.noDepth = true; this.token.add(this.tokenHalo);
    }
  }
  update(t) {
    this.body.position.fromArray(this.pos(t));
    const r = this.rotK(t); this.body.rotation.set(r[0], r[1], r[2]);
    let st = this.screens[0];
    for (const s of this.screens) if (t >= s.at) st = s;
    const tx = this.states[st.state];
    if (this.screenMat.map !== tx) { this.screenMat.map = tx; this.screenMat.needsUpdate = true; }
    if (this.token) {
      const v = this.tvis(t);
      this.token.visible = v > 0.01;
      this.token.position.fromArray(this.tpos(t));
      this.token.scale.setScalar(0.3 + 0.7 * v);
      this.tokenMat.opacity = v; this.tokenHalo.material.opacity = 0.5 * v;
    }
  }
}

// ---------------------------------------------------------------- the café behind the macros
export class CafeBackdrop extends Module {
  constructor(ctx, o) {
    super(ctx, o, o.id || 'cafeBackdrop');
    const G = this.group, rng = makeRng(o.seed || 31);
    const wood = canvasTex(1024, 1024, (g, W, H) => {
      g.fillStyle = '#2a1a10'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { const y = rng.range(0, H); g.strokeStyle = `rgba(${rng.range(60, 110) | 0},${rng.range(36, 64) | 0},${rng.range(18, 32) | 0},${rng.range(0.2, 0.5).toFixed(2)})`; g.lineWidth = rng.range(1, 6); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + rng.range(-8, 8), W * 0.7, y + rng.range(-8, 8), W, y + rng.range(-10, 10)); g.stroke(); }
    }, { repeat: [3, 2] });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.42, metalness: 0.1, envMap: ctx.env, envMapIntensity: 0.4 }));
    top.rotation.x = -Math.PI / 2; top.position.set(0, 0, 0.5); G.add(top);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0x0a0f22, roughness: 0.9 }));
    wall.position.set(0, 4, -9); G.add(wall);
    // bokeh: warm pendant lights and window glints, far behind (DOF blurs them further)
    const cols = [new THREE.Color(1.0, 0.72, 0.38), new THREE.Color(1.0, 0.6, 0.28), new THREE.Color(0.55, 0.65, 1.0)];
    for (let i = 0; i < (o.n || 42); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: cols[i % 7 === 0 ? 2 : i % 2], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: rng.range(0.25, 0.7) }));
      const sz = rng.range(0.25, 0.8); s.scale.set(sz, sz, 1);
      s.position.set(rng.range(-6, 6), rng.range(1.2, 6.5), rng.range(-8.5, -4)); s.userData.noDepth = true; G.add(s);
    }
    const warm = new THREE.PointLight(0xffb070, 4, 9, 2); warm.position.set(-2.5, 3, -2); G.add(warm);
  }
}

export const TAP_WORLD = { payTerminal: PayTerminal, fieldLoops: FieldLoops, tapCard: TapCard, dataPulses: DataPulses, recorder: Recorder, vaultPhone: VaultPhone, cafeBackdrop: CafeBackdrop };
