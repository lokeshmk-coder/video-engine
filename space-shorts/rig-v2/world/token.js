/*
 * THE GOLD ₹20 TOKEN — the one thing the episode follows. A gold coin with an
 * engraved, glowing "₹20", a halo, its own small gold light, and a light trail
 * (its own past path, re-sampled every frame -> pure function of t).
 *
 * config.token(B) -> keys [{ t, p:[x,y,z], s (radius, m), glow (0..), trail (0..1), ease?, hold? }]
 * The coin always turns its face toward the camera, with a slow wobble.
 */
import * as THREE from 'three';
import { Module, canvasTex, glowTex, GOLD } from './kit.js';
import { pathTrack, track } from '../core/util.js';
import { PHONE2 } from '../ui/series-v2.js';

const TRAIL_N = 90;

export class Token extends Module {
  constructor(ctx, o) {
    super(ctx, { ...o, at: [0, 0, 0] }, 'token');
    const keys = o.keys(ctx.B);
    this.pos = pathTrack(keys.map((k) => ({ t: k.t, p: k.p, ease: k.ease, hold: k.hold })));
    this.scale = track(keys.map((k) => ({ t: k.t, v: k.s, ease: k.ease })));
    this.glow = track(keys.map((k) => ({ t: k.t, v: k.glow != null ? k.glow : 1, ease: k.ease })));
    this.trailAmt = track(keys.map((k) => ({ t: k.t, v: k.trail || 0, ease: k.ease })));
    this.trailSpan = o.trailSpan || 0.9;    // seconds of history in the trail
    // o.follow: [{ start, end, module, stream }] — ride a ReturnStreams head in that window
    this.follow = o.follow ? o.follow(ctx.B) : [];
    this.ctx = ctx;
    const base = this.pos;
    this.pos = (t) => {
      for (const f of this.follow) if (t >= f.start && t <= f.end) { const m = this.ctx.modules && this.ctx.modules[f.module]; if (m) return m.headAt(f.stream, t).toArray(); }
      return base(t);
    };

    // face: engraved ₹20 + reeded ring (colour), same canvas as emissive + bump
    const face = canvasTex(1024, 1024, (g, w) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, w);
      g.strokeStyle = '#fff'; g.lineWidth = 26;
      g.beginPath(); g.arc(w / 2, w / 2, w * 0.43, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 8;
      g.beginPath(); g.arc(w / 2, w / 2, w * 0.385, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 72; i++) {           // dotted inner ring
        const a = (i / 72) * Math.PI * 2;
        g.beginPath(); g.arc(w / 2 + Math.cos(a) * w * 0.355, w / 2 + Math.sin(a) * w * 0.355, 6, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      }
      g.fillStyle = '#fff';
      g.font = `400 ${Math.round(w * 0.44)}px "Bebas Neue"`;
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText('₹20', w / 2, w * 0.66);
    });
    face.center.set(0.5, 0.5); face.rotation = Math.PI / 2;   // cap UVs after rotateX -> upright text
    const faceMat = new THREE.MeshStandardMaterial({
      color: GOLD, metalness: 1, roughness: 0.3, envMap: ctx.env, envMapIntensity: 0.85,
      emissive: GOLD, emissiveMap: face, emissiveIntensity: 2.2, bumpMap: face, bumpScale: 3,
    });
    // reeded edge
    const edge = canvasTex(1024, 32, (g, w, h) => {
      for (let x = 0; x < w; x += 8) { g.fillStyle = '#fff'; g.fillRect(x, 0, 4, h); g.fillStyle = '#444'; g.fillRect(x + 4, 0, 4, h); }
    }, { data: true });
    const edgeMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.2, bumpMap: edge, bumpScale: 2, emissive: GOLD, emissiveIntensity: 0.25 });
    const geo = new THREE.CylinderGeometry(1, 1, 0.13, 128, 1);
    geo.rotateX(Math.PI / 2);           // faces along +-z
    // cylinder groups: 0 side, 1 top, 2 bottom
    this.coin = new THREE.Mesh(geo, [edgeMat, faceMat, faceMat]);
    this.coin.castShadow = true;
    this.coin.userData.bloom = true;
    // bloom version: only the engraving + rim glow (not the whole reflective disc)
    this.coin.userData.bloomMat = [
      new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.06) }),
      new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(1.4), map: face }),
      new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(1.4), map: face }),
    ];
    this.faceMat = faceMat;
    this.inner = new THREE.Group();
    this.inner.add(this.coin);
    this.group.add(this.inner);

    // halo + light
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: GOLD.clone().multiplyScalar(0.9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.halo.userData.bloom = true; this.halo.userData.noDepth = true;
    this.group.add(this.halo);
    this.light = new THREE.PointLight(GOLD, 1, 0, 2);
    this.group.add(this.light);

    // trail
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    this.trail = new THREE.Points(tg, new THREE.PointsMaterial({
      map: glowTex(), size: 1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    this.trail.frustumCulled = false;
    this.trail.userData.bloom = true; this.trail.userData.noDepth = true;
    ctx.scene.add(this.trail);
    this._q = new THREE.Quaternion(); this._v = new THREE.Vector3();
  }

  update(t, ctx) {
    const p = this.pos(t), glow = this.glow(t);
    let s = this.scale(t);
    for (const f of this.follow) if (t >= f.start && t <= f.end) {   // riding a stream: shrink to its target's scale as it lands
      const m = ctx.modules[f.module]; if (m && m.streams) s = Math.min(s, 0.012 + 0.03 * m.streams[f.stream].curve.getPointAt(1).distanceTo(new THREE.Vector3().fromArray(p)));
    }
    const vis = s > 1e-4;
    this.group.visible = vis; this.trail.visible = vis;
    if (!vis) return;
    this.group.position.fromArray(p);
    this.inner.scale.setScalar(s);
    // face the camera, wobble a little (pure fn of t)
    this.inner.lookAt(ctx.camera.position);
    this.inner.rotateY(0.32 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.3));
    this.inner.rotateX(0.08 * Math.sin(t * 1.3));
    this.faceMat.emissiveIntensity = 0.75 * glow;
    const bm = this.coin.userData.bloomMat;
    bm[1].color.copy(GOLD).multiplyScalar(0.7 * glow); bm[2].color.copy(bm[1].color);
    this.halo.scale.setScalar(s * 4.2);
    this.halo.material.color.copy(GOLD).multiplyScalar(0.16 * glow);
    this.light.intensity = 0.35 * glow * (s / 0.035) * (s / 0.035);
    this.light.distance = 0;
    // trail: past positions
    const amt = this.trailAmt(t);
    const pa = this.trail.geometry.attributes.position, ca = this.trail.geometry.attributes.color;
    this.trail.material.size = s * 2.2;
    for (let i = 0; i < TRAIL_N; i++) {
      const u = i / (TRAIL_N - 1);
      const q = this.pos(t - u * this.trailSpan);
      pa.setXYZ(i, q[0], q[1], q[2]);
      const f = amt * Math.pow(1 - u, 1.6) * 0.9;
      ca.setXYZ(i, GOLD.r * f, GOLD.g * f, GOLD.b * f);
    }
    pa.needsUpdate = true; ca.needsUpdate = true;
  }
}
