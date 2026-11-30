/*
 * EPISODE 4 (FASTag) world modules — additive; phone-02/03 modules are reused unchanged.
 *
 *   TagMacro   the tag, huge: a generic "TOLL TAG" sticker (no logos) that turns transparent at
 *              xrayAt to reveal a tiny chip and a coiled gold antenna; chip + coil light up at
 *              powerAt, fade after powerEnd. { at, xrayAt, powerAt, powerEnd, show }
 *              anchors.chip / anchors.coil (world) for labels and rings.
 *   TollGantry an overhead gantry across the lanes with a reader box, lane markings on the road.
 *              The reader lights at litAt. { at, litAt, show }  anchors.reader (world).
 *   DriveCar   a car (existing CC0 model, restyled) on keyed positions, heading -z, with a small gold
 *              tag glow on its windscreen. { keys: (B) => [{ t, p, ease }], tagAt, show }
 */
import * as THREE from 'three';
import { Module, canvasTex, emissiveBasic, glowTex, roundedBox, GOLD } from './kit.js';
import { model } from './models.js';
import { pathTrack, clamp01, easeOut } from '../core/util.js';

export class TagMacro extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'tagMacro');
    const G = this.group;
    this.anchors = { chip: this.group.position.toArray(), coil: this.group.position.toArray().map((v, i) => v + [0.62, 0.3, 0][i]) };
    // the sticker: generic label, no logos
    const tex = canvasTex(1024, 640, (g, W, H) => {
      g.fillStyle = '#f2f4f8'; g.beginPath(); g.roundRect(0, 0, W, H, 60); g.fill();
      g.fillStyle = '#0b1530'; g.font = '700 150px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TOLL TAG', W / 2, H * 0.3);
      g.fillStyle = '#ffb627'; g.fillRect(90, H * 0.5, W - 180, 16);
      g.fillStyle = '#0b1530'; for (let i = 0; i < 46; i++) { const w = 4 + ((i * 7) % 5) * 3; g.fillRect(120 + i * 17, H * 0.6, w, 130); }
    });
    this.stickerMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    this.sticker = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.375), this.stickerMat);
    this.sticker.position.z = 0.04; this.sticker.renderOrder = 5; G.add(this.sticker);
    // substrate: faint glassy panel behind the circuit
    const sub = new THREE.Mesh(roundedBox(2.2, 1.375, 0.012, 0.09), new THREE.MeshStandardMaterial({ color: 0x0d1838, metalness: 0.5, roughness: 0.35, envMap: ctx.env, envMapIntensity: 0.6 }));
    G.add(sub);
    // coiled antenna: a rectangular spiral of gold tube around the chip
    const pts = []; const LOOPS = 7;
    for (let i = 0; i <= LOOPS * 4; i++) {
      const k = i / (LOOPS * 4), hw = 0.98 - 0.62 * k, hh = 0.56 - 0.36 * k, c = i % 4;
      pts.push(new THREE.Vector3(c === 0 || c === 3 ? -hw : hw, c < 2 ? hh : -hh, 0.018));
    }
    const path = new THREE.CurvePath();
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    this.coilMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.28, emissive: GOLD.clone(), emissiveIntensity: 0.12, envMap: ctx.env, envMapIntensity: 1.2 });
    this.coil = new THREE.Mesh(new THREE.TubeGeometry(path, 700, 0.0085, 6, false), this.coilMat);
    this.coil.userData.bloom = true; this.coil.userData.bloomMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.3) }); G.add(this.coil);
    // the chip
    this.chipMat = new THREE.MeshStandardMaterial({ color: 0x1a2340, metalness: 0.7, roughness: 0.3, emissive: GOLD.clone(), emissiveIntensity: 0 });
    this.chip = new THREE.Mesh(roundedBox(0.24, 0.24, 0.04, 0.025), this.chipMat); this.chip.position.z = 0.03; this.chip.userData.bloom = true; G.add(this.chip);
    for (let i = 0; i < 8; i++) {                        // chip pins
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.3 }));
      const s = i < 4 ? -1 : 1, k = (i % 4) - 1.5; pin.position.set(s * 0.14, k * 0.05, 0.03); G.add(pin);
    }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    this.halo.scale.set(1.0, 1.0, 1); this.halo.position.z = 0.06; this.halo.userData.noDepth = true; G.add(this.halo);
    this.light = new THREE.PointLight(0xffb627, 0, 6, 2); this.light.position.z = 0.5; G.add(this.light);
    const key = new THREE.PointLight(0xa8bcff, 6, 12, 2); key.position.set(-1.6, 1.4, 2.4); G.add(key);
    G.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.5));
  }
  update(t) {
    const o = this.o;
    const x = clamp01((t - o.xrayAt) / 0.5);
    this.stickerMat.opacity = 1 - 0.94 * easeOut(x);
    const p = clamp01((t - o.powerAt) / 0.3) * (1 - clamp01((t - o.powerEnd) / 0.5));
    const flick = 0.85 + 0.15 * Math.sin(t * 38);
    this.chipMat.emissiveIntensity = 1.5 * p * flick;
    this.coilMat.emissiveIntensity = 0.1 + 0.42 * p;
    this.halo.material.opacity = 0.42 * p * flick;
    this.light.intensity = 2.2 * p;
  }
}

