/*
 * RIG V2 core (three@0.160.0, vendored). Engine only — no episode content.
 *
 * A frame is a pure function of t (as in the r128 rig). One output frame i:
 *   DOM overlays (captions, badge, clock, readouts) are evaluated once at
 *   t = i / fps — they stay crisp and are never motion-blurred;
 *   the 3D world is rendered N times at sub-frame times spread over the
 *   shutter (CONFIG.quality.shutter of a frame, centred on t) and averaged
 *   by the look stack (core/post.js). N comes from CONFIG.quality.motionBlur
 *   windows ({start, end, samples}); 1 elsewhere. ?mb=0 forces N = 1.
 *
 * Config surface (config/<id>.js, classic IIFE -> window.SR_CONFIG):
 *   render   { width, height, fps }
 *   world    [{ module, at:[x,y,z], ...opts }]        modules from WORLD below
 *   camera   (B) => [{ t, pos, look, focus?, fov?, aperture?, ease?, hold?, shake? }]
 *   look     (B) => [{ t, fog, bg, exposure, bloom, bloomRadius, grain, vignette, maxblur, ease? }]
 *   token    (B) => [{ t, p:[x,y,z], ease?, hold? }]   world path of the gold ₹20 token
 *   captions { cues: (B) => [...] }                     ui/captions-v2.js
 *   overlays (B) => [{ type, ... }]                     ui/overlays-v2.js
 *   quality  { shutter, motionBlur: (B) => [{ start, end, samples }] }
 *
 *   footage  { episode, clips: { name: {...} } }        hybrid footage (core/footage.js;
 *            conformed by rig-v2/scripts/footage.mjs). Overlays 'footage' / 'kenBurns' /
 *            'goldLabel' / 'lightLeak' (ui/overlays-hybrid.js), world 'footagePlane'.
 *   episode registries: ui/overlays-otp.js (OTP_OVERLAYS), world/otp-world.js (OTP_WORLD) — ep 3
 *
 * Hybrid hooks (inert for a config without them — no prepare()rs, no ctx use):
 *   - overlays are built as new C(mountEl, o, octx); octx = { W, H, fps, mode, B, layers,
 *     projectAt(t, p), sceneEl, footageBase }. Older overlays take (mountEl, o) only.
 *   - anything with prepare(t) (footage layers, footagePlane) is awaited before a frame
 *     renders, so plate frame decodes are part of the frame, never racing it.
 *
 * window: SR2_meta, SR2_ready (Promise), SR2_renderFrame(i) (Promise), SR2_seek(t)
 */
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { PostStack } from './post.js';
import { pathTrack, track, noise1, clamp01 } from './util.js';
import { PHONE2 } from '../ui/series-v2.js';
import { HIDDEN } from '../ui/series-hidden.js';
import { ATM_OVERLAYS } from '../ui/overlays-atm.js';
import { ATM_WORLD } from '../world/atm-world.js';
import { TAP_OVERLAYS } from '../ui/overlays-tap.js';
import { TAP_WORLD } from '../world/tap-world.js';
import { CaptionsV2 } from '../ui/captions-v2.js';
import { OVERLAYS } from '../ui/overlays-v2.js';
import { LONG_OVERLAYS } from '../ui/overlays-long.js';
import { WORLD } from '../world/index.js';
import { setModelEnv } from '../world/models.js';
import { HYBRID_OVERLAYS } from '../ui/overlays-hybrid.js';
import { HYBRID_WORLD } from '../world/footage-plane.js';
import { OTP_OVERLAYS } from '../ui/overlays-otp.js';
import { OTP_WORLD } from '../world/otp-world.js';
import { FASTAG_OVERLAYS } from '../ui/overlays-fastag.js';
import { FASTAG_WORLD } from '../world/fastag-world.js';

const qp = (k, d) => { const v = new URLSearchParams(location.search).get(k); return v == null ? d : v; };
const resolve = (x, B) => (typeof x === 'function' ? x(B) : x);

