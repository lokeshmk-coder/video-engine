/*
 * HEAT TITLE OVERLAY — big hook-text title with a continuous, deterministic
 * flame/heat-shimmer glow behind/around it. Built for the spicy-food
 * Short's frame-0 hook (see config/why-does-spicy-food-feel-hot.js): the
 * tickle Short's swipe-away problem was traced to a calm, static-reading
 * frame 0, so this overlay guarantees the title is ALREADY big (>=2x the
 * tickle Short's 54px title, project rule) and something is ALREADY
 * MOVING (the shimmer) from the very first captured frame, not eased in.
 *
 * Same overlay contract as every DOM panel in this rig (see
 * rig/pulse-glow-overlay.js's own header): a plain layer in `#ui`,
 * deterministic `update(t)` — NO CSS animations/transitions, since
 * Playwright's frame-by-frame capture has no meaningful wall-clock time
 * between screenshots, so all motion here is a pure function of `t`.
 * Stacks above whatever overlay comes before it in CONFIG.overlays[]
 * (rig/rig.js: later entries paint over earlier ones).
 *
 * Layering (bottom to top), so the shimmer can NEVER reduce the text's
 * own contrast — this was an explicit review requirement, not a nice-to-
 * have:
 *   1. gradient scrim (dark top -> transparent), same convention as
 *      rig/photo-panel.js's own title scrim, so the text sits on
 *      guaranteed-dark ground regardless of the footage underneath.
 *   2. shimmer layer — 3 blurred warm-colored blobs, BEHIND the text in
 *      z-order, position/opacity driven by sine functions of `t` (never
 *      a CSS animation), spread across and slightly past the text
 *      block's own footprint ("behind or around", never on top of it).
 *      Plain alpha compositing, no blend mode — rig/pulse-glow-
 *      overlay.js's own v2 note found `mixBlendMode:'screen'` reads as a
 *      near no-op over bright footage; plain alpha stays visible
 *      regardless of what's underneath.
 *   3. text layer — solid white, heavy multi-direction black outline
 *      (same legibility technique rig/captions.js uses), opacity always
 *      1 and completely independent of the shimmer layer beneath it.
 *
 * opts:
 *   start, end       window this overlay is visible in
 *   text             the headline (wraps naturally, centered)
 *   fadeIn?(0)       IN envelope seconds — default 0 (fully opaque at
 *                    `start`, not ramping up from invisible), because
 *                    this module exists specifically for a hook that must
 *                    NOT have a calm lead-in; pass a value only if a
 *                    future reuse actually wants one
 *   fade?(0.15)      OUT envelope seconds (applies at `end`)
 *   fadeOutAt?       optional absolute second — fades OUT just this whole
 *                    overlay early (over 0.3s), matching photo-panel.js's
 *                    own titleFadeOutAt convention, for a hook where the
 *                    title clears while footage keeps playing
 *   fontSize?(120)   px at the config's render resolution — default is
 *                    >=2x the tickle Short's 54px hook title
 *   shimmerColor?('#ff6a3d')  warm base color for the heat-shimmer blobs
 */
