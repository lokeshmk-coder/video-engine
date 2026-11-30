/*
 * World kit — shared materials, procedural textures and small builders for
 * the v2 world modules. Everything procedural is seeded (deterministic).
 * Colours are authored in sRGB hex; three converts to linear.
 */
import * as THREE from 'three';
import { makeRng } from '../core/util.js';
import { PHONE2 } from '../ui/series-v2.js';

export const GOLD = new THREE.Color(PHONE2.palette.gold);
export const RED = new THREE.Color(PHONE2.palette.red);

/** canvas -> CanvasTexture (sRGB unless data) */
export function canvasTex(w, h, draw, { data = false, aniso = 8, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData.canvas = c;
  return t;
}

/** soft radial glow sprite texture */
let _glow = null;
export function glowTex() {
  if (_glow) return _glow;
  _glow = canvasTex(256, 256, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    r.addColorStop(0.45, 'rgba(255,255,255,0.14)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  return _glow;
}

/** soft smoke puff texture (steam) */
let _smoke = null;
export function smokeTex() {
  if (_smoke) return _smoke;
  const rng = makeRng(77);
  _smoke = canvasTex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    for (let i = 0; i < 26; i++) {
      const x = w / 2 + rng.range(-40, 40), y = w / 2 + rng.range(-40, 40), r = rng.range(30, 80);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    }
  });
  return _smoke;
}

/** brushed-steel roughness map (horizontal streaks) */
export function brushedRough(seed = 3, repeat = [1, 1]) {
  const rng = makeRng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(100,100,100)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const y = rng.range(0, h), v = Math.round(rng.range(80, 125));
      g.fillStyle = `rgba(${v},${v},${v},${rng.range(0.15, 0.5).toFixed(2)})`;
      g.fillRect(rng.range(-200, w), y, rng.range(60, 420), rng.range(0.6, 1.8));
    }
  }, { data: true, repeat });
}

/** subtle surface-grime roughness / colour variation map */
export function grimeTex(seed = 5, base = [60, 60, 60], spread = 30, repeat = [1, 1], data = true) {
  const rng = makeRng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = rng.range(0, w), y = rng.range(0, h), r = rng.range(4, 50);
      const d = Math.round(rng.range(-spread, spread));
      const c = base.map((b) => Math.max(0, Math.min(255, b + d)));
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${c.join(',')},0.35)`); gr.addColorStop(1, `rgba(${c.join(',')},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }, { data, repeat });
}

/** HDR-capable unlit colour (values > 1 bloom and are tone-mapped by OutputPass) */
export function emissiveBasic(hex, mul = 1, extra = {}) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(mul), ...extra });
  return m;
}

export function materials(ctx) {
  const env = ctx.env;
  return {
    gold: new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.24, envMap: env, envMapIntensity: 1.3 }),
    goldSoft: new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.42, envMap: env, envMapIntensity: 1.0 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc8ccd3, metalness: 1, roughness: 0.22, roughnessMap: brushedRough(3, [6, 6]), envMap: env, envMapIntensity: 0.42 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x7d8694, metalness: 1, roughness: 0.4, envMap: env, envMapIntensity: 0.8 }),
    navyMetal: new THREE.MeshStandardMaterial({ color: 0x18264a, metalness: 0.7, roughness: 0.42, envMap: env, envMapIntensity: 0.6 }),
    navyMatte: new THREE.MeshStandardMaterial({ color: 0x101b38, metalness: 0.1, roughness: 0.85 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0a0d14, metalness: 0.3, roughness: 0.55 }),
  };
}

/** rounded-rectangle extrusion (phone bodies, soundbox, plaques) centred on origin, depth along z */
export function roundedBox(w, h, d, r, bevel = 0.0, curveSegments = 10) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments });
  g.translate(0, 0, -(d - 2 * bevel) / 2);
  g.computeVertexNormals();
  return g;
}

/** in-world sign: text on a canvas plane. opts: {w, h, px (canvas px per m), draw(g,W,H)} */
export function signPlane(wm, hm, pxPerM, draw, matOpts = {}) {
  const tx = canvasTex(Math.round(wm * pxPerM), Math.round(hm * pxPerM), draw);
  const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, ...matOpts });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), m);
  return mesh;
}

/** world module base: id, group at `at`, centre + cull distance */
export class Module {
  constructor(ctx, o, id) {
    this.id = o.id || id;
    this.o = o;
    this.group = new THREE.Group();
    this.group.position.fromArray(o.at || [0, 0, 0]);
    ctx.scene.add(this.group);
    this.center = this.group.position.clone();
    this.cull = o.cull || 0;
  }
  update() {}
}
