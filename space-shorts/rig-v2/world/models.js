/*
 * CC0 model loader + series restyle (assets/phone-02/models, see CREDITS.md).
 * Every imported model has its materials overridden to the navy / gold
 * palette by material NAME (Kenney / Quaternius name their materials), so no
 * imported colour survives. Models are loaded once and cloned per use.
 *
 *   const m = await model('XST1j6kYsL', { height: 30, style: 'building', seed: 3 });
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GOLD } from './kit.js';
import { makeRng } from '../core/util.js';

const loader = new GLTFLoader();
const cache = new Map();
const base = '../assets/phone-02/models/';

let ENV = null;
export function setModelEnv(env) { ENV = env; }

const std = (o) => new THREE.MeshStandardMaterial({ envMap: ENV, ...o });
const basic = (hex, mul) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(mul) });

// shared palette materials (created lazily so ENV is set)
let P = null;
function palette() {
  if (P) return P;
  P = {
    navy: std({ color: 0x18244a, metalness: 0.35, roughness: 0.62, envMapIntensity: 0.35 }),
    navyDark: std({ color: 0x0c1430, metalness: 0.3, roughness: 0.7, envMapIntensity: 0.3 }),
    navyTrim: std({ color: 0x24366b, metalness: 0.5, roughness: 0.45, envMapIntensity: 0.45 }),
    steel: std({ color: 0x8e98ab, metalness: 0.9, roughness: 0.38, envMapIntensity: 0.6 }),
    steelDark: std({ color: 0x3b4560, metalness: 0.85, roughness: 0.45, envMapIntensity: 0.5 }),
    gold: std({ color: GOLD, metalness: 1, roughness: 0.3, envMapIntensity: 1.1 }),
    goldDim: std({ color: new THREE.Color(GOLD).multiplyScalar(0.55), metalness: 1, roughness: 0.4, envMapIntensity: 0.8 }),
    black: std({ color: 0x07090f, metalness: 0.2, roughness: 0.5 }),
    glassDark: std({ color: 0x0a1228, metalness: 0.6, roughness: 0.12, envMapIntensity: 0.9 }),
    plastic: std({ color: 0x232a3a, metalness: 0.05, roughness: 0.42 }),
    graphite: std({ color: 0x1b1f29, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.8 }),
  };
  return P;
}

// lit-window variants for buildings: dark glass, warm lit, gold lit, cool lit
// mostly dark or cool; only a few small warm practicals (gold stays reserved for the ₹20 and its paths)
function windowMat(rng) {
  const r = rng.next();
  if (r < 0.45) return palette().glassDark;
  if (r < 0.92) return basic('#8fa6e0', 0.18 + rng.next() * 0.16);
  return basic('#ffc87a', 0.14 + rng.next() * 0.1);
}

/** material-name -> material, per style. Unknown names fall back to `*`. */
function styleMap(style, rng) {
  const p = palette();
  switch (style) {
    case 'building': {
      const win = windowMat(rng);
      return { window: win, door: p.black, roof: p.navyDark, border: p.navyTrim, trim: p.navyTrim, '*': p.navy, _bloom: { window: !win.isMeshStandardMaterial } };
    }
    case 'tower': return { '*': p.steelDark };
    case 'scifi': return { Main: p.navy, Accent: p.gold, DarkAccent: p.goldDim, DarkGrey: p.navyDark, Black: p.black, Glass: basic('#9fb6ff', 0.6), Light: basic('#ffd27a', 2.2), Pipes: p.steelDark, Screen: basic('#ffb627', 0.9), Orange: p.gold, Grey: p.navy, LightGrey: p.navyTrim, MetalLight: p.steel, Texture_Signs: p.navyDark, '*': p.navy, _bloom: { Light: true, Glass: true, Screen: true } };
    case 'speaker': return { '*': p.plastic };
    case 'phone': return { White: p.graphite, Grey: p.graphite, Black: p.black, '*': p.graphite };
    case 'streetlight': return { Grey: p.steelDark, Light: basic('#cfdcff', 1.6), '*': p.steelDark, _bloom: { Light: true } };
    case 'car': return { Blue: std({ color: 0x14204a, metalness: 0.8, roughness: 0.28, envMapIntensity: 0.9 }), Windows: p.glassDark, Black: p.black, Grey: p.steelDark, Headlights: basic('#fff1d6', 2.5), TailLights: basic('#ffb627', 1.2), '*': p.navy, _bloom: { Headlights: true, TailLights: true } };
    case 'dish': return { metal: p.steel, metalDark: p.steelDark, metalRed: p.navyTrim, dark: p.black, '*': p.steel };
    case 'tinted': return { '*': null };   // keep the textured material, tinted down (palm, safe)
    default: return { '*': p.navy };
  }
}

/**
 * Load (cached) + clone + restyle + normalise.
 * opts: { height | width (target size, m), style, seed, tint (for 'tinted'), shadows }
 * Returned group has its base at y = 0 and is centred in x/z.
 */
export async function model(id, opts = {}) {
  if (!cache.has(id)) cache.set(id, loader.loadAsync(base + id + '.glb').then((g) => g.scene));
  const src = await cache.get(id);
  const g = src.clone(true);
  const rng = makeRng(opts.seed || 1);
  const map = styleMap(opts.style || 'default', rng);
  g.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      const name = m.name || '';
      if (opts.style === 'tinted') {
        const c = m.clone(); c.color = (c.color || new THREE.Color(1, 1, 1)).clone().multiply(new THREE.Color(opts.tint || 0x3a4a6a));
        c.envMap = ENV; c.envMapIntensity = 0.3; return c;
      }
      const r = map[name] !== undefined ? map[name] : map['*'];
      if (map._bloom && map._bloom[name]) o.userData.bloom = true;
      return r || m;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
    o.castShadow = opts.shadows !== false; o.receiveShadow = opts.shadows !== false;
  });
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const s = opts.height ? opts.height / size.y : opts.width ? opts.width / Math.max(size.x, size.z) : 1;
  const wrap = new THREE.Group();
  g.position.set(-c.x, -box.min.y, -c.z);
  wrap.add(g);
  wrap.scale.setScalar(s);
  wrap.userData.size = size.clone().multiplyScalar(s);
  return wrap;
}
