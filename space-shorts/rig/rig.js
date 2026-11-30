/*
 * Core rig. Engine only — no video-specific content lives here.
 *
 * Everything downstream of a frame is a pure function of ONE number:
 * the master-timeline time t (seconds). In render mode the capture
 * script calls window.SR_renderFrame(i) and we set t = i / fps, seek the
 * GSAP master timeline there, update every component from t, and draw one
 * frame. No Date.now(), no real elapsed time, no rAF accumulation — so
 * the render can't drift from the audio (requirement #5).
 *
 * Public surface (set on window):
 *   SR_meta        { duration, fps, frames, width, height, beats }
 *   SR_ready       Promise, resolves once first frame + fonts are ready
 *   SR_renderFrame(i)   render frame i deterministically  (render mode)
 *   SR_seek(t)     render an arbitrary time               (debug)
 */
(function (global) {
  const SR = global.SR;

  function qp(name, def) {
    const v = new URLSearchParams(location.search).get(name);
    return v == null ? def : v;
  }

  // Resolve a keyframe/cue list that may be an array or a function of the
  // beats table (so configs can say B.explain.start rather than a number).
  // The platform name (see createRig) is passed as a 2nd argument; every
  // existing config's functions take only B and ignore it.
  function resolve(x, B, P) {
    return typeof x === 'function' ? x(B, P) : x;
  }

  SR.createRig = function createRig(CONFIG, TIMING) {
    const mode = qp('mode', 'preview'); // 'preview' | 'render'
    // platform: OPTIONAL, opt-in (?platform=instagram, set by capture.mjs
    // --platform). '' for every default render -> nothing below changes.
    // With a name, CONFIG.platforms[name].{captions,labels,titleCard} are
    // merged over those layers' opts, and the name is passed to config
    // functions (overlays/cues/...) as their 2nd argument.
    const platform = qp('platform', '');
    global.SR_PLATFORM = platform;
    const PO = (platform && CONFIG.platforms && CONFIG.platforms[platform]) || {};
    const layerOpts = (layer, name) => Object.assign({}, (layer && layer.opts) || {}, PO[name] || {});
    const fps = TIMING.fps || CONFIG.render.fps || 30;
    // extendDurationTo: OPTIONAL, NON-BREAKING ADDITIVE CONFIG FIELD —
    // undefined for every existing config, so Math.max(TIMING.duration, 0)
    // leaves `duration` identical to before. Lets a config render PAST its
    // frozen main VO's own timing.json duration (e.g. to mix in a
    // separately-generated, separately-frozen spoken CTA after the last
    // VO word) without re-running tts.mjs against that frozen VO. Without
    // this, frameUpdate()'s own `tc` clamp below would hold every overlay/
    // camera/caption at the OLD duration's final state for the extra
    // frames capture.mjs renders (see capture.mjs's own matching change).
    const duration = Math.max(TIMING.duration, CONFIG.extendDurationTo || 0);
    const W = +qp('w', CONFIG.render.width);
    const H = +qp('h', CONFIG.render.height);
    const B = TIMING.beats;

    // ---- three basics ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CONFIG.scene.background != null ? CONFIG.scene.background : 0x000005);

    const camera = new THREE.PerspectiveCamera(CONFIG.scene.fov || 55, W / H, 0.1, 6000);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    // glscale: OPTIONAL (?glscale=0.5, set by capture.mjs --lowres). Absent
    // -> pixel ratio 1, exactly as before. With it, the WebGL buffer renders
    // at that fraction while the page layout stays W x H (CSS-stretched
    // canvas), so a low-res preview keeps the final caption/overlay layout.
    const glScale = +qp('glscale', 1);
    renderer.setPixelRatio(glScale);
    renderer.setSize(W, H, false);
    if (glScale !== 1) Object.assign(renderer.domElement.style, { width: W + 'px', height: H + 'px' });
    renderer.domElement.id = 'scene';
    const stage = document.getElementById('stage');
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    stage.appendChild(renderer.domElement);

    // ---- post: bloom ----
    const composer = new THREE.EffectComposer(renderer);
    composer.setSize(W, H);
    composer.addPass(new THREE.RenderPass(scene, camera));
    const bcfg = CONFIG.bloom || {};
    const bloom = new THREE.UnrealBloomPass(
      new THREE.Vector2(W, H),
      bcfg.strength != null ? bcfg.strength : 1.4,
      bcfg.radius != null ? bcfg.radius : 0.6,
      bcfg.threshold != null ? bcfg.threshold : 0.15
    );
    composer.addPass(bloom);

    // ---- lights ----
    const ambient = new THREE.AmbientLight(
      CONFIG.scene.ambientColor != null ? CONFIG.scene.ambientColor : 0x0a0a15,
      CONFIG.scene.ambientIntensity != null ? CONFIG.scene.ambientIntensity : 1
    );
    scene.add(ambient);
    (CONFIG.scene.lights || []).forEach((L) => {
      const pl = new THREE.PointLight(L.color, L.intensity, L.distance || 900);
      pl.position.fromArray(L.position);
      scene.add(pl);
    });

    // ---- content components (from config) ----
    // camera passed in so the starfield can track it (camera-relative) and
    // never let a camera path close distance to an individual star point.
    const starfield = new SR.Starfield(scene, CONFIG.scene.starfield, camera);

    const bodies = {};
    // kind:'blackHole' -> rig/black-hole.js, kind:'breakupSequence' ->
    // rig/breakup-sequence.js, kind:'atpSynthase' -> rig/atpSynthase.js,
    // kind:'brainScene' -> rig/brain-scene.js, kind:'roboticTickleScene'
    // -> rig/robotic-tickle-scene.js
    // (same public surface as CelestialBody: .group, .ready, .tw, update(t),
    // position getter — so the texture-ready gate, `body.<id>` tweens and
    // rig/orbit-ring.js all resolve against it unchanged). Everything else
    // -> CelestialBody. resolve() so a config can express bodies as a
    // function of the beats table (e.g. a body whose start/end are
    // B.<beat>.start/.end) — same pattern already used for
    // camera.keyframes/overlays/tweens/captions.cues.
    (resolve(CONFIG.bodies, B) || []).forEach((b) => {
      bodies[b.id] = b.kind === 'blackHole'
        ? new SR.BlackHole(scene, b)
        : b.kind === 'breakupSequence'
        ? new SR.BreakupSequence(scene, b)
        : b.kind === 'atpSynthase'
        ? new SR.AtpSynthase(scene, b)
        : b.kind === 'brainScene'
        ? new SR.BrainScene(scene, b)
        : b.kind === 'roboticTickleScene'
        ? new SR.RoboticTickleScene(scene, b)
        : b.kind === 'fingerWrinkle'
        ? new SR.FingerWrinkle(scene, b)
        : b.kind === 'chessScene'
        ? new SR.ChessScene(scene, b)
        : b.kind === 'eyeAnatomy'
        ? new SR.EyeAnatomyScene(scene, b)
        : b.kind === 'dnaHelix'
        ? new SR.DnaHelix(scene, b)
        : b.kind === 'middleEar'
        ? new SR.MiddleEar(scene, b)
        : b.kind === 'orbitShell'
        ? new SR.OrbitShell(scene, b)
        : new SR.CelestialBody(scene, b);
    });

    const bursts = (CONFIG.bursts || []).map((b) => new SR.ParticleBurst(scene, Object.assign({}, b, {
      startTime: typeof b.startTime === 'string' ? dotGet(B, b.startTime) : b.startTime,
    })));

    // optional 3D orbit-path ring (SR_CONFIG.orbitRing); opacity via a
    // `target: 'orbitRing'` tween proxy
    const orbitRing = CONFIG.orbitRing
      ? new SR.OrbitRing(scene, resolve(CONFIG.orbitRing, B), bodies)
      : null;

    // ---- master timeline (PAUSED — only ever seeked) ----
    const gsap = global.gsap;
    gsap.ticker.lagSmoothing(0);
    const master = gsap.timeline({ paused: true });

    const cameraRig = new SR.CameraRig(camera, master, resolve(CONFIG.camera.keyframes, B));

    // scene-level proxy the `target: 'scene'` tweens animate; applied each frame.
    // `blackout` (0..1) lerps scene.background toward pure black — a generic
    // "hold on black" closing-shot capability, not specific to any one video.
    const sceneProxy = { ambientIntensity: ambient.intensity, starfieldOpacity: 1, blackout: 0 };
    const sceneBaseBg = scene.background.clone();
    const BLACK = new THREE.Color(0x000000);

    // Generic config `tweens`: animate a proxy on the master (paused) timeline.
    //   target: 'bloom'      -> the UnrealBloomPass  (e.g. { strength })
    //   target: 'scene'      -> sceneProxy           ({ ambientIntensity, starfieldOpacity })
    //   target: 'body.<id>'  -> that CelestialBody's .tw proxy
    //                           ({ emissiveMul, lightMul, frost, dx, dy, dz })
    const tweenTarget = (name) => {
      if (name === 'bloom') return bloom;
      if (name === 'scene') return sceneProxy;
      if (name === 'orbitRing') return orbitRing ? orbitRing.tw : null;
      const m = /^body\.(.+)$/.exec(name || '');
      return m && bodies[m[1]] ? bodies[m[1]].tw : null;
    };
    (resolve(CONFIG.tweens, B) || []).forEach((tw) => {
      const target = tweenTarget(tw.target);
      if (target) master.to(target, Object.assign({}, tw.to, { duration: tw.duration, ease: tw.ease || 'none' }), tw.at);
      else console.warn('[rig] unknown tween target:', tw.target);
    });

    // pad the master timeline to full duration so seek(duration) is valid
    master.to({}, { duration: Math.max(0.001, duration), ease: 'none' }, 0);

    // ---- overlays (DOM) ----
    const ui = document.getElementById('ui');
    // captions.opts.inset: OPTIONAL, undefined for every existing config ->
    // mounted straight into #ui exactly as before. With a px value the
    // caption layer is mounted in a container inset that far from both
    // sides, which narrows rig/captions.js's own centred wrap box (86% of
    // its mount, protected file untouched) so long chunks wrap instead of
    // running under the Shorts right rail.
    const capOpts = layerOpts(CONFIG.captions, 'captions');
    let capMount = ui;
    if (capOpts.inset) {
      capMount = document.createElement('div');
      Object.assign(capMount.style, {
        position: 'absolute', top: '0', bottom: '0', left: capOpts.inset + 'px', right: capOpts.inset + 'px',
        zIndex: '10', pointerEvents: 'none',
      });
      ui.appendChild(capMount);
    }
    const captions = new SR.Captions(capMount, resolve(CONFIG.captions.cues, B, platform), capOpts);
    // optional SECOND caption layer, same proven SR.Captions class (solid
    // white, heavy outline, fast pop-in/fade), positioned elsewhere via its
    // own `opts.bottom` — e.g. short synced object-name labels stacked
    // above the main caption band. Does not touch the protected
    // rig/captions.js file, just instantiates its exported class twice.
    const labels = CONFIG.labels
      ? new SR.Captions(ui, resolve(CONFIG.labels.cues, B, platform), layerOpts(CONFIG.labels, 'labels'))
      : null;
    // optional THIRD caption layer, same idiom as `labels` above — for a
    // big upper-third title card that needs its own vertical position
    // independent of both the lower-third VO captions and the on-board
    // `labels` band (e.g. a hook title that must sit clear of the board
    // itself, not stacked with mid-frame square-name labels). Undefined
    // for every config without CONFIG.titleCard -> no behavior change.
    const titleCard = CONFIG.titleCard
      ? new SR.Captions(ui, resolve(CONFIG.titleCard.cues, B, platform), layerOpts(CONFIG.titleCard, 'titleCard'))
      : null;
    const overlays = (resolve(CONFIG.overlays, B, platform) || []).map((o) => {
      if (o.type === 'ringDiagram') return new SR.RingDiagram(ui, o);
      if (o.type === 'cannonballDiagram') return new SR.CannonballDiagram(ui, o);
      if (o.type === 'scaleComparisonDiagram') return new SR.ScaleComparisonDiagram(ui, o);
      if (o.type === 'photoPanel') return new SR.PhotoPanel(ui, o);
      if (o.type === 'nearestDiagram') return new SR.NearestDiagram(ui, o);
      if (o.type === 'gpsDisruptionDiagram') return new SR.GpsDisruptionDiagram(ui, o);
      if (o.type === 'atmosphereCompositionDiagram') return new SR.AtmosphereCompositionDiagram(ui, o);
      if (o.type === 'atpComparisonDiagram') return new SR.AtpComparisonDiagram(ui, o);
      if (o.type === 'pulseGlow') return new SR.PulseGlow(ui, o);
      if (o.type === 'heatTitleOverlay') return new SR.HeatTitleOverlay(ui, o);
      if (o.type === 'capsaicinThermometerDiagram') return new SR.CapsaicinThermometerDiagram(ui, o);
      if (o.type === 'fingerCutawayDiagram') return new SR.FingerCutawayDiagram(ui, o);
      if (o.type === 'chessDataDiagram') return new SR.ChessDataDiagram(ui, o);
      if (o.type === 'yawnCounter') return new SR.YawnCounter(ui, o);
      if (o.type === 'voicePathsDiagram') return new SR.VoicePathsDiagram(ui, o);
      if (o.type === 'nervePathDiagram') return new SR.NervePathDiagram(ui, o);
      if (o.type === 'slamWord') return new SR.SlamWord(ui, o);
      if (o.type === 'secondSun') return new SR.SecondSun(ui, o);
      if (o.type === 'binaryOrbit') return new SR.BinaryOrbit(ui, o);
      if (o.type === 'doubleShadow') return new SR.DoubleShadow(ui, o);
      if (o.type === 'seriesBadge') return new SR.SeriesBadge(ui, o);
      if (o.type === 'blindSpotTestCard') return new SR.BlindSpotTestCard(ui, o);
      if (o.type === 'moonCountDiagram') return new SR.MoonCountDiagram(ui, o);
      if (o.type === 'eyeCompareDiagram') return new SR.EyeCompareDiagram(ui, o);
      if (o.type === 'seriesCallout') return new SR.SeriesCallout(ui, o);
      if (o.type === 'seriesSignature') return new SR.SeriesSignature(ui, o);
      if (o.type === 'seriesHookTitle') return new SR.SeriesHookTitle(ui, o);
      if (o.type === 'goosebumpSurface') return new SR.GoosebumpSurface(ui, o);
      if (o.type === 'follicleSection') return new SR.FollicleSection(ui, o);
      if (o.type === 'follicleCompare') return new SR.FollicleCompare(ui, o);
      if (o.type === 'deepTimeLine') return new SR.DeepTimeLine(ui, o);
      if (o.type === 'animalGrid') return new SR.AnimalGrid(ui, o);
      if (o.type === 'scurvyVoyage') return new SR.ScurvyVoyage(ui, o);
      if (o.type === 'ossicleCompare') return new SR.OssicleCompare(ui, o);
      if (o.type === 'synapsidSkull') return new SR.SynapsidSkull(ui, o);
      if (o.type === 'nerveDetour') return new SR.NerveDetour(ui, o);
      if (o.type === 'fishToMammal') return new SR.FishToMammal(ui, o);
      if (o.type === 'giraffeDetour') return new SR.GiraffeDetour(ui, o);
      if (o.type === 'archEmbryos') return new SR.ArchEmbryos(ui, o);
      if (o.type === 'archMap') return new SR.ArchMap(ui, o);
      if (o.type === 'blueprintTree') return new SR.BlueprintTree(ui, o);
      if (o.type === 'honestyLabel') return new SR.HonestyLabel(ui, o);
      if (o.type === 'numberReadout') return new SR.NumberReadout(ui, o);
      if (o.type === 'clockDials') return new SR.ClockDials(ui, o);
      return null;
    }).filter(Boolean);

    // ---- the one update path ----
    // Normally fully synchronous. A video-backed photoPanel overlay in
    // render mode is the one exception: it needs to seek + await the exact
    // frame being presented before this frame can be composited/
    // screenshotted (see rig/photo-panel.js's VIDEO SOURCES comment), so
    // overlay.update() MAY return a Promise. When none do (the overwhelming
    // common case — images, diagrams, preview mode), this stays fully
    // synchronous, composer.render() runs immediately, and the return value
    // is `undefined` — `await`-ing that is a no-op, so callers (SR_renderFrame,
    // the two startup frameUpdate(0) calls) can uniformly `await` it either way.
    // loopFrame: OPTIONAL, undefined for every existing config. { at, to }
    // — any t >= at renders exactly as t = to, so a Short's last frame can
    // be pixel-identical to frame 0 by construction (every component is a
    // pure function of t) instead of re-staging frame 0's overlays/caption
    // pop-ins with separately-timed cues.
    const loopFrame = CONFIG.loopFrame || null;
    // shakes: OPTIONAL, default none. [{ at, offsets: [[dx,dy], ...] }] —
    // a frame-stepped camera shake: frame k after `at` (k = 1..offsets.length)
    // translates the WebGL canvas and #ui together by offsets[k-1] px, with
    // a slight scale-up so the frame edges never show. The impact frame
    // itself (k = 0) is untouched.
    const shakes = CONFIG.shakes || [];
    const shakeEls = [renderer.domElement, ui];
    function applyShake(tc) {
      let off = null;
      for (const s of shakes) {
        const k = Math.round((tc - s.at) * fps);
        if (k >= 1 && k <= s.offsets.length) off = s.offsets[k - 1];
      }
      const tf = off ? `translate(${off[0]}px, ${off[1]}px) scale(1.04)` : '';
      for (const e of shakeEls) e.style.transform = tf;
    }

    function frameUpdate(t) {
      const tl = loopFrame && t >= loopFrame.at - 1e-6 ? loopFrame.to : t;
      const tc = Math.max(0, Math.min(duration, tl));
      if (shakes.length) applyShake(tc);
      master.seek(tc, false);
      cameraRig.apply(tc);
      ambient.intensity = sceneProxy.ambientIntensity;
      starfield.setOpacityScale(sceneProxy.starfieldOpacity);
      scene.background.copy(sceneBaseBg).lerp(BLACK, Math.max(0, Math.min(1, sceneProxy.blackout)));
      starfield.update(tc);
      for (const id in bodies) bodies[id].update(tc);
      if (orbitRing) orbitRing.update(tc);
      for (const b of bursts) b.update(tc);
      captions.update(tc);
      if (labels) labels.update(tc);
      if (titleCard) titleCard.update(tc);
      const pending = [];
      for (const o of overlays) {
        const r = o.update(tc);
        if (r && typeof r.then === 'function') pending.push(r);
      }
      if (pending.length) {
        return Promise.all(pending).then(() => { composer.render(); });
      }
      composer.render();
    }

    // ---- expose ----
    const meta = { duration, fps, frames: Math.round(duration * fps), width: W, height: H, beats: B, mode, platform };
    global.SR_meta = meta;
    global.SR_seek = (t) => frameUpdate(t);
    // capture.mjs does `await page.evaluate((k) => window.SR_renderFrame(k), i)`
    // then screenshots — page.evaluate already awaits whatever's returned,
    // so returning a Promise here (only when a video overlay is mid-seek;
    // see frameUpdate above) is enough to make capture wait for the exact
    // frame, with zero capture.mjs changes needed.
    global.SR_renderFrame = (i) => Promise.resolve(frameUpdate(i / fps)).then(() => true);

    let resolveReady;
    global.SR_ready = new Promise((r) => (resolveReady = r));
    // Gate the first draw on: fonts ready AND every body's texture maps loaded
    // (Earth day/night/normal + cloud shell, Sun emissive map). The capture
    // pipeline is frame-locked and screenshots as soon as SR_ready resolves —
    // without this, early frames render with missing/black materials.
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const texReady = Object.keys(bodies).map((id) => bodies[id].ready).filter(Boolean);
    // overlays that load their own assets (e.g. rig/photo-panel.js) expose
    // .ready too — gate on it so the first captured frame isn't blank.
    const overlayReady = overlays.map((o) => o && o.ready).filter(Boolean);
    Promise.all([fontsReady].concat(texReady, overlayReady)).then(async () => {
      await frameUpdate(0);
      // second draw: some CanvasTextures / bloom mip chain settle on frame 2
      await frameUpdate(0);
      document.body.classList.add('sr-ready');
      resolveReady(meta);
    });

    // ---- preview mode: real-time loop, looping for eyeballing ----
    if (mode !== 'render') {
      let t0 = null;
      const loop = (now) => {
        if (t0 == null) t0 = now;
        const t = ((now - t0) / 1000) % duration;
        frameUpdate(t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      // scrub with arrow keys / click-drag for review
      let scrub = null;
      addEventListener('keydown', (e) => {
        if (e.key === ' ') { t0 = performance.now(); }
      });
    }

    return { scene, camera, renderer, composer, master, frameUpdate, meta, bodies, bursts, starfield, orbitRing };
  };

  function dotGet(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
  }
})(window);
