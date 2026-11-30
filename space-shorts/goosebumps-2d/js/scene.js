/*
 * scene.js — boots the goosebumps-2d rig and builds the ONE master GSAP
 * timeline. Same render-mode contract as every other rig in this project
 * (SR_meta, SR_ready, SR_renderFrame(i), SR_seek(t)):
 *
 * frameUpdate(t) seeks the paused master timeline (covers every GSAP
 * tween) and re-runs the non-tween deterministic effects (grain) keyed
 * off the same t/frame — never requestAnimationFrame, never Math.random().
 *
 * ONE CONTINUOUS WORLD: everything vector lives in one giant SVG (#world,
 * built once at boot) laid out as three widely-spaced "panels" — skin
 * surface / follicle cross-section / cat silhouette — sharing a single
 * continuous vertical skin-tone gradient background so panning between
 * them never exposes a seam or empty frame. A virtual camera (GSAP x/y/
 * scale on #world, see GBFX.cameraAt) pans+zooms between panel centers.
 * The DATA beat is the one deliberate hard cut (an opaque overlay card),
 * matching the brief's "the only cuts allowed are into/out of the data
 * card" (footage cuts are moot here — see CREDITS.md for why this video
 * fell back to full-vector for the hook/close too).
 */
(function () {
  const FPS = 30;
  const W = 1080, H = 1920;

  // ---- world geometry ------------------------------------------------------
  // Deliberately huge relative to the panel content (see the authoring
  // notes in the project report): at the widest zoom-out (WHY, scale
  // ~0.55) the visible viewport is ~1964x3491 world px — WORLD_W/H leave
  // >1000px of pure-gradient margin beyond every panel's content on every
  // side at every scale this video uses (0.5 - 2.0), so #world's own
  // bounding rect covers the 1080x1920 frame by construction at every
  // camera position this timeline ever reaches (see assertFullBleed).
  const WORLD_W = 9000, WORLD_H = 5000;
  const CY = 2500;
  const P1X = 1500;  // panel 1 — skin surface (hook, close)
  const P2X = 4500;  // panel 2 — follicle cross-section (mechanism, twist)
  const P3X = 7500;  // panel 3 — cat silhouette (why)

  const CAM = {
    hookStart: 1.0, hookEnd: 1.08,
    mech: 1.9,
    why: 0.55,
    twist: 1.9,
    closeEnd: 1.1,
  };

  // safe-zone bounds shared by every key-element assert below: content
  // must clear the bottom 20% (y >= 0.80*H) and right 15% (x >= 0.85*W).
  const SAFE_BOTTOM = H * 0.80;
  const SAFE_RIGHT = W * 0.85;

  function qp(name, def) {
    const v = new URLSearchParams(location.search).get(name);
    return v == null ? def : v;
  }

  async function boot() {
    const mode = qp('mode', 'preview');
    document.body.classList.add(mode === 'render' ? 'render' : 'preview');

    const res = await fetch('audio/vo.timing.json', { cache: 'no-store' });
    const timing = await res.json();
    const B = timing.beats;
    const duration = timing.duration;

    const stage = document.getElementById('stage');
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    const worldWrap = document.getElementById('world-wrap');
    const world = document.getElementById('world');
    world.setAttribute('width', WORLD_W);
    world.setAttribute('height', WORLD_H);
    world.setAttribute('viewBox', `0 0 ${WORLD_W} ${WORLD_H}`);
    Object.assign(world.style, { position: 'absolute', left: 0, top: 0, transformOrigin: '0px 0px' });
    const ui = document.getElementById('ui');
    const overlays = document.getElementById('overlays');

    gsap.ticker.lagSmoothing(0);
    const master = gsap.timeline({ paused: true });

    const deterministicUpdates = [];
    function track(u) { deterministicUpdates.push(u); return u; }

    const imgReady = []; // no <img> in this video, kept for parity/future-proofing

    // ---- key-element safe-zone guard ---------------------------------------
    // every stamp/label/card element that must clear the bottom-20%/
    // right-15% zones AND never intersect a visible caption rect registers
    // { el, start, end } here (screen-space elements only — the world SVG
    // itself is exempt, checked instead by assertFullBleed below).
    const keyRegions = [];
    function registerKey(el, start, end) { keyRegions.push({ el, start, end }); return el; }

    // ---- "something moves" coverage guard ----------------------------------
    // every tween/animation added below calls registerMotion(start,end) —
    // checked ONCE at build time (not per frame, matching this project's
    // existing "assert from registered data" pattern, e.g. deep-blue-2d's
    // assertTerminalLinesFit) that no gap in that coverage exceeds 0.8s
    // across the whole timeline.
    const motionRanges = [];
    function registerMotion(start, end) { motionRanges.push([start, Math.max(start + 0.001, end)]); }

    // ---- text-fit guard ------------------------------------------------------
    const textFitChecks = []; // { el, maxWidth }
    function registerTextFit(el, maxWidth) { textFitChecks.push({ el, maxWidth }); return el; }

    // =========================================================================
    // WORLD BUILD (static geometry — animated purely via the master timeline
    // below, never rebuilt per frame)
    // =========================================================================
    const defs = GBWorld.svgEl('defs', {}, world);
    const skinGrad = GBWorld.svgEl('linearGradient', { id: 'skinGrad', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    GBWorld.svgEl('stop', { offset: '0%', 'stop-color': '#f2c9a5' }, skinGrad);
    GBWorld.svgEl('stop', { offset: '55%', 'stop-color': '#d99a73' }, skinGrad);
    GBWorld.svgEl('stop', { offset: '100%', 'stop-color': '#9c5a3c' }, skinGrad);
    const bumpGrad = GBWorld.svgEl('radialGradient', { id: 'bumpGrad', cx: '40%', cy: '35%' }, defs);
    GBWorld.svgEl('stop', { offset: '0%', 'stop-color': '#f2c9a5' }, bumpGrad);
    GBWorld.svgEl('stop', { offset: '100%', 'stop-color': '#c98a5e' }, bumpGrad);
    const warmGrad = GBWorld.svgEl('radialGradient', { id: 'warmGrad', cx: '50%', cy: '50%' }, defs);
    GBWorld.svgEl('stop', { offset: '0%', 'stop-color': 'rgba(255,176,102,0.55)' }, warmGrad);
    GBWorld.svgEl('stop', { offset: '100%', 'stop-color': 'rgba(255,176,102,0)' }, warmGrad);

    // one continuous background spanning the ENTIRE world — the "no seam"
    // trick: every panel shares this same vertical skin-tone gradient, so
    // a pan between panels never exposes an empty/mismatched background.
    GBWorld.svgEl('rect', { x: 0, y: 0, width: WORLD_W, height: WORLD_H, fill: 'url(#skinGrad)' }, world);

    // ---- panel 1: skin surface (hook / close) ------------------------------
    const p1 = GBWorld.svgEl('g', {}, world);
    GBWorld.mountSpeckles(p1, 101, { count: 110, w: 1080, h: 1920 });
    // translate so the field's own local (0..1080,0..1920) box is centered
    // on the panel's world center (P1X, CY).
    const p1Field = GBWorld.svgEl('g', { transform: `translate(${P1X - 540},${CY - 960})` }, p1);
    GBWorld.mountSpeckles(p1Field, 102, { count: 130 });
    const hairs1 = GBWorld.makeHairField(11, { count: 150, minLen: 15, maxLen: 32 });
    const hookHairs = GBWorld.mountHairField(p1Field, hairs1);

    // ---- panel 2: follicle cross-section (mechanism / twist) --------------
    const p2 = GBWorld.svgEl('g', { transform: `translate(${P2X},${CY})` }, world);
    // epidermis/dermis boundary line (diegetic, stays in world-space —
    // the EPIDERMIS/DERMIS text labels themselves are screen-space, see UI
    // build below, since the camera holds steady while they're on screen).
    GBWorld.svgEl('line', { x1: -540, y1: -380, x2: 540, y2: -380, stroke: 'rgba(7,8,10,0.35)', 'stroke-width': 2 }, p2);
    // background hair field around the follicle, sparse, same technique as
    // panel 1, smaller so it doesn't compete with the anatomy at hero zoom.
    const p2FieldWrap = GBWorld.svgEl('g', { transform: `translate(${-540},${-960})` }, p2);
    const hairs2 = GBWorld.makeHairField(21, { count: 70, minLen: 10, maxLen: 20, marginX: 60, marginY: 500 });
    GBWorld.mountHairField(p2FieldWrap, hairs2, { stroke: 'rgba(138,143,152,0.5)' });

    // hair shaft — local coords, base at (0,0) growing UP to (0,-shaftLen);
    // mounted via translate/rotate so GSAP can rotate it about its base
    // (transformOrigin '0px 0px') to simulate "standing up".
    const shaftLen = 430;
    const hairShaftG = GBWorld.svgEl('g', {}, p2);
    const hairShaft = GBWorld.svgEl('path', {
      d: `M0,0 Q18,${-shaftLen * 0.5} -6,${-shaftLen}`,
      stroke: '#5a4636', 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round',
    }, hairShaftG);
    // follicle bulb (fixed — the shaft's rotation pivots around this point)
    GBWorld.svgEl('ellipse', { cx: 0, cy: 0, rx: 34, ry: 46, fill: '#6b3f2a' }, p2);

    // arrector pili muscle — local coords: a vertical bar from (0,0) (the
    // follicle end, its rotation/scale anchor) to (0,-muscleLen) (the
    // epidermis end), wrapped in a translate+rotate group so it sits
    // diagonally; "pulling" = scaleY down / scaleX up on THIS group,
    // anchored at the follicle end, same local-origin technique as hairs.
    const muscleLen = 330;
    const muscleAngle = -34; // degrees off vertical, follicle -> epidermis
    const muscleG = GBWorld.svgEl('g', { transform: `rotate(${muscleAngle})` }, p2);
    const muscleBar = GBWorld.svgEl('rect', {
      x: -16, y: -muscleLen, width: 32, height: muscleLen, rx: 16,
      fill: 'var(--muscle)', opacity: 0.88,
    }, muscleG);

    // bump — the skin-surface dimple directly above the follicle, at the
    // epidermis line; starts invisible (r=0), scales in when the muscle
    // pulls, visually doming the surface.
    const bump = GBWorld.svgEl('ellipse', { cx: 0, cy: -380, rx: 0, ry: 0, fill: 'url(#bumpGrad)' }, p2);

    // nerve fiber — static path entering from lower-left, a fixed 3-point
    // polyline the pulse dot travels along (waypoints reused below for the
    // GSAP pulse tween — MECHANISM's single pulse and TWIST's pulse that
    // continues on to the stem cells).
    const nerveWaypoints = [{ x: -260, y: 420 }, { x: -140, y: 120 }, { x: -70, y: -40 }, { x: -20, y: -160 }];
    const nervePath = GBWorld.svgEl('path', {
      d: `M${nerveWaypoints.map((p) => `${p.x},${p.y}`).join(' L')}`,
      stroke: 'var(--nerve)', 'stroke-width': 4, fill: 'none', opacity: 0.55,
      'stroke-linecap': 'round', 'stroke-dasharray': '2 10',
    }, p2);
    const nervePulse = GBWorld.svgEl('circle', { cx: nerveWaypoints[0].x, cy: nerveWaypoints[0].y, r: 0, fill: 'var(--nerve)' }, p2);
    const nerveGlow = GBWorld.svgEl('circle', { cx: nerveWaypoints[0].x, cy: nerveWaypoints[0].y, r: 0, fill: 'var(--nerve)', opacity: 0.35 }, p2);

    // stem cells (TWIST only) — small cluster at the follicle's side base.
    const stemPositions = [{ x: 55, y: 25 }, { x: 78, y: -10 }, { x: 60, y: -45 }, { x: 30, y: -55 }];
    // r:0 until TWIST lights them up (see registerMotion's stem-cell
    // tween below) — MECHANISM must never show these (CP-A caught this:
    // they rendered as solid brown dots next to the follicle from frame 0).
    const stemCells = stemPositions.map((p) => GBWorld.svgEl('circle', {
      cx: p.x, cy: p.y, r: 0, fill: 'var(--skin-deep)', opacity: 0.9,
    }, p2));

    // new hair — a second, shorter shaft next to the original, hidden
    // (scaleY 0, set explicitly below at t=0 — a `master.set` scheduled
    // only at TWIST's growAt does not apply before the timeline reaches
    // it, so without this the shaft rendered at full height from frame 0,
    // same class of bug as the stem cells above) until TWIST's "grow new
    // hair" moment.
    const newHairG = GBWorld.svgEl('g', { transform: 'translate(46,-4)' }, p2);
    const newHair = GBWorld.svgEl('path', {
      d: 'M0,0 Q8,-90 -4,-180', stroke: 'var(--stem)', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round', opacity: 0.9,
    }, newHairG);

    // ---- panel 3: cat silhouette (why) -------------------------------------
    const p3 = GBWorld.svgEl('g', {}, world);
    const catScale = 1.65;
    const cat = GBWorld.buildCatSilhouette(p3, { cx: P3X, cy: CY + 60, scale: catScale, fill: '#6b3f2a' });
    // warm-air shimmer — a few soft overlapping blobs between the fur and
    // the body, deterministic "shimmer" via yoyo scale/opacity tweens (no
    // per-frame noise needed — a looping tween is fully seek-deterministic).
    const warmBlobs = [-120, 40, 200].map((dx) => GBWorld.svgEl('ellipse', {
      cx: P3X + dx, cy: CY - 40, rx: 150, ry: 220, fill: 'url(#warmGrad)',
    }, p3));
    // fur field puffing up around the cat's back — reuse makeHairField,
    // mounted along a horizontal strip tracing the body's upper silhouette.
    const catFurWrap = GBWorld.svgEl('g', { transform: `translate(${P3X - 460},${CY - 430})` }, p3);
    const catHairsDesc = GBWorld.makeHairField(31, { count: 90, w: 920, h: 420, minLen: 20, maxLen: 46, restMin: 60, restMax: 84, standMin: 6, standMax: 20 });
    const catHairs = GBWorld.mountHairField(catFurWrap, catHairsDesc, { stroke: '#7a4a32' });

    // ---- camera -------------------------------------------------------------
    master.set(world, { transformOrigin: '0px 0px' }, 0);
    master.set(newHairG, { scaleY: 0, transformOrigin: '0px 0px' }, 0);
    function setCam(cx, cy, scale, at) {
      master.set(world, GBFX.cameraAt(cx, cy, scale), at);
    }
    function tweenCam(cx, cy, scale, at, dur, ease) {
      master.to(world, Object.assign(GBFX.cameraAt(cx, cy, scale), { duration: dur, ease: ease || 'power2.inOut' }), at);
    }

    // =========================================================================
    // UI (screen-space stamps/labels/tags — fixed frame position regardless
    // of camera; the camera holds steady whenever a label is on screen, per
    // the beat plan below, so this is simpler and just as legible as
    // world-anchored text would be).
    // =========================================================================
    function uiText(text, cls, style, parent) {
      const el = document.createElement('div');
      el.className = cls;
      el.textContent = text;
      Object.assign(el.style, style);
      (parent || ui).appendChild(el);
      return el;
    }

    // ---- HOOK: "GHOST FUR." stamp -------------------------------------------
    const ghostStamp = uiText('GHOST FUR.', 'stamp anton', {
      left: '50%', top: '16%', transform: 'translate(-50%,-50%)', width: '90%',
      fontSize: '128px', lineHeight: '0.98',
    });
    registerTextFit(ghostStamp, W * 0.90);
    // NOT registered in keyRegions: this is a centered, near-full-width
    // hero title (like a caption or chapter card), not an off-to-one-side
    // callout — the bottom-20%/right-15% rule targets the anatomical
    // labels below, which sit at a fixed corner and could plausibly drift
    // into a reserved zone. Geometrically safe regardless (top:16% is far
    // above both the caption band and the bottom-20% line).

    // ---- MECHANISM labels -----------------------------------------------------
    const epidermisLbl = uiText('EPIDERMIS', 'label-pill mono', {
      left: '6%', top: '30%', color: 'var(--paper)', fontSize: '26px',
    });
    const dermisLbl = uiText('DERMIS', 'label-pill mono', {
      left: '6%', top: '58%', color: 'var(--paper)', fontSize: '26px',
    });
    // left column, same margin as EPIDERMIS/DERMIS — keeps every callout
    // clear of the diagonal muscle band (CP-A caught ARRECTOR PILI/MUSCLE
    // sitting directly on top of it when left-positioned under it instead).
    const arrectorLbl = uiText('ARRECTOR PILI', 'label-pill mono', {
      left: '8%', top: '40%', color: 'var(--muscle)', fontSize: '24px', whiteSpace: 'nowrap',
    });
    const nerveLbl = uiText('NERVE', 'label-pill mono', {
      left: '8%', top: '68%', color: 'var(--nerve)', fontSize: '30px',
    });
    const muscleLbl = uiText('MUSCLE', 'label-pill mono', {
      left: '8%', top: '48%', color: 'var(--muscle)', fontSize: '30px',
    });
    const bumpLbl = uiText('BUMP', 'label-pill mono', {
      left: '50%', top: '20%', transform: 'translateX(-50%)', color: 'var(--paper)', fontSize: '30px', textAlign: 'center',
    });
    [epidermisLbl, dermisLbl, arrectorLbl, nerveLbl, muscleLbl].forEach((el) => registerTextFit(el, W * 0.5));
    registerTextFit(bumpLbl, W * 0.4);
    [epidermisLbl, dermisLbl, arrectorLbl].forEach((el) => registerKey(el, B.mechanism.start, B.why.start));
    registerKey(nerveLbl, B.mechanism.start, B.why.start);
    registerKey(muscleLbl, B.mechanism.start, B.why.start);
    registerKey(bumpLbl, B.mechanism.start, B.why.start);

    // ---- WHY label ---------------------------------------------------------
    const warmAirLbl = uiText('TRAPPED WARM AIR', 'label-pill mono', {
      left: '50%', top: '30%', transform: 'translateX(-50%)', color: 'var(--paper)',
      fontSize: '26px', textAlign: 'center', width: '60%',
    });
    registerTextFit(warmAirLbl, W * 0.62);
    registerKey(warmAirLbl, B.why.start, B.data.start);

    // ---- TWIST: persistent "IN MICE" tag + source line ---------------------
    const inMiceTag = uiText('IN MICE', 'label-pill mono', {
      left: '6%', top: '6%', color: 'var(--paper)', background: 'var(--ink)',
      fontSize: '26px', letterSpacing: '2px', padding: '10px 18px', borderRadius: '22px',
      border: '1px solid rgba(255,255,255,0.15)',
    });
    registerTextFit(inMiceTag, W * 0.5);
    registerKey(inMiceTag, B.twist.start, B.close.start);

    const twistSource = uiText('Shwartz et al., Cell 2020', 'label-pill mono', {
      left: '6%', top: '90%', color: 'var(--muted)', fontSize: '20px',
    });
    registerTextFit(twistSource, W * 0.7);
    // note: source line sits in the bottom 20% deliberately (matches the
    // chess data-card's own source-line placement) — it is NOT registered
    // as a safe-zone "key element" for that reason, only checked against
    // the caption-intersection half of the guard, never the bottom-20%
    // bound. See assertKeySafe below for how the two checks are split.
    const captionAvoidOnly = []; // { el, start, end }
    captionAvoidOnly.push({ el: twistSource, start: B.twist.start, end: B.close.start });

    // ---- DATA card (hard cut overlay) --------------------------------------
    const dataCard = document.createElement('div');
    dataCard.className = 'card';
    overlays.appendChild(dataCard);
    // solid opaque base FIRST — `.card` itself has no background (the
    // whole point of the opacity-only hide/show idiom is that a beat's own
    // content is opaque), and without one the world's cross-section behind
    // it bled straight through at full strength (CP-A caught this: the
    // follicle diagram was clearly visible under the card's title/bars).
    // The blurred texture below sits ON TOP of this at 30%, per the brief,
    // rather than substituting for a solid backing.
    const dataBase = document.createElement('div');
    Object.assign(dataBase.style, { position: 'absolute', inset: '0', background: 'var(--skin-mid)' });
    dataCard.appendChild(dataBase);
    // "Background: blurred skin texture at 30%" (brief) — a real
    // speckle+hair SVG panel, blurred via CSS filter, slowly panning for
    // the whole DATA beat (also closes what would otherwise be a >0.8s
    // motion gap once the bars finish growing and before the magnifier
    // pops — see assertContinuousMotion).
    const dataBgWrap = document.createElement('div');
    Object.assign(dataBgWrap.style, { position: 'absolute', inset: '0', overflow: 'hidden', opacity: '0.3', filter: 'blur(5px)' });
    dataCard.appendChild(dataBgWrap);
    const dataBg = GBWorld.svgEl('svg', { viewBox: '0 0 1400 1920', width: '1400', height: '1920' });
    Object.assign(dataBg.style, { position: 'absolute', left: 0, top: 0 });
    dataBgWrap.appendChild(dataBg);
    GBWorld.svgEl('rect', { x: 0, y: 0, width: 1400, height: 1920, fill: 'url(#skinGrad)' }, dataBg);
    GBWorld.mountSpeckles(dataBg, 51, { count: 160, w: 1400, h: 1920 });
    const dataBgHairs = GBWorld.mountHairField(dataBg, GBWorld.makeHairField(52, { count: 100, w: 1400, h: 1920, minLen: 16, maxLen: 30 }));
    dataBgHairs.forEach((h) => { h.g.setAttribute('transform', `translate(${h.h.x},${h.h.y}) rotate(${h.h.restAngle})`); });
    const dataInkGrad = document.createElement('div');
    Object.assign(dataInkGrad.style, {
      position: 'absolute', left: 0, right: 0, bottom: 0, height: '46%', pointerEvents: 'none',
      background: 'linear-gradient(to bottom, rgba(7,8,10,0) 0%, rgba(7,8,10,0.92) 100%)',
    });
    dataCard.appendChild(dataInkGrad);
    const dataTitle = uiText('HAIR FOLLICLES PER CM² (RELATIVE)', 'mono', {
      position: 'absolute', left: '6%', top: '10%', width: '88%', textAlign: 'center',
      color: 'var(--paper)', fontSize: '30px', lineHeight: '1.3', letterSpacing: '1px',
    }, dataCard);
    registerTextFit(dataTitle, W * 0.9);

    const BAR_BOTTOM = H * 0.62, BAR_MAX_H = 420, BAR_W = 140;
    function makeBar(xPct, color, label) {
      const wrap = document.createElement('div');
      // explicit height — `bottom`-positioned children need a containing
      // block with a real height to resolve against; left as `auto` (its
      // only children are themselves position:absolute, so they don't
      // contribute to it) it collapses to 0px, which silently pushed the
      // whole bar off the top of the frame (CP-A caught the bars just not
      // rendering at all).
      Object.assign(wrap.style, { position: 'absolute', left: xPct + '%', top: 0, height: H + 'px', transform: 'translateX(-50%)' });
      dataCard.appendChild(wrap);
      const bar = document.createElement('div');
      Object.assign(bar.style, {
        position: 'absolute', left: '50%', bottom: (H - BAR_BOTTOM) + 'px', width: BAR_W + 'px', height: '0px',
        transform: 'translateX(-50%)', background: color, borderRadius: '10px 10px 0 0',
      });
      wrap.appendChild(bar);
      const lbl = uiText(label, 'mono', {
        position: 'absolute', left: '50%', bottom: (H - BAR_BOTTOM + BAR_MAX_H + 24) + 'px',
        transform: 'translateX(-50%)', color: 'var(--paper)', fontSize: '26px', letterSpacing: '1px', whiteSpace: 'nowrap',
      }, wrap);
      // --paper + bold + a real text-shadow — CP-A caught the original
      // --muted-on-skin-gradient combo as nearly illegible (both mid-value
      // warm tones, almost no contrast).
      const same = uiText('≈ SAME', 'mono', {
        position: 'absolute', left: '50%', bottom: (H - BAR_BOTTOM - 50) + 'px',
        transform: 'translateX(-50%)', color: 'var(--paper)', fontSize: '22px', fontWeight: '700',
        letterSpacing: '1px', textShadow: '0 2px 6px rgba(0,0,0,0.55)', opacity: '0',
      }, wrap);
      registerTextFit(lbl, 240);
      registerTextFit(same, 240);
      return { bar, lbl, same, wrap };
    }
    const chimpBar = makeBar(36, '#4fa8c9', 'CHIMP');
    const youBar = makeBar(64, '#e0a34f', 'YOU');

    const magnifier = document.createElement('div');
    Object.assign(magnifier.style, {
      position: 'absolute', left: '64%', bottom: (H - BAR_BOTTOM + 60) + 'px', width: '190px', height: '190px',
      transform: 'translate(-50%,0) scale(0)', borderRadius: '50%', border: '6px solid var(--paper)',
      background: 'radial-gradient(circle, #e9c8a8 0%, #c98a5e 100%)', boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
      overflow: 'hidden',
    });
    dataCard.appendChild(magnifier);
    // a few fine vellus-hair strokes inside the magnifier
    const magSvg = GBWorld.svgEl('svg', { viewBox: '0 0 190 190', width: '190', height: '190' });
    magnifier.appendChild(magSvg);
    const magHairs = GBWorld.makeHairField(41, { count: 14, w: 150, h: 150, marginX: 20, marginY: 20, minLen: 18, maxLen: 30, restMin: 10, restMax: 30 });
    magHairs.forEach((h) => {
      GBWorld.svgEl('path', {
        d: `M${h.x},${h.y + 20} Q${h.x + h.bend},${h.y + 20 - h.len * 0.5} ${h.x},${h.y + 20 - h.len}`,
        stroke: '#6b3f2a', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round',
      }, magSvg);
    });
    const magAnnotation = uiText('yours are just tiny', 'mono', {
      position: 'absolute', left: '64%', bottom: (H - BAR_BOTTOM + 300) + 'px',
      transform: 'translateX(-50%)', color: 'var(--paper)', fontSize: '20px', fontWeight: '700',
      textShadow: '0 2px 6px rgba(0,0,0,0.55)', opacity: '0', whiteSpace: 'nowrap',
    }, dataCard);
    registerTextFit(magAnnotation, 320);

    const dataSource = uiText('Kamberov et al., J. Hum. Evol. 2018', 'mono', {
      position: 'absolute', left: '6%', bottom: '4%', color: 'var(--muted)', fontSize: '20px',
    }, dataCard);
    registerTextFit(dataSource, W * 0.7);

    // =========================================================================
    // BEAT TIMELINE
    // =========================================================================

    // ---- HOOK ---------------------------------------------------------------
    setCam(P1X, CY, CAM.hookStart, B.hook.start);
    tweenCam(P1X, CY, CAM.hookEnd, B.hook.start, B.hook.end - B.hook.start, 'none');
    // continue the push-in, barely, through the silent gap before mechanism
    // starts — the gap can be up to ~0.8s (padded to hit the 36-40s VO
    // target), and a tween that stops dead at hook.end left nothing
    // registered across it, tripping the >0.8s continuous-motion assert.
    tweenCam(P1X, CY, CAM.hookEnd * 1.01, B.hook.end, Math.max(0.01, B.mechanism.start - B.hook.end), 'none');
    registerMotion(B.hook.start, B.mechanism.start);
    // ripple-in the resting hairs over the first half-second so frame 0
    // isn't a static field (motion from the very first frame).
    hookHairs.forEach((h, i) => {
      master.set(h.g, { x: h.h.x, y: h.h.y, rotation: h.h.restAngle * 0.3, transformOrigin: '0px 0px' }, B.hook.start);
      master.to(h.g, { rotation: h.h.restAngle, duration: 0.6, ease: 'power2.out' }, B.hook.start + (i % 12) * 0.02);
    });
    registerMotion(B.hook.start, B.hook.start + 0.9);
    const hookFurAt = B.hook.start + (B.hook.end - B.hook.start) * 0.78;
    GBFX.addStamp(master, ghostStamp, hookFurAt, { rotation: -3 });
    registerMotion(hookFurAt, hookFurAt + 0.32);
    master.set(ghostStamp, { opacity: 0 }, B.mechanism.start);

    // ---- TRANSITION + MECHANISM ---------------------------------------------
    const mechTransitionDur = 1.7;
    tweenCam(P2X, CY, CAM.mech, B.mechanism.start, mechTransitionDur, 'power2.inOut');
    registerMotion(B.mechanism.start, B.mechanism.start + mechTransitionDur);
    // tiny continued creep for the rest of MECHANISM (and on through the
    // silent gap before WHY starts, so that gap — up to ~0.8s with the VO
    // padding — doesn't trip the continuous-motion assert) so the camera
    // is never perfectly static while the anatomy animates.
    master.to(world, { scale: CAM.mech * 1.03, duration: B.why.start - (B.mechanism.start + mechTransitionDur), ease: 'none' }, B.mechanism.start + mechTransitionDur);
    registerMotion(B.mechanism.start + mechTransitionDur, B.why.start);

    // hair shaft resting tilt (matches panel-1 vellus hairs' resting angle)
    master.set(hairShaftG, { rotation: 62, transformOrigin: '0px 0px' }, B.mechanism.start);
    master.set(muscleG, { scale: 1, transformOrigin: '0px 0px' }, B.mechanism.start);

    // labels: EPIDERMIS/DERMIS/ARRECTOR PILI type on early, once the dive
    // settles (right after the transition tween above finishes).
    const labelsAt = B.mechanism.start + mechTransitionDur + 0.15;
    GBFX.typeOn(master, epidermisLbl, 'EPIDERMIS', labelsAt, { charDur: 0.03 });
    GBFX.typeOn(master, dermisLbl, 'DERMIS', labelsAt + 0.15, { charDur: 0.03 });
    GBFX.typeOn(master, arrectorLbl, 'ARRECTOR PILI', labelsAt + 0.3, { charDur: 0.03 });
    registerMotion(labelsAt, labelsAt + 0.75);

    // "fires a nerve" — pulse travels the nerve waypoints
    const m2 = B.mechanism_2;
    const nerveAt = m2.start + (m2.end - m2.start) * 0.40;
    master.set(nervePulse, { attr: { r: 0 } }, nerveAt - 0.05);
    master.set(nerveGlow, { attr: { r: 0 } }, nerveAt - 0.05);
    GBFX.typeOn(master, nerveLbl, 'NERVE', nerveAt - 0.05, { charDur: 0.025 });
    nerveWaypoints.forEach((p, i) => {
      const segDur = 0.16;
      master.to(nervePulse, { attr: { cx: p.x, cy: p.y, r: 9 }, duration: segDur, ease: 'none' }, nerveAt + i * segDur);
      master.to(nerveGlow, { attr: { cx: p.x, cy: p.y, r: 22 }, duration: segDur, ease: 'none' }, nerveAt + i * segDur);
    });
    const nerveTravelEnd = nerveAt + nerveWaypoints.length * 0.16;
    master.to([nervePulse, nerveGlow], { attr: { r: 0 }, duration: 0.2 }, nerveTravelEnd);
    registerMotion(nerveAt, nerveTravelEnd + 0.2);

    // "the muscle pulls" — shorten + thicken, hair tilts upright, bump forms
    const pullAt = m2.start + (m2.end - m2.start) * 0.62;
    const pullDur = 0.5;
    GBFX.typeOn(master, muscleLbl, 'MUSCLE', pullAt, { charDur: 0.025 });
    master.to(muscleG, { scaleY: 0.72, scaleX: 1.4, duration: pullDur, ease: 'power2.out' }, pullAt);
    master.to(hairShaftG, { rotation: 12, duration: pullDur, ease: 'power2.out' }, pullAt);
    master.to(bump, { attr: { rx: 46, ry: 34 }, duration: pullDur, ease: 'back.out(1.6)' }, pullAt + 0.08);
    registerMotion(pullAt, pullAt + pullDur + 0.3);
    const bumpLabelAt = pullAt + pullDur + 0.05;
    GBFX.typeOn(master, bumpLbl, 'BUMP', bumpLabelAt, { charDur: 0.03 });
    registerMotion(bumpLabelAt, bumpLabelAt + 0.4);

    master.set([epidermisLbl, dermisLbl, arrectorLbl, nerveLbl, muscleLbl, bumpLbl], { opacity: 0 }, B.why.start);

    // ---- WHY ------------------------------------------------------------------
    // "camera pulls out fast and continuously" (brief) — power2.out is
    // fast from the very first frame, not eased in (CP-A caught
    // power3.inOut sitting almost motionless for the beat's first ~40%,
    // which read as static rather than "fast").
    tweenCam(P3X, CY + 60, CAM.why, B.why.start, B.why.end - B.why.start, 'power2.out');
    registerMotion(B.why.start, B.why.end);
    // fur puffs up on the cat (same rest->stand technique as panel 1)
    catHairs.forEach((h, i) => {
      master.set(h.g, { x: h.h.x, y: h.h.y, rotation: h.h.restAngle, transformOrigin: '0px 0px' }, B.why.start);
      master.to(h.g, { rotation: h.h.standAngle, duration: 0.5, ease: 'power2.out' }, B.why.start + 0.15 + (i % 20) * 0.02);
      master.to(h.bump, { attr: { r: 5 }, duration: 0.3 }, B.why.start + 0.15 + (i % 20) * 0.02);
    });
    registerMotion(B.why.start, B.why.start + 1.0);
    // warm-air shimmer — deterministic seek-safe "shimmer": staggered yoyo
    // scale/opacity, tied to timeline time (not rAF/noise), so it's the
    // same at any seeked frame.
    master.set(warmBlobs, { transformOrigin: '50% 50%', opacity: 0 }, B.why.start);
    master.to(warmBlobs, { opacity: 0.8, duration: 0.4, stagger: 0.1 }, B.why.start + 0.3);
    warmBlobs.forEach((b, i) => {
      master.to(b, {
        scale: 1.18, duration: 0.9, ease: 'sine.inOut', repeat: 3, yoyo: true,
      }, B.why.start + 0.5 + i * 0.15);
    });
    registerMotion(B.why.start + 0.3, B.data.start);
    const warmLabelAt = B.why.start + (B.why.end - B.why.start) * 0.45;
    GBFX.typeOn(master, warmAirLbl, 'TRAPPED WARM AIR', warmLabelAt, { charDur: 0.025 });
    registerMotion(warmLabelAt, warmLabelAt + 0.5);
    master.set(warmAirLbl, { opacity: 0 }, B.data.start);

    // ---- DATA (hard cut) -------------------------------------------------------
    master.set(dataCard, { opacity: 0 }, B.data.start);
    master.to(dataCard, { opacity: 1, duration: 0.18 }, B.data.start);
    registerMotion(B.data.start, B.data.start + 0.18);
    // reposition the camera for TWIST at the same instant the card starts
    // covering the frame — an invisible cut, per the brief's "cut back
    // into the cross-section" (the actual camera swap happens here,
    // hidden behind the card's own fade-in).
    master.set(world, GBFX.cameraAt(P2X, CY, CAM.twist), B.data.start);

    // slow continuous drift on the blurred background, spanning the whole
    // card window (through to the TWIST cut) — keeps this beat satisfying
    // "something moves at all times" even during stretches with no
    // foreground animation (bars settled, magnifier not up yet).
    master.set(dataBg, { x: 0 }, B.data.start);
    master.to(dataBg, { x: -240, duration: B.twist.start - B.data.start, ease: 'none' }, B.data.start);
    registerMotion(B.data.start, B.twist.start);

    master.set([chimpBar.bar, youBar.bar], { height: '0px' }, B.data.start);
    const barGrowAt = B.data.start + 0.3, barGrowDur = 1.1;
    master.to(chimpBar.bar, { height: BAR_MAX_H * 0.94 + 'px', duration: barGrowDur, ease: 'power2.out' }, barGrowAt);
    master.to(youBar.bar, { height: BAR_MAX_H + 'px', duration: barGrowDur, ease: 'power2.out' }, barGrowAt);
    registerMotion(barGrowAt, barGrowAt + barGrowDur);
    master.to([chimpBar.same, youBar.same], { opacity: 1, duration: 0.3 }, barGrowAt + barGrowDur + 0.1);
    registerMotion(barGrowAt + barGrowDur, barGrowAt + barGrowDur + 0.4);

    const d2 = B.data_2;
    const magAt = d2.start + (d2.end - d2.start) * 0.35;
    master.set(magnifier, { scale: 0 }, magAt - 0.05);
    master.to(magnifier, { scale: 1, duration: 0.35, ease: 'back.out(2)' }, magAt);
    master.to(magAnnotation, { opacity: 1, duration: 0.25 }, magAt + 0.2);
    registerMotion(magAt, magAt + 0.6);

    master.to(dataCard, { opacity: 0, duration: 0.18 }, B.twist.start);
    registerMotion(B.twist.start - 0.18, B.twist.start);

    // ---- TWIST ------------------------------------------------------------------
    registerKey(magnifier, magAt, B.twist.start); // stays visible until the cut

    master.set(inMiceTag, { opacity: 1 }, B.twist.start);
    master.set(twistSource, { opacity: 1 }, B.twist.start);
    master.set(twistSource, { opacity: 0 }, B.close.start);
    // small continued creep so the "held" cross-section framing still
    // satisfies "something moves at all times" throughout TWIST — extended
    // through the silent gap before CLOSE starts (up to ~0.8s padded gap),
    // same fix as the hook->mechanism and mechanism->why gaps above.
    master.to(world, { scale: CAM.twist * 1.025, duration: B.close.start - B.twist.start, ease: 'none' }, B.twist.start);
    registerMotion(B.twist.start, B.close.start);

    const t1 = B.twist_1, t2 = B.twist_2;
    const twistNerveAt = t1.start + (t1.end - t1.start) * 0.55;
    master.set([nervePulse, nerveGlow], { attr: { r: 0, cx: nerveWaypoints[0].x, cy: nerveWaypoints[0].y } }, twistNerveAt - 0.05);
    nerveWaypoints.forEach((p, i) => {
      const segDur = 0.16;
      master.to(nervePulse, { attr: { cx: p.x, cy: p.y, r: 9 }, duration: segDur, ease: 'none' }, twistNerveAt + i * segDur);
      master.to(nerveGlow, { attr: { cx: p.x, cy: p.y, r: 22 }, duration: segDur, ease: 'none' }, twistNerveAt + i * segDur);
    });
    const twistNerveArriveAt = twistNerveAt + nerveWaypoints.length * 0.16;
    master.to([nervePulse, nerveGlow], { attr: { r: 0 }, duration: 0.15 }, twistNerveArriveAt);
    registerMotion(twistNerveAt, twistNerveArriveAt + 0.15);

    // branch into the stem cells, lighting up one by one
    const stemStartAt = twistNerveArriveAt + 0.1;
    stemCells.forEach((c, i) => {
      const at = stemStartAt + i * 0.22;
      master.to(c, { attr: { r: 16 }, fill: 'var(--stem)', opacity: 1, duration: 0.22, ease: 'back.out(2)' }, at);
    });
    registerMotion(stemStartAt, stemStartAt + stemCells.length * 0.22 + 0.3);

    // new hair grows
    const growAt = stemStartAt + stemCells.length * 0.22 + 0.2;
    master.set(newHairG, { scaleY: 0, transformOrigin: '0px 0px' }, growAt);
    master.to(newHairG, { scaleY: 1, duration: (t2.end - growAt) > 0.6 ? 0.9 : 0.5, ease: 'power2.out' }, growAt);
    registerMotion(growAt, t2.end);

    master.set(inMiceTag, { opacity: 0 }, B.close.start);

    // ---- CLOSE --------------------------------------------------------------------
    const closePanDur = 2.2;
    tweenCam(P1X, CY, CAM.closeEnd, B.close.start, closePanDur, 'power2.inOut');
    registerMotion(B.close.start, B.close.start + closePanDur);

    // final goosebump ripple across panel 1 — staggered by x-distance from
    // a ripple origin near the panel center, standing the hairs up + domes.
    const rippleAt = B.close.start + closePanDur - 0.3;
    const rippleOriginX = 540;
    hookHairs.forEach((h) => {
      const dist = Math.abs(h.h.x - rippleOriginX);
      const delay = (dist / 540) * 0.5;
      master.to(h.g, { rotation: h.h.standAngle, duration: 0.35, ease: 'power2.out' }, rippleAt + delay);
      master.to(h.bump, { attr: { r: 4.5 }, duration: 0.3 }, rippleAt + delay);
    });
    registerMotion(rippleAt, rippleAt + 0.5 + 0.35);
    // small continued creep through the hold so the very end of the video
    // still satisfies "something always moves".
    master.to(world, { scale: CAM.closeEnd * 1.02, duration: duration - (B.close.start + closePanDur), ease: 'none' }, B.close.start + closePanDur);
    registerMotion(B.close.start + closePanDur, duration);

    // pad timeline to full VO duration
    master.to({}, { duration: Math.max(0.001, duration), ease: 'none' }, 0);

    // ---- captions (reused rig/captions.js, unchanged) -----------------------
    const captionCues = timing.lines
      .map((l) => ({ start: B[l.key].start, end: B[l.key].end, text: CAPTION_TEXT[l.key] || '' }))
      .filter((c) => c.text);
    const captions = new SR.Captions(ui, captionCues, { size: 40, bottom: '24%' });

    // ---- grain ----------------------------------------------------------------
    const grainCanvas = document.getElementById('grain-canvas');
    grainCanvas.width = W; grainCanvas.height = H;
    const grain = GBFX.makeGrain(grainCanvas, { opacity: 0.05, cell: 2 });

    // =========================================================================
    // ASSERTS
    // =========================================================================
    function rectsIntersect(a, b) {
      return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    }

    function assertFullBleed() {
      const r = worldWrap.getBoundingClientRect();
      if (r.left > 0.5 || r.top > 0.5 || r.right < W - 0.5 || r.bottom < H - 0.5) {
        throw new Error(`[full-bleed] #world-wrap rect ${JSON.stringify(r)} does not cover the ${W}x${H} frame`);
      }
    }

    function visibleCaptionRects() {
      return captions.els
        .map((el) => ({ el, op: parseFloat(el.style.opacity || '0') }))
        .filter((c) => c.op > 0.15)
        .map((c) => c.el.getBoundingClientRect());
    }

    function assertKeySafe(tc) {
      const capRects = visibleCaptionRects();
      const active = keyRegions.filter((r) => tc >= r.start && tc <= r.end);
      for (const region of active) {
        const op = parseFloat(region.el.style.opacity || getComputedStyle(region.el).opacity || '0');
        if (op <= 0.05) continue; // not actually visible this frame
        const r = region.el.getBoundingClientRect();
        if (r.bottom > SAFE_BOTTOM + 0.5) {
          throw new Error(`[safe-zone] "${region.el.textContent}" rect ${JSON.stringify(r)} intrudes into the bottom-20% zone at t=${tc.toFixed(3)}s`);
        }
        if (r.right > SAFE_RIGHT + 0.5) {
          throw new Error(`[safe-zone] "${region.el.textContent}" rect ${JSON.stringify(r)} intrudes into the right-15% zone at t=${tc.toFixed(3)}s`);
        }
        for (const cr of capRects) {
          if (rectsIntersect(r, cr)) {
            throw new Error(`[safe-zone] "${region.el.textContent}" rect ${JSON.stringify(r)} intersects a visible caption rect at t=${tc.toFixed(3)}s`);
          }
        }
      }
      const capOnlyActive = captionAvoidOnly.filter((r) => tc >= r.start && tc <= r.end);
      for (const region of capOnlyActive) {
        const op = parseFloat(region.el.style.opacity || getComputedStyle(region.el).opacity || '0');
        if (op <= 0.05) continue;
        const r = region.el.getBoundingClientRect();
        for (const cr of capRects) {
          if (rectsIntersect(r, cr)) {
            throw new Error(`[safe-zone] "${region.el.textContent}" rect ${JSON.stringify(r)} intersects a visible caption rect at t=${tc.toFixed(3)}s`);
          }
        }
      }
    }

    function assertTextFits() {
      for (const { el, maxWidth } of textFitChecks) {
        if (el.scrollWidth > maxWidth + 1) {
          throw new Error(`[text-fit] "${el.textContent}" scrollWidth=${el.scrollWidth}px exceeds its ${maxWidth}px budget`);
        }
      }
    }

    function assertContinuousMotion() {
      const sorted = motionRanges.slice().sort((a, b) => a[0] - b[0]);
      let cursor = 0;
      for (const [s, e] of sorted) {
        if (s - cursor > 0.8) {
          throw new Error(`[motion] no registered animation covers t=${cursor.toFixed(2)}s..${s.toFixed(2)}s (gap ${(s - cursor).toFixed(2)}s > 0.8s)`);
        }
        cursor = Math.max(cursor, e);
      }
      if (duration - cursor > 0.8) {
        throw new Error(`[motion] no registered animation covers the tail t=${cursor.toFixed(2)}s..${duration.toFixed(2)}s`);
      }
    }

    function frameUpdate(t) {
      // frame-0 time floor — see deep-blue-2d/js/scene.js's comment: GSAP's
      // .set(target, props, 0) does not reliably apply when the timeline is
      // seeked to EXACTLY position 0, so every render nudges off zero.
      const tc = Math.max(0.0001, Math.min(duration, t));
      const frame = Math.round(tc * FPS);
      master.seek(tc, false);
      captions.update(tc);
      grain.update(frame);
      assertFullBleed();
      assertKeySafe(tc);
    }

    window.__scene = { captions, captionCues, timing, keyRegions };

    const meta = { duration, fps: FPS, frames: Math.round(duration * FPS), width: W, height: H, beats: B, mode };
    window.SR_meta = meta;
    window.SR_seek = (t) => frameUpdate(t);
    window.SR_renderFrame = (i) => { frameUpdate(i / FPS); return true; };

    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    window.SR_ready = Promise.all([fontsReady].concat(imgReady)).then(() => {
      assertTextFits();
      assertContinuousMotion();
      frameUpdate(0);
      document.body.classList.add('sr-ready');
      return meta;
    });

    if (mode !== 'render') {
      let t0 = null;
      const loop = (now) => {
        if (t0 == null) t0 = now;
        const t = ((now - t0) / 1000) % duration;
        frameUpdate(t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      const fit = () => {
        const s = Math.min(innerWidth / W, innerHeight / H);
        stage.style.transform = 'scale(' + s + ')';
      };
      fit();
      addEventListener('resize', fit);
    }
  }

  // caption text — short paraphrase of the frozen VO per line (rig/
  // captions.js convention: kept SHORT, 2-5 words, not the full VO line).
  const CAPTION_TEXT = {
    hook: "Goosebumps = trying to fluff up fur you don't have.",
    mechanism_1: 'Almost every hair has its own tiny muscle.',
    mechanism_2: 'Cold or fear fires a nerve — the muscle pulls, hair stands up.',
    why: 'On a furry animal, that traps warm air.',
    data_1: 'You have about as many hair follicles as a chimp.',
    data_2: 'Yours just grow tiny hairs.',
    twist_1: 'In 2020, Harvard scientists found that in mice…',
    twist_2: 'that same nerve also wakes hair stem cells.',
    close_1: 'So your goosebumps may not be useless after all.',
    close_2: 'Follow for more.',
  };

  boot();
})();
