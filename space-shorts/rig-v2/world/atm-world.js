/*
 * HIDDEN TECH #1 (ATM) world modules — additive; phone-series modules are reused unchanged.
 * Nothing here carries a bank, card-network or ATM-maker name or logo, and no real currency design.
 *
 *   AtmKiosk      a generic free-standing ATM (base y = 0, front +z, 2.05 m tall). screens: (B) => [{ at, state }]
 *                 ('insert' | 'pin0'..'pin4' | 'take'), presses: (B) => [{ at, key }]. anchors: screen, keypad, slot, cash.
 *   ChipMacro     a card with a gold contact plate, huge. At openAt the contacts lift apart and show the circuitry.
 *   DarkCard      a dark clone card with a chip (L3). keys: [{ t, p, ease }]
 *   CipherBlocks  each key press leaves the keypad as a gold block of scrambled characters.
 *   CoverHand     a dark silhouette hand over the keypad. keys: [{ t, p, ease }]
 *   Skimmer       a bulky device on the card slot, glowing red from `at`.
 *   CardNetwork   the network's building: a tower ringed by turning gold orbits.
 *   Dispenser     the cutaway: cassette, belts, thickness sensor, diverter flap, reject bin. notes: schedule below.
 *   NoteBundle    the stack sliding out of the cash slot (L9).
 *   ContactPatch  soft ground shadow + glow under the kiosk on the street plate.
 */
import * as THREE from 'three';
import { Module, canvasTex, emissiveBasic, glowTex, roundedBox, signPlane, GOLD, RED, materials } from './kit.js';
import { clamp01, easeOut, easeInOut, pathTrack, track } from '../core/util.js';

// ---------------------------------------------------------------- generic note (no digits, no symbols, no country)
let _noteTex = null;
function noteTex() {
  if (_noteTex) return _noteTex;
  _noteTex = canvasTex(1024, 512, (g, W, H) => {
    g.fillStyle = '#b4ad8c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(11,21,48,0.5)'; g.lineWidth = 4;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(W * 0.5, H * 0.5, 40 + i * 13, 22 + i * 7.5, 0, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(11,21,48,0.6)'; g.lineWidth = 9; g.strokeRect(22, 22, W - 44, H - 44);
    g.fillStyle = '#d6cda2'; g.beginPath(); g.ellipse(W * 0.5, H * 0.5, 96, 96, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,182,39,0.55)'; g.fillRect(W * 0.09, 22, 44, H - 44); g.fillRect(W * 0.91 - 44, 22, 44, H - 44);
  });
  return _noteTex;
}
function noteMat() { return new THREE.MeshStandardMaterial({ map: noteTex(), roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveMap: noteTex(), emissiveIntensity: 0.16 }); }
const edgeMat = () => new THREE.MeshStandardMaterial({ color: 0xbfb68f, roughness: 0.9, emissive: 0x6d6648, emissiveIntensity: 0.3 });
/** a sheet: long axis x, face up (+y) */
function noteMesh(L, W, T) {
  const f = noteMat(), e = edgeMat();
  return new THREE.Mesh(new THREE.BoxGeometry(L, T, W), [e, e, f, f, e, e]);
}

// ---------------------------------------------------------------- the kiosk
const FONT = '"Barlow Condensed"';
function screenTex(state) {
  return canvasTex(880, 660, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#12224f'); bg.addColorStop(1, '#0a1433');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffb627'; g.fillRect(0, 0, W, 16);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (state === 'insert') {
      g.fillStyle = '#ffffff'; g.font = `700 150px ${FONT}`; g.fillText('INSERT', W / 2, 190); g.fillText('CARD', W / 2, 340);
      g.fillStyle = '#ffb627'; g.beginPath(); g.roundRect(W / 2 - 110, 450, 220, 130, 16); g.fill();
      g.fillStyle = '#0a1433'; g.fillRect(W / 2 - 110, 478, 220, 22);
      g.fillStyle = '#fff1c8'; g.fillRect(W / 2 - 82, 524, 44, 34);
    } else if (state.startsWith('pin')) {
      const n = +state[3];
      g.fillStyle = '#ffffff'; g.font = `700 104px ${FONT}`; g.fillText('ENTER PIN', W / 2, 150);
      for (let i = 0; i < 4; i++) {
        const x = W / 2 + (i - 1.5) * 170;
        g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 6; g.strokeRect(x - 66, 276, 132, 180);
        if (i < n) { g.fillStyle = '#ffb627'; g.beginPath(); g.arc(x, 366, 40, 0, Math.PI * 2); g.fill(); }
      }
    } else if (state === 'approved') {
      g.fillStyle = '#ffb627'; g.font = `700 150px ${FONT}`; g.fillText('APPROVED', W / 2, 330);
    } else if (state === 'take') {
      g.fillStyle = '#ffffff'; g.font = `700 150px ${FONT}`; g.fillText('TAKE', W / 2, 230); g.fillText('YOUR CASH', W / 2, 400);
    }
  });
}

