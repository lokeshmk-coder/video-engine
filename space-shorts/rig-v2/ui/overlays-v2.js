/*
 * SERIES STYLE V2 overlays (DOM, over the WebGL canvas). Each update(t) is a
 * pure function of t. Ported (copied, then restyled) from the r128 rig:
 *   SeriesBadgeV2     <- rig/series-badge.js
 *   HonestyLabelV2    <- rig/honesty-label.js
 *   NumberReadoutV2   <- rig/number-readout.js (formatter + key logic; the
 *                        GSAP progress tween is replaced by the same power2.out
 *                        curve evaluated directly, so there is no timeline)
 *   SeriesSignatureV2 <- rig/series-signature.js
 * New in v2:
 *   HookCard          frame-1 title card (no fade-in)
 *   RunClock          "0.00 s" story clock, top-right
 * The originals are untouched; nothing here is loaded by ../index.html.
 */
import { PHONE2 } from './series-v2.js';
import { clamp01, easeOut, env, track } from '../core/util.js';

const P = PHONE2.palette, F = PHONE2.fonts;
const SHADOW = '0 2px 4px rgba(5,9,20,0.9), 0 0 16px rgba(5,9,20,0.7)';
const visible = (t, o) => t >= o.start && t <= o.end;

function layer(mountEl, z) {
  const d = document.createElement('div');
  Object.assign(d.style, { position: 'absolute', inset: '0', zIndex: String(z), pointerEvents: 'none' });
  mountEl.appendChild(d);
  return d;
}

// ---------------------------------------------------------------- badge
export class SeriesBadgeV2 {
  constructor(mountEl, o, octx) {
    this.o = { start: 0, end: 1e9, ...o };
    const b = (octx && octx.series || PHONE2).badge;
    this.el = document.createElement('div');
    const [name, num] = b.text(o.episode).split('#');
    this.el.innerHTML = '';
    const a = document.createElement('span'); a.textContent = name;
    const n = document.createElement('span'); n.textContent = '#' + num; n.style.color = P.gold;
    this.el.append(a, n);
    Object.assign(this.el.style, {
      position: 'absolute', left: (o.left != null ? o.left : b.left) + 'px', top: (o.top != null ? o.top : b.top) + 'px',
      fontFamily: F.caption, fontWeight: '600', fontSize: (o.size || b.size) + 'px', letterSpacing: '3px',
      color: P.white, opacity: '0', textShadow: SHADOW,
      padding: '6px 14px 5px', borderLeft: `3px solid ${P.gold}`, background: 'rgba(5,9,20,0.35)',
    });
    layer(mountEl, 30).appendChild(this.el);
  }
  update(t) { this.el.style.opacity = visible(t, this.o) ? '1' : '0'; }
}

// ---------------------------------------------------------------- honesty / source label
export class HonestyLabelV2 {
  constructor(mountEl, o) {
    this.o = o;
    const H = PHONE2.honesty;
    this.el = document.createElement('div');
    Object.assign(this.el.style, {
      position: 'absolute', maxWidth: (o.width || 780) + 'px', fontFamily: F.caption, fontWeight: o.weight || '600',
      color: o.color || H.color, opacity: '0', textAlign: o.align || 'left', letterSpacing: '0.6px', textShadow: SHADOW,
    });
    if (o.right != null) this.el.style.right = o.right + 'px'; else this.el.style.left = (o.left != null ? o.left : H.left) + 'px';
    if (o.top != null) this.el.style.top = o.top + 'px'; else this.el.style.bottom = (o.bottom != null ? o.bottom : H.bottom) + 'px';
    const main = document.createElement('div');
    main.textContent = o.text;
    Object.assign(main.style, { fontSize: (o.size || H.size) + 'px', lineHeight: '1.15' });
    this.el.appendChild(main);
    if (o.source) {
      const s = document.createElement('div');
      s.textContent = o.source;
      Object.assign(s.style, { fontSize: H.subSize + 'px', lineHeight: '1.15', fontWeight: '600', marginTop: '2px' });
      this.el.appendChild(s);
    }
    layer(mountEl, 11).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    this.el.style.opacity = visible(t, o) ? String(env(t, o.start, o.end, o.fade || 0.3, o.fade || 0.3)) : '0';
  }
}

