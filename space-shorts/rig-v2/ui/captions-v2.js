/*
 * CAPTIONS V2 — series style v2: no box, bold condensed white, keyword /
 * number highlighted in gold, centred, max 2 lines.
 *
 * Timing logic PORTED (copied) from rig/captions.js — same ENTER/EXIT and
 * pop curve, pure function of t, no CSS transitions — so v2 captions move
 * exactly like every earlier Short. rig/captions.js itself is untouched.
 *
 * cue: { start, end, text, hl? }
 *   text   '{₹20} you just paid'  — {braced} spans render gold
 *   hl     optional colour override for the braced spans
 * Band: series captions.{bottom, inset}; the wrap box is 86 % of the inset
 * mount (same geometry as v1) so every line ends at x <= 883.
 */
import { PHONE2 } from './series-v2.js';

const ENTER = 0.32;
const EXIT = 0.28;
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

export class CaptionsV2 {
  constructor(mountEl, cues, opts = {}) {
    const S = PHONE2, C = { ...S.captions, ...opts };
    this.cues = (cues || []).slice().sort((a, b) => a.start - b.start);
    const mount = document.createElement('div');
    Object.assign(mount.style, { position: 'absolute', top: '0', bottom: '0', left: C.inset + 'px', right: C.inset + 'px', zIndex: '10', pointerEvents: 'none' });
    mountEl.appendChild(mount);
    this.root = document.createElement('div');
    Object.assign(this.root.style, { position: 'absolute', left: '0', right: '0', bottom: C.bottom + 'px', height: '0' });
    mount.appendChild(this.root);

    this.els = this.cues.map((c) => {
      const wrap = document.createElement('div');
      Object.assign(wrap.style, {
        position: 'absolute', left: '50%', bottom: '0', width: '86%', textAlign: 'center',
        opacity: '0', willChange: 'transform, opacity', transformOrigin: 'center bottom',
        fontFamily: S.fonts.caption, fontWeight: '700', fontSize: C.size + 'px', lineHeight: String(C.lineHeight),
        letterSpacing: '0.5px', textTransform: 'uppercase', color: S.palette.white,
        // no box: soft dark halo + thin edge so it reads on gold glow or navy
        WebkitTextStroke: '1.5px rgba(5,9,20,0.55)',
        textShadow: '0 2px 3px rgba(5,9,20,0.9), 0 0 18px rgba(5,9,20,0.85), 0 6px 34px rgba(5,9,20,0.75), 0 0 60px rgba(5,9,20,0.6)',
        // no box: a soft, feathered navy bed (fades to nothing at its edges) keeps white
        // text readable over bright set pieces (QR card, glowing coin, hub streams)
        padding: '34px 70px', marginBottom: '-34px',
        background: 'radial-gradient(ellipse 60% 62% at 50% 52%, rgba(5,9,20,0.7) 0%, rgba(5,9,20,0.46) 45%, rgba(5,9,20,0) 100%)',
      });
      for (const part of String(c.text).split(/(\{[^}]*\})/)) {
        if (!part) continue;
        const s = document.createElement('span');
        if (part[0] === '{') {
          s.textContent = part.slice(1, -1);
          s.style.color = c.hl || S.palette.gold;
        } else s.textContent = part;
        wrap.appendChild(s);
      }
      this.root.appendChild(wrap);
      return wrap;
    });
  }

  /** line count of each cue at final layout (QA: must be <= maxLines) */
  lineCounts() {
    return this.els.map((el) => {
      const prev = [el.style.opacity, el.style.transform];
      el.style.transform = 'translate(-50%, 0) scale(1)';
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      const n = Math.round((el.getBoundingClientRect().height - 68) / lh);   // minus the bed's vertical padding
      [el.style.opacity, el.style.transform] = prev;
      return n;
    });
  }

  update(t) {
    for (let i = 0; i < this.cues.length; i++) {
      const c = this.cues[i], el = this.els[i];
      if (t < c.start || t > c.end) { el.style.opacity = '0'; continue; }
      const inP = Math.min(1, (t - c.start) / ENTER);
      const outP = Math.min(1, Math.max(0, (c.end - t) / EXIT));
      const e = easeOutCubic(inP);
      el.style.opacity = String(Math.min(e, outP));
      el.style.transform = `translate(-50%, ${26 * (1 - e)}px) scale(${0.86 + 0.14 * e})`;
    }
  }
}
