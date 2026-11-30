/*
 * PHOTO PANEL — a fully opaque overlay that TAKES OVER the frame to show a
 * real still photograph with labels. First still-image overlay in the rig.
 *
 * Same overlay contract as rig/scale-comparison-diagram.js: keyed in
 * SR_CONFIG.overlays[] by `type: 'photoPanel'`, a pure function of t
 * (visible only within [start, end] with a fade envelope), NOT blended
 * with the 3D scene behind it. The photo is a real <img> loaded from
 * `src` (served from the project root by scripts/lib/server.mjs); the
 * overlay exposes `.ready` (resolves when the image has decoded) so rig.js
 * gates the first captured frame on it, as it does for body textures.
 *
 * The photo itself is static (it's a photograph). Two things keep a ~20 s
 * hold from being a dead freeze:
 *   - per-label REVEALS: title/subtitle come in with the panel; each
 *     `region` label + its connector, and the `footer`, fade in at their
 *     own `at` time, so the panel "builds" with the narration.
 *   - an optional very-slow Ken Burns push (kenBurns, default 0.05).
 *
 * LANDSCAPE / FULL-BLEED: auto-detected from the active config's own
 * `render.width > render.height` — no per-overlay opt. In that mode the
 * box IS the full 1920x1080 frame (no rounded card/border/shadow, no
 * reserved bottom band for captions — rig/captions.js's own `opts.scrim`
 * covers that instead) and title/subtitle float over the media as an
 * absolute, drop-shadowed overlay instead of pushing it down from normal
 * flow. Portrait configs are completely unaffected.
 *
 * VIDEO SOURCES: `src` may also point at a video file (.mp4/.webm/.mov/.m4v,
 * sniffed by extension — no separate flag needed). Same box/FILL/cover
 * sizing and chrome (title/subtitle/footer/credit/fade envelope) as a
 * photo; Ken Burns is skipped for video (motion is already in the clip).
 * Two playback modes, branched on `window.SR_meta.mode` (not available at
 * construction time, so this is checked inside update(), same pattern
 * scale-comparison-diagram.js uses):
 *   - preview (real-time scrub/loop): the video just plays natively
 *     (muted, loop=true), same as a person eyeballing footage.
 *   - render (Playwright's frame-by-frame SR_renderFrame capture): natural
 *     playback is NOT frame-accurate — the capture loop calls
 *     SR_renderFrame(i) then screenshots, with no fixed relationship to
 *     wall-clock video playback speed. Instead the video is paused and
 *     `currentTime` is seeked to `t - start` on every update(), and
 *     update() returns a Promise that resolves once the new frame has
 *     actually been PRESENTED (via `requestVideoFrameCallback` where
 *     available, else the `seeked` event) — rig.js's frameUpdate collects
 *     these and awaits them before compositing, and capture.mjs's
 *     `page.evaluate(...SR_renderFrame...)` already awaits whatever it
 *     returns, so no capture.mjs changes were needed for this.
 *
 * opts:
 *   start, end        seconds the panel is up
 *   fade              in/out seconds (default 0.06 -> reads as a hard CUT)
 *   cropZoom          VIDEO ONLY, default 0. Zooms the cover-crop in
 *                      beyond the minimal amount (e.g. a source already
 *                      matching the target aspect exactly has nothing to
 *                      crop at "cover" — this forces real cropping room).
 *   cropY             VIDEO ONLY, default 0.5 (center, the original
 *                      behavior). 0..1 bias for WHERE the (possibly
 *                      cropZoom'd) crop window sits vertically in the
 *                      source — 0 = anchor to the top (crops the bottom
 *                      away), 1 = anchor to the bottom.
 *   fullBleed         default false (portrait) / true (landscape, auto) —
 *                      forces the chrome-less edge-to-edge treatment
 *                      (no card/border/shadow, title/subtitle as an
 *                      absolute top overlay with a dark gradient scrim
 *                      behind them) even in a portrait frame, for a beat
 *                      that wants full-bleed footage with no card/black bars
 *   src               image path, e.g. 'assets/eht-m87-eso1907a-ring.jpg',
 *                      or a video path, e.g. 'assets/broll/clip.mp4'
 *   title, subtitle   top block (appear with the panel)
 *   titleTransform    CSS text-transform for the title (default 'uppercase';
 *                      'none' for case-sensitive names like 'Kepler-16b')
 *   titleFadeOutAt    optional absolute second — fades OUT just the
 *                      title/subtitle block early (over REVEAL=0.3s),
 *                      independent of the panel itself (which stays fully
 *                      visible) — for a hook-style beat where a big title
 *                      fades away while footage keeps playing underneath.
 *   footer, footerAt  line under the photo; fades in at footerAt (opt)
 *   credit            small bottom-right — attribution burned into frame
 *   kenBurns          IMAGE ONLY. max extra scale across [start,end] (default 0.05)
 *   videoPushIn       VIDEO ONLY, default 0 (no push-in — every existing
 *                      video-source config unaffected). Same effect as
 *                      kenBurns (linear scale 1 -> 1+videoPushIn across
 *                      [start,end]) for a config that wants footage to
 *                      visibly breathe even though it already has its own
 *                      motion — e.g. a 0.04 = 4% push-in.
 *   punchAt, punchDuration  VIDEO ONLY, optional. Reshapes videoPushIn's
 *                      envelope from a slow linear ramp into a "quick
 *                      punch-in" timed to a specific moment (e.g. a word)
 *                      — holds near 1.0 until punchAt (an absolute
 *                      timeline second), smoothsteps up to the full
 *                      videoPushIn amount over punchDuration (default
 *                      0.35s), then holds.
 *   dim               0..1 flat black scrim over the media (default none) —
 *                      for a backdrop sitting BEHIND another opaque overlay
 *                      (e.g. a chart) that needs guaranteed-legible text
 *   bottomShade       0..1 soft dark gradient over the lower media (default
 *                      none), under the caption layer; bottomShadeFrom = where
 *                      it starts (fraction of height, default 0.55)
 *   vignette          0..1 darkened-edges radial gradient (default none) —
 *                      grades footage toward a dark palette at the edges
 *                      without flattening the whole frame like `dim` does,
 *                      so a cut into a dark 3D scene reads as continuous
 *   loop              video only, default true — wrap back to 0 once the
 *                      panel's [start,end] window outlasts the clip;
 *                      `loop:false` freezes on the last frame instead
 *   regions: [ { label, lx, ly, anchor, tx, ty, at } ]
 *       lx/ly  label position, PERCENT of the photo box (0..100)
 *       anchor 'start' | 'middle' | 'end'  (label horizontal anchor)
 *       tx/ty  optional target point (percent) — draws a thin connector
 *              line from the label to a dot at (tx,ty)
 *       at     optional seconds; label + connector fade in then (else with
 *              the panel)
 */
