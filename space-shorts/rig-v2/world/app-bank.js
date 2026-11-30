/*
 * S5 — "YOUR APP'S BANK": an establishing facade (CC0 Kenney large building,
 * navy restyle, sign) and, behind it, a server hall: two rows of CC0
 * Quaternius sci-fi computers as racks (blinking LEDs), a glossy navy floor,
 * ceiling light strips, and a GATE CHECK arch at the end — a gold scan plane
 * sweeps the token as it passes (opts.gateAt) and "CHECKED ✓" lights up.
 * Local frame: hall centre at origin, hall runs along -z (gate at z = -14);
 * the facade stands at z = +6 facing +z. The facade hides once the camera is
 * inside (so its closed shell never shows from within).
 */
import * as THREE from 'three';
import { Module, materials, signPlane, emissiveBasic, GOLD } from './kit.js';
import { model } from './models.js';
import { makeRng, clamp01, easeOut } from '../core/util.js';

export class AppBank extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'appBank');
    this.cull = o.cull || 900;
    const G = this.group, M = materials(ctx), rng = makeRng(55);
    this.gateAt = o.gateAt;
    this.label = o.label || "YOUR APP'S BANK";
    const jobs = [];

    // facade
    this.facade = new THREE.Group(); this.facade.position.z = 7; G.add(this.facade);
    jobs.push(model('h7Jaq7bqMq', { height: 26, style: 'building', seed: 404 }).then((m) => { m.rotation.y = 0; this.facade.add(m); }));
    const fsign = signPlane(16, 2.4, 110, (g, w, h) => {
      g.fillStyle = 'rgba(7,13,31,0.86)'; g.fillRect(0, 0, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(h * 0.6)}px "Barlow Condensed"`; g.fillText(this.label, w / 2, h * 0.48);
      g.fillStyle = '#ffb627'; g.fillRect(w * 0.06, h * 0.9, w * 0.88, h * 0.06);
    });
    fsign.position.set(0, 9.5, 10.3); fsign.userData.bloom = true;
    fsign.userData.bloomMat = new THREE.MeshBasicMaterial({ map: fsign.material.map, transparent: true, color: new THREE.Color(0.14, 0.12, 0.1) });
    this.facade.add(fsign);

    // hall shell
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), new THREE.MeshStandardMaterial({ color: 0x070d1f, metalness: 0.5, roughness: 0.32, envMapIntensity: 0.3 }));
    floor.rotation.x = -Math.PI / 2; floor.position.z = -6; floor.receiveShadow = true; G.add(floor);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0d1734, roughness: 0.8, side: THREE.BackSide });
    // hall: side walls + ceiling; both ends open (enter from the facade, leave through the back portal)
    for (const [w, h, x, y, ry, rx] of [[34, 7, -7, 3.5, Math.PI / 2, 0], [34, 7, 7, 3.5, -Math.PI / 2, 0], [14, 34, 0, 7, 0, Math.PI / 2]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat.clone()); p.material.side = THREE.DoubleSide;
      p.position.set(x, y, -6); p.rotation.set(rx, ry, 0); G.add(p);
    }
    const portal = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.08, 8, 6), emissiveBasic('#ffb627', 1.4));
    portal.position.set(0, 3.2, -22.8); portal.rotation.z = Math.PI / 6; portal.userData.bloom = true; G.add(portal);
    for (let i = 0; i < 9; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(10, 0.05, 0.25), emissiveBasic('#6f8fd8', 0.75));
      strip.position.set(0, 6.9, 8 - i * 3.6); strip.userData.bloom = true; G.add(strip);
    }
    G.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.55));
    const key = new THREE.PointLight(0x8fa6e0, 16, 0, 2); key.position.set(0, 6, -2); G.add(key);

    // racks: two rows of sci-fi computers, LED strips blink (pure fn of t)
    this.leds = [];
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
      const z = 6 - i * 2.4;
      jobs.push(model(i % 2 ? 'U0xmt6tUlL' : 'or4LLmesjq', { height: 2.6, style: 'scifi', seed: i }).then((m) => {
        m.position.set(side * 3.0, 0, z); m.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; G.add(m);
      }));
      for (let k = 0; k < 6; k++) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.5), emissiveBasic(k % 3 ? '#ffb627' : '#9fb8ff', 1));
        led.position.set(side * 2.42, 0.5 + k * 0.32, z); led.userData.bloom = true; G.add(led);
        this.leds.push({ m: led, ph: rng.next() * 10, f: rng.range(1.5, 5) });
      }
    }

    // gate check arch
    const gate = new THREE.Group(); gate.position.z = -14; G.add(gate);
    const frameMat = M.navyMetal;
    for (const [w, h, x, y] of [[0.5, 5, -2.6, 2.5], [0.5, 5, 2.6, 2.5], [5.7, 0.5, 0, 5.0]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.8), frameMat); b.position.set(x, y, 0); b.castShadow = true; gate.add(b);
    }
    this.gateEdge = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(1.4) });
    for (const [w, h, x, y] of [[0.06, 4.8, -2.33, 2.4], [0.06, 4.8, 2.33, 2.4], [4.7, 0.06, 0, 4.73]]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.84), this.gateEdge); e.position.set(x, y, 0); e.userData.bloom = true; gate.add(e);
    }
    this.scan = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.12), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(2.5), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    this.scan.rotation.x = -Math.PI / 2; this.scan.userData.bloom = true; gate.add(this.scan);
    this.scanSheet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.7), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.25), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.scanSheet.position.y = 2.4; this.scanSheet.userData.noDepth = true; gate.add(this.scanSheet);
    const sign = signPlane(6.5, 1.1, 180, (g, w, h) => {
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      g.font = `700 ${Math.round(h * 0.62)}px "Barlow Condensed"`; g.fillText(this.label, w / 2, h / 2);
    });
    sign.position.set(0, 6.45, -16.9); G.add(sign);
    this.check = signPlane(3.2, 0.7, 220, (g, w, h) => {
      g.fillStyle = 'rgba(7,13,31,0.85)'; g.fillRect(0, 0, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb627';
      g.font = `700 ${Math.round(h * 0.66)}px "Barlow Condensed"`; g.fillText('CHECKED ✓', w / 2, h * 0.53);
    });
    this.check.position.set(0, 5.0, 0.45); this.check.userData.bloom = true;
    this.check.userData.bloomMat = new THREE.MeshBasicMaterial({ map: this.check.material.map, transparent: true, color: new THREE.Color(0.3, 0.24, 0.1) });
    gate.add(this.check);
    this.hallCenter = new THREE.Vector3().copy(this.group.position).add(new THREE.Vector3(0, 3, -6));
    this.ready = Promise.all(jobs);
  }

  update(t, ctx) {
    for (const l of this.leds) l.m.visible = Math.sin(t * l.f + l.ph) > -0.4;   // blinking rack LEDs
    const inside = Math.abs(ctx.camera.position.x - this.hallCenter.x) < 7 && Math.abs(ctx.camera.position.z - this.hallCenter.z) < 17 && ctx.camera.position.y - this.group.position.y < 7;
    this.facade.visible = !inside;
    const u = (t - (this.gateAt || 1e9)) / 0.9;
    const on = u >= -0.4 && u <= 1.4;
    this.scan.material.opacity = on ? 1 - Math.abs(clamp01(u) * 2 - 1) * 0.3 : 0;
    this.scan.position.y = 0.2 + 4.4 * clamp01((u + 0.4) / 1.2);
    this.scanSheet.material.opacity = on ? 0.35 * (1 - clamp01(u)) : 0;
    this.gateEdge.color.copy(GOLD).multiplyScalar(1.4 + 3 * Math.max(0, 1 - Math.abs(u - 0.5) * 2));
    this.check.material.opacity = easeOut(clamp01((u - 0.6) / 0.3));
    this.check.visible = u > 0.55;
  }
}
