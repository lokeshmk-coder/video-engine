/*
 * S7 — "YOUR BANK": a round vault door swung open onto a gold-lit room of
 * deposit boxes; in front floats the gold PIN lock module (from S3), which
 * unlocks (shackle lifts and turns, dots flare) and the ₹20 leaves; the debit
 * is marked by a RED flash (#FF4D4D — the only red in the series).
 *
 * Local frame: wall plane z = 0 facing +z, door opening centred at (0, 3, 0).
 * opts: { unlockAt, debitAt, sign = 'YOUR BANK', variant? }   (absolute s)
 * variant 'credit' = S8 "SHOP'S BANK": same vault, gold flash at debitAt (here the
 * credit moment), no PIN lock.
 * anchors.lock = where the PIN module floats; anchors.out = where the ₹20 exits.
 */
import * as THREE from 'three';
import { Module, materials, canvasTex, glowTex, emissiveBasic, signPlane, roundedBox, GOLD, RED } from './kit.js';
import { makeRng, clamp01, easeOut, easeInOut } from '../core/util.js';

export function buildPinLock(M, gold) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(roundedBox(1.0, 0.82, 0.36, 0.14, 0.04), M.gold);
  body.castShadow = true; g.add(body);
  const face = new THREE.Mesh(roundedBox(0.8, 0.5, 0.02, 0.08), new THREE.MeshStandardMaterial({ color: 0x0b1530, metalness: 0.4, roughness: 0.3 }));
  face.position.set(0, -0.04, 0.19); g.add(face);
  const dots = [];
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 16), new THREE.MeshBasicMaterial({ color: gold.clone().multiplyScalar(4) }));
    d.position.set(-0.27 + i * 0.18, -0.04, 0.215); d.userData.bloom = true; g.add(d); dots.push(d);
  }
  const shackle = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 20, 64, Math.PI), M.gold);
  arc.position.y = 0.0; shackle.add(arc);
  for (const x of [-0.28, 0.28]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.32, 20), M.gold); leg.position.set(x, -0.16, 0); shackle.add(leg); }
  shackle.position.y = 0.52;
  g.add(shackle);
  return { group: g, shackle, dots };
}

