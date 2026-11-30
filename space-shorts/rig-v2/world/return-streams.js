/*
 * S9 — THE GOOD NEWS RACES BACK: two gold streams leave the shop's bank and
 * draw themselves across the city — A to the customer's phone, B to a small
 * rooftop antenna and then down to the soundbox on the counter. Each stream
 * is a tube revealed up to its glowing head (drawRange), pure fn of t.
 * opts.streams: [{ points:[[x,y,z],...], start, end, radius, trail?, headScale?, ease? ('linear' | default inOut) }]  (world)
 */
import * as THREE from 'three';
import { Module, glowTex, GOLD } from './kit.js';
import { clamp01, easeInOut } from '../core/util.js';

export class ReturnStreams extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'returnStreams');
    this.streams = o.streams(ctx.B).map((s) => {
      const curve = new THREE.CatmullRomCurve3(s.points.map((p) => new THREE.Vector3().fromArray(p)), false, 'centripetal');
      const SEG = 600, RAD = 10;
      const geo = new THREE.TubeGeometry(curve, SEG, s.radius || 0.12, RAD, false);
      // taper: within ~10 m of the endpoint the tube shrinks to a few mm, so it lands
      // on a phone / soundbox at their scale instead of as a city-sized pipe
      const end = curve.getPointAt(1), pa = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
      for (let i = 0; i <= SEG; i++) {
        curve.getPointAt(i / SEG, c);
        const k = Math.min(1, Math.max(0.03, c.distanceTo(end) / 10));
        for (let j = 0; j <= RAD; j++) { const idx = i * (RAD + 1) + j; v.fromBufferAttribute(pa, idx).sub(c).multiplyScalar(k).add(c); pa.setXYZ(idx, v.x, v.y, v.z); }
      }
      pa.needsUpdate = true;
      const tube = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(2.2) }));
      tube.userData.bloom = true; tube.frustumCulled = false;
      const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone().multiplyScalar(3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      head.userData.bloom = true; head.userData.noDepth = true;
      this.group.add(tube, head);
      return { ...s, curve, tube, head, perSeg: RAD * 6, SEG, scale: s.headScale || 2.2 };
    });
  }
  /** head position of stream i at t (for camera / token keys) */
  uAt(s, t) { const x = clamp01((t - s.start) / (s.end - s.start)); return s.ease === 'linear' ? x : easeInOut(x); }
  headAt(i, t) { const s = this.streams[i]; return s.curve.getPointAt(this.uAt(s, t)); }
  update(t) {
    for (const s of this.streams) {
      const u = this.uAt(s, t);
      const vis = t >= s.start && t <= (s.hold != null ? s.hold : s.end + 0.35);   // retract right after landing
      s.tube.visible = s.head.visible = vis && u > 0.001;
      if (!vis) continue;
      const tail = s.trail ? Math.max(0, u - s.trail) : 0;      // optional comet tail length (fraction)
      const a = Math.floor(tail * s.SEG) * s.perSeg, b = Math.floor(u * s.SEG) * s.perSeg;
      s.tube.geometry.setDrawRange(a, Math.max(0, b - a));
      s.head.position.copy(s.curve.getPointAt(u));
      const near = Math.min(1, s.head.position.distanceTo(s.curve.getPointAt(1)) / 10);   // shrink as it lands
      const sc = s.scale * Math.max(0.02, near) * (1 + 0.15 * Math.sin(t * 9));
      s.head.scale.setScalar(sc);
      s.head.material.opacity = 1 - clamp01((t - s.end - 0.6) / 0.6);
    }
  }
}
