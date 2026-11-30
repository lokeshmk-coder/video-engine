/*
 * S4 — RADIO WAVES -> CELL TOWER -> FIBRE.
 *   RadioWaves: gold rings that TRAVEL from the phone to the tower top (each
 *     ring's centre moves along the line while it widens), spawned every
 *     opts.every s during [start, end] — read as ripples racing to the tower.
 *   CellTower: CC0 lattice "Transmission Tower" (iPoly3D), steel restyle,
 *     ~38 m, sector panels + dish, cool up-lights so it reads mid-frame at
 *     night, gold beacon, gold receive rings at opts.hitAt.
 *   FibreCable: a cut-away fibre-optic cable (macro scale): outer jacket ->
 *     steel armour -> buffer -> a bundle of glass strands; the jacket layers
 *     are open on one side (a wedge) so the strands show. One gold strand
 *     carries a bright gold light pulse during [start, end]; headAt() exposes
 *     the pulse so the camera / token can ride it.
 */
import * as THREE from 'three';
import { Module, materials, glowTex, emissiveBasic, GOLD } from './kit.js';
import { model } from './models.js';
import { clamp01, easeOut, easeInOut } from '../core/util.js';

export class CellTower extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'cellTower');
    this.cull = o.cull || 1500;
    const G = this.group, M = materials(ctx);
    this.hitAt = o.hitAt;
    this.height = o.height || 38;
    const top = this.height;
    this.ready = model('U2UQoR0jlR', { height: this.height, style: 'tower' }).then((m) => {
      m.traverse((x) => { if (x.isMesh) x.material = new THREE.MeshStandardMaterial({ color: 0x8d9ab8, metalness: 0.75, roughness: 0.42, envMap: ctx.env, envMapIntensity: 0.5 }); });
      G.add(m);
    }).then(() => model('IDRrztoAMB', { width: 1.8, style: 'dish' })).then((d) => { d.position.set(0.9, top - 9, 0.9); d.rotation.y = 0.8; G.add(d); });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.22), M.steel);
      p.position.set(Math.cos(a) * 1.6, top - 4.2, Math.sin(a) * 1.6); p.rotation.y = -a + Math.PI / 2; G.add(p);
    }
    // cool up-lights + a soft fill so the lattice reads against the navy sky
    for (const [x, z] of [[5, 6], [-5, 5], [0, -6]]) {
      const s = new THREE.SpotLight(0x9fb8ff, 2600, 0, 0.42, 0.6, 2);
      s.position.set(x, 0.5, z); s.target.position.set(0, top * 0.6, 0); G.add(s, s.target);
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color('#3f5fb8').multiplyScalar(0.35), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.set(34, 52, 1); halo.position.y = top * 0.5; halo.userData.noDepth = true; G.add(halo);
    this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), emissiveBasic('#ffb627', 4));
    this.beacon.position.y = top + 0.4; this.beacon.userData.bloom = true; G.add(this.beacon);
    this.rings = [0, 1, 2].map(() => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 96), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(3), transparent: true, opacity: 0 }));
      r.rotation.x = Math.PI / 2; r.position.y = top - 4.2; r.userData.bloom = true; G.add(r); return r;
    });
  }
  update(t) {
    this.beacon.material.color.copy(GOLD).multiplyScalar(1.2 + 3 * (0.5 + 0.5 * Math.sin(t * 3.2)));
    this.rings.forEach((r, i) => {
      const u = (t - (this.hitAt || 1e9) - i * 0.18) / 0.9;
      r.visible = u >= 0 && u <= 1;
      r.scale.setScalar(1.2 + 6 * easeOut(clamp01(u)));
      r.material.opacity = 1 - clamp01(u);
    });
  }
}

export class RadioWaves extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'radioWaves');
    this.from = new THREE.Vector3().fromArray(o.from); this.toward = new THREE.Vector3().fromArray(o.toward);
    this.start = o.start; this.end = o.end; this.every = o.every || 0.28; this.life = o.life || 1.7;
    this.dir = this.toward.clone().sub(this.from);
    this.q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.dir.clone().normalize());
    this.waves = [];
    const n = Math.ceil((this.end - this.start) / this.every) + 2;
    for (let i = 0; i < n; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(2.6), transparent: true, opacity: 0, depthWrite: false }));
      ring.userData.bloom = true; ring.userData.noDepth = true; ring.quaternion.copy(this.q);
      this.group.add(ring); this.waves.push(ring);
    }
  }
  update(t) {
    this.waves.forEach((w, i) => {
      const t0 = this.start + i * this.every, u = (t - t0) / this.life;
      w.visible = u >= 0 && u <= 1 && t0 <= this.end;
      if (!w.visible) return;
      const e = easeInOut(u);
      w.position.copy(this.from).addScaledVector(this.dir, e);           // travels phone -> tower
      const R = 0.05 + 5.5 * Math.pow(u, 2.0);                           // widens as it goes (small near the phone/camera)
      w.scale.set(R, R, R * 0.6);
      w.material.opacity = Math.min(1, u * 8) * (1 - Math.pow(u, 3)) * 0.95;
    });
  }
}

