/*
 * CITY — the night street around the chai stall and the blocks the journey
 * flies over (S1 backdrop, S4 flight to the tower, S9 return, S11 rising shot).
 * CC0 Kenney buildings (lit windows, navy facades), Quaternius street lights,
 * palms and cars — all restyled (world/models.js). Deterministic layout.
 *
 * Local frame = the stall's: the street runs along x in front of the stall
 * (z ~ +2 .. +9); blocks fill a ~600 m square around it.
 */
import * as THREE from 'three';
import { Module, glowTex } from './kit.js';
import { model } from './models.js';
import { makeRng } from '../core/util.js';

const TALL = ['XST1j6kYsL', 'obYD8hWLTZ', 'PsPe0MzK0E', 'JTsKOSB23Y', 'BwEXdOoUSO', 'jIRx0AhYOR'];
const MID = ['ppwtREejXg', 'sxXonOmtct', 'h7Jaq7bqMq', '3IhrYZp6tP', '1bt4yYKmuK'];
const LOW = ['tuieC1Pj0a', 'BscTSjaMQ0', 'XsFOzw8E5N', '4RoPd9BkSx'];

export class City extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'city');
    this.cull = o.cull || 3000;
    const G = this.group, rng = makeRng(911);
    const keep = o.keepClear || [];          // [{x, z, r}] circles kept free of buildings (tower, banks)
    const jobs = [];

    // ground: the street's dark asphalt continues as a big plain
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.92, metalness: 0 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
    G.add(ground);

    // blocks: 24 m grid, streets every other cell; nothing inside the stall's street corridor
    for (let gx = -12; gx <= 12; gx++) for (let gz = -12; gz <= 12; gz++) {
      const x = gx * 24 + rng.range(-3, 3), z = gz * 24 + rng.range(-3, 3);
      if (Math.abs(z - 5) < 14 && Math.abs(x) < 70) continue;               // the stall street
      if (Math.abs(x) < 9 && z > -16 && z < 14) continue;                    // the stall itself
      if (keep.some((k) => Math.hypot(x - k.x, z - k.z) < k.r)) continue;
      if (rng.next() < 0.18) continue;                                        // gaps / plots
      const d = Math.hypot(x, z);
      const tall = d > 60 && rng.next() < 0.3;
      const id = tall ? rng.pick(TALL) : rng.next() < 0.6 ? rng.pick(MID) : rng.pick(LOW);
      const h = tall ? rng.range(32, 70) : id.length && MID.includes(id) ? rng.range(12, 22) : rng.range(14, 30);
      jobs.push(model(id, { height: h, style: 'building', seed: rng.int(1, 1e6) }).then((m) => {
        m.position.set(x, 0, z); m.rotation.y = rng.int(0, 3) * Math.PI / 2;
        G.add(m);
      }));
    }
    // street furniture along the stall street
    for (let i = -6; i <= 6; i++) {
      const x = i * 22 + 11;
      jobs.push(model('nFwrlcLvM5', { height: 7.5, style: 'streetlight' }).then((m) => {
        m.position.set(x, 0, i % 2 ? 1.8 : 9.5); m.rotation.y = i % 2 ? 0 : Math.PI; G.add(m);
      }));
      if (Math.abs(i) <= 1) {   // real lights only near the stall (forward-rendering cost); the rest are emissive
        const lamp = new THREE.PointLight(0xbcd0ff, 18, 0, 2); lamp.position.set(x, 7.2, i % 2 ? 2.4 : 8.9); G.add(lamp);
      }
    }
    for (const [x, z, s] of [[-7, 11, 9], [9, -9, 11], [-15, -7, 8], [24, 12, 10], [-30, 13, 12]]) {
      jobs.push(model('A6cKJYFsIb', { height: s, style: 'tinted', tint: 0x2a3550 }).then((m) => { m.position.set(x, 0, z); m.rotation.y = x; G.add(m); }));
    }
    for (const [x, z, ry] of [[-12, 6.5, Math.PI / 2], [16, 4.2, -Math.PI / 2], [34, 7, Math.PI / 2]]) {
      jobs.push(model('Cz6yDaUcM9', { width: 4.3, style: 'car' }).then((m) => { m.position.set(x, 0, z); m.rotation.y = ry; G.add(m); }));
    }
    this.ready = Promise.all(jobs);
  }
}
