/*
 * S2 — QR DECODE. The standee's QR modules lift off the card as small gold
 * tiles, flip, and fly into a line of text above it; each arriving tile
 * "prints" one character of
 *   upi://pay?pa=murugan.tea@bank
 *   &pn=Murugan Tea Stall
 * (two lines so it reads at phone size). Fictional ID; no logos.
 * opts: { at (world, card centre), facing (rad), start, end }   — absolute s
 */
import * as THREE from 'three';
import { Module, canvasTex, GOLD } from './kit.js';
import { makeRng, clamp01, easeInOut, easeOut } from '../core/util.js';

const LINES = ['upi://pay?pa=murugan.tea@bank', '&pn=Murugan Tea Stall'];
const N = 29, CELL = 0.16 * 0.84 / N;      // module pitch on the 0.16 m card

export class QrDecode extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'qrDecode');
    this.cull = 30;
    this.group.rotation.y = o.facing || 0;
    this.start = o.start; this.end = o.end; this.printBy = o.printBy || o.end;   // text complete by printBy, held to end
    const rng = makeRng(4242);
    const chars = LINES.join('').length;
    // source cells (random dark modules of the card), one per character + extras
    this.tiles = [];
    const geo = new THREE.BoxGeometry(CELL * 0.92, CELL * 0.92, CELL * 0.35);
    const mat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.3, emissive: GOLD, emissiveIntensity: 0.6 });
    this.inst = new THREE.InstancedMesh(geo, mat, chars + 40);
    this.inst.userData.bloom = true;
    this.inst.userData.bloomMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(0.5) });
    this.inst.frustumCulled = false;
    this.group.add(this.inst);
    // text line geometry (local: above the card, facing +z)
    this.lineW = 0.26; this.lineH = 0.026;
    this.charPos = [];
    LINES.forEach((L, li) => {
      for (let c = 0; c < L.length; c++) {
        this.charPos.push([(-this.lineW / 2) + (c + 0.5) * (this.lineW / 29), 0.31 - li * 0.032, 0.02]);
      }
    });
    for (let i = 0; i < chars + 40; i++) {
      const cx = rng.int(0, N - 1), cy = rng.int(0, N - 1);
      this.tiles.push({
        from: [(-N / 2 + cx + 0.5) * CELL, 0.125 - 0.04 + (N / 2 - cy - 0.5) * CELL * 0.7 + 0.035, 0.006],
        to: i < chars ? this.charPos[i] : [rng.range(-0.2, 0.2), rng.range(0.2, 0.36), rng.range(-0.05, 0.05)],
        delay: (i < chars ? i / chars : rng.next()) * 0.55, spin: rng.range(4, 9), extra: i >= chars,
      });
    }
    // text plane (canvas; revealed char by char)
    this.tex = canvasTex(2048, 300, () => {}, { aniso: ctx.maxAniso });
    this.text = new THREE.Mesh(new THREE.PlaneGeometry(this.lineW * 1.06, this.lineW * 1.06 * 300 / 2048), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }));
    this.text.position.set(0, 0.3, 0.02);
    this.text.userData.bloom = true;
    this.text.userData.bloomMat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, color: new THREE.Color(0.2, 0.16, 0.08) });
    this.group.add(this.text);
    this._shown = -1;
    this._m = new THREE.Object3D();
  }

  drawText(k) {
    if (k === this._shown) return;
    this._shown = k;
    const g = this.tex.userData.canvas.getContext('2d'), w = 2048, h = 300;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(7,13,31,0.78)'; g.fillRect(0, 0, w, h);
    g.font = '700 98px "JetBrains Mono"'; g.textBaseline = 'middle';
    let n = 0;
    LINES.forEach((L, li) => {
      const s = L.slice(0, Math.max(0, Math.min(L.length, k - n)));
      n += L.length;
      // highlight the payee address and name
      g.fillStyle = '#ffffff'; g.fillText(s, 46, 82 + li * 140);
      const hi = li === 0 ? s.indexOf('murugan') : s.indexOf('Murugan');
      if (hi >= 0) { g.fillStyle = '#ffb627'; g.fillText(s.slice(hi), 46 + g.measureText(s.slice(0, hi)).width, 82 + li * 140); }
    });
    this.tex.needsUpdate = true;
  }

  update(t) {
    const span = Math.max(0.5, this.printBy - this.start);
    const fly = span * 0.42;                       // seconds a tile flies
    const vis = t > this.start - 0.1 && t < this.end + 1.0;
    this.group.visible = vis;
    if (!vis) return;
    let printed = 0;
    const m = this._m;
    this.tiles.forEach((tl, i) => {
      const t0 = this.start + tl.delay * (span - fly - 0.3);
      const u = clamp01((t - t0) / fly), e = easeInOut(u);
      if (!tl.extra && u >= 1) printed++;
      const p = tl.from.map((a, j) => a + (tl.to[j] - a) * e);
      p[2] += 0.06 * Math.sin(Math.PI * u);
      m.position.fromArray(p);
      m.rotation.set(tl.spin * e, tl.spin * 0.6 * e, 0);
      const s = u <= 0 ? 0 : u >= 1 ? (tl.extra ? 0 : 0) : 1;   // tiles vanish into their character on arrival
      m.scale.setScalar(s * (1 - 0.3 * e) + 1e-4);
      m.updateMatrix(); this.inst.setMatrixAt(i, m.matrix);
    });
    this.inst.instanceMatrix.needsUpdate = true;
    this.drawText(printed);
    this.text.material.opacity = clamp01((t - this.start) / 0.3) * (1 - clamp01((t - this.end) / 0.8));
  }
}
