/*
 * FOOTAGE PLANE — a conformed footage clip (or graded photo) as a texture on a
 * plane IN the 3D world (a billboard, a screen, a window). Same plates as the
 * DOM FootageLayer (core/footage.js PlateSource); rig2 awaits prepare(t) before
 * each frame, so the exact plate frame is uploaded before any sub-frame draws.
 * Every motion-blur sub-frame of one output frame shows the same plate frame
 * (the footage carries its own motion blur). Goes through the look stack like
 * any surface (series grade + ACES); `brightness` lifts it to taste.
 *
 * world: { module: 'footagePlane', clip, start = 0, at, rot = [0,0,0], height = 1 (m),
 *          brightness = 1, from = 0, bloom = false, show }
 */
import * as THREE from 'three';
import { Module } from './kit.js';
import { PlateSource } from '../core/footage.js';

export class FootagePlane extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'footagePlane:' + o.clip);
    this.start = o.start || 0;
    this.renderMode = ctx.mode === 'render';
    this.from = o.from || 0;
    this.src = new PlateSource(ctx.footageBase, o.clip);
    this.tex = new THREE.Texture();
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = ctx.maxAniso;
    this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, color: new THREE.Color(1, 1, 1).multiplyScalar(o.brightness || 1), fog: o.fog !== false });
    this.ready = this.src.ready.then((m) => {
      const h = o.height || 1, w = h * (m.w / m.h);
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat);
      if (o.rot) this.mesh.rotation.set(...o.rot);
      if (o.bloom) this.mesh.userData.bloom = true;
      this.group.add(this.mesh);
      return this.src.need(0).then((img) => this._show(0, img));
    });
    this.k = -1;
  }
  frameIndex(t) {
    if (this.src.meta.kind === 'photo') return 0;
    return Math.max(0, Math.min(this.src.meta.n - 1, Math.round((t - this.start) * this.src.meta.fps) + this.from));
  }
  _show(k, img) {
    if (k === this.k || !img) return;
    this.tex.image = img; this.tex.needsUpdate = true; this.k = k;
  }
  prepare(t) {
    const k = this.frameIndex(t);
    return this.src.need(k).then((img) => this._show(k, img));
  }
  update(t) {
    if (this.renderMode) return;   // render: prepare(t) already set this frame's plate (all sub-frames share it)
    const k = this.frameIndex(t);
    this._show(k, this.src.done.get(k) || this.src.get(k));
  }
}

export const HYBRID_WORLD = { footagePlane: FootagePlane };
