/*
 * S11 / S12 — SCALE. Seen from high above at night: a vast dark land (a
 * procedural, borderless ground — deliberately NOT a map of any country, no
 * coastline or outline) dotted with dim settlement glow, and thousands of
 * gold sparks firing continuously (each a short flash + a faint arc to a
 * nearby point). Pure function of t; seeded.
 * Local frame: centred on the stall's city (the camera rises straight up
 * from S10); land spans ~16 km.
 * opts: { start, end }  sparks fade in/out with the window.
 */
import * as THREE from 'three';
import { Module, canvasTex, glowTex, GOLD } from './kit.js';
import { makeRng, clamp01 } from '../core/util.js';

const SPARKS = 16000, ARCS = 320, STREAKS = 650;

export class ScaleLand extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'scaleLand');
    this.cull = 0;
    this.start = o.start; this.end = o.end;
    const G = this.group, rng = makeRng(8080);
    // borderless land: value-noise mottling, settlement glow clusters, no edges in frame
    const landTex = canvasTex(2048, 2048, (g, w) => {
      g.fillStyle = '#070c1c'; g.fillRect(0, 0, w, w);
      const r2 = makeRng(9);
      for (let i = 0; i < 2600; i++) {
        const x = r2.range(0, w), y = r2.range(0, w), r = r2.range(20, 160);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        const v = r2.next() < 0.5 ? 'rgba(20,32,66,0.18)' : 'rgba(3,6,14,0.22)';
        gr.addColorStop(0, v); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      for (let i = 0; i < 900; i++) {              // dim settlement light
        const x = r2.range(0, w), y = r2.range(0, w), r = r2.range(2, 14);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,190,110,0.22)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    });
    const land = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), new THREE.MeshBasicMaterial({ map: landTex, color: new THREE.Color(1, 1, 1).multiplyScalar(0.9) }));
    land.rotation.x = -Math.PI / 2; land.position.y = -0.05; G.add(land);
    this.land = land;

    // sparks: positions clustered like settlements, each with its own period/phase
    const pos = new Float32Array(SPARKS * 3), col = new Float32Array(SPARKS * 3);
    this.sp = [];
    // dense where the camera looks (a ~3 km disc under it), sparser out to the haze
    const centres = Array.from({ length: 220 }, () => { const a = rng.range(0, 6.283), d = Math.pow(rng.next(), 0.7) * 3200; return [Math.cos(a) * d, Math.sin(a) * d - 250, rng.range(60, 380)]; });
    for (let i = 0; i < SPARKS; i++) {
      const c = i < SPARKS * 0.85 ? rng.pick(centres) : [0, -250, 6000];
      const a = rng.range(0, 6.283), d = Math.sqrt(rng.next()) * c[2];
      pos[i * 3] = c[0] + Math.cos(a) * d; pos[i * 3 + 1] = 2; pos[i * 3 + 2] = c[1] + Math.sin(a) * d;
      this.sp.push([rng.range(0.6, 2.4), rng.next()]);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowTex(), size: 30, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.sparks.userData.bloom = true; this.sparks.userData.noDepth = true; this.sparks.frustumCulled = false;
    G.add(this.sparks);

    // air layer: gold streaks rising from the land toward the camera (layered depth; motion-blurred)
    const stg = new THREE.CapsuleGeometry(1, 30, 3, 6); // unit radius, long axis y
    this.streaks = new THREE.InstancedMesh(stg, new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(1.1), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), STREAKS);
    this.streaks.userData.bloom = true; this.streaks.userData.noDepth = true; this.streaks.frustumCulled = false;
    G.add(this.streaks);
    this.st = Array.from({ length: STREAKS }, () => [rng.range(-1300, 1300), rng.range(-1500, 900), rng.next(), rng.range(0.6, 1.6), rng.range(1.2, 4.5)]);
    this._m = new THREE.Object3D();

    // arcs: short gold hops between nearby sparks
    this.arcs = [];
    const arcMat = () => new THREE.LineBasicMaterial({ color: GOLD.clone().multiplyScalar(2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let k = 0; k < ARCS; k++) {
      const i = rng.int(0, SPARKS - 1);
      const ax = pos[i * 3], az = pos[i * 3 + 2];
      const bx = ax + rng.range(-900, 900), bz = az + rng.range(-900, 900);
      const h = Math.hypot(bx - ax, bz - az) * 0.35;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(ax, 3, az), new THREE.Vector3((ax + bx) / 2, h, (az + bz) / 2), new THREE.Vector3(bx, 3, bz));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)), arcMat());
      line.userData.bloom = true; line.userData.noDepth = true; G.add(line);
      this.arcs.push({ line, per: rng.range(1.2, 3), ph: rng.next() });
    }
  }

  update(t) {
    const amt = clamp01((t - this.start) / 1.2) * (1 - clamp01((t - this.end) / 1.0));
    this.sparks.visible = amt > 0;
    const col = this.sparks.geometry.attributes.color;
    for (let i = 0; i < SPARKS; i++) {
      const [per, ph] = this.sp[i];
      const u = ((t / per + ph) % 1 + 1) % 1;
      const f = u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 3);   // fire + decay
      const v = amt * (0.12 + 1.6 * f);
      col.setXYZ(i, GOLD.r * v, GOLD.g * v, GOLD.b * v);
    }
    col.needsUpdate = true;
    // streaks: y cycles 0 -> 1750 m (just under the camera), size grows with height
    const m = this._m;
    this.streaks.visible = amt > 0;
    this.st.forEach(([x, z, ph, sp, r], i) => {
      const u = ((ph + t * 0.11 * sp) % 1 + 1) % 1;
      const y = 40 + u * 1700;
      m.position.set(x * (1 - 0.35 * u), y, z * (1 - 0.35 * u));     // converge slightly toward the camera axis
      const k = r * (0.6 + 1.6 * u) * Math.sin(Math.PI * Math.min(1, u * 1.15)) * amt;
      m.scale.set(k, k * (1 + 2.5 * u), k);
      m.updateMatrix(); this.streaks.setMatrixAt(i, m.matrix);
    });
    this.streaks.instanceMatrix.needsUpdate = true;
    for (const a of this.arcs) {
      const u = ((t / a.per + a.ph) % 1 + 1) % 1;
      a.line.material.opacity = amt * Math.max(0, Math.sin(Math.PI * clamp01(u / 0.45))) * 0.7;
      a.line.visible = a.line.material.opacity > 0.01;
    }
  }
}