export async function createRig2(CONFIG, TIMING, { mode }) {
  const fps = TIMING.fps || CONFIG.render.fps || 30;
  const W = CONFIG.render.width, H = CONFIG.render.height;
  const B = TIMING.beats;
  // word timestamps (frozen VO) ride along on the beats table for config helpers
  Object.defineProperty(B, '_lines', { value: TIMING.lines || [], enumerable: false });
  const duration = TIMING.duration;
  const ss = +qp('ss', mode === 'render' ? window.devicePixelRatio || 1 : 1);
  // ssmode 'gpu' (default): 1x canvas, ss x internal render, GPU Lanczos resolve;
  // 'dom' (legacy fallback): canvas + page at ss x, capture downsamples the screenshot
  const ssMode = qp('ssmode', 'gpu');
  const mbOn = qp('mb', '1') !== '0';

  // ---- renderer ----
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(ssMode === 'dom' || ss < 1 ? ss : 1);   // ss < 1 = low-res preview
  renderer.setSize(W, H, false);
  Object.assign(renderer.domElement.style, { width: W + 'px', height: H + 'px' });
  renderer.domElement.id = 'scene';
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;    // applied by OutputPass
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const stage = document.getElementById('stage');
  stage.style.width = W + 'px'; stage.style.height = H + 'px';
  stage.insertBefore(renderer.domElement, stage.firstChild);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PHONE2.palette.navyDeep);
  scene.fog = new THREE.FogExp2(new THREE.Color(PHONE2.palette.navy), 0.02);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.02, 3000);
  scene.add(camera);

  // ---- environment (HDRI -> PMREM, for reflections only; never the backdrop) ----
  let envTex = null;
  if (CONFIG.envHdri) {
    const hdr = await new RGBELoader().loadAsync(CONFIG.envHdri);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer);
    envTex = pm.fromEquirectangular(hdr).texture;
    hdr.dispose(); pm.dispose();
    scene.environment = envTex;
  }

  // fonts first: world modules draw canvas text
  await Promise.all(PHONE2.fonts.preload.map((f) => document.fonts.load(f, PHONE2.fonts.preloadText)));
  for (const f of PHONE2.fonts.preload) if (!document.fonts.check(f, 'A')) throw new Error('font failed: ' + f);

  // ---- world ----
  // frozen instant (optional): ambient motion holds between freeze.at and freeze.resume
  const fz = CONFIG.freeze ? resolve(CONFIG.freeze, B) : null;
  const worldTime = fz ? (t) => (t < fz.at ? t : t < fz.resume ? fz.at : t - (fz.resume - fz.at)) : null;
  setModelEnv(envTex);
  // hybrid footage: conformed plates live in assets/footage/<episode>/conformed/ (?footage=p0.5 -> preview plates)
  const footageBase = CONFIG.footage ? `../assets/footage/${CONFIG.footage.episode}/conformed${qp('footage', '') ? '-' + qp('footage', '') : ''}/` : null;
  const ctx = { THREE, scene, camera, renderer, env: envTex, B, CONFIG, worldTime, maxAniso: renderer.capabilities.getMaxAnisotropy(), tex: new THREE.TextureLoader(), footageBase, mode };
  const modules = [];
  for (const w of resolve(CONFIG.world, B) || []) {
    const M = WORLD[w.module] || HYBRID_WORLD[w.module] || OTP_WORLD[w.module] || FASTAG_WORLD[w.module] || ATM_WORLD[w.module] || TAP_WORLD[w.module];
    if (!M) throw new Error('unknown world module: ' + w.module);
    const m = new M(ctx, w);
    modules.push(m);
  }
  await Promise.all(modules.map((m) => m.ready).filter(Boolean));
  ctx.modules = Object.fromEntries(modules.map((m) => [m.id, m]));
  // GPU supersampling keeps the canvas pixel ratio at 1, but three sizes points by that
  // ratio (not by the render target) -> scale point sprites by ss while they draw
  if (ssMode !== 'dom' && ss > 1) scene.traverse((o) => {
    if (!o.isPoints) return;
    o.onBeforeRender = () => { o.material._baseSize = o.material.size; o.material.size *= ss; };
    o.onAfterRender = () => { o.material.size = o.material._baseSize; };
  });

  // ---- tracks ----
  const camKeys = resolve(CONFIG.camera, B);
  const camPos = pathTrack(camKeys.map((k) => ({ t: k.t, p: k.pos, ease: k.ease, hold: k.hold })));
  const camLook = pathTrack(camKeys.map((k) => ({ t: k.t, p: k.look, ease: k.ease, hold: k.hold })));
  const camFocus = pathTrack(camKeys.map((k) => ({ t: k.t, p: k.focus || k.look, ease: k.ease, hold: k.hold })));
  const camFov = track(camKeys.map((k) => ({ t: k.t, v: k.fov || 40, ease: k.ease })));
  const camAp = track(camKeys.map((k) => ({ t: k.t, v: k.aperture != null ? k.aperture : 0, ease: k.ease })));
  const camShake = track(camKeys.map((k) => ({ t: k.t, v: k.shake || 0, ease: k.ease })));
  const camRoll = track(camKeys.map((k) => ({ t: k.t, v: k.roll || 0, ease: k.ease })));
  const lookKeys = resolve(CONFIG.look, B);
  const L = {};
  for (const name of ['fog', 'exposure', 'bloom', 'bloomRadius', 'grain', 'vignette', 'maxblur']) {
    L[name] = track(lookKeys.filter((k) => k[name] != null).map((k) => ({ t: k.t, v: k[name], ease: k.ease })));
  }
  const bgKeys = lookKeys.filter((k) => k.bg != null);
  const bgCols = bgKeys.map((k) => new THREE.Color(k.bg));
  const bgU = track(bgKeys.map((k, i) => ({ t: k.t, v: i, ease: k.ease })));
  const tmpCol = new THREE.Color();
  const mbWindows = (CONFIG.quality && resolve(CONFIG.quality.motionBlur, B)) || [];
  const shutter = (CONFIG.quality && CONFIG.quality.shutter) || 0.5;
  const samplesAt = (t) => {
    if (!mbOn) return 1;
    let n = 1;
    for (const w of mbWindows) if (t >= w.start && t <= w.end) n = Math.max(n, w.samples);
    return n;
  };

  const post = new PostStack(renderer, scene, camera, W, H, ss, PHONE2.grade, { gpuDownscale: ssMode !== 'dom' });
  const v3 = new THREE.Vector3();

  // camera follow (optional): CONFIG.cameraFollow(B) -> [{ start, end, module, stream, back, up, side,
  // lookAhead, blend }] — the camera rides a moving head (module.headAt(stream, t)) in that window,
  // blended in/out of the keyed path over `blend` s. Used where the camera must track a pulse/stream.
  const follows = (CONFIG.cameraFollow && resolve(CONFIG.cameraFollow, B)) || [];
  const fA = new THREE.Vector3(), fB = new THREE.Vector3(), fT = new THREE.Vector3(), fS = new THREE.Vector3(), fU = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function followAt(t, p, l) {
    let focus = null;
    for (const f of follows) {
      const bl = f.blend || 0.4;
      const w = Math.min(clamp01((t - f.start + bl) / bl), clamp01((f.end + bl - t) / bl));
      if (w <= 0) continue;
      const m = ctx.modules[f.module];
      if (!m) continue;
      const tt = Math.max(f.start, Math.min(f.end, t));
      fA.copy(m.headAt(f.stream || 0, tt)); fB.copy(m.headAt(f.stream || 0, tt + 0.08));
      fT.subVectors(fB, fA); if (fT.lengthSq() < 1e-8) fT.set(0, 0, -1); fT.normalize();
      fS.crossVectors(fT, UP); if (fS.lengthSq() < 1e-8) fS.set(1, 0, 0); fS.normalize();
      fU.crossVectors(fS, fT).normalize();
      const fp = fA.clone().addScaledVector(fT, -(f.back || 4)).addScaledVector(fU, f.up || 0).addScaledVector(fS, f.side || 0);
      const fl = fA.clone().addScaledVector(fT, f.lookAhead || 2);
      const e = w * w * (3 - 2 * w);
      for (let i = 0; i < 3; i++) { p[i] += (fp.getComponent(i) - p[i]) * e; l[i] += (fl.getComponent(i) - l[i]) * e; }
      focus = fA.clone();
    }
    return focus;
  }

  function applyWorld(t) {
    const p = camPos(t), l = camLook(t);
    const followFocus = followAt(t, p, l);
    const sh = camShake(t);
    if (sh) {   // slow handheld drift, deterministic
      p[0] += sh * noise1(t * 0.7, 1); p[1] += sh * noise1(t * 0.6, 2); p[2] += sh * 0.5 * noise1(t * 0.5, 3);
      l[0] += sh * 0.5 * noise1(t * 0.55, 4); l[1] += sh * 0.5 * noise1(t * 0.5, 5);
    }
    camera.position.fromArray(p);
    camera.up.set(Math.sin(camRoll(t)), Math.cos(camRoll(t)), 0);
    camera.lookAt(v3.fromArray(l));
    camera.fov = camFov(t);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // look
    const bi = bgU(t), i0 = Math.floor(bi), i1 = Math.min(bgCols.length - 1, i0 + 1);
    tmpCol.copy(bgCols[i0]).lerp(bgCols[i1], bi - i0);
    scene.background.copy(tmpCol);
    scene.fog.color.copy(tmpCol);
    scene.fog.density = L.fog(t);
    for (const m of modules) {
      // o.show: [[a, b], ...] time windows (cheap culling + no stray geometry between scenes)
      const inWin = !m.o || !m.o.show || m.o.show.some(([a, b]) => t >= a && t <= b);
      m.group.visible = inWin && (!m.cull || camera.position.distanceTo(m.center) < m.cull);
      if (!inWin) continue;
      m.update(t, ctx);
    }
    const f = followFocus ? followFocus.toArray() : camFocus(t);
    return {
      bloom: L.bloom(t), bloomRadius: L.bloomRadius(t),
      focus: camera.position.distanceTo(v3.fromArray(f)), aperture: camAp(t), maxblur: L.maxblur(t),
    };
  }

  // projectAt(t, [x,y,z]) -> [px, py, inFront]: a world point through the camera AT TIME t, on a
  // scratch camera (same path / follow / shake / roll / fov as applyWorld, which stays untouched)
  const projCam = camera.clone(), pv = new THREE.Vector3(), pl = new THREE.Vector3();
  function projectAt(t, pt) {
    t = Math.max(0, Math.min(duration, t));
    const p = camPos(t), l = camLook(t);
    followAt(t, p, l);
    const sh = camShake(t);
    if (sh) {
      p[0] += sh * noise1(t * 0.7, 1); p[1] += sh * noise1(t * 0.6, 2); p[2] += sh * 0.5 * noise1(t * 0.5, 3);
      l[0] += sh * 0.5 * noise1(t * 0.55, 4); l[1] += sh * 0.5 * noise1(t * 0.5, 5);
    }
    projCam.position.fromArray(p);
    projCam.up.set(Math.sin(camRoll(t)), Math.cos(camRoll(t)), 0);
    projCam.lookAt(pl.fromArray(l));
    projCam.fov = camFov(t); projCam.aspect = W / H;
    projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
    pv.fromArray(pt).project(projCam);
    return [(pv.x + 1) / 2 * W, (1 - pv.y) / 2 * H, pv.z < 1];
  }

  // ---- DOM overlays ----
  const ui = document.getElementById('ui');
  const octx = { W, H, fps, mode, B, layers: {}, projectAt, sceneEl: renderer.domElement, footageBase, series: CONFIG.series === 'hidden' ? HIDDEN : PHONE2 };
  const captions = new CaptionsV2(ui, resolve(CONFIG.captions.cues, B));
  // ?hide=captions,seriesBadge,honestyLabel,runClock (thumbnails): those layers are not drawn
  const hide = new Set((qp('hide', '') || '').split(',').filter(Boolean));
  if (hide.has('captions')) captions.update = () => { for (const el of captions.els) el.style.opacity = '0'; };
  const overlays = (resolve(CONFIG.overlays, B) || []).filter((o) => !hide.has(o.type)).map((o) => {
    const C = OVERLAYS[o.type] || LONG_OVERLAYS[o.type] || HYBRID_OVERLAYS[o.type] || OTP_OVERLAYS[o.type] || FASTAG_OVERLAYS[o.type] || ATM_OVERLAYS[o.type] || TAP_OVERLAYS[o.type];
    if (!C) { console.warn('[rig2] unknown overlay', o.type); return null; }
    return new C(ui, o, octx);
  }).filter(Boolean);
  await Promise.all(overlays.map((o) => o.ready).filter(Boolean));
  // per-frame async work (footage plate decodes), awaited before a frame renders
  const preparers = [...overlays, ...modules].filter((x) => typeof x.prepare === 'function');
  const prepareAt = (t) => Promise.all(preparers.map((x) => x.prepare(Math.max(0, Math.min(duration, t)))));

  const clampT = (t) => Math.max(0, Math.min(duration, t));
  function frameAt(t, frameIndex) {
    const tc = clampT(t);
    captions.update(tc);
    for (const o of overlays) o.update(tc);
    const N = samplesAt(tc);
    let lookNow = null;
    for (let k = 0; k < N; k++) {
      const tk = N === 1 ? tc : clampT(tc + ((k + 0.5) / N - 0.5) * shutter / fps);
      const p = applyWorld(tk);
      post.renderSample(k, N, p);
    }
    lookNow = { exposure: L.exposure(tc), grain: L.grain(tc), vignette: L.vignette(tc) };
    post.finish(frameIndex, lookNow);
    return N;
  }

  const meta = { duration, fps, frames: Math.round(duration * fps), width: W, height: H, ss, ssMode, mb: mbOn, beats: B, mode };
  window.SR2_meta = meta;
  window.SR2_samplesAt = (i) => samplesAt(clampT(i / fps));
  window.SR2_seek = (t) => frameAt(t, Math.round(t * fps));
  window.SR2_renderFrame = async (i) => {
    if (preparers.length) await prepareAt(i / fps);
    const n = frameAt(i / fps, i);
    renderer.getContext().finish();
    // two rAFs: the compositor has presented this canvas + the DOM state
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return n;
  };
  window.SR2_captionLines = () => captions.lineCounts();

  frameAt(0, 0); frameAt(0, 0);
  window.SR2_ready = Promise.resolve(meta);
  document.body.classList.add('sr-ready');

  if (mode !== 'render') {
    const fit = () => {
      const s = Math.min(innerWidth / W, innerHeight / H);
      stage.style.transform = 'scale(' + s + ')';
    };
    fit(); addEventListener('resize', fit);
    const hold = qp('t', null);
    if (hold != null) prepareAt(+hold).then(() => frameAt(+hold, Math.round(+hold * fps)));
    else {
      let t0 = null;
      const loop = (now) => { if (t0 == null) t0 = now; frameAt(((now - t0) / 1000) % duration, 0); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }
  return { scene, camera, renderer, post, meta, modules: ctx.modules, frameAt };
}