// ---------------------------------------------------------------- number readout
function group(i) { return i.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmt(v, k) {
  const s = Math.abs(v).toFixed(k.decimals || 0);
  const [i, f] = s.split('.');
  return (v < 0 && +s !== 0 ? '−' : '') + (k.prefix || '') + group(i) + (f ? '.' + f : '') + (k.suffix || '') + (k.unit ? ' ' + k.unit : '');
}
/**
 * overlay: { type:'numberReadout', start, end, top, left=90, width=900, align,
 *            label, size=150, labelSize=34, keys:[{ at, value, from?, dur=0.6,
 *            decimals, prefix, unit, state: 'normal'|'debit'|'credit', flash=0.9 }] }
 * debit: value + glow flash red (#FF4D4D) for `flash` s, then settles white.
 * credit: lands gold and stays gold.
 */
export class NumberReadoutV2 {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    Object.assign(this.el.style, {
      position: 'absolute', left: (o.left != null ? o.left : 90) + 'px', width: (o.width || 900) + 'px',
      top: (o.top || 380) + 'px', textAlign: o.align || 'center', opacity: '0',
    });
    this.labelEl = document.createElement('div');
    Object.assign(this.labelEl.style, {
      fontFamily: F.caption, fontWeight: '600', fontSize: (o.labelSize || 34) + 'px', letterSpacing: '5px',
      color: P.dim, textShadow: SHADOW, marginBottom: '2px',
    });
    this.labelEl.textContent = o.label || '';
    this.valueEl = document.createElement('div');
    Object.assign(this.valueEl.style, {
      fontFamily: F.caption, fontWeight: '700', fontSize: (o.size || 150) + 'px', lineHeight: '0.95',
      fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: P.white,
    });
    this.deltaEl = document.createElement('div');
    Object.assign(this.deltaEl.style, {
      fontFamily: F.caption, fontWeight: '700', fontSize: Math.round((o.size || 150) * 0.36) + 'px', letterSpacing: '1px',
      opacity: '0', marginTop: '4px', textShadow: SHADOW,
    });
    this.el.append(this.labelEl, this.valueEl, this.deltaEl);
    layer(mountEl, 14).appendChild(this.el);
    this.keys = (o.keys || []).slice().sort((a, b) => a.at - b.at);
    let prev = null;
    for (const k of this.keys) { k._from = k.from != null ? k.from : prev != null ? prev : k.value; prev = k.value; }
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, o.fade || 0.25, o.fade || 0.25));
    let k = this.keys[0];
    for (const kk of this.keys) { if (kk.at > t + 1e-9) break; k = kk; }
    const dur = k.dur != null ? k.dur : 0.6;
    const x = t < k.at ? 0 : clamp01((t - k.at) / dur);
    const p = 1 - (1 - x) * (1 - x);                         // power2.out (as the GSAP tween in v1)
    const v = k._from + (k.value - k._from) * p;
    this.valueEl.textContent = fmt(v, k);
    const st = k.state || 'normal';
    let color = P.white, glow = SHADOW, d = 0;
    if (st === 'debit' && t >= k.at) {
      d = 1 - clamp01((t - k.at - (k.flash || 0.9)) / 0.5);   // red, then settle back to white
      color = mixHex(P.white, P.red, d);
      glow = `${SHADOW}, 0 0 ${Math.round(40 * d)}px rgba(255,77,77,${(0.8 * d).toFixed(3)})`;
    } else if (st === 'credit' && t >= k.at) {
      d = clamp01((t - k.at) / 0.25);
      color = mixHex(P.white, P.gold, d);
      glow = `${SHADOW}, 0 0 ${Math.round(34 * d)}px ${P.goldGlow}`;
    }
    this.valueEl.style.color = color;
    this.valueEl.style.textShadow = glow;
    if (k.delta && t >= k.at) {
      this.deltaEl.textContent = k.delta;
      this.deltaEl.style.color = st === 'debit' ? P.red : P.gold;
      this.deltaEl.style.opacity = String(easeOut((t - k.at) / 0.25) * (st === 'debit' ? Math.max(0.0, d) : 1));
    } else this.deltaEl.style.opacity = '0';
  }
}
function mixHex(a, b, u) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((x, i) => Math.round(x + (pb[i] - x) * clamp01(u))).join(',')})`;
}

// ---------------------------------------------------------------- hook card (frame 1)
/**
 * overlay: { type:'hookCard', start=0, end, lines:[l1, l2], sub, top? }
 * Fully visible on frame 1 (no fade-in); exits over the last 0.35 s.
 * {braced} words in `sub` render gold; title lines are all gold.
 */
export class HookCard {
  constructor(mountEl, o) {
    this.o = { start: 0, ...o };
    const H = PHONE2.hook;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', left: '60px', right: '60px', top: (o.top || H.top) + 'px', textAlign: 'center' });
    this.title = document.createElement('div');
    Object.assign(this.title.style, {
      fontFamily: F.title, fontSize: (o.size || H.size) + 'px', lineHeight: String(H.lineHeight), color: P.gold,
      letterSpacing: '2px', whiteSpace: 'nowrap',
      textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 30px rgba(5,9,20,0.85), 0 0 60px rgba(255,182,39,0.28)',
    });
    for (const l of o.lines) { const d = document.createElement('div'); d.textContent = l; this.title.appendChild(d); }
    this.sub = document.createElement('div');
    Object.assign(this.sub.style, {
      margin: '18px auto 0', maxWidth: (o.subWidth || 820) + 'px', fontFamily: F.caption, fontWeight: '700', fontSize: (o.subSize || H.subSize) + 'px', lineHeight: '1.15',
      letterSpacing: '1.5px', textTransform: 'uppercase', color: P.white, textShadow: SHADOW,
    });
    for (const part of String(o.sub || '').split(/(\{[^}]*\}|\|)/)) {
      if (!part) continue;
      if (part === '|') { this.sub.appendChild(document.createElement('br')); continue; }   // '|' = explicit line break
      const s = document.createElement('span');
      if (part[0] === '{') { s.textContent = part.slice(1, -1); s.style.color = P.gold; } else s.textContent = part;
      this.sub.appendChild(s);
    }
    this.el.append(this.title, this.sub);
    layer(mountEl, 20).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (t < o.start || t > o.end) { this.el.style.opacity = '0'; return; }
    const out = clamp01((t - (o.end - 0.35)) / 0.35);
    this.el.style.opacity = String(1 - out);
    this.el.style.transform = `translateY(${(-30 * out).toFixed(2)}px) scale(${(1 + 0.012 * clamp01(t / Math.max(0.01, o.end))).toFixed(5)})`;
  }
}

// ---------------------------------------------------------------- running clock
/**
 * overlay: { type:'runClock', start, end, keys:[{t, v, ease?}], label:'Timings illustrative', stopAt? }
 * Gold tabular digits + small "s", top-right; honesty label under it.
 * After `stopAt` (story value 2.00) the digits pulse once to mark the stop.
 */
export class RunClock {
  constructor(mountEl, o) {
    this.o = o;
    const C = PHONE2.clock;
    this.value = track(o.keys.map((k) => ({ ease: 'linear', ...k })));
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', right: (o.right != null ? o.right : C.right) + 'px', top: (o.top != null ? o.top : C.top) + 'px', textAlign: 'right', opacity: '0' });
    this.num = document.createElement('div');
    Object.assign(this.num.style, {
      fontFamily: F.caption, fontWeight: '700', fontSize: C.size + 'px', lineHeight: '1', color: P.gold,
      fontVariantNumeric: 'tabular-nums', letterSpacing: '1px', textShadow: `${SHADOW}, 0 0 24px rgba(255,182,39,0.35)`,
      transformOrigin: '100% 50%',
    });
    this.digits = document.createElement('span');
    const s = document.createElement('span');
    s.textContent = ' s';
    Object.assign(s.style, { fontSize: C.unitSize + 'px', color: P.white, fontWeight: '600', letterSpacing: '0' });
    this.num.append(this.digits, s);
    this.label = document.createElement('div');
    this.label.textContent = o.label || 'Timings illustrative';
    Object.assign(this.label.style, {
      fontFamily: F.caption, fontWeight: '600', fontSize: C.labelSize + 'px', color: PHONE2.honesty.color,
      letterSpacing: '0.6px', marginTop: '4px', textShadow: SHADOW,
    });
    this.el.append(this.num, this.label);
    layer(mountEl, 30).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.25, 0.3));
    const v = this.value(t);
    this.digits.textContent = v.toFixed(2);
    const pulse = o.stopAt != null && t >= o.stopAt ? Math.sin(Math.PI * clamp01((t - o.stopAt) / 0.45)) : 0;
    this.num.style.transform = `scale(${(1 + 0.12 * pulse).toFixed(4)})`;
  }
}

// ---------------------------------------------------------------- end signature
/**
 * overlay: { type:'seriesSignature', beats:B, sub }  — starts ON the VO
 * signature line (beats[signature.beat].start) and runs to the end. Same
 * motion as v1 (words 0.08 stagger, underline 0.55-1.05, sub 1.00-1.40,
 * slow 4 % push); the card is a navy scrim, so the scene stays visible behind.
 */
export class SeriesSignatureV2 {
  constructor(mountEl, o, octx) {
    const S = (octx && octx.series || PHONE2).signature;
    const start = o.start != null ? o.start : o.beats[S.beat].start;
    this.o = { ...o, start, end: o.end != null ? o.end : 1e9 };
    this.root = document.createElement('div');
    Object.assign(this.root.style, {
      position: 'absolute', inset: '0', opacity: '0',
      background: 'radial-gradient(ellipse at 50% 44%, rgba(11,21,48,0.62) 0%, rgba(5,9,20,0.86) 70%)',
    });
    layer(mountEl, 9).appendChild(this.root);
    this.block = document.createElement('div');
    Object.assign(this.block.style, {
      position: 'absolute', left: '100px', width: '800px', top: '560px', textAlign: 'center',
      fontFamily: F.title, fontSize: '128px', lineHeight: '0.95', color: P.white, letterSpacing: '1px', transformOrigin: '50% 50%',
      textShadow: SHADOW,
    });
    this.root.appendChild(this.block);
    if (S.left != null) { this.block.style.left = S.left + 'px'; this.block.style.width = S.width + 'px'; }
    const lines = S.lines && !o.text ? S.lines : null;       // explicit line breaks (Hidden Tech: two deliberate lines)
    const words = lines ? lines.join(' ').split(' ') : (o.text || S.text).split(' ');
    const breakBefore = new Set(); if (lines) { let n = 0; for (const l of lines) { breakBefore.add(n); n += l.split(' ').length; } }
    this.words = words.map((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      Object.assign(s.style, { display: 'inline-block', marginRight: i < words.length - 1 ? '0.22em' : '0', opacity: '0', position: 'relative' });
      if (S.underline.test(w)) {
        s.style.color = P.gold;
        this.under = document.createElement('div');
        Object.assign(this.under.style, { position: 'absolute', left: '0', bottom: '2px', height: '9px', width: '100%', background: P.gold, borderRadius: '5px', transformOrigin: '0 50%', transform: 'scaleX(0)', boxShadow: `0 0 18px ${P.goldGlow}` });
        s.appendChild(this.under);
      }
      if (lines && i > 0 && breakBefore.has(i)) this.block.appendChild(document.createElement('br'));
      this.block.appendChild(s);
      return s;
    });
    const sub = o.sub || S.sub;   // PHONE2 has no default sub: its episodes pass their own
    if (sub) {
      this.sub = document.createElement('div');
      this.sub.textContent = sub;
      Object.assign(this.sub.style, { marginTop: '46px', ...(S.subWidth ? { maxWidth: S.subWidth + 'px', marginLeft: 'auto', marginRight: 'auto' } : {}), fontFamily: F.caption, fontWeight: '700', fontSize: '56px', lineHeight: '1.1', letterSpacing: '0.5px', opacity: '0' });
      this.block.appendChild(this.sub);
    }
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.root.style.opacity = '0'; return; }
    const lt = t - o.start;
    this.root.style.opacity = String(clamp01(lt / 0.2));
    this.words.forEach((w, i) => {
      const p = easeOut((lt - i * 0.08) / 0.3);
      w.style.opacity = String(p);
      w.style.transform = `translateY(${(40 * (1 - p)).toFixed(2)}px)`;
    });
    if (this.under) this.under.style.transform = `scaleX(${easeOut((lt - 0.55) / 0.5).toFixed(4)})`;
    if (this.sub) {
      const q = easeOut((lt - 1.0) / 0.4);
      this.sub.style.opacity = String(q);
      this.sub.style.transform = `translateY(${(24 * (1 - q)).toFixed(2)}px)`;
    }
    this.block.style.transform = `scale(${(1 + 0.04 * clamp01(lt / Math.max(0.001, o.end - o.start))).toFixed(5)})`;
  }
}

/** screen-edge flash (debit = red). overlay: { type:'edgeFlash', at, dur=0.7, color } */
export class EdgeFlash {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', inset: '0', opacity: '0', boxShadow: `inset 0 0 220px 40px ${o.color || P.red}` });
    layer(mountEl, 8).appendChild(this.el);
  }
  update(t) {
    const o = this.o, d = o.dur || 0.7;
    const x = (t - o.at) / d;
    this.el.style.opacity = x < 0 || x > 1 ? '0' : String((0.55 * Math.min(1, x / 0.12) * (1 - easeOut(x))).toFixed(4));
  }
}

export const OVERLAYS = {
  seriesBadge: SeriesBadgeV2, honestyLabel: HonestyLabelV2, numberReadout: NumberReadoutV2,
  hookCard: HookCard, runClock: RunClock, seriesSignature: SeriesSignatureV2, edgeFlash: EdgeFlash,
  flash: null, barCompare: null,
};

/** full-frame flash (the L2 freeze). overlay: { type:'flash', at, dur=0.45, color='#fff', peak=0.85 } */
export class Flash {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', inset: '0', opacity: '0', background: o.color || '#ffffff' });
    layer(mountEl, 8).appendChild(this.el);
  }
  update(t) {
    const o = this.o, x = (t - o.at) / (o.dur || 0.45);
    this.el.style.opacity = x < 0 || x > 1 ? '0' : String(((o.peak || 0.85) * Math.pow(1 - x, 2)).toFixed(4));
  }
}

/**
 * S12 two-bar comparison (big, centred). overlay: { type:'barCompare', start, end, top,
 *   left = 108, width = 822, bars: [{ label, value?, grow:[t0, t1], gold?, hero?: {from, to, unit, prefix, size, countDur} }] }
 * Bars span ~76 % of the frame (to x = 930: clear of the right-rail buttons). Both
 * reach the same length (the same number of payments): 'the whole year' fills slowly,
 * 'today' snaps across while its hero counter (Bebas, hook scale) counts up.
 */
export class BarCompare {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    // feathered navy bed (no box) so the bars read over the bright spark field
    Object.assign(this.el.style, { position: 'absolute', left: ((o.left || 108) - 60) + 'px', width: (o.width || 822) + 'px', top: ((o.top || 360) - 50) + 'px', opacity: '0', padding: '50px 60px',
      background: 'radial-gradient(ellipse 72% 66% at 50% 50%, rgba(5,9,20,0.78) 0%, rgba(5,9,20,0.55) 55%, rgba(5,9,20,0) 100%)' });
    this.rows = o.bars.map((b) => {
      const row = document.createElement('div'); row.style.marginBottom = '38px';
      const lab = document.createElement('div');
      lab.textContent = b.label;
      Object.assign(lab.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '46px', color: P.white, letterSpacing: '1.5px', textShadow: SHADOW, marginBottom: '12px' });
      const track = document.createElement('div');
      Object.assign(track.style, { height: '92px', width: '100%', background: 'rgba(214,224,240,0.12)', borderRadius: '12px', overflow: 'hidden', boxShadow: 'inset 0 0 0 2px rgba(214,224,240,0.18)' });
      const bar = document.createElement('div');
      Object.assign(bar.style, { height: '100%', width: '0%', borderRadius: '12px', background: b.gold ? P.gold : 'rgba(214,224,240,0.88)', boxShadow: b.gold ? '0 0 34px ' + P.goldGlow : 'none' });
      track.appendChild(bar);
      row.append(lab, track);
      let val = null, hero = null;
      if (b.value) {
        val = document.createElement('div'); val.textContent = b.value;
        Object.assign(val.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '54px', color: P.white, textShadow: SHADOW, marginTop: '10px', opacity: '0' });
        row.appendChild(val);
      }
      if (b.hero) {
        hero = document.createElement('div');
        Object.assign(hero.style, { fontFamily: F.title, fontSize: (b.hero.size || 170) + 'px', lineHeight: '0.95', color: P.gold, textAlign: 'center', marginTop: '18px', opacity: '0', letterSpacing: '2px',
          textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 30px rgba(5,9,20,0.85), 0 0 60px rgba(255,182,39,0.35)' });
        row.appendChild(hero);
      }
      this.el.appendChild(row);
      return { b, bar, val, hero };
    });
    layer(mountEl, 14).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.3, 0.3));
    for (const r of this.rows) {
      const [a, b] = r.b.grow;
      const lin = clamp01((t - a) / Math.max(0.01, b - a));
      const p = r.b.gold ? easeOut(lin) : lin;   // the year crawls linearly, today snaps
      r.bar.style.width = (100 * p).toFixed(2) + '%';
      if (r.val) r.val.style.opacity = String(clamp01((t - b + 0.1) / 0.3));
      if (r.hero) {
        const h = r.b.hero, q = easeOut(clamp01((t - a) / Math.max(0.01, h.countDur || b - a)));
        r.hero.style.opacity = String(clamp01((t - a + 0.05) / 0.2));
        r.hero.textContent = (h.prefix || '') + Math.round(h.from + (h.to - h.from) * q) + (h.unit || '');
        r.hero.style.transform = 'scale(' + (1 + 0.06 * Math.sin(Math.PI * clamp01((t - b) / 0.35))).toFixed(4) + ')';
      }
    }
  }
}

/**
 * HERO STAT — a huge gold Bebas number that counts up (S11), hook-title scale.
 * overlay: { type:'heroStat', start, end, top = 400, value, from = 0, dur = 1.2,
 *   decimals = 0, prefix = '', suffix = '', unit = '', size = 190, unitSize = 96, label? }
 * Centred in the upper-middle zone; the number pops slightly when it lands.
 */
export class HeroStat {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', left: '20px', right: '20px', top: ((o.top || 400) - 60) + 'px', textAlign: 'center', opacity: '0', transformOrigin: '50% 50%', padding: '60px 40px',
      background: 'radial-gradient(ellipse 62% 60% at 50% 50%, rgba(5,9,20,0.8) 0%, rgba(5,9,20,0.55) 50%, rgba(5,9,20,0) 100%)' });   // feathered bed, no box
    if (o.label) {
      const l = document.createElement('div'); l.textContent = o.label;
      Object.assign(l.style, { fontFamily: F.caption, fontWeight: '700', fontSize: '40px', letterSpacing: '6px', color: P.dim, textShadow: SHADOW, marginBottom: '4px' });
      this.el.appendChild(l);
    }
    this.num = document.createElement('div');
    Object.assign(this.num.style, { fontFamily: F.title, fontSize: (o.size || 190) + 'px', lineHeight: '0.9', color: P.gold, letterSpacing: '2px', whiteSpace: 'nowrap',
      textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 30px rgba(5,9,20,0.85), 0 0 70px rgba(255,182,39,0.4)' });
    this.unit = document.createElement('div'); this.unit.textContent = o.unit || '';
    Object.assign(this.unit.style, { fontFamily: F.title, fontSize: (o.unitSize || 96) + 'px', lineHeight: '0.95', color: P.gold, letterSpacing: '3px',
      textShadow: '0 4px 6px rgba(5,9,20,0.9), 0 0 24px rgba(5,9,20,0.85)' });
    this.el.append(this.num, this.unit);
    layer(mountEl, 15).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    this.el.style.opacity = String(env(t, o.start, o.end, 0.2, 0.3));
    const dur = o.dur || 1.2, q = easeOut(clamp01((t - o.start) / dur));
    const v = (o.from || 0) + (o.value - (o.from || 0)) * q;
    const s = v.toFixed(o.decimals || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    this.num.textContent = (o.prefix || '') + s + (q >= 1 ? (o.suffix || '') : '');
    const pop = Math.sin(Math.PI * clamp01((t - o.start - dur) / 0.35));
    this.el.style.transform = 'scale(' + ((0.9 + 0.1 * easeOut(clamp01((t - o.start) / 0.3))) * (1 + 0.05 * pop)).toFixed(4) + ')';
  }
}

/**
 * POP TEXT — the payoff ("₹20 RECEIVED"): scale-in with overshoot + a short gold
 * glow pulse, full brightness, then holds. overlay: { type:'popText', start, end, top, text ('|' = line break), size = 200 }
 */
export class PopText {
  constructor(mountEl, o) {
    this.o = o;
    this.el = document.createElement('div');
    Object.assign(this.el.style, { position: 'absolute', left: '40px', right: '40px', top: (o.top || 420) + 'px', textAlign: 'center', opacity: '0', transformOrigin: '50% 60%' });
    this.t = document.createElement('div');
    Object.assign(this.t.style, { fontFamily: F.title, fontSize: (o.size || 200) + 'px', lineHeight: '0.88', color: P.gold, letterSpacing: '2px' });
    for (const line of String(o.text).split('|')) { const d = document.createElement('div'); d.textContent = line; this.t.appendChild(d); }
    this.el.appendChild(this.t);
    layer(mountEl, 16).appendChild(this.el);
  }
  update(t) {
    const o = this.o;
    if (!visible(t, o)) { this.el.style.opacity = '0'; return; }
    const lt = t - o.start, x = clamp01(lt / 0.32);
    const back = 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);     // easeOutBack
    this.el.style.opacity = String(Math.min(clamp01(lt / 0.08), clamp01((o.end - t) / 0.3)));
    this.el.style.transform = 'scale(' + (0.55 + 0.45 * back).toFixed(4) + ')';
    const g = Math.max(0, Math.sin(Math.PI * clamp01((lt - 0.15) / 0.6)));           // one glow pulse
    this.t.style.textShadow = '0 4px 6px rgba(5,9,20,0.9), 0 0 26px rgba(5,9,20,0.75), 0 0 ' + Math.round(40 + 70 * g) + 'px rgba(255,182,39,' + (0.35 + 0.55 * g).toFixed(3) + ')';
  }
}
OVERLAYS.flash = Flash;
OVERLAYS.barCompare = BarCompare;
OVERLAYS.heroStat = HeroStat;
OVERLAYS.popText = PopText;