// open-sided tube (cut-away): ring of `seg` faces over [th0, th0 + len], with own frames (T, S = T x up, U)
function frames(curve, N) {
  const up = new THREE.Vector3(0, 1, 0), out = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, P = curve.getPointAt(u), T = curve.getTangentAt(u).normalize();
    const S = new THREE.Vector3().crossVectors(T, up).normalize(), U = new THREE.Vector3().crossVectors(S, T).normalize();
    out.push({ P, T, S, U });
  }
  return out;
}
function partialTube(F, r, th0, len, seg, side = THREE.DoubleSide) {
  const pos = [], idx = [];
  F.forEach(({ P, S, U }) => {
    for (let j = 0; j <= seg; j++) {
      const a = th0 + (len * j) / seg;
      pos.push(P.x + r * (Math.cos(a) * S.x + Math.sin(a) * U.x), P.y + r * (Math.cos(a) * S.y + Math.sin(a) * U.y), P.z + r * (Math.cos(a) * S.z + Math.sin(a) * U.z));
    }
  });
  for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function cutFace(F, r0, r1, a) {     // the flat edge of a cut layer (shows its thickness)
  const pos = [], idx = [];
  F.forEach(({ P, S, U }) => {
    for (const r of [r0, r1]) pos.push(P.x + r * (Math.cos(a) * S.x + Math.sin(a) * U.x), P.y + r * (Math.cos(a) * S.y + Math.sin(a) * U.y), P.z + r * (Math.cos(a) * S.z + Math.sin(a) * U.z));
  });
  for (let i = 0; i < F.length - 1; i++) { const a0 = i * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 2, a0 + 3, a0 + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export class FibreCable extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'fibre');
    this.start = o.start; this.end = o.end;
    const pts = o.path.map((p) => new THREE.Vector3().fromArray(p));
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const N = 220, F = frames(this.curve, N);
    // cut-away wedge faces the camera side (+S, tilted up): layers open over [-0.55, +0.75] rad
    const open0 = -0.55, open1 = 0.75, closedLen = Math.PI * 2 - (open1 - open0);
    const layers = [
      { r0: 1.25, r1: 1.4, mat: new THREE.MeshStandardMaterial({ color: 0x14204a, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide }), cut: 0 },
      { r0: 1.08, r1: 1.2, mat: new THREE.MeshStandardMaterial({ color: 0x4a5878, roughness: 0.4, metalness: 0.85, envMap: ctx.env, envMapIntensity: 0.22, side: THREE.DoubleSide }), cut: 0.35 },
      { r0: 0.92, r1: 1.02, mat: new THREE.MeshStandardMaterial({ color: 0x0f1838, roughness: 0.6, metalness: 0.0, side: THREE.DoubleSide }), cut: 0.7 },
    ];
    const faceMat = new THREE.MeshStandardMaterial({ color: 0x24366b, roughness: 0.7, side: THREE.DoubleSide });
    for (const L of layers) {
      // each inner layer is cut back a little less, so the layers step down like a cable diagram
      const a0 = open1 - L.cut * 0.25, len = closedLen + L.cut * 0.5;
      for (const r of [L.r0, L.r1]) this.group.add(new THREE.Mesh(partialTube(F, r, a0, len, 64), L.mat));
      this.group.add(new THREE.Mesh(cutFace(F, L.r0, L.r1, a0), faceMat), new THREE.Mesh(cutFace(F, L.r0, L.r1, a0 + len), faceMat));
    }
    // glass strand bundle (hex-ish rings) + the gold strand on the open side
    const glass = new THREE.MeshStandardMaterial({ color: 0x4a5f96, emissive: 0x1d3570, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.1, envMap: ctx.env, envMapIntensity: 0.15 });
    const offs = [[0, 0]];
    for (const [n, rr] of [[6, 0.3], [12, 0.6]]) for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + 0.2; offs.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    this.goldIdx = offs.reduce((best, o2, i) => (o2[0] + 0.4 * o2[1] > offs[best][0] + 0.4 * offs[best][1] ? i : best), 0);   // outermost on the open side
    this.strands = offs.map(([sx, sy], i) => {
      const sp = F.map(({ P, S, U }) => P.clone().addScaledVector(S, sx).addScaledVector(U, sy));
      const c = new THREE.CatmullRomCurve3(sp);
      const gold = i === this.goldIdx;
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(c, 300, gold ? 0.075 : 0.06, 10, false), gold ? new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.55) }) : glass);
      if (gold) mesh.userData.bloom = true;
      this.group.add(mesh);
      return c;
    });
    this.gold = this.strands[this.goldIdx];
    // the pulse: bright core + lit trailing section of the gold strand + glow
    const SEG = 600, RAD = 8;
    this.trail = new THREE.Mesh(new THREE.TubeGeometry(this.gold, SEG, 0.085, RAD, false), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(2.0) }));
    this.trail.userData.bloom = true; this.trail.frustumCulled = false; this.SEG = SEG; this.perSeg = RAD * 6;
    this.core = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 1.6, 6, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c8').multiplyScalar(4.5) }));
    this.core.userData.bloom = true;
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone().multiplyScalar(2.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.glow.scale.setScalar(1.4); this.glow.userData.bloom = true; this.glow.userData.noDepth = true;
    this.group.add(this.trail, this.core, this.glow);
    this.group.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.6));
    this._q = new THREE.Vector3();
  }
  u(t) { return easeInOut(clamp01((t - this.start) / (this.end - this.start))) * 0.97 + 0.015; }
  /** pulse position (camera / token ride it) */
  headAt(_i, t) { return this.gold.getPointAt(this.u(t)); }
  update(t) {
    const u = this.u(t), on = t >= this.start - 0.05 && t <= this.end + 0.2;
    this.core.visible = this.glow.visible = this.trail.visible = on;
    if (!on) return;
    const p = this.gold.getPointAt(u), q = this.gold.getPointAt(Math.min(1, u + 0.004));
    this.core.position.copy(p); this.core.lookAt(q); this.core.rotateX(Math.PI / 2);
    this.glow.position.copy(p);
    const a = Math.floor(Math.max(0, u - 0.06) * this.SEG) * this.perSeg, b = Math.floor(u * this.SEG) * this.perSeg;
    this.trail.geometry.setDrawRange(a, Math.max(0, b - a));
  }
}
