/*
 * Animated atmosphere/gas-composition overlay — GENERIC, reusable across
 * any segment that needs to show mixture ratios shifting over time (not
 * specific to Earth's early atmosphere). Same overlay contract as every
 * other diagram panel (rig/gps-disruption-diagram.js, rig/nearest-diagram.js):
 * a near-opaque panel, deterministic `update(t)`, no timers, hand-drawn SVG
 * (no chart library).
 *
 * opts:
 *   start, end, fade?(0.4)   standard overlay envelope
 *   title?('ATMOSPHERE')
 *   style?('bar'|'pie')      default 'bar'
 *   gases: [{ key, label, color }]           order = draw/legend order
 *   keyframes: [{ at, values: { key: share, ... } }]
 *     `at` is SECONDS SINCE `start` (not absolute timeline time) so the
 *     same opts.keyframes list means the same thing regardless of where
 *     this overlay is placed on a config's timeline. Before the first
 *     keyframe / after the last, the nearest keyframe's values hold.
 *     Between two keyframes, each gas's share is linearly interpolated.
 *   independent?(false)      NON-BREAKING ADDITIVE OPT (bar style only —
 *     default false leaves every existing config byte-identical). Default
 *     false: `values` need not sum to 1 — shares are NORMALIZED across
 *     `gases` at draw time (a composition chart: bars are relative shares
 *     of a whole, growing one shrinks the others). true: each gas's value
 *     is used directly as its OWN bar-height fraction (clamped 0..1), not
 *     normalized against the others — for a chart where bars grow
 *     independently and don't represent parts of a whole (e.g. the tickle
 *     Short's "ticklishness by delay condition" chart, where bar 2 growing
 *     shouldn't shrink bar 1).
 *   hideLabels?(false)       NON-BREAKING ADDITIVE OPT: suppress the "0%"-
 *     style value label above each bar (bar style only) — for a chart that
 *     must show no numeric values (e.g. an illustrative/qualitative chart).
 *   yLabel?(none)            NON-BREAKING ADDITIVE OPT: a small vertical
 *     axis label along the left edge of the bar track (bar style only) —
 *     e.g. "TICKLISHNESS". This module draws no y-axis ticks in either
 *     mode (only the gas label under each bar), so "no y-axis ticks" needs
 *     no separate opt.
 *   sizeScale?(1)            NON-BREAKING ADDITIVE OPT: shrinks the whole
 *     fit-to-frame card by this factor (still anchored top:7%) — for a
 *     beat where the chart needs to coexist with something else visible
 *     around/behind it, not occupy the whole frame alone.
 *   top?('7%')               NON-BREAKING ADDITIVE OPT: the card's top anchor
 *     (default '7%', unchanged for every existing config) — for a frame
 *     whose top-left corner is already taken (e.g. the yawn Short's
 *     counter pill).
 *   cardHeight?(1180), trackBottom?(760), barWidth?(120), titleFontScale?(1),
 *   citationFontScale?(labelFontScale), shiftX?(0 px)
 *                            NON-BREAKING ADDITIVE OPTS (bar style; defaults
 *     reproduce the original card exactly). A shorter card with no empty
 *     lower half, wider bars (which spreads the under-bar labels apart),
 *     bigger title/footnote text, and a horizontal nudge of the whole card.
 *   labelFontScale?(1)       NON-BREAKING ADDITIVE OPT (bar style only):
 *     multiplies ONLY the gas-label and yLabel font sizes, independent of
 *     `sizeScale` — a phone-scale (360x640) legibility check found those
 *     two text elements unreadable at sizeScale ~0.48 while the title
 *     stayed legible; this scales the small text up without re-enlarging
 *     the whole card (which would re-occlude whatever's behind it).
 *   keyframes[].highlight?   NON-BREAKING ADDITIVE per-keyframe field
 *     (bar style only): a gas INDEX to visually highlight (bright glowing
 *     outline) once this keyframe is reached, replacing a separate
 *     "0 MS"/"100 MS"/"200 MS"-style text label duplicating the gas's own
 *     under-bar label — the highlight IS the "which one is active" cue.
 *     Holds until the next keyframe with its own `highlight` is reached.
 *   citation?(none)          NON-BREAKING ADDITIVE OPT: a small caption
 *     line drawn BELOW the card (not inside it, so it can't overlap the
 *     bars/labels), visible for this overlay's entire [start,end] — for a
 *     "chart is illustrative" attribution that shouldn't fade in/out with
 *     individual bars.
 *
 * SIZING: fit-to-frame, bounded by whichever of the mount frame's width or
 * height is actually tighter for this card's own 900:1180 aspect ratio —
 * safe in both a portrait and a landscape config (see the constructor).
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };

  function lerp(a, b, x) { return a + (b - a) * x; }

  // shares -> normalized fractions summing to 1 (order = gases order)
  function normalize(gases, values) {
    const raw = gases.map((g) => Math.max(0, values[g.key] || 0));
    const total = raw.reduce((a, b) => a + b, 0) || 1;
    return raw.map((v) => v / total);
  }

  // independent mode: each value stands alone as its own bar-height
  // fraction (clamped 0..1) — NOT redistributed against the other gases.
  function clampEach(gases, values) {
    return gases.map((g) => Math.max(0, Math.min(1, values[g.key] || 0)));
  }

  // interpolate opts.keyframes at local progress `p` (seconds since start)
  function sampleValues(gases, keyframes, p, independent) {
    const shape = independent ? clampEach : normalize;
    if (!keyframes.length) return gases.map(() => 0);
    if (p <= keyframes[0].at) return shape(gases, keyframes[0].values);
    const last = keyframes[keyframes.length - 1];
    if (p >= last.at) return shape(gases, last.values);
    let i = 0;
    while (i < keyframes.length - 1 && keyframes[i + 1].at < p) i++;
    const a = keyframes[i], b = keyframes[i + 1];
    const span = Math.max(0.0001, b.at - a.at);
    const x = (p - a.at) / span;
    const av = shape(gases, a.values);
    const bv = shape(gases, b.values);
    return av.map((v, k) => lerp(v, bv[k], x));
  }

  class AtmosphereCompositionDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.4, title: 'ATMOSPHERE', style: 'bar', gases: [], keyframes: [],
        independent: false, hideLabels: false, yLabel: null, sizeScale: 1, labelFontScale: 1, top: '7%',
        cardHeight: 1180, trackBottom: 760, barWidth: 120, titleFontScale: 1, citationFontScale: null, shiftX: 0,
      }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: o.top,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
        transform: o.shiftX ? `translateX(${o.shiftX}px)` : '',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = o.cardHeight, CX = 450;
      // FIT-TO-FRAME sizing: `width: 92%` (of the frame) alone is only
      // safe when the frame is narrower than it is tall — the card's own
      // aspect ratio (900:1180, portrait) then makes WIDTH the binding
      // constraint and the resulting height comfortably fits underneath.
      // In a landscape frame (1920x1080) that stops being true: 92% of
      // 1920 is 1766px wide, and preserving the 900:1180 aspect ratio at
      // that width makes the card ~2316px TALL — more than double the
      // frame's own height, pushing everything below the title (all 4
      // bars + every percent/gas label) off the bottom edge (confirmed via
      // real getBoundingClientRect() measurements: the "0%"/"CO2"/etc.
      // labels rendered at screenTop ~1578-1717px against a 1080px-tall
      // viewport). Fix: compute BOTH candidate widths (one from the frame
      // width budget, one BACKED OUT of a frame height budget via the
      // card's own aspect ratio) and take whichever is smaller, so the
      // card is always bounded by whichever dimension is actually tight —
      // exactly the "contain" sizing an <img>/<svg> width-percentage alone
      // doesn't give you. Measured off `mountEl` (the full-stage `ui`
      // container), not guessed, same "measure, don't guess" approach
      // rig/photo-panel.js's own FILL-mode box sizing already uses.
      const stageRect = mountEl.getBoundingClientRect();
      const cardAspect = H / W; // height per unit width, from the viewBox
      const widthBudget = stageRect.width * 0.92;
      // 68% of frame height: leaves headroom above (this card's own
      // top:7%) and below (caption-scrim clearance) — same proportion of
      // available height a 92%-of-width card already occupies in the
      // portrait case (994/1920 of a 1080x1920 frame's height ≈ 0.68 of
      // WIDTH there, not height — this is a separate, independently-tuned
      // budget for when height is the binding dimension, not a derived
      // value).
      const heightBudget = (stageRect.height * 0.68) / cardAspect;
      // sizeScale: NON-BREAKING ADDITIVE OPT (default 1 — every existing
      // config byte-identical). <1 shrinks the whole card proportionally
      // (still fit-to-frame first, then scaled down) — for a beat that
      // needs the chart to coexist with something else visible behind/
      // around it (e.g. the tickle Short's beat 3: the chart runs
      // alongside rig/robotic-tickle-scene.js's arms, not alone).
      const svgWidthPx = Math.max(1, Math.min(widthBudget, heightBudget)) * (o.sizeScale || 1);
      const svg = el('svg', { width: svgWidthPx + 'px', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);
      svg.appendChild(el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(5,8,18,0.95)', stroke: 'rgba(255,255,255,0.16)', 'stroke-width': 2,
      }));

      const text = (x, y, value, size, fill, anchor, weight) => {
        const n = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': size, 'font-weight': weight || 800, fill: fill || '#fff', 'letter-spacing': 1,
        });
        n.textContent = value;
        svg.appendChild(n);
        return n;
      };

      text(CX, 40 + 28 * o.titleFontScale, o.title, 36 * o.titleFontScale, '#fff', 'middle', 900);

      const gases = o.gases;
      this.bars = null;
      this.pctLabels = null;
      this.pieSlices = null;
      this.pieLabels = null;

      if (o.style === 'pie') {
        const pc = { x: CX, y: 470, r: 260 };
        this.pie = pc;
        this.pieSlices = gases.map((g) => {
          const p = el('path', { fill: g.color, stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 1.5 });
          svg.appendChild(p);
          return p;
        });
        this.pieLabels = gases.map((g, i) => text(0, 0, '', 22, '#0a0a12', 'middle', 900));

        // legend below the pie
        gases.forEach((g, i) => {
          const ly = 800 + i * 54;
          svg.appendChild(el('rect', { x: 200, y: ly - 24, width: 30, height: 30, rx: 6, fill: g.color }));
          text(246, ly - 1, g.label, 26, 'rgba(255,255,255,0.9)', 'start', 700);
        });
        this.legendPct = gases.map((g, i) => text(700, 800 + i * 54 - 1, '', 26, '#fff', 'end', 900));
      } else {
        // bar chart: one vertical bar per gas, height = share
        const trackTop = 200, trackBottom = o.trackBottom, trackH = trackBottom - trackTop;
        const n = gases.length;
        const barW = o.barWidth;
        const gap = (W - n * barW) / (n + 1);
        this.trackTop = trackTop;
        this.trackH = trackH;
        this.bars = gases.map((g, i) => {
          const x = gap + i * (barW + gap);
          svg.appendChild(el('rect', { x, y: trackTop, width: barW, height: trackH, rx: 8, fill: 'rgba(255,255,255,0.06)' }));
          const bar = el('rect', { x, y: trackBottom, width: barW, height: 0, rx: 8, fill: g.color });
          svg.appendChild(bar);
          // highlight ring: a bright outline around the WHOLE track,
          // shown only for the currently-active gas (see keyframes[].
          // highlight) — a glowing border reads as "this one, right now"
          // without a redundant text label duplicating the gas's own
          // under-bar name.
          const ring = el('rect', {
            x: x - 6, y: trackTop - 6, width: barW + 12, height: trackH + 12, rx: 12,
            fill: 'none', stroke: g.color, 'stroke-width': 5, opacity: 0,
          });
          svg.appendChild(ring);
          return { node: bar, ring, x, w: barW };
        });
        // hideLabels: no numeric value above each bar (e.g. an
        // illustrative-only chart that must show no numbers) — pctLabels
        // stays null, guarded in update() below.
        this.pctLabels = o.hideLabels ? null : gases.map((g, i) => {
          const x = gap + i * (barW + gap) + barW / 2;
          return text(x, trackBottom + 34, '0%', 26, '#fff', 'middle', 900);
        });
        gases.forEach((g, i) => {
          const x = gap + i * (barW + gap) + barW / 2;
          text(x, trackBottom + 70, g.label, 22 * o.labelFontScale, 'rgba(255,255,255,0.78)', 'middle', 700);
        });
        // optional small vertical axis label along the left edge of the
        // track (e.g. "TICKLISHNESS") — this module draws no y-axis ticks
        // in either mode, so there's nothing else to suppress there.
        if (o.yLabel) {
          const ylab = text(0, 0, o.yLabel, 20 * o.labelFontScale, 'rgba(255,255,255,0.7)', 'middle', 800);
          ylab.setAttribute('transform', `translate(${gap * 0.42}, ${trackTop + trackH / 2}) rotate(-90)`);
          ylab.setAttribute('letter-spacing', '2');
          svg.appendChild(ylab);
        }
      }

      // citation: a plain HTML line BELOW the svg card (root is now a
      // column flex, so this just stacks under it in normal flow) —
      // visible for the whole overlay duration, not tied to any keyframe.
      this.citationEl = null;
      if (o.citation) {
        this.citationEl = document.createElement('div');
        Object.assign(this.citationEl.style, {
          marginTop: '14px', maxWidth: (svgWidthPx) + 'px',
          fontFamily: 'Arial, "Segoe UI", sans-serif', fontWeight: '700',
          fontSize: (15 * (o.citationFontScale != null ? o.citationFontScale : o.labelFontScale)) + 'px', color: 'rgba(255,255,255,0.65)',
          textAlign: 'center', textShadow: '0 2px 8px rgba(0,0,0,0.9)',
        });
        this.citationEl.textContent = o.citation;
        this.root.appendChild(this.citationEl);
      }

      this.svg = svg;
      this.update(0);
    }

    update(t) {
      const { start, end, fade, gases, keyframes, style, independent } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      const p = Math.max(0, t - start);
      const shares = sampleValues(gases, keyframes, p, independent);

      if (style === 'pie') {
        const { x: cx, y: cy, r } = this.pie;
        let a0 = -Math.PI / 2;
        shares.forEach((s, i) => {
          const a1 = a0 + s * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
          const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
          const d = s <= 0.0005
            ? ''
            : `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
          this.pieSlices[i].setAttribute('d', d);
          const mid = (a0 + a1) / 2;
          const lr = r * 0.62;
          const lx = cx + lr * Math.cos(mid), ly = cy + lr * Math.sin(mid);
          const pct = Math.round(s * 100);
          this.pieLabels[i].setAttribute('x', lx.toFixed(1));
          this.pieLabels[i].setAttribute('y', (ly + 8).toFixed(1));
          this.pieLabels[i].textContent = pct >= 6 ? pct + '%' : '';
          this.legendPct[i].textContent = pct + '%';
          a0 = a1;
        });
      } else {
        shares.forEach((s, i) => {
          const bar = this.bars[i];
          const h = s * this.trackH;
          bar.node.setAttribute('height', h.toFixed(1));
          bar.node.setAttribute('y', (this.trackTop + this.trackH - h).toFixed(1));
          if (this.pctLabels) this.pctLabels[i].textContent = Math.round(s * 100) + '%';
        });
        // highlight ring: whichever gas index the LAST-REACHED keyframe
        // (with its own `highlight` field) named — holds until the next
        // one. Pure function of p, same "no timer/state" contract as the
        // rest of this module.
        let activeIndex = -1;
        for (const kf of keyframes) {
          if (kf.at <= p && kf.highlight != null) activeIndex = kf.highlight;
        }
        this.bars.forEach((bar, i) => {
          if (bar.ring) bar.ring.setAttribute('opacity', i === activeIndex ? '1' : '0');
        });
      }
    }
  }

  global.SR.AtmosphereCompositionDiagram = AtmosphereCompositionDiagram;
})(window);
