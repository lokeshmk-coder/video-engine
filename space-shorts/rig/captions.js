/*
 * Kinetic caption layer — burned into the video (Shorts are watched
 * muted, so captions are not optional).
 *
 * Implemented as a DOM overlay stacked on the WebGL canvas: Playwright's
 * full-page screenshot captures it, and DOM gives crisp text + a heavy
 * outline for legibility over any background.
 *
 * Pure function of t: update(t) computes each cue's local progress and
 * writes opacity/transform directly — it does NOT rely on CSS
 * transitions (those don't advance while the page is paused and seeked).
 *
 * cue: { start, end, text, sub? , accent? }
 *   start/end  absolute seconds
 *   text       main line (kept SHORT — 2-5 words, not the full VO)
 *   sub        optional smaller second line
 *   accent     optional hex for the text (default near-white)
 *
 * opts.scrim  (default false) — paints a permanent bottom gradient (dark
 *   at the frame edge, fading to transparent) behind every cue, full frame
 *   width. For a landscape/full-bleed config (rig/photo-panel.js) the
 *   caption band sits directly over real footage with no reserved dark
 *   band beneath it (unlike portrait, where photoPanel reserves a solid-
 *   background strip) — the scrim is what keeps text legible there.
 *   opts.scrimHeight sets its height (default '42%').
 *

 * Enter: fast pop (scale 0.86 -> 1, y +26 -> 0, opacity 0 -> 1) over ENTER.
 * Exit:  quick fade over EXIT.
 */
(function (global) {
  const SR = global.SR;
  const ENTER = 0.32;
  const EXIT = 0.28;

  class Captions {
    constructor(mountEl, cues, opts) {
      opts = opts || {};
      this.cues = (cues || []).slice().sort((a, b) => a.start - b.start);

      // optional permanent bottom scrim — appended to mountEl (not
      // this.root, which is height:0) BEFORE this.root below, so at the
      // same z-index (10) DOM order alone puts it behind the caption text
      // that's appended after it, with zero new stacking-context math.
      if (opts.scrim) {
        const scrim = document.createElement('div');
        Object.assign(scrim.style, {
          position: 'absolute', left: '0', right: '0', bottom: '0',
          height: opts.scrimHeight || '42%',
          background: 'linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.5) 45%, rgba(0,0,0,0) 100%)',
          zIndex: '10', pointerEvents: 'none',
        });
        mountEl.appendChild(scrim);
      }

      // Anchor line: every cue is absolutely positioned to this same
      // bottom-centre point and stacks on top of the others, so whichever
      // cue is active always renders in the same place (a flex column
      // would reserve layout for the hidden cues and push the active one
      // off its mark).
      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute',
        left: '0',
        right: '0',
        bottom: opts.bottom || '13%',
        height: '0',
        pointerEvents: 'none',
        zIndex: '10',
      });
      mountEl.appendChild(this.root);

      this.els = this.cues.map((c) => {
        const wrap = document.createElement('div');
        Object.assign(wrap.style, {
          position: 'absolute',
          left: '50%',
          bottom: '0',
          width: '86%',
          maxWidth: '900px',
          textAlign: 'center',
          willChange: 'transform, opacity',
          opacity: '0',
        });

        const main = document.createElement('div');
        main.textContent = c.text || '';
        Object.assign(main.style, {
          fontFamily: '"Arial Black", Arial, -apple-system, "Segoe UI", sans-serif',
          fontWeight: '900',
          fontSize: (opts.size || 62) + 'px',
          lineHeight: '1.08',
          letterSpacing: '0.5px',
          color: c.accent || '#ffffff',
          textTransform: 'uppercase',
          // heavy outline + glow so it reads on stars or on the sun
          WebkitTextStroke: '2px rgba(0,0,0,0.92)',
          textShadow:
            '0 0 10px rgba(0,0,0,0.9), 0 4px 18px rgba(0,0,0,0.85), 0 0 34px rgba(0,0,0,0.6)',
        });
        wrap.appendChild(main);

        if (c.sub) {
          const sub = document.createElement('div');
          sub.textContent = c.sub;
          Object.assign(sub.style, {
            marginTop: '8px',
            fontFamily: 'Arial, -apple-system, "Segoe UI", sans-serif',
            fontWeight: '700',
            fontSize: Math.round((opts.size || 62) * 0.46) + 'px',
            letterSpacing: '1px',
            color: 'rgba(255,255,255,0.92)',
            textShadow: '0 0 8px rgba(0,0,0,0.9), 0 3px 12px rgba(0,0,0,0.85)',
          });
          wrap.appendChild(sub);
        }
        this.root.appendChild(wrap);
        return wrap;
      });
    }

    update(t) {
      for (let i = 0; i < this.cues.length; i++) {
        const c = this.cues[i];
        const el = this.els[i];
        if (t < c.start || t > c.end) {
          el.style.opacity = '0';
          continue;
        }
        const inP = Math.min(1, (t - c.start) / ENTER);
        const outP = Math.min(1, Math.max(0, (c.end - t) / EXIT));
        const ease = (x) => 1 - Math.pow(1 - x, 3); // easeOutCubic
        const e = ease(inP);
        const opacity = Math.min(e, outP);
        const scale = 0.86 + 0.14 * e;
        const ty = 26 * (1 - e);
        el.style.opacity = String(opacity);
        el.style.transform = `translate(-50%, ${ty}px) scale(${scale})`;
        el.style.transformOrigin = 'center bottom';
      }
    }
  }

  SR.Captions = Captions;
})(window);