export class AtmKiosk extends Module {
  constructor(ctx, o) {
    super(ctx, o, o.id || 'atmKiosk');
    const G = this.inner = new THREE.Group(); this.group.add(G);
    if (o.yaw) G.rotation.y = o.yaw;
    const M = materials(ctx);
    const box = (w, h, d, x, y, z, m, parent = G) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; };
    const body = new THREE.MeshStandardMaterial({ color: 0x1a2a55, metalness: 0.7, roughness: 0.4, envMap: ctx.env, envMapIntensity: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0a1226, metalness: 0.5, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.5 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x8e99b2, metalness: 0.95, roughness: 0.32, envMap: ctx.env, envMapIntensity: 1.0 });
    const shell = new THREE.Mesh(roundedBox(0.75, 2.05, 0.6, 0.04, 0.008), body); shell.position.y = 1.025; G.add(shell);
    box(0.67, 1.26, 0.02, 0, 1.23, 0.305, dark);                                       // fascia
    box(0.78, 0.05, 0.63, 0, 0.03, 0, dark);                                            // plinth
    // header: lit band with a plain "ATM"
    const hdr = signPlane(0.66, 0.15, 900, (g, W, H) => {
      g.fillStyle = '#0b1530'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffb627'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(H * 0.74)}px ${FONT}`; g.fillText('ATM', W / 2, H * 0.53);
    }, { transparent: false, depthWrite: true });
    hdr.position.set(0, 1.93, 0.303); hdr.material.color.setScalar(1.4); G.add(hdr);
    const strip = emissiveBasic('#ffb627', 2.4);
    for (const [w, h, x, y] of [[0.7, 0.012, 0, 1.848], [0.012, 1.24, -0.345, 1.23], [0.012, 1.24, 0.345, 1.23]]) { const s = box(w, h, 0.012, x, y, 0.31, strip); s.userData.bloom = true; }
    // screen + hood
    this.screenStates = {};
    this.screenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5) });
    this.screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.33), this.screenMat); this.screenMesh.position.set(-0.03, 1.56, 0.317); G.add(this.screenMesh);
    for (const [w, h, d, x, y] of [[0.5, 0.018, 0.07, -0.03, 1.74], [0.5, 0.018, 0.07, -0.03, 1.38], [0.018, 0.36, 0.07, -0.28, 1.56], [0.018, 0.36, 0.07, 0.22, 1.56]]) box(w, h, d, x, y, 0.345, steel);
    // keypad
    box(0.34, 0.3, 0.02, -0.055, 1.14, 0.316, new THREE.MeshStandardMaterial({ color: 0x3a4460, metalness: 0.8, roughness: 0.45, envMap: ctx.env, envMapIntensity: 0.5 }));
    const keyGeo = roundedBox(0.066, 0.052, 0.016, 0.008, 0.002);
    this.keys = {};
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''];
    labels.forEach((L, i) => {
      const x = -0.07 + ((i % 3) - 1) * 0.08, y = 1.225 - Math.floor(i / 3) * 0.066;
      const mat = new THREE.MeshStandardMaterial({ color: 0x8f96a8, metalness: 0.5, roughness: 0.45, envMap: ctx.env, envMapIntensity: 0.55 });
      const k = new THREE.Group(); k.position.set(x, y, 0.33); G.add(k);
      k.add(new THREE.Mesh(keyGeo, mat));
      if (L) { const d = signPlane(0.06, 0.05, 900, (g, W, H) => { g.fillStyle = '#0a1226'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(H * 0.82)}px ${FONT}`; g.fillText(L, W / 2, H * 0.54); }); d.position.z = 0.0095; k.add(d); }
      if (L) this.keys[L] = { g: k, z: 0.33, mat };
    });
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(roundedBox(0.046, 0.05, 0.016, 0.007, 0.002), new THREE.MeshStandardMaterial({ color: [0x7a2a2a, 0x8a6a22, 0x276a48][i], metalness: 0.5, roughness: 0.4 })); b.position.set(0.078, 1.225 - i * 0.066, 0.33); G.add(b); }
    // card slot (right of the keypad)
    box(0.15, 0.06, 0.035, 0.205, 1.25, 0.322, steel);
    box(0.125, 0.012, 0.01, 0.205, 1.25, 0.342, new THREE.MeshBasicMaterial({ color: 0x02040a }));
    this.slotGlow = emissiveBasic('#ffb627', 2.6); const sg = box(0.135, 0.004, 0.006, 0.205, 1.262, 0.343, this.slotGlow); sg.userData.bloom = true;
    // cash slot
    box(0.44, 0.08, 0.04, 0, 0.84, 0.322, steel);
    this.cashHole = box(0.38, 0.04, 0.01, 0, 0.84, 0.344, new THREE.MeshBasicMaterial({ color: 0x010207 }));
    this.cashLip = emissiveBasic('#ffb627', 0.6); const cl = box(0.4, 0.005, 0.006, 0, 0.866, 0.345, this.cashLip); cl.userData.bloom = true;
    // lower door lines
    box(0.67, 0.006, 0.01, 0, 0.56, 0.303, steel); box(0.12, 0.018, 0.012, 0.22, 0.42, 0.303, steel);
    // lights
    const k = new THREE.PointLight(0xfff0d8, (o.fill != null ? o.fill : 1.3) * 0.55, 3, 2); k.position.set(0, 1.5, 1.0); G.add(k);
    const k2 = new THREE.PointLight(0xa8bcff, 0.8, 3, 2); k2.position.set(-0.8, 0.9, 1.0); G.add(k2);
    G.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.5));
    // state
    this.screens = (o.screens ? o.screens(ctx.B) : [{ at: 0, state: 'insert' }]).slice().sort((a, b) => a.at - b.at);
    for (const s of this.screens) if (!this.screenStates[s.state]) this.screenStates[s.state] = screenTex(s.state);
    this.presses = o.presses ? o.presses(ctx.B) : [];
    this.lipAt = o.lipAt;
    const P = (x, y, z) => { const v = new THREE.Vector3(x, y, z); G.updateMatrixWorld(true); this.group.updateMatrixWorld(true); return G.localToWorld(v).toArray(); };
    this.anchors = { screen: P(-0.03, 1.56, 0.32), keypad: P(-0.07, 1.14, 0.34), slot: P(0.205, 1.25, 0.34), cash: P(0, 0.84, 0.34) };
    this.keyWorld = (L) => { const q = this.keys[L].g.position; return P(q.x, q.y, 0.34); };
  }
  update(t) {
    let st = this.screens[0];
    for (const s of this.screens) if (t >= s.at) st = s;
    const tx = this.screenStates[st.state];
    if (this.screenMat.map !== tx) { this.screenMat.map = tx; this.screenMat.needsUpdate = true; }
    for (const k of Object.values(this.keys)) { k.g.position.z = k.z; k.mat.emissive.setRGB(0, 0, 0); }
    for (const p of this.presses) {
      const x = t - p.at; if (x < 0 || x > 0.32) continue;
      const K = this.keys[p.key], d = Math.sin(Math.PI * clamp01(x / 0.2));
      K.g.position.z = K.z - 0.008 * d;
      K.mat.emissive.copy(GOLD).multiplyScalar(0.9 * (1 - x / 0.32));
    }
    this.slotGlow.color.copy(GOLD).multiplyScalar(2.2 + 0.5 * Math.sin(t * 3.4));
    if (this.lipAt != null) this.cashLip.color.copy(GOLD).multiplyScalar(t >= this.lipAt ? 3.2 + 0.9 * Math.sin(t * 9) : 0.6);
  }
}

export class ContactPatch extends Module {
  constructor(ctx, o) {
    super(ctx, o, o.id || 'contactPatch');
    const tex = canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.55, 'rgba(0,0,0,0.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.82 }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.005, 0); this.group.add(m);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.8), new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color(0.55, 0.68, 1.1), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.2 }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.01, 0.75); this.group.add(glow);
  }
}

// ---------------------------------------------------------------- the card + chip, huge
export class ChipMacro extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'chipMacro');
    const G = this.rotor = new THREE.Group(); this.group.add(G);
    const cardMat = new THREE.MeshStandardMaterial({ color: 0x4c5a78, metalness: 0.75, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.55 });
    const card = new THREE.Mesh(roundedBox(8.56, 5.4, 0.12, 0.4, 0.02), cardMat); card.position.set(2.2, 0.7, -0.14); G.add(card);
    // recess + circuit board under the contacts
    const board = canvasTex(1024, 820, (g, W, H) => {
      g.fillStyle = '#06122c'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#ffb627'; g.lineWidth = 6; g.lineCap = 'round';
      for (let i = 0; i < 44; i++) {
        const side = i % 4; let x, y;
        const u = (i * 37 % 44) / 44;
        if (side === 0) { x = u * W; y = 0; } else if (side === 1) { x = W; y = u * H; } else if (side === 2) { x = u * W; y = H; } else { x = 0; y = u * H; }
        g.beginPath(); g.moveTo(x, y);
        const mx = x + (W / 2 - x) * 0.5, my = y + (H / 2 - y) * 0.5;
        if (side % 2 === 0) { g.lineTo(x, my); g.lineTo(mx, my); } else { g.lineTo(mx, y); g.lineTo(mx, my); }
        g.lineTo(W / 2 + (x - W / 2) * 0.24, H / 2 + (y - H / 2) * 0.24); g.stroke();
        g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(mx, my, 8, 0, Math.PI * 2); g.fill();
      }
    });
    this.boardMat = new THREE.MeshBasicMaterial({ map: board, color: new THREE.Color(0.3, 0.3, 0.3) });
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.54, 1.24), this.boardMat); bm.position.z = -0.075; bm.userData.bloom = true; bm.userData.bloomMat = new THREE.MeshBasicMaterial({ map: board, color: new THREE.Color(0.22, 0.22, 0.22) }); G.add(bm);
    // the die + small blocks: looks like a tiny computer board
    const dieMat = new THREE.MeshStandardMaterial({ color: 0x141c34, metalness: 0.8, roughness: 0.3, emissive: GOLD.clone(), emissiveIntensity: 0 });
    this.dieMat = dieMat;
    const die = new THREE.Mesh(roundedBox(0.46, 0.38, 0.08, 0.02), dieMat); die.position.z = -0.03; G.add(die);
    const dieTop = canvasTex(512, 420, (g, W, H) => { g.fillStyle = '#0a1226'; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffb627'; g.lineWidth = 3; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) g.strokeRect(24 + i * 52, 24 + j * 54, 42, 44); });
    this.dieTopMat = new THREE.MeshBasicMaterial({ map: dieTop, color: new THREE.Color(0.7, 0.7, 0.7), transparent: true });
    const dt = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), this.dieTopMat); dt.position.z = 0.012; dt.userData.bloom = true; G.add(dt);
    for (const [w, h, x, y] of [[0.26, 0.18, -0.5, 0.36], [0.26, 0.18, 0.5, 0.36], [0.2, 0.26, -0.52, -0.3], [0.3, 0.16, 0.48, -0.36]]) {
      const b = new THREE.Mesh(roundedBox(w, h, 0.05, 0.015), new THREE.MeshStandardMaterial({ color: 0x1a2342, metalness: 0.7, roughness: 0.35 })); b.position.set(x, y, -0.045); G.add(b);
    }
    // contacts: 8 gold pads around a centre pad
    const gold = new THREE.MeshStandardMaterial({ color: 0xc98f22, metalness: 1, roughness: 0.34, envMap: ctx.env, envMapIntensity: 0.9 });
    this.pads = [];
    const padDefs = [[-0.56, 0.42, 0.42, 0.32], [-0.56, 0, 0.42, 0.32], [-0.56, -0.42, 0.42, 0.32], [0.56, 0.42, 0.42, 0.32], [0.56, 0, 0.42, 0.32], [0.56, -0.42, 0.42, 0.32], [0, 0.44, 0.58, 0.28], [0, -0.44, 0.58, 0.28], [0, 0, 0.6, 0.44]];
    for (const [x, y, w, h] of padDefs) {
      const p = new THREE.Mesh(roundedBox(w, h, 0.05, 0.035, 0.008), gold);
      p.position.set(x, y, 0.02); p.userData.home = [x, y]; G.add(p); this.pads.push(p);
    }
    const key = new THREE.PointLight(0xfff0d8, 8, 18, 2); key.position.set(-1.6, 2.2, 3.4); this.group.add(key);
    const blue = new THREE.PointLight(0x7fa0ff, 7, 14, 2); blue.position.set(2.4, -1.4, 2.6); this.group.add(blue);
    this.group.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.7));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.halo.scale.set(3.2, 3.2, 1); this.halo.position.z = 0.25; this.halo.userData.noDepth = true; this.group.add(this.halo);
    this.rot0 = o.rot0 != null ? o.rot0 : 0;
    this.anchors = { die: this.group.position.toArray().map((v, i) => v + [0, 0, 0.05][i]) };
  }
  update(t) {
    const o = this.o;
    const turn = easeInOut((t - o.turnAt) / 0.9);
    this.rotor.rotation.z = this.rot0 * (1 - turn);
    const x = easeOut((t - o.openAt) / 0.9);
    this.pads.forEach((p, i) => {
      const [hx, hy] = p.userData.home;
      const a = Math.atan2(hy || 0.001, hx || (i % 2 ? 0.001 : -0.001));
      const c = i === 8 ? 0 : 1;
      p.position.set(hx + c * Math.cos(a) * 3.4 * x, hy + c * Math.sin(a) * 3.4 * x, 0.02 + (i === 8 ? 2.6 : 3.2) * x);
      p.visible = x < 0.985;
      if (i === 8) p.scale.setScalar(1 - x * 0.999);
      p.rotation.x = 0.5 * x * Math.sin(a); p.rotation.y = -0.5 * x * Math.cos(a);
    });
    const glow = clamp01((t - o.openAt - 0.2) / 0.6) * (1 - clamp01((t - o.fadeAt) / 1));
    const pulse = 0.82 + 0.18 * Math.sin(t * 6);
    this.boardMat.color.setScalar(0.3 + 1.5 * glow * pulse);
    this.dieMat.emissiveIntensity = 0.4 * glow;
    this.dieTopMat.color.setScalar(0.7 + 1.5 * glow);
    this.halo.material.opacity = 0.36 * glow * pulse;
  }
}

export class DarkCard extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'darkCard');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.body = new THREE.Group(); this.group.add(this.body);
    this.body.add(new THREE.Mesh(roundedBox(3.4, 2.15, 0.06, 0.16, 0.01), new THREE.MeshStandardMaterial({ color: 0x060a16, metalness: 0.6, roughness: 0.42, envMap: ctx.env, envMapIntensity: 0.5 })));
    const chip = new THREE.Mesh(roundedBox(0.5, 0.4, 0.03, 0.04), new THREE.MeshStandardMaterial({ color: 0x8c7a4a, metalness: 1, roughness: 0.4, envMap: ctx.env }));
    chip.position.set(-1.1, 0.3, 0.04); this.body.add(chip);
    const rim = new THREE.Mesh(roundedBox(3.46, 2.21, 0.04, 0.17), new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(0.5) })); rim.position.z = -0.03; this.rim = rim; this.body.add(rim);
    this.body.rotation.set(-0.12, 0.2, 0.06);
    this.body.scale.setScalar(o.scale || 1);
    const l = new THREE.PointLight(0xa8bcff, 6, 8, 2); l.position.set(-1, 1.5, 2); this.body.add(l);
  }
  update(t) { this.body.position.fromArray(this.pos(t)); }
}

// ---------------------------------------------------------------- key press -> scrambled gold block
export class CipherBlocks extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'cipherBlocks');
    const hexes = ['8F', '3A', 'C2', '7D', 'E1', '4B', '9C', '06', 'B5', '2E', 'D7', '61'];
    this.tex = hexes.map((h) => canvasTex(256, 256, (g, W, H) => {
      g.fillStyle = '#ffb627'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0b1530'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 130px "JetBrains Mono"'; g.fillText(h, W / 2, H / 2 + 8);
    }));
    this.items = o.presses.map((p, i) => {
      const mat = new THREE.MeshBasicMaterial({ map: this.tex[i], color: new THREE.Color(0.95, 0.95, 0.95) });
      const sz = o.size || 0.07;
      const m = new THREE.Mesh(roundedBox(sz, sz, 0.022, 0.008), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.62, 0.1) }));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(sz * 0.94, sz * 0.94), mat); face.position.z = 0.0115; m.add(face);
      m.userData.bloom = true; m.userData.bloomMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.14) });
      this.group.add(m);
      return { ...p, m, mat, i };
    });
  }
  update(t, ctx) {
    for (const it of this.items) {
      const x = t - it.at;
      it.m.visible = x >= 0;
      if (x < 0) continue;
      const u = easeOut(x / 0.45);
      it.m.position.set(it.from[0] + (it.to[0] - it.from[0]) * u, it.from[1] + (it.to[1] - it.from[1]) * u, it.from[2] + (it.to[2] - it.from[2]) * u);
      it.m.scale.setScalar(0.3 + 0.7 * easeOut(x / 0.12));
      it.m.rotation.set(0.2 * Math.sin(t * 2 + it.i), 0.25 * Math.sin(t * 1.6 + it.i * 2), 0);
      it.mat.map = this.tex[(it.i * 5 + Math.floor(t * 11)) % this.tex.length];
    }
  }
}

// ---------------------------------------------------------------- silhouette hand
export class CoverHand extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'coverHand');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    const mat = new THREE.MeshStandardMaterial({ color: 0x03050c, metalness: 0.2, roughness: 0.55, envMap: ctx.env, envMapIntensity: 0.25 });
    const H = this.body = new THREE.Group(); this.group.add(H);
    const palm = new THREE.Mesh(roundedBox(0.13, 0.15, 0.04, 0.035, 0.012), mat); H.add(palm);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.5, 6, 16), mat); arm.position.set(-0.21, -0.25, -0.03); arm.rotation.z = 0.68; H.add(arm);
    [[-0.047, 0.118, 0.09, 0.08], [-0.016, 0.132, 0.105, 0.03], [0.016, 0.13, 0.1, -0.02], [0.047, 0.112, 0.08, -0.08]].forEach(([x, y, len, rz]) => {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0172, len, 6, 12), mat); f.position.set(x, y, 0.008); f.rotation.z = rz; H.add(f);
    });
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.07, 6, 12), mat); th.position.set(0.078, -0.012, 0.01); th.rotation.z = -0.62; H.add(th);
    H.rotation.set(-0.15, 0.12, -0.5);
    H.scale.setScalar(o.scale || 1.3);
    const rim = new THREE.PointLight(0xffd9a0, 0.5, 1.2, 2); rim.position.set(0.2, 0.3, 0.12); H.add(rim);
  }
  update(t) { this.body.position.fromArray(this.pos(t)); }
}

// ---------------------------------------------------------------- skimmer on the slot
export class Skimmer extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'skimmer');
    const G = this.group;
    this.dev = new THREE.Group(); G.add(this.dev);
    const shell = new THREE.Mesh(roundedBox(0.17, 0.095, 0.08, 0.018, 0.005), new THREE.MeshStandardMaterial({ color: 0x0b0d14, metalness: 0.3, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.4 }));
    this.dev.add(shell);
    this.line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.007, 0.004), new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(3) })); this.line.position.set(0, 0, 0.047); this.line.userData.bloom = true; this.dev.add(this.line);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 12), new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(4) })); led.position.set(0.062, 0.028, 0.042); led.userData.bloom = true; this.dev.add(led);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: RED.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.halo.scale.set(0.38, 0.28, 1); this.halo.position.z = 0.05; this.halo.userData.noDepth = true; this.dev.add(this.halo);
  }
  update(t) {
    const x = easeOut((t - this.o.startAt) / 0.35);
    this.dev.visible = x > 0;
    this.dev.scale.setScalar(0.6 + 0.4 * x);
    this.dev.position.z = 0.18 * (1 - x);
    const p = 0.7 + 0.3 * Math.sin(t * 7);
    this.halo.material.opacity = 0.34 * x * p;
    this.line.material.color.copy(RED).multiplyScalar(1.5 + 2.2 * p);
  }
}

// ---------------------------------------------------------------- the card network building
export class CardNetwork extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'cardNetwork');
    this.cull = o.cull || 900;
    const G = this.group;
    const glass = new THREE.MeshStandardMaterial({ color: 0x173060, metalness: 0.8, roughness: 0.18, emissive: 0x2a58b0, emissiveIntensity: 0.55, envMap: ctx.env, envMapIntensity: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0d1530, roughness: 0.8 });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 56, 32), glass); col.position.y = 28; G.add(col);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(24, 26, 6, 48), dark); base.position.y = 3; G.add(base);
    const baseRim = new THREE.Mesh(new THREE.TorusGeometry(24.2, 0.22, 10, 96), emissiveBasic('#ffb627', 2.0)); baseRim.rotation.x = Math.PI / 2; baseRim.position.y = 6; baseRim.userData.bloom = true; G.add(baseRim);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), emissiveBasic('#ffb627', 1.5)); cap.position.y = 58; cap.userData.bloom = true; G.add(cap);
    this.rings = [];
    [[30, 18, 0.1], [40, 23, -0.2], [50, 16, 0.32]].forEach(([y, r, tilt], i) => {
      const rg = new THREE.Group(); rg.position.y = y; rg.rotation.x = tilt; rg.rotation.z = tilt * 0.5; G.add(rg);
      const tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.26, 12, 128), emissiveBasic('#ffb627', 1.8)); tor.rotation.x = Math.PI / 2; tor.userData.bloom = true; rg.add(tor);
      for (let n = 0; n < 8; n++) { const a = (n / 8) * Math.PI * 2, s = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), emissiveBasic('#fff1c8', 2.6)); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); s.userData.bloom = true; rg.add(s); }
      rg.userData.sp = (i % 2 ? -1 : 1) * (0.28 + i * 0.08); this.rings.push(rg);
    });
    const sg = signPlane(28, 4.2, 70, (g, W, H) => {
      g.fillStyle = 'rgba(5,9,20,0.92)'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffb627'; g.fillRect(0, H * 0.92, W, H * 0.08);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(H * 0.66)}px ${FONT}`; g.fillText('CARD NETWORK', W / 2, H * 0.47);
    });
    sg.position.set(0, 14, 11.6); G.add(sg);
    for (const [x, c] of [[-14, 0xffd9a0], [14, 0xa8bcff]]) { const s = new THREE.SpotLight(c, 5200, 0, 0.7, 0.7, 2); s.position.set(x, 1, 40); s.target.position.set(0, 30, 0); G.add(s, s.target); }
  }
  update(t) { for (const r of this.rings) r.rotation.y = t * r.userData.sp; }
}

