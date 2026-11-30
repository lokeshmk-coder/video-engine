/*
 * LIVE NUMBER READOUT — a small label over a big monospace number that
 * animates between values. Each value change is a GSAP tween on a PAUSED
 * component timeline that update(t) only ever seeks (same rule as the
 * master timeline), so any frame renders identically in any order; the
 * tweened value is rounded to the key's decimals when it is drawn.
 *
 * overlay: { type: 'numberReadout', series, start, end,
 *            top, left = 90, width = 900, align = 'center',
 *            label: 'DELAY', size = 92, labelSize = 30, fade = 0.25,
 *            keys: [ key, ... ] }
 * key: { at,                  // absolute s
 *        value, from?,        // numeric target (base units); `from` defaults to the previous value
 *        dur = 0.6, ease = 'power2.out',
 *        decimals = 0, unit = '', prefix = '', suffix = '', // suffix (before the unit) shows once the tween lands
 *        units?: [[min, unit, scale, decimals], ...],      // unit ladder: first row with |v| >= min wins
 *        text?,               // a non-numeric display ("× SPEED OF LIGHT") instead of a number
        size?,               // value font size from this key on (default o.size)
 *        label?,              // relabel from this key on
 *        state? }             // 'normal' (white) | 'changed' | 'alert' (series accent)
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  function group(intStr) { return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmt(v, k, suffix) {
    let unit = k.unit || '', scale = 1, dec = k.decimals || 0;
    if (k.units) {
      const row = k.units.find((r) => Math.abs(v) >= r[0] - 1e-15) || k.units[k.units.length - 1];
      unit = row[1]; scale = row[2]; dec = row[3] != null ? row[3] : dec;
    }
    const x = v * scale;
    const s = Math.abs(x).toFixed(dec);
    const [i, f] = s.split('.');
    return (x < 0 && +s !== 0 ? '−' : '') + (k.prefix || '') + group(i) + (f ? '.' + f : '') + (suffix || '') + (unit ? ' ' + unit : '');
  }

  class NumberReadout {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'phone'].palette;
      this.P = P;
      this.layer = SR.Series.frameLayer(mountEl, 14);
      this.el = document.createElement('div');
      Object.assign(this.el.style, {
        position: 'absolute', left: (o.left != null ? o.left : 90) + 'px', width: (o.width || 900) + 'px',
        top: (o.top || 380) + 'px', textAlign: o.align || 'center', opacity: '0',
      });
      this.labelEl = document.createElement('div');
      Object.assign(this.labelEl.style, {
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: (o.labelSize || 30) + 'px',
        letterSpacing: '3px', color: P.dim, marginBottom: '6px',
        textShadow: '0 0 10px rgba(0,0,0,0.95)',
      });
      this.valueEl = document.createElement('div');
      Object.assign(this.valueEl.style, {
        fontFamily: SR.Series.MONO, fontWeight: '700', fontSize: (o.size || 92) + 'px', lineHeight: '1.05',
        whiteSpace: 'nowrap', color: P.white,
        textShadow: '0 0 14px rgba(0,0,0,0.95), 0 4px 18px rgba(0,0,0,0.85)',
      });
      this.el.appendChild(this.labelEl);
      this.el.appendChild(this.valueEl);
      this.layer.appendChild(this.el);

      // keys sorted; numeric ones become tweens on a paused timeline
      this.keys = (o.keys || []).slice().sort((a, b) => a.at - b.at);
      // each numeric key tweens its own 0..1 progress (GSAP rounds tiny raw
      // values such as 1e-9 s, so the value itself is interpolated here)
      this.tl = global.gsap.timeline({ paused: true });
      let prev = null;
      for (const k of this.keys) {
        if (k.text != null) continue;
        k._from = k.from != null ? k.from : prev != null ? prev : k.value;
        k._p = { p: 0 };
        this.tl.fromTo(k._p, { p: 0 }, { p: 1, duration: k.dur != null ? k.dur : 0.6, ease: k.ease || 'power2.out', immediateRender: false }, k.at);
        prev = k.value;
      }
      this.tl.to({}, { duration: 1e-3 }, 0);
      this.label = null; this.text = null; this.color = null;
      this.ready = SR.Series.monoReady();
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.el.style.opacity = '0'; return; }
      const f = o.fade || 0.25;
      this.el.style.opacity = String(Math.min(clamp01((t - o.start) / f), clamp01((o.end - t) / f)));
      // the active key (last one at or before t) decides label/state/format
      let k = this.keys[0], label = o.label || '';
      for (const kk of this.keys) {
        if (kk.at > t + 1e-9) break;
        k = kk;
        if (kk.label != null) label = kk.label;
      }
      if (!k) return;
      this.tl.seek(t, false);
      let text;
      if (k.text != null && k.at <= t) text = k.text;
      else {
        const nk = k.text != null ? this.keys.find((kk) => kk.text == null) : k;
        const landed = t >= nk.at + (nk.dur != null ? nk.dur : 0.6);
        const v = nk._from + (nk.value - nk._from) * (t < nk.at ? 0 : nk._p.p);
        text = fmt(v, nk, landed ? nk.suffix : '');
      }
      const state = k.state || 'normal';
      const color = state === 'normal' ? this.P.white : this.P.accent;
      if (label !== this.label) { this.labelEl.textContent = label; this.label = label; }
      if (text !== this.text) { this.valueEl.textContent = text; this.text = text; }
      const size = (k.size || o.size || 92) + 'px';
      if (size !== this.valueEl.style.fontSize) this.valueEl.style.fontSize = size;
      if (color !== this.color) {
        this.valueEl.style.color = color;
        this.valueEl.style.textShadow = state === 'alert'
          ? `0 0 14px rgba(0,0,0,0.95), 0 0 26px ${this.P.accentGlow}`
          : '0 0 14px rgba(0,0,0,0.95), 0 4px 18px rgba(0,0,0,0.85)';
        this.color = color;
      }
    }
  }

  SR.NumberReadout = NumberReadout;
})(window);