export class Vault extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'vault');
    this.cull = o.cull || 400;
    const M = materials(ctx), G = this.group, rng = makeRng(707);
    this.unlockAt = o.unlockAt; this.debitAt = o.debitAt;
    this.anchors = { lock: [0, 3.0, 4.2], out: [0, 3.0, -3], door: [0, 3, 0] };
    const gold = (m) => GOLD.clone().multiplyScalar(m);

    // wall of steel panels with seams
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1c2a4f, metalness: 0.75, roughness: 0.38, envMapIntensity: 0.55 });
    const R0 = 2.9;
    for (let ix = -6; ix <= 6; ix++) for (let iy = -2; iy <= 6; iy++) {
      const cx = ix * 1.2, cy = iy * 1.2 + 0.6;
      if (Math.hypot(cx, cy - 3) < R0 + 0.55) continue;
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.16, 0.2), panelMat);
      p.position.set(cx, cy, -0.1 + rng.range(-0.01, 0.01)); p.receiveShadow = true; G.add(p);
    }
    // door frame ring (steel) with gold inner light
    const frame = new THREE.Mesh(new THREE.TorusGeometry(R0 + 0.25, 0.32, 32, 128), M.steel);
    frame.position.set(0, 3, 0.05); G.add(frame);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.04, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color('#6f8fd8').multiplyScalar(1.4) }));
    inner.position.set(0, 3, 0.2); inner.userData.bloom = true; G.add(inner);

    // the door, swung open ~105° about its left hinge
    const doorPts = [[0, -0.42], [2.75, -0.42], [2.8, -0.36], [2.8, 0.3], [2.6, 0.36], [2.2, 0.36], [2.15, 0.42], [1.4, 0.42], [1.35, 0.36], [0.6, 0.36], [0.55, 0.45], [0, 0.45]].map(([x, y]) => new THREE.Vector2(x, y));
    const doorGeo = new THREE.LatheGeometry(doorPts, 128); doorGeo.rotateX(Math.PI / 2);
    const door = new THREE.Mesh(doorGeo, M.navyMetal); door.castShadow = true;
    const doorG = new THREE.Group(); doorG.add(door);
    for (let i = 0; i < 14; i++) {          // locking bolts round the rim
      const a = (i / 14) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 20), M.steelDark);
      bolt.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, 0); bolt.rotation.z = a - Math.PI / 2;   // radial
      doorG.add(bolt);
    }
    const wheel = new THREE.Group();
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 16, 64), M.gold));
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 12), M.gold); sp.rotation.z = (k / 3) * Math.PI; wheel.add(sp); }
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 24).rotateX(Math.PI / 2), M.gold));
    wheel.position.z = 0.62; doorG.add(wheel); this.wheel = wheel;
    const hinge = new THREE.Group(); hinge.position.set(-R0, 3, 0.45);
    doorG.position.set(R0 - 0.05, 0, 0.0); hinge.add(doorG);
    hinge.rotation.y = -1.85; G.add(hinge);
    const hingeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 24), M.steelDark); hingeBar.position.set(-R0, 3, 0.45); G.add(hingeBar);

    // interior: a short tunnel of deposit boxes, warm gold light at the back
    const tunnel = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x3a4664, metalness: 0.85, roughness: 0.4, envMapIntensity: 0.3 });
    const knob = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.25 });
    for (let ring = 0; ring < 6; ring++) for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2, r = 2.75;
      const z = -0.6 - ring * 0.75;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.66, 0.7), boxMat);
      b.position.set(Math.cos(a) * r, 3 + Math.sin(a) * r, z); b.rotation.z = a; G.add(b);
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), knob);
      kn.position.set(Math.cos(a) * (r - 0.36), 3 + Math.sin(a) * (r - 0.36), z); G.add(kn);
    }
    const backTex = canvasTex(512, 512, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, '#9fb6ff'); r.addColorStop(0.15, '#3d5bb0'); r.addColorStop(0.5, '#101b3a'); r.addColorStop(1, '#05080f');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    });
    const back = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshBasicMaterial({ map: backTex, color: new THREE.Color(1, 1, 1).multiplyScalar(0.32) }));
    back.position.set(0, 3, -5.2); back.userData.bloom = true; back.userData.bloomMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3d5bb0').multiplyScalar(0.25) }); G.add(back);
    const warm = new THREE.PointLight(0x8fa6e0, 4, 0, 2); warm.position.set(0, 3, -3.5); G.add(warm);
    // variant 'credit' (S8 SHOP'S BANK): gold flash instead of the red debit flash, no PIN lock
    this.credit = o.variant === 'credit';
    const FLASH = this.credit ? GOLD : RED;
    this.red = new THREE.PointLight(FLASH, 0, 0, 2); this.red.position.set(0, 3, 2.2); G.add(this.red);
    // fill / key for the lock module
    const key = new THREE.SpotLight(0xdbe4ff, 26, 0, 0.45, 0.7, 2); key.position.set(4, 8, 10); key.target.position.set(0, 3, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    G.add(key, key.target);
    G.add(new THREE.HemisphereLight(0x2a3d7a, 0x05070c, 0.25));

    // sign
    const sign = signPlane(4.6, 0.85, 240, (g, w, h) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(h * 0.7)}px "Barlow Condensed"`;
      g.fillText(o.sign || 'YOUR BANK', w / 2, h * 0.46);
      g.fillStyle = '#ffb627'; g.fillRect(w * 0.3, h * 0.88, w * 0.4, h * 0.07);
    });
    sign.position.set(-1.1, 7.25, 0.3); sign.userData.bloom = true;
    sign.userData.bloomMat = new THREE.MeshBasicMaterial({ map: sign.material.map, transparent: true, color: new THREE.Color(0.18, 0.16, 0.12) });
    G.add(sign);

    // PIN lock module
    const lock = buildPinLock(M, GOLD);
    lock.group.position.fromArray(this.anchors.lock);
    G.add(lock.group);
    lock.group.visible = !this.credit;
    this.lock = lock;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: gold(0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(4); halo.position.copy(lock.group.position).add(new THREE.Vector3(0, 0, -0.4)); halo.userData.bloom = true; halo.userData.noDepth = true;
    G.add(halo); this.halo = halo;
    halo.visible = !this.credit;
    // red debit ring wave
    this.wave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 128), new THREE.MeshBasicMaterial({ color: FLASH.clone().multiplyScalar(3), transparent: true, opacity: 0 }));
    this.wave.position.copy(lock.group.position); this.wave.userData.bloom = true; G.add(this.wave);
  }

  update(t) {
    const u = clamp01((t - this.unlockAt) / 0.7);
    const e = easeInOut(u);
    const L = this.lock;
    L.shackle.position.y = 0.52 + 0.3 * e;
    L.shackle.rotation.y = -1.2 * clamp01((u - 0.45) / 0.55);
    L.group.rotation.y = 0.18 * Math.sin(t * 0.6) - 0.1;
    L.group.position.y = this.anchors.lock[1] + 0.06 * Math.sin(t * 1.1);
    for (const d of L.dots) d.material.color.copy(GOLD).multiplyScalar(4 + 6 * Math.sin(Math.PI * clamp01((t - this.unlockAt) / 0.5)));
    this.wheel.rotation.z = -0.6 * easeOut(clamp01((t - this.unlockAt + 0.4) / 1.2));
    // debit flash: red light + ring wave
    const d = (t - this.debitAt) / 0.8;
    const f = d < 0 || d > 1 ? 0 : Math.min(1, d / 0.1) * (1 - easeOut(d));
    this.red.intensity = 40 * f;
    const w = clamp01(d);
    this.wave.visible = d >= 0 && d <= 1;
    this.wave.scale.setScalar(0.8 + 1.0 * easeOut(w));
    this.wave.material.opacity = Math.pow(1 - w, 2);
    this.halo.material.color.copy(GOLD).multiplyScalar(0.4 + 0.5 * e);
  }
}