(function (global) {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const REVEAL = 0.3; // per-element fade-in seconds

  class PhotoPanel {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.06, kenBurns: 0.05 }, opts);
      const o = this.opts;
      this._timed = []; // { el, at } — fade IN at `at`
      this._timedOut = []; // { el, at } — fade OUT starting at `at` (titleFadeOutAt)

      // LANDSCAPE / FULL-BLEED MODE: auto-detected from the active config's
      // own render aspect (not a per-overlay opt) — any config wider than
      // it is tall gets this treatment everywhere, so a future landscape
      // video gets it for free. The portrait box/card treatment below
      // (rounded corners, drop shadow, reserved bottom padding for
      // captions) assumes a boxed panel floating over a visible background;
      // in landscape there IS no background beyond this panel — the photo/
      // video itself IS the full 1920x1080 frame — so it fills 100%/100%
      // with no chrome, and title/subtitle (previously in normal DOM flow,
      // pushing the photo down) become an absolutely-positioned overlay so
      // they don't steal height from the now-edge-to-edge media.
      const cfgRender = (global.SR_CONFIG && global.SR_CONFIG.render) || {};
      // fullBleed: NON-BREAKING ADDITIVE OPT (default false — every
      // existing portrait config unaffected). Forces the SAME chrome-less,
      // edge-to-edge treatment landscape mode already gets, even in a
      // portrait frame — for a beat that wants full-bleed footage with no
      // card/black bars (e.g. a hook). All the code below still keys off
      // one `landscape` flag; it's just no longer purely aspect-derived.
      const landscape = !!o.fullBleed || (cfgRender.width || 0) > (cfgRender.height || 0);
      this.landscape = landscape;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%',
        // ROOT CAUSE of the vertical-centering bug: this element was never
        // box-sizing:border-box, so its (padding-including) height:100%
        // rendered as 1920px of CONTENT plus paddingTop+paddingBottom ON
        // TOP of that — ~280px taller than the actual 1080x1920 frame with
        // this fix's paddingBottom. Invisible under the old flex-start
        // layout (it just overflowed silently below the visible frame);
        // exposed once centering made the flex math depend on root's true
        // height. border-box makes height:100% mean the frame's real
        // 1920px, padding included, so every percentage/flex calculation
        // inside it is finally computed against the real frame.
        boxSizing: 'border-box',
        background: '#04060e',
        opacity: '0', zIndex: '9', pointerEvents: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        // title/subtitle stay flush at the top (natural flow, below); the
        // photo box (+ footer) live in a separate flex:1 region (`mid`,
        // below) that CENTERS them in whatever space is left above the
        // reserved bottom band — not anchored to the top of that space.
        // bottomPad reserves room for the burned captions (which the rig
        // draws over this panel, z-index 10) so centering can't push the
        // photo down into caption territory. Default matches captions.js's
        // own default anchor (opts.bottom ~10-13%) plus headroom for a
        // wrapped 2-3 line caption at this project's usual caption size.
        // landscape: no reserved bottom band — the caption layer supplies
        // its own gradient scrim (rig/captions.js opts.scrim) over the
        // full-bleed footage instead of this panel leaving empty space for
        // it; no top padding either, since title/subtitle move to an
        // absolute overlay below rather than living in normal flow.
        justifyContent: 'flex-start',
        // TODO (see BACKLOG.md "topPad/bottomPad percent resolves against
        // width, not height" for the full writeup): PRE-EXISTING BUG
        // FOUND, NOT FIXED HERE.
        // CSS resolves a percentage padding-top/padding-bottom against the
        // containing block's WIDTH, never its height — even for top/
        // bottom padding, that's just how the spec defines it. In a
        // portrait frame `topPad`/`bottomPad` as a bare `%` therefore
        // compute against 1080 (width), not 1920 (height): '26%' resolves
        // to ~281px, not the ~499px the comment above clearly intends. A
        // pixel-based fix was tried and DISCARDED: every existing footage-
        // panel config was rendered under this same bug, so "fixing" it
        // shifts every one of them a few dozen px and fails their own
        // regression check (confirmed against earths-first-mass-
        // extinction.js's shipped output) — higher-risk than the bug
        // itself, which only visibly breaks a footer+long-caption
        // combination (rare; the-real-reason-challenger-exploded.js hit
        // it). Left as-is; if this needs fixing, every photoPanel config
        // using footer/topPad/bottomPad needs re-verifying against its
        // OWN shipped output first, not fixed as a quick side-patch.
        paddingTop: landscape ? '0' : (o.topPad || '4%'),
        paddingBottom: landscape ? '0' : (o.bottomPad || '26%'),
        overflow: 'hidden',
      });
      mountEl.appendChild(this.root);

      // photo box (+ footer) mount here instead of directly on root, so
      // flexbox can center THIS group within the leftover vertical space
      // below the title/subtitle — see the `mid` assembly below, after
      // title/subtitle are appended to root.
      const mid = document.createElement('div');
      Object.assign(mid.style, {
        flex: '1 1 auto', minHeight: '0', width: '100%',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center',
      });

      const mk = (tag, style, text) => {
        const n = document.createElement(tag);
        if (style) Object.assign(n.style, style);
        if (text != null) n.textContent = text;
        return n;
      };
      const HEAD = '"Arial Black", Arial, "Segoe UI", sans-serif';
      const SANS = 'Arial, "Segoe UI", sans-serif';

      // landscape: title/subtitle float OVER the full-bleed media (absolute,
      // top-anchored) instead of living in normal flow above it — flow
      // would shrink the media's height by their own; a heavy text-shadow
      // (same technique rig/captions.js uses) keeps them legible over any
      // footage instead of relying on the portrait box's solid dark root
      // background. Same text/sizing as portrait — only the positioning
      // mechanism changes.
      const titleWrap = landscape && (o.title || o.subtitle)
        ? mk('div', {
            position: 'absolute', left: '0', right: '0', top: '0', height: '34%',
            textAlign: 'center', zIndex: '1', padding: '5% 5% 0', pointerEvents: 'none',
            boxSizing: 'border-box',
            // dark gradient scrim behind the title (on top of the
            // text-shadow below) — upper-third legibility over ANY
            // footage, requested for the fullBleed hook-title use case.
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0) 100%)',
          })
        : this.root;
      // titleGroup: NON-BREAKING ADDITIVE — title+subtitle live in their
      // own group (was: appended directly to titleWrap) purely so
      // `titleFadeOutAt` (below) can fade ONLY this group early, while the
      // panel itself (and any footage under it) stays fully visible —
      // for a hook-style "big text fades out, footage keeps playing" beat.
      // With no titleFadeOutAt, this group has no independent opacity
      // control and behaves exactly as before (inherits the panel's own
      // fade envelope via this.root.style.opacity).
      const titleGroup = (o.title || o.subtitle) ? mk('div', {}) : null;
      if (o.title) {
        titleGroup.appendChild(mk('div', {
          fontFamily: HEAD, fontWeight: '900', fontSize: '54px', color: '#fff',
          // titleTransform: NON-BREAKING ADDITIVE OPT (default 'uppercase') —
          // 'none' keeps case-sensitive names (e.g. a planet 'Kepler-16b')
          letterSpacing: '2px', textTransform: o.titleTransform || 'uppercase', textAlign: 'center',
          lineHeight: '1.04', padding: landscape ? '0' : '0 5%',
          marginBottom: o.subtitle ? '8px' : (landscape ? '0' : '20px'),
          textShadow: landscape ? '0 0 10px rgba(0,0,0,0.9), 0 4px 18px rgba(0,0,0,0.85)' : 'none',
        }, o.title));
      }
      if (o.subtitle) {
        titleGroup.appendChild(mk('div', {
          fontFamily: SANS, fontWeight: '700', fontSize: '27px', color: '#8fd6ff',
          letterSpacing: '2px', textTransform: 'uppercase', textAlign: 'center',
          marginBottom: landscape ? '0' : '22px',
          textShadow: landscape ? '0 0 8px rgba(0,0,0,0.9), 0 3px 12px rgba(0,0,0,0.85)' : 'none',
        }, o.subtitle));
      }
      if (titleGroup) {
        titleWrap.appendChild(titleGroup);
        if (o.titleFadeOutAt != null) this._timedOut.push({ el: titleGroup, at: o.titleFadeOutAt });
      }
      if (landscape && titleWrap !== this.root) this.root.appendChild(titleWrap);
      this.root.appendChild(mid);

      // ---- photo box: img + connector SVG + region labels ----
      // ROOT CAUSE of the "small image, huge dead space" bug: this box used
      // to be sized by WIDTH ONLY (width: min(94%,1000px), img height:auto)
      // — the image's rendered height was purely a function of its own
      // aspect ratio at that fixed width, with zero awareness of how much
      // vertical space `mid` actually had. A portrait-ish photo happened to
      // fill most of that space as a side effect of its aspect ratio; any
      // landscape photo (the majority of real photos used across this
      // project) rendered far shorter than the available height, leaving
      // the leftover space empty above/below after `mid`'s
      // justifyContent:center — measured (getBoundingClientRect, not
      // guessed) at ~44-45% fill for a typical 3:2 landscape photo.
      //
      // FIX: when the panel has no `regions` (percent-position labels that
      // assume the FULL, uncropped image is visible), size the box to the
      // space actually available — measured width formula AND measured
      // available height — and let the img use object-fit:cover to fill
      // that box completely, cropping evenly rather than leaving empty
      // margins. `regions`-bearing panels (one existing video,
      // the-first-real-photo-of-a-black-hole.js) keep the ORIGINAL
      // width-only/uncropped sizing unchanged: cover would crop content
      // out from under a label's assumed (lx,ly) position on the full
      // image (checked — that panel's image is a 1:1 square inside a much
      // taller box; cover would crop its left/right edges, and one label
      // sits at lx:6, near the left edge). No regions anywhere in this
      // fix's target videos, so this is a safe, general condition — not a
      // per-video ID check.
      const FILL = !(o.regions && o.regions.length);
      const isVideo = /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(o.src || '');
      this.isVideo = isVideo;
      if (isVideo && !FILL) {
        console.warn('[photoPanel] video sources are only supported in FILL mode (no `regions`):', o.src);
      }
      // landscape: the box IS the frame — no card chrome (radius/border/
      // shadow imply a panel floating over something else, which no longer
      // exists once the media is full-bleed).
      const box = mk('div', landscape ? {
        position: 'relative', width: '100%', height: '100%',
        overflow: 'hidden', background: '#000',
      } : {
        position: 'relative', width: 'min(94%, 1000px)', alignSelf: 'center',
        boxShadow: '0 12px 46px rgba(0,0,0,0.6)',
        border: '1px solid rgba(255,255,255,0.14)', borderRadius: '10px',
        overflow: 'hidden', background: '#000',
      });
      const mediaStyle = FILL ? {
        display: 'block', width: '100%', height: '100%', objectFit: 'cover',
        transformOrigin: '52% 46%', willChange: 'transform',
      } : {
        display: 'block', width: '100%', height: 'auto',
        transformOrigin: '52% 46%', willChange: 'transform',
      };
      let img; // the VISIBLE element inside `box`: <img> for a photo, <canvas> for a video
      let video = null; // hidden decode source for a video (see below)
      if (isVideo) {
        // ENGINEERING NOTE (the main new work this task required): a raw
        // <video> element does NOT reliably show up in a Playwright/CDP
        // screenshot under headless Chromium — video frames are composited
        // via a separate (hardware-overlay-style) path that this project's
        // captures found renders solid BLACK (confirmed on a real render:
        // chrome/title/credit painted fine, the video area was pure black
        // on every sampled frame). Robust, version-stable fix used
        // everywhere that actually needs video-in-screenshot capture:
        // decode into a <video> kept off-screen (not display:none, which
        // some engines use to throttle/pause decode — pushed off-canvas
        // via position:fixed instead, so decode keeps running normally),
        // then on every update() draw ITS CURRENT FRAME onto a <canvas>
        // (canvas 2D drawImage(videoEl,...) reads the decoded frame buffer
        // directly, independent of the video element's own on-screen
        // compositing) — canvas pixels are always included in a
        // screenshot, on any Chromium build/version. The canvas is what
        // `box` actually shows; cover-style cropping is replicated by hand
        // in _updateVideo's draw() since <canvas> has no object-fit.
        video = document.createElement('video');
        Object.assign(video.style, {
          position: 'fixed', left: '-9999px', top: '-9999px', width: '2px', height: '2px',
        });
        // muted is required for autoplay (preview mode) in every browser;
        // playsInline stops a would-be fullscreen takeover; preload:'auto'
        // + a same-origin Range-capable server (scripts/lib/server.mjs)
        // lets Chromium seek before the whole file has downloaded.
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.src = o.src;
        document.body.appendChild(video);
        this.video = video;
        this._videoPreviewPlaying = false;

        img = document.createElement('canvas');
        Object.assign(img.style, mediaStyle); // objectFit is a harmless no-op on <canvas>
        this._vctx = img.getContext('2d');
      } else {
        img = mk('img', mediaStyle);
        img.src = o.src;
        img.alt = o.title || 'photograph';
      }
      this.img = img;
      box.appendChild(img);

      // optional flat darkening scrim — for a backdrop that sits BEHIND
      // another opaque overlay (e.g. the atmosphere bar chart), just dark
      // enough that overlay's own text stays legible without a full blur
      // pass over the (canvas-drawn, for video) media.
      if (o.dim) {
        box.appendChild(mk('div', {
          position: 'absolute', inset: '0',
          background: `rgba(0,0,0,${Math.max(0, Math.min(1, o.dim))})`,
          pointerEvents: 'none',
        }));
      }
      // vignette: NON-BREAKING ADDITIVE OPT (default 0/off) — darkened
      // edges via a radial gradient, same "grade toward the dark palette"
      // idiom as `dim` but shaped instead of flat, so a cut from this
      // panel into a dark 3D scene reads as continuous rather than a
      // brightness jump at the cut.
      if (o.vignette) {
        const v = Math.max(0, Math.min(1, o.vignette));
        box.appendChild(mk('div', {
          position: 'absolute', inset: '0', pointerEvents: 'none',
          background: `radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(0,0,0,${v}) 100%)`,
        }));
      }
      // bottomShade: NON-BREAKING ADDITIVE OPT (default 0/off) — a soft dark
      // gradient over the LOWER part of the media itself (inside the panel,
      // so under the caption layer), keeping burned-in captions legible over
      // bright footage without a caption box. Clear above `bottomShadeFrom`
      // (fraction of the panel height, default 0.55), reaching `bottomShade`
      // alpha by +0.17 and holding it to the bottom edge.
      if (o.bottomShade) {
        const a = Math.max(0, Math.min(1, o.bottomShade));
        const f0 = o.bottomShadeFrom != null ? o.bottomShadeFrom : 0.55;
        box.appendChild(mk('div', {
          position: 'absolute', inset: '0', pointerEvents: 'none',
          background: `linear-gradient(to bottom, rgba(0,0,0,0) ${(f0 * 100).toFixed(1)}%, rgba(0,0,0,${a}) ${((f0 + 0.17) * 100).toFixed(1)}%, rgba(0,0,0,${a}) 100%)`,
        }));
      }

      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      Object.assign(svg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
      box.appendChild(svg);

      for (const r of (o.regions || [])) {
        // connector line + target dot (optional)
        let grp = null;
        if (r.tx != null && r.ty != null) {
          grp = document.createElementNS(SVGNS, 'g');
          const line = document.createElementNS(SVGNS, 'line');
          line.setAttribute('x1', r.lx); line.setAttribute('y1', r.ly);
          line.setAttribute('x2', r.tx); line.setAttribute('y2', r.ty);
          line.setAttribute('stroke', 'rgba(255,255,255,0.9)');
          line.setAttribute('stroke-width', '0.5');
          line.setAttribute('vector-effect', 'non-scaling-stroke');
          const dot = document.createElementNS(SVGNS, 'circle');
          dot.setAttribute('cx', r.tx); dot.setAttribute('cy', r.ty); dot.setAttribute('r', '0.9');
          dot.setAttribute('fill', '#fff');
          grp.appendChild(line); grp.appendChild(dot);
          svg.appendChild(grp);
        }
        const lab = mk('div', {
          position: 'absolute', left: r.lx + '%', top: r.ly + '%',
          transform: `translate(${r.anchor === 'end' ? '-100%' : r.anchor === 'middle' ? '-50%' : '0'}, -50%)`,
          fontFamily: HEAD, fontWeight: '900', fontSize: '23px', color: '#fff',
          letterSpacing: '0.5px', textTransform: 'uppercase', whiteSpace: 'nowrap',
          textShadow: '0 0 8px rgba(0,0,0,0.95), 0 2px 10px rgba(0,0,0,0.9)',
          WebkitTextStroke: '0.75px rgba(0,0,0,0.85)',
        }, r.label);
        box.appendChild(lab);

        if (r.at != null) {
          lab.style.opacity = '0';
          this._timed.push({ el: lab, at: r.at });
          if (grp) { grp.style.opacity = '0'; this._timed.push({ el: grp, at: r.at }); }
        }
      }
      mid.appendChild(box);

      let footerEl = null;
      if (o.footer) {
        footerEl = mk('div', {
          fontFamily: SANS, fontWeight: '700', fontSize: '25px', color: 'rgba(255,255,255,0.92)',
          letterSpacing: '0.5px', textAlign: 'center', marginTop: '24px', padding: '0 5%',
        }, o.footer);
        mid.appendChild(footerEl);
        if (o.footerAt != null) { footerEl.style.opacity = '0'; this._timed.push({ el: footerEl, at: o.footerAt }); }
      }

      // ---- size the box to the height actually available in `mid` (FILL only) ----
      // `mid` is a flex:1 region — its own height is fixed by the layout
      // (whatever's left after title/subtitle/padding) regardless of the
      // box's size, so this is safe to MEASURE rather than guess. Subtract
      // the footer's real height (if any) so the two never fight for the
      // same space. A DEFINITE pixel height (not max-height) — percentage
      // heights on `img` wouldn't resolve against an auto-height box (the
      // classic CSS indefinite-ancestor case), which is why max-height:100%
      // alone doesn't work here; this has to be measured and set directly.
      // Runs once, synchronously, right after both are in the DOM — same
      // "measure, don't guess" approach used to find this bug.
      if (FILL) {
        const midH = mid.getBoundingClientRect().height;
        const footerH = footerEl
          ? footerEl.getBoundingClientRect().height + parseFloat(getComputedStyle(footerEl).marginTop || '0')
          : 0;
        box.style.height = Math.max(0, midH - footerH) + 'px';
      }
      if (isVideo && FILL) {
        // <canvas> needs an explicit pixel-resolution (the width/height
        // ATTRIBUTES, not the CSS size just set via mediaStyle above) to
        // draw into — measured now that box's real on-screen size is
        // final, same "measure, don't guess" approach as box.style.height.
        const boxRect = box.getBoundingClientRect();
        img.width = Math.max(1, Math.round(boxRect.width));
        img.height = Math.max(1, Math.round(boxRect.height));
      }

      if (o.credit) {
        this.root.appendChild(mk('div', {
          position: 'absolute', right: '4.5%', bottom: '3.2%',
          fontFamily: SANS, fontWeight: '700', fontSize: '17px',
          color: 'rgba(255,255,255,0.6)', letterSpacing: '0.4px',
        }, o.credit));
      }

      this.ready = isVideo ? new Promise((res) => {
        // loadeddata (not img.decode's equivalent, which doesn't exist for
        // video) = HAVE_CURRENT_DATA: a decoded frame for currentTime=0 is
        // available, so the first captured frame isn't a black/blank video.
        // Waits on `video` (the decode source), not `img` (the canvas).
        if (video.readyState >= 2) { res(); return; }
        video.addEventListener('loadeddata', () => res(), { once: true });
        video.addEventListener('error', () => res(), { once: true });
      }) : (img.decode ? img.decode().catch(() => {}) : new Promise((res) => {
        img.onload = res; img.onerror = res;
      }));

      this.update(0);
    }

    // pure function of t: panel fade envelope + per-element reveals + Ken
    // Burns. For a video source, ALSO drives playback (see the big VIDEO
    // SOURCES comment up top) and returns a Promise the caller should await
    // before compositing/screenshotting, in render mode; every other path
    // (image, or video in preview mode) is synchronous, matching the
    // original contract exactly.
    update(t) {
      const { start, end, fade, kenBurns } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      for (const it of this._timed) {
        it.el.style.opacity = String(Math.max(0, Math.min(1, (t - it.at) / REVEAL)));
      }
      for (const it of this._timedOut) {
        it.el.style.opacity = String(Math.max(0, Math.min(1, 1 - (t - it.at) / REVEAL)));
      }

      // Ken Burns is a photo-only device by default (a still implies "add
      // motion"); `videoPushIn` (NON-BREAKING ADDITIVE OPT, default 0 —
      // every existing video-source config unaffected) is the video
      // equivalent when a config explicitly wants one anyway (e.g. a
      // grading pass that wants every footage shot to visibly breathe,
      // not just clips that happen to hold static framing). Both apply
      // the SAME plain CSS `scale()` on `this.img` — for video that's the
      // <canvas> _updateVideo draws into, a purely visual transform fully
      // decoupled from the seek/frame-accuracy logic below (which reads
      // `this.video`, the hidden decode source) — so this cannot affect
      // which frame gets drawn, only how the drawn canvas is scaled.
      const pushIn = this.isVideo ? (this.opts.videoPushIn || 0) : kenBurns;
      if (pushIn > 0) {
        let k;
        // punchAt (NON-BREAKING ADDITIVE OPT, video only, ignored unless
        // set): a "quick punch-in" timed to a specific moment (e.g. a
        // word) instead of a slow linear push across the whole panel —
        // holds near 1.0 until punchAt, ramps to the full `pushIn` amount
        // over `punchDuration` (default 0.35s, eased so it reads as a
        // snap, not a linear crawl), then holds there.
        if (this.isVideo && this.opts.punchAt != null) {
          const dur = Math.max(0.05, this.opts.punchDuration || 0.35);
          const x = Math.max(0, Math.min(1, (t - this.opts.punchAt) / dur));
          k = x * x * (3 - 2 * x); // smoothstep
        } else {
          const span = Math.max(0.001, end - start);
          k = Math.max(0, Math.min(1, (t - start) / span));
        }
        this.img.style.transform = `scale(${(1 + pushIn * k).toFixed(4)})`;
      }

      if (this.isVideo) {
        return this._updateVideo(t);
      }
    }

    // render mode: pause + seek `video` (the hidden decode source) to a
    // frame-accurate local time, resolving once that exact frame has
    // actually been PRESENTED (requestVideoFrameCallback — the precise,
    // purpose-built API for this; falls back to the 'seeked' event on
    // engines without it) — THEN draws it onto `this.img` (the visible
    // canvas), which is what actually shows up in a screenshot (see the
    // constructor's ENGINEERING NOTE for why a raw <video> doesn't).
    // preview mode: just let it play natively (muted + loop, started
    // once), redrawing the canvas every tick like real footage.
    _updateVideo(t) {
      const video = this.video;
      const canvas = this.img;
      const ctx = this._vctx;
      const mode = (global.SR_meta && global.SR_meta.mode) || 'preview';
      const draw = () => {
        const vw = video.videoWidth, vh = video.videoHeight;
        if (!vw || !vh || !ctx) return;
        // manual object-fit:cover (canvas has no native equivalent):
        // scale so the video fully covers the canvas, then crop. Two
        // NON-BREAKING ADDITIVE OPTS (both default to the original
        // center-cover crop, zero source-pixel change for every existing
        // config): `cropZoom` (default 0) zooms in BEYOND the minimal
        // cover amount — e.g. a source that already matches the target
        // aspect exactly (so plain "cover" shows the whole frame, nothing
        // to crop) still needs this to crop anything out at all; `cropY`
        // (default 0.5) then biases WHERE that (possibly zoomed) window
        // sits vertically — 0 anchors to the TOP of the source (crops the
        // BOTTOM away, e.g. to exclude a chess board sitting in a clip's
        // lower third), 1 anchors to the bottom.
        const cw = canvas.width, ch = canvas.height;
        const scale = Math.max(cw / vw, ch / vh) * (1 + (this.opts.cropZoom || 0));
        const sw = cw / scale, sh = ch / scale;
        const cropY = this.opts.cropY != null ? this.opts.cropY : 0.5;
        const sx = (vw - sw) / 2, sy = (vh - sh) * cropY;
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
      };
      if (mode === 'render') {
        if (!video.paused) video.pause();
        // HAVE_METADATA not reached yet (duration unknown) — nothing to
        // seek to; update() will be called again next frame.
        if (!(video.readyState >= 1) || !isFinite(video.duration) || video.duration <= 0) return;
        // `o.loop` (default true, matching this.video.loop above) wraps the
        // seek position back to 0 once the panel's own [start,end] window
        // outlasts the clip's natural length — a beat backed by a short
        // clip (e.g. a 17s lava loop under a 22s chart beat) would
        // otherwise just FREEZE on the last frame for the remainder (the
        // old unconditional clamp below), which reads as a stuck/broken
        // video rather than a deliberate loop.
        const elapsed = Math.max(0, t - this.opts.start);
        const local = this.opts.loop === false
          ? Math.min(video.duration - 0.02, elapsed)
          : elapsed % video.duration;
        if (Math.abs(video.currentTime - local) < 0.001) { draw(); return; }
        return new Promise((resolve) => {
          const onDone = () => { draw(); resolve(); };
          if (video.requestVideoFrameCallback) {
            video.requestVideoFrameCallback(onDone);
          } else {
            video.addEventListener('seeked', onDone, { once: true });
          }
          video.currentTime = local;
        });
      }
      if (!this._videoPreviewPlaying && video.readyState >= 2) {
        this._videoPreviewPlaying = true;
        video.play().catch(() => {});
      }
      draw();
    }
  }

  global.SR.PhotoPanel = PhotoPanel;
})(window);