// ---------------------------------------------------------------- the dispenser cutaway
const L = 1.0, NW = 0.62, TH = 0.016;
export class Dispenser extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'dispenser');
    const G = this.group, M = materials(ctx);
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); G.add(b); return b; };
    // back wall: dark panel with a faint grid + gold pinstripe
    const wall = canvasTex(1024, 1024, (g, W) => {
      g.fillStyle = '#070d22'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(120,150,220,0.12)'; g.lineWidth = 2;
      for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * W / 16, 0); g.lineTo(i * W / 16, W); g.stroke(); g.beginPath(); g.moveTo(0, i * W / 16); g.lineTo(W, i * W / 16); g.stroke(); }
    }, { repeat: [3, 2] });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.85, metalness: 0.2 })); w.position.set(0, -0.4, -0.75); G.add(w);
    const trim = emissiveBasic('#ffb627', 1.4);
    
    // belts + rollers
    const belt = new THREE.MeshStandardMaterial({ color: 0x121a33, roughness: 0.75 });
    for (const z of [-NW / 2 - 0.06, NW / 2 + 0.06]) box(5.2, 0.05, 0.04, 0.3, -0.09, z, new THREE.MeshStandardMaterial({ color: 0x1a2340, metalness: 0.6, roughness: 0.55 }));
    for (const z of [-0.2, 0, 0.2]) { box(1.86, 0.012, 0.09, -0.32, -0.04, z, belt); box(1.0, 0.012, 0.09, 1.3, -0.04, z, belt); }
    this.rollers = [];
    const rGeo = new THREE.CylinderGeometry(0.05, 0.05, NW + 0.14, 20); rGeo.rotateX(Math.PI / 2);
    { const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshStandardMaterial({ color: 0x0a1026, metalness: 0, roughness: 1 })); floor.scale.set(3, 3, 1); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.28, 1.2); G.add(floor); }
    for (const [x, y] of [[-1.05, -0.055], [-0.7, -0.055], [-0.38, -0.055], [0.32, -0.055], [1.0, -0.055], [1.35, -0.055]]) {
      const rg = new THREE.Group(); rg.position.set(x, y, 0); G.add(rg);
      rg.add(new THREE.Mesh(rGeo, M.steelDark));
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.1, NW + 0.15), emissiveBasic('#ffb627', 0.22)); rg.add(mark);
      this.rollers.push(rg);
    }
    // cassette (left, under the belt): a stack of notes behind an open front
    const cx = -1.24;
    const cw = new THREE.MeshStandardMaterial({ color: 0x1a2a55, metalness: 0.7, roughness: 0.4, envMap: ctx.env, envMapIntensity: 0.7 });
    box(L + 0.16, 0.03, NW + 0.16, cx, -0.84, 0, cw);
    box(0.03, 0.82, NW + 0.16, cx - L / 2 - 0.08, -0.44, 0, cw);
    box(0.03, 0.6, NW + 0.16, cx + L / 2 + 0.08, -0.55, 0, cw);
    box(L + 0.16, 0.82, 0.03, cx, -0.44, -NW / 2 - 0.08, cw);
    const stack = noteMesh(L, NW, 0.72); stack.material = [edgeMat(), edgeMat(), noteMat(), noteMat(), new THREE.MeshStandardMaterial({ map: canvasTex(32, 512, (g, W, H) => { for (let y = 0; y < H; y += 8) { g.fillStyle = y % 16 ? '#b9b08a' : '#83795a'; g.fillRect(0, y, W, 8); } }), emissive: 0x4a452f, emissiveIntensity: 0.5 }), edgeMat()];
    stack.position.set(cx, -0.45, 0); G.add(stack);
    // the sensor: gold arch + beam
    const gold = M.gold;
    const gw = new THREE.MeshStandardMaterial({ color: 0xc98f22, metalness: 1, roughness: 0.36, envMap: ctx.env, envMapIntensity: 0.9, emissive: GOLD.clone(), emissiveIntensity: 0.35 });
    this.gw = gw;
    box(0.07, 0.34, 0.07, 0, 0.1, -NW / 2 - 0.14, gw); box(0.07, 0.34, 0.07, 0, 0.1, NW / 2 + 0.14, gw);
    box(0.07, 0.05, NW + 0.35, 0, 0.26, 0, gw);
    const sr = new THREE.CylinderGeometry(0.038, 0.038, NW + 0.1, 20); sr.rotateX(Math.PI / 2);
    { const m = new THREE.Mesh(sr, gold); m.position.set(0, -0.044, 0); G.add(m); }
    this.beamMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(1.2), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(0.03, NW + 0.24), this.beamMat); this.beam.rotation.x = -Math.PI / 2; this.beam.position.set(0, 0.024, 0); this.beam.userData.bloom = true; G.add(this.beam);
    { const fan = new THREE.Mesh(new THREE.PlaneGeometry(0.2, NW + 0.24), this.beamMat); fan.rotation.y = Math.PI / 2; fan.rotation.order = 'YXZ'; fan.position.set(0, 0.13, 0); fan.scale.set(1, 1, 1); G.add(fan); this.fan = fan; }
    this.beamHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.2 }));
    this.beamHalo.scale.set(0.5, 1.2, 1); this.beamHalo.position.set(0, 0.03, 0); this.beamHalo.userData.noDepth = true; G.add(this.beamHalo);
    // diverter flap at x = FX
    this.FX = 0.62;
    this.flap = new THREE.Group(); this.flap.position.set(this.FX, -0.02, 0); G.add(this.flap);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, NW + 0.1), new THREE.MeshStandardMaterial({ color: 0x8e99b2, metalness: 0.95, roughness: 0.3, envMap: ctx.env })); fl.position.x = 0.21; this.flap.add(fl);
    // chute down to the bin + the bin
    const bx = 1.02, by = -1.03;
    this.bin = new THREE.Group(); this.bin.position.set(bx, by, 0); G.add(this.bin);
    const binMat = new THREE.MeshStandardMaterial({ color: 0x1c1216, metalness: 0.5, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.5 });
    const bbox = (w, h, d, x, y, z, m = binMat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); this.bin.add(b); return b; };
    bbox(1.3, 0.03, NW + 0.24, 0, -0.22, 0); bbox(0.03, 0.42, NW + 0.24, -0.65, 0, 0); bbox(0.03, 0.42, NW + 0.24, 0.65, 0, 0); bbox(1.3, 0.42, 0.03, 0, 0, -NW / 2 - 0.12); bbox(1.3, 0.1, 0.03, 0, -0.17, NW / 2 + 0.12);
    this.binLip = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.8) });
    const lip = bbox(1.3, 0.012, 0.012, 0, 0.21, NW / 2 + 0.12, this.binLip); lip.userData.bloom = true;
    const sign = signPlane(1.28, 0.27, 500, (g, W, H) => {
      g.fillStyle = 'rgba(5,9,20,0.96)'; g.fillRect(0, 0, W, H); g.fillStyle = '#FF4D4D'; g.fillRect(0, 0, W, H * 0.09); g.fillRect(0, H * 0.91, W, H * 0.09);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(H * 0.64)}px ${FONT}`; g.fillText('REJECT BIN', W / 2, H * 0.53);
    });
    sign.material.color.setScalar(1.7);
    sign.position.set(0, -0.02, NW / 2 + 0.17); sign.rotation.x = -0.5; this.bin.add(sign);
    const binGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: RED.clone(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    binGlow.scale.set(2.2, 1.3, 1); binGlow.position.set(0, 0.25, 0.1); binGlow.userData.noDepth = true; this.binGlow = binGlow; this.bin.add(binGlow);
    // exit door (right)
    box(0.08, 0.5, NW + 0.3, 1.74, 0.04, 0, M.steelDark);
    this.exitLip = emissiveBasic('#ffb627', 1.5); { const e = box(0.012, 0.32, NW + 0.3, 1.695, 0.04, 0, this.exitLip); e.userData.bloom = true; }
    // lights
    const sp = new THREE.SpotLight(0xfff0d8, 26, 0, 0.9, 0.7, 2); sp.position.set(-0.3, 3.0, 2.2); sp.target.position.set(0, -0.2, 0); G.add(sp, sp.target);
    const fill = new THREE.PointLight(0x7fa0ff, 6, 10, 2); fill.position.set(-2.0, 0.6, 2.4); G.add(fill);
    const fill2 = new THREE.PointLight(0xffd9a0, 3, 6, 2); fill2.position.set(1.4, 0.4, 2.2); G.add(fill2);
    G.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.8));

    // ---- notes: o.notes(B) -> [{ pick, sensor, exit } | { pick, sensor, hold, flap, drop, land, double: true }]
    this.sched = o.notes(ctx.B);
    this.notes = this.sched.map((n) => {
      const g = new THREE.Group(); G.add(g);
      g.add(noteMesh(L, NW, TH));
      if (n.double) { const m2 = noteMesh(L, NW, TH); m2.position.set(0.075, TH + 0.012, -0.03); m2.rotation.y = 0.05; g.add(m2); }
      const Y0 = 0.012, xs = cx;
      let keysX, keysY, keysR;
      if (!n.double) {
        keysX = [{ t: n.pick, v: xs, ease: 'smooth' }, { t: n.sensor, v: 0, ease: 'linear' }, { t: n.exit, v: 2.3, ease: 'linear' }];
        keysY = [{ t: n.pick, v: Y0 - 0.016 }, { t: n.pick + 0.12, v: Y0, ease: 'smooth' }];
        keysR = [{ t: n.pick, v: 0 }];
      } else {
        keysX = [{ t: n.pick, v: xs }, { t: n.sensor, v: 0, ease: 'inOut' }, { t: n.flap, v: 0, ease: 'linear' }, { t: n.drop, v: this.FX + 0.25, ease: 'smooth' }, { t: n.land, v: bx - 0.02, ease: 'smooth' }];
        keysY = [{ t: n.pick, v: Y0 - 0.016 }, { t: n.pick + 0.12, v: Y0, ease: 'smooth' }, { t: n.drop, v: Y0 - 0.05, ease: 'linear' }, { t: n.land, v: by - 0.17, ease: 'in' }];
        keysR = [{ t: n.flap, v: 0 }, { t: n.drop, v: -0.75, ease: 'smooth' }, { t: n.land - 0.14, v: -0.5, ease: 'linear' }, { t: n.land, v: -0.02, ease: 'smooth' }];
      }
      return { n, g, X: track(keysX), Y: track(keysY), R: track(keysR) };
    });
    this.flapKeys = track([{ t: 0, v: 0 }, ...this.sched.filter((n) => n.double).flatMap((n) => [{ t: n.flap - 0.01, v: 0 }, { t: n.flap + 0.2, v: -0.85, ease: 'out' }, { t: n.land + 0.3, v: -0.85 }, { t: n.land + 0.6, v: 0, ease: 'smooth' }])]);
    this.anchors = {
      sensor: this.group.position.toArray().map((v, i) => v + [0, 0.34, 0][i]),
      bin: this.group.position.toArray().map((v, i) => v + [bx + 0.3, by + 0.15, NW / 2][i]),
    };
  }
  update(t) {
    for (const r of this.rollers) r.rotation.z = -t * 14;
    let near = 0;
    for (const N of this.notes) {
      const n = N.n;
      const end = n.double ? 1e9 : n.exit;
      N.g.visible = t >= n.pick && t <= end;
      if (!N.g.visible) continue;
      const x = N.X(t);
      N.g.position.set(x, N.Y(t), 0);
      N.g.rotation.z = N.R(t);
      if (Math.abs(x) < L / 2 + 0.04) near = Math.max(near, n.double ? 1 : 0.8);
    }
    this.flap.rotation.z = this.flapKeys(t);
    const dbl = this.sched.find((n) => n.double);
    const alarm = dbl ? clamp01((t - dbl.sensor) / 0.12) * (1 - clamp01((t - dbl.flap - 0.2) / 0.4)) : 0;
    if (alarm > 0) this.beamMat.color.copy(RED).multiplyScalar(2.2); else this.beamMat.color.copy(GOLD).multiplyScalar(1.3);
    this.gw.emissive.copy(alarm > 0 ? RED : GOLD); this.gw.emissiveIntensity = alarm > 0 ? 0.9 : 0.35;
    this.beamMat.opacity = 0.28 + 0.62 * Math.max(near, alarm);
    this.beamHalo.material.color.copy(alarm > 0 ? RED : GOLD);
    this.beamHalo.material.opacity = 0.14 + 0.36 * Math.max(near, alarm);
    const hit = dbl ? clamp01((t - dbl.land) / 0.06) * (1 - clamp01((t - dbl.land - 0.6) / 0.6)) : 0;
    this.binGlow.material.opacity = 0.55 * hit;
    this.binLip.color.copy(hit > 0 ? RED : GOLD).multiplyScalar(0.8 + 2.4 * hit);
  }
}

// ---------------------------------------------------------------- the stack at the slot
export class NoteBundle extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'noteBundle');
    this.items = [];
    for (let i = 0; i < (o.n || 12); i++) {
      const m = noteMesh(0.3, 0.17, 0.0034); m.position.y = i * 0.0024; this.group.add(m);
      this.items.push(m);
    }
  }
  update(t) {
    const o = this.o;
    this.items.forEach((m, i) => {
      const a = o.stackAt + i * ((o.pushAt - o.stackAt) / this.items.length);
      const seat = easeOut((t - a) / 0.14);
      const push = easeInOut((t - o.pushAt) / 0.7);
      m.visible = t >= a;
      m.position.x = (i % 2 ? 0.001 : -0.001);
      m.position.z = -0.1 + 0.035 * seat + 0.145 * push;
      m.rotation.x = 0.03 * push;
    });
  }
}

// ---------------------------------------------------------------- the generic card, going into the slot
export class AtmCard extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'atmCard');
    const tex = canvasTex(640, 1024, (g, W, H) => {
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#c6cedd'); bg.addColorStop(0.55, '#7f8dab'); bg.addColorStop(1, '#2a3c68');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0b1530'; g.fillRect(0, 700, W, 324);
      g.fillStyle = '#ffb627'; g.fillRect(0, 692, W, 10);
    });
    const face = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.42, envMap: ctx.env, envMapIntensity: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 });
    const edge = new THREE.MeshStandardMaterial({ color: 0x8e99b2, metalness: 0.9, roughness: 0.35, envMap: ctx.env });
    this.LEN = 0.17; this.WID = 0.108;
    this.card = new THREE.Group(); this.group.add(this.card);
    this.card.add(new THREE.Mesh(new THREE.BoxGeometry(this.WID, 0.0018, this.LEN), [edge, edge, face, face, edge, edge]));
    // gold chip near the leading edge (the end that goes in first)
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a233, metalness: 1, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.1, emissive: GOLD.clone(), emissiveIntensity: 0.16 });
    const chip = new THREE.Group(); chip.position.set(-0.018, 0.0016, -this.LEN / 2 + 0.05); this.card.add(chip);
    for (const [x, z, w, d] of [[-0.0115, -0.0085, 0.0105, 0.0075], [-0.0115, 0, 0.0105, 0.0075], [-0.0115, 0.0085, 0.0105, 0.0075], [0.0115, -0.0085, 0.0105, 0.0075], [0.0115, 0, 0.0105, 0.0075], [0.0115, 0.0085, 0.0105, 0.0075], [0, -0.0085, 0.0105, 0.0075], [0, 0.0085, 0.0105, 0.0075], [0, 0, 0.0105, 0.0075]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0012, d), gold); p.position.set(x, 0, z); chip.add(p);
    }
    const key = new THREE.SpotLight(0xfff0d8, 2.2, 2.2, 0.8, 0.8, 2); key.position.set(-0.15, 0.55, 0.75); key.target.position.set(0, 0, 0.42); this.group.add(key, key.target);
  }
  update(t) {
    const o = this.o, u = easeInOut((t - o.inAt) / (o.homeAt - o.inAt));
    // slot mouth at z = 0.345: starts in front of the camera's frame, ends with 45 % still showing
    const zStart = 0.345 + this.LEN / 2 + 0.42, zEnd = 0.345 + this.LEN * 0.05;
    this.card.visible = t >= o.inAt;
    this.card.position.z = zStart + (zEnd - zStart) * u;
    this.card.position.y = 0.05 * (1 - u) * (1 - u);
    this.card.rotation.x = -0.1 * (1 - u);
  }
}

export const ATM_WORLD = {
  atmCard: AtmCard,
  atmKiosk: AtmKiosk, contactPatch: ContactPatch, chipMacro: ChipMacro, darkCard: DarkCard, cipherBlocks: CipherBlocks,
  coverHand: CoverHand, skimmer: Skimmer, cardNetwork: CardNetwork, dispenser: Dispenser, noteBundle: NoteBundle,
};