export class TollGantry extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'tollGantry');
    const G = this.group;
    const steel = new THREE.MeshStandardMaterial({ color: 0x6d7b9c, metalness: 0.7, roughness: 0.45, envMap: ctx.env, envMapIntensity: 0.6 });
    const box = (w, h, d, x, y, z, m = steel) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); G.add(b); return b; };
    for (const x of [-9, 9]) box(0.5, 7, 0.5, x, 3.5, 0);
    box(18.5, 0.45, 0.45, 0, 6.6, 0.3); box(18.5, 0.45, 0.45, 0, 7.2, -0.3);
    for (let i = -8; i <= 8; i += 2) { const d = box(0.1, 0.85, 0.1, i, 6.9, 0, steel); d.rotation.z = i % 4 ? 0.5 : -0.5; }
    // the reader over this lane
    this.readerMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.4) });
    box(1.5, 0.3, 0.9, 0, 6.15, 0, new THREE.MeshStandardMaterial({ color: 0x141e3c, metalness: 0.6, roughness: 0.4 }));
    this.lens = box(1.1, 0.06, 0.6, 0, 5.98, 0, this.readerMat); this.lens.userData.bloom = true;
    this.anchors = { reader: this.group.localToWorld(new THREE.Vector3(0, 5.95, 0)).toArray() };
    // road: dark lane with white dashes, wide enough for the telephoto
    const road = new THREE.Mesh(new THREE.PlaneGeometry(22, 140), new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.85 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 20); road.receiveShadow = true; G.add(road);
    const dash = emissiveBasic('#9fb0d4', 0.55);
    for (const x of [-3.6, 3.6]) for (let z = -40; z < 80; z += 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 3), dash); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); G.add(m); }
    for (const [x, c] of [[-9, 0xa8bcff], [9, 0xa8bcff]]) { const s = new THREE.SpotLight(c, 1500, 0, 0.8, 0.8, 2); s.position.set(x, 6.8, 2); s.target.position.set(0, 0, 8); G.add(s, s.target); }
    G.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.35));
  }
  update(t) { this.readerMat.color.copy(GOLD).multiplyScalar(t >= this.o.litAt ? 3.4 + Math.sin(t * 24) * 0.5 : 0.4); }
}

export class DriveCar extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'driveCar');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.body = new THREE.Group(); this.group.add(this.body);
    this.ready = model('Cz6yDaUcM9', { width: 4.4, style: 'car' }).then((m) => { m.rotation.y = o.yaw != null ? o.yaw : 0; this.body.add(m); });
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.tag.scale.set(0.8, 0.8, 1); this.tag.position.set(0, 1.25, -0.55); this.tag.userData.noDepth = true; this.body.add(this.tag);
  }
  update(t) {
    this.body.position.fromArray(this.pos(t));
    this.tag.material.opacity = t >= (this.o.tagAt != null ? this.o.tagAt : 1e9) ? 0.8 + 0.2 * Math.sin(t * 22) : 0.3;
  }
}

export const FASTAG_WORLD = { tagMacro: TagMacro, tollGantry: TollGantry, driveCar: DriveCar };