(function (global) {
  class HeatTitleOverlay {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fadeIn: 0, fade: 0.15, fontSize: 120, shimmerColor: '#ff6a3d' }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', zIndex: '9',
        pointerEvents: 'none', opacity: '0',
      });
      mountEl.appendChild(this.root);

      // 1. scrim — a BAND (not top-anchored): review found the top-
      // anchored version sat the title (and this scrim) directly over
      // the subject's face and hand-over-mouth flinch for the first
      // ~2.5s of the hook, hiding the exact reaction this Short exists to
      // show. Measured the actual footage on a 10%-gridline overlay: her
      // face runs ~10-38% of frame height, the hand-over-mouth ~35-58%
      // (deeper than the brief's own rough 42-62% estimate — going by
      // the real measurement, not the estimate, per this project's
      // "measure, don't guess" rule), clear torso/table space ~58-84%,
      // captions band starts ~88%. Scrim now dims only that clear middle
      // band, leaving her face and hand fully undimmed.
      const scrim = document.createElement('div');
      Object.assign(scrim.style, {
        position: 'absolute', left: '0', top: '54%', width: '100%', height: '32%',
        background: 'linear-gradient(to bottom, rgba(8,3,2,0) 0%, rgba(8,3,2,0.7) 18%, rgba(10,4,2,0.72) 70%, rgba(10,4,2,0) 100%)',
      });
      this.root.appendChild(scrim);

      // 2. shimmer layer — BEHIND the text (appended first / lower
      // z-index within `root`, which relies on normal DOM paint order
      // since neither child sets its own z-index). Position/opacity are
      // pure functions of t, computed in update() below. Repositioned to
      // the same clear band as the scrim/text (was top:0-52%, sitting
      // over the face along with the old title placement).
      this.shimmerLayer = document.createElement('div');
      Object.assign(this.shimmerLayer.style, {
        position: 'absolute', left: '0', top: '52%', width: '100%', height: '34%',
        overflow: 'visible',
      });
      this.root.appendChild(this.shimmerLayer);
      // base anchor points spread across + slightly past the text block's
      // own width, so blobs read as "around" it, not clustered dead-center
      this._blobSpecs = [
        { leftPct: 22, topPct: 34, size: 560, fx: 0.9, fy: 0.7, ax: 26, ay: 16, phase: 0.0, opRange: [0.42, 0.68] },
        { leftPct: 55, topPct: 20, size: 460, fx: 0.62, fy: 1.05, ax: 20, ay: 22, phase: 1.9, opRange: [0.36, 0.6] },
        { leftPct: 80, topPct: 40, size: 500, fx: 1.15, fy: 0.5, ax: 22, ay: 14, phase: 3.4, opRange: [0.34, 0.56] },
      ];
      this.blobs = this._blobSpecs.map((s) => {
        const b = document.createElement('div');
        Object.assign(b.style, {
          position: 'absolute', left: s.leftPct + '%', top: s.topPct + '%',
          width: s.size + 'px', height: s.size + 'px', marginLeft: -s.size / 2 + 'px', marginTop: -s.size / 2 + 'px',
          borderRadius: '50%', filter: 'blur(36px)',
          background: `radial-gradient(circle, ${o.shimmerColor} 0%, rgba(255,100,30,0.6) 40%, rgba(255,100,30,0) 70%)`,
        });
        this.shimmerLayer.appendChild(b);
        return b;
      });

      // 3. text layer — solid, heavy outline, never dimmed by the shimmer.
      // top:58% (was 7%, over her face) — sits just below the measured
      // hand/mouth region (~58%) and clears the caption band (~88%) with
      // a 3-line title at this fontSize; see the scrim comment above for
      // the measurement this is based on.
      this.textWrap = document.createElement('div');
      Object.assign(this.textWrap.style, {
        position: 'absolute', left: '50%', top: '58%', transform: 'translateX(-50%)',
        width: '88%', textAlign: 'center',
        fontFamily: '"Arial Black", Arial, "Segoe UI", sans-serif',
        fontWeight: '900', fontSize: o.fontSize + 'px', lineHeight: '1.05',
        color: '#fff', letterSpacing: '-0.01em',
        textShadow: [
          '0 0 20px rgba(0,0,0,0.9)',
          '3px 3px 0 rgba(0,0,0,0.95)', '-3px 3px 0 rgba(0,0,0,0.95)',
          '3px -3px 0 rgba(0,0,0,0.95)', '-3px -3px 0 rgba(0,0,0,0.95)',
          '0 6px 24px rgba(0,0,0,0.8)',
        ].join(', '),
      });
      this.textWrap.textContent = o.text || '';
      this.root.appendChild(this.textWrap);

      this.ready = Promise.resolve();
      this.update(o.start || 0);
    }

    update(t) {
      const { start, end, fadeIn, fade, fadeOutAt } = this.opts;
      if (t < start || t > end) { this.root.style.opacity = '0'; return; }
      const envIn = fadeIn > 0 ? Math.min(1, (t - start) / fadeIn) : 1;
      const envOut = Math.min(1, (end - t) / fade);
      let env = Math.max(0, Math.min(envIn, envOut));
      if (fadeOutAt != null && t > fadeOutAt) {
        env *= Math.max(0, 1 - (t - fadeOutAt) / 0.3);
      }
      this.root.style.opacity = String(env);

      // shimmer: continuous, deterministic function of t — phases are
      // non-zero so there is already visible drift/pulse at t===start,
      // not a motion ramp-up. Position/opacity only; this layer never
      // touches textWrap's own style.
      const local = t - start;
      this.blobs.forEach((b, i) => {
        const s = this._blobSpecs[i];
        const dx = Math.sin(local * s.fx + s.phase) * s.ax;
        const dy = Math.cos(local * s.fy + s.phase * 1.3) * s.ay;
        const pulse = 0.5 + 0.5 * Math.sin(local * s.fx * 1.4 + s.phase * 0.7);
        const op = s.opRange[0] + (s.opRange[1] - s.opRange[0]) * pulse;
        const scale = 0.92 + 0.14 * pulse;
        b.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        b.style.opacity = String(op);
      });
    }
  }

  global.SR.HeatTitleOverlay = HeatTitleOverlay;
})(window);
