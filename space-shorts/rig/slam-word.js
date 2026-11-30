/*
 * SLAM WORD — one huge kinetic word that is ALREADY on screen at its
 * `at` frame (no fade-in), oversized, and settles to rest over `settle`
 * seconds with a small overshoot. Built for config/hiccups.js's frame-0
 * "HIC!" (frame 0 has to read as an impact, not a lead-in); generic for
 * any one-word slam.
 *
 * Same overlay contract as every DOM panel in this rig (see
 * rig/heat-title-overlay.js): a plain layer in `#ui`, deterministic
 * update(t), no CSS animations. Style matches rig/captions.js (Arial
 * Black, uppercase, heavy black outline + shadow).
 *
 * opts:
 *   start, end       visible window (opacity 1 at `start`)
 *   text
 *   at?(start)       impact time: scale = peak here, then settles
 *   peak?(1.22)      scale on the impact frame
 *   settle?(0.16)    seconds to land at 1.0 (one overshoot dip to ~0.97)
 *   fade?(0.2)       OUT envelope seconds at `end`
 *   size?(240)       font px at render resolution
 *   color?('#ffffff'), accent? (outline glow colour, default none)
 *   rotate?(-5)      degrees
 *   center?('46%')   vertical centre of the word (from top)
 */
(function (global) {
  class SlamWord {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        peak: 1.22, settle: 0.16, fade: 0.2, size: 240, color: '#ffffff', rotate: -5, center: '46%',
      }, opts);
      const o = this.opts;
      if (o.at == null) o.at = o.start;
      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: o.center, height: '0',
        pointerEvents: 'none', zIndex: '11', opacity: '0',
      });
      this.word = document.createElement('div');
      this.word.textContent = o.text;
      Object.assign(this.word.style, {
        position: 'absolute', left: '50%', top: '0',
        transformOrigin: '50% 50%', willChange: 'transform',
        fontFamily: '"Arial Black", Arial, -apple-system, "Segoe UI", sans-serif',
        fontWeight: '900', fontSize: o.size + 'px', lineHeight: '1', whiteSpace: 'nowrap',
        letterSpacing: '2px', textTransform: 'uppercase', color: o.color,
        WebkitTextStroke: `${Math.round(o.size / 40)}px rgba(0,0,0,0.95)`,
        textShadow: '0 0 18px rgba(0,0,0,0.9), 0 8px 30px rgba(0,0,0,0.85)'
          + (o.accent ? `, 0 0 60px ${o.accent}` : ''),
      });
      this.root.appendChild(this.word);
      mountEl.appendChild(this.root);
      this.ready = Promise.resolve();
      this.update(o.start);
    }

    update(t) {
      const o = this.opts;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      this.root.style.opacity = String(Math.max(0, Math.min(1, (o.end - t) / o.fade)));
      // peak -> 0.97 (overshoot) at 70% of settle -> 1.0 at settle
      const s = Math.max(0, t - o.at);
      const u = Math.min(1, s / o.settle);
      let k;
      if (s < 0) k = o.peak;
      else if (u < 0.7) { const v = u / 0.7; k = o.peak + (0.97 - o.peak) * (1 - (1 - v) * (1 - v)); }
      else { const v = (u - 0.7) / 0.3; k = 0.97 + 0.03 * v * v * (3 - 2 * v); }
      this.word.style.transform = `translate(-50%, -50%) rotate(${o.rotate}deg) scale(${k.toFixed(4)})`;
    }
  }

  global.SR.SlamWord = SlamWord;
})(window);
