/*
 * FINGER CUTAWAY DIAGRAM — this Short's ONE new overlay module, built for
 * config/why-do-your-fingers-wrinkle-in-water-footage.js's mechanism beat.
 * No real footage exists for "blood vessels constricting under skin," so
 * (per the tickle/spicy precedent — rig/capsaicin-thermometer-diagram.js)
 * this beat is a stylized 2D/SVG cutaway instead: same overlay contract as
 * every other diagram panel in this rig (a near-opaque rounded card,
 * deterministic `update(t)`, no timers, no chart library).
 *
 * SURVEYED FIRST: every existing diagram overlay (capsaicin-thermometer,
 * ring-diagram, gps-disruption, atmosphere-composition/atp-comparison) is
 * hardcoded to its own video's content, not actually generic — confirmed
 * by reading each one. This is therefore a genuinely new module, not a
 * misuse of an unrelated one (user-approved after that survey).
 *
 * DELIBERATELY DISTINCT from the 3D version's mechanism beat (same user
 * instruction as this file's approval) — cool clinical line-art palette
 * (teal/white on dark) instead of the 3D build's warm lit skin, and a
 * flat SIDE-PROFILE cross-section instead of a rendered 3D cutaway sphere.
 * The two builds should look nothing alike.
 *
 * CONTENT (side-profile cross-section of a fingertip):
 *   - outer skin outline — a rounded-tip profile silhouette.
 *   - one vessel (wavy tube) beneath the surface, running the length of
 *     the finger, whose RADIUS shrinks over time (`constrictAt`) — the
 *     "nerves trigger... to narrow" beat.
 *   - a thin nerve line from the base to the vessel with a travelling
 *     pulse dot (closed-form cyclePos, same idiom as every 3D body in
 *     this rig's proton/signal populations) — "nerves trigger".
 *   - the skin outline itself gains evenly-spaced ridges near the tip as
 *     `grooveProgress` rises — "pulls the skin down... forming channels".
 *
 * GROOVE MATH — kept to the SAME insight the 3D build's Stage 1 pass
 * proved out (see rig/finger-wrinkle.js's header): ridge amplitude is a
 * function of ARC-LENGTH FROM THE TIP ONLY, no per-ridge random jitter.
 * In 3D that was "colatitude only, no phi wobble" to avoid a jagged pole;
 * the 2D analog of "phi" would be jittering each ridge's phase/amplitude
 * independently, which would make the profile line self-intersect/look
 * torn at a flat SVG stroke width — a pure function of arc-length keeps
 * every ridge identically shaped, just shifted along the outline, which
 * stays a single smooth (if wavy) stroke at any progress value.
 *
 * opts:
 *   start, end, fade?(0.08 — hard cut, matches the footage panels' cuts)
 *   constrictAt     absolute second the vessel starts narrowing
 *   constrictDur?(2.5)  seconds for the constriction to complete
 *   grooveAt        absolute second ridges start forming (usually same
 *                   beat, slightly after constrictAt — vessels narrow
 *                   first, then skin follows, matching the VO's own order)
 *   grooveDur?(2.5)
 *   nerveSpeed?(0.8)  pulse cycles/sec
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  const lerp = (a, b, x) => a + (b - a) * x;

  // Precomputed profile: a chain of points from the base (arcT=0) to the
  // rounded tip and back down the other side (arcT=1 at the far base),
  // parameterized by arc-length fraction so groove ridges are a pure
  // function of position along the outline, not of (x,y) directly.
  function buildProfilePoints(cx, tipY, baseY, halfWidth, n) {
    const pts = [];
    // straight run down the near side (base -> shoulder), then a
    // half-ellipse rounded tip, then straight back up the far side.
    const shoulderY = tipY + halfWidth * 1.3;
    for (let i = 0; i <= n; i++) {
      const u = i / n; // 0..1 across the WHOLE outline (near side -> tip -> far side)
      let x, y, arcFromTip;
      if (u < 0.32) {
        const p = u / 0.32;
        x = cx - halfWidth;
        y = lerp(baseY, shoulderY, p);
        arcFromTip = 1 - p; // 1 at base, ~0.68 at shoulder... normalized below
      } else if (u < 0.68) {
        // half-ellipse rounded tip: angle sweeps 180(left shoulder) ->
        // 90(top, the tip point) -> 0(right shoulder)
        const p = (u - 0.32) / 0.36; // 0..1 across the tip arc
        const ang = Math.PI - p * Math.PI;
        x = cx + halfWidth * Math.cos(ang);
        y = tipY + halfWidth * (1 - Math.sin(ang));
        arcFromTip = Math.abs(p - 0.5) * 2; // 0 at top-dead-centre, 1 at shoulders
      } else {
        const p = (u - 0.68) / 0.32;
        x = cx + halfWidth;
        y = lerp(shoulderY, baseY, p);
        arcFromTip = p;
      }
      pts.push({ x, y, arcFromTip: clamp01(arcFromTip) });
    }
    return pts;
  }

  class FingerCutawayDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.08, constrictDur: 2.5, grooveDur: 2.5, nerveSpeed: 0.8,
      }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', right: '0', top: '10%',
        display: 'flex', justifyContent: 'center',
        pointerEvents: 'none', opacity: '0', zIndex: '9',
        filter: 'drop-shadow(0 6px 22px rgba(0,0,0,0.72))',
      });
      mountEl.appendChild(this.root);

      const W = 900, H = 1300, CX = 450;
      const svg = el('svg', { width: '92%', viewBox: `0 0 ${W} ${H}` });
      this.root.appendChild(svg);
      svg.appendChild(el('rect', {
        x: 5, y: 5, width: W - 10, height: H - 10, rx: 26,
        fill: 'rgba(6,14,16,0.95)', stroke: 'rgba(170,230,220,0.18)', 'stroke-width': 2,
      }));

      const text = (x, y, value, size, fill, anchor, weight) => {
        const n = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': size, 'font-weight': weight || 800, fill: fill || '#eafcf8', 'letter-spacing': 1,
        });
        n.textContent = value;
        svg.appendChild(n);
        return n;
      };
      text(CX, 74, 'SKIN CUTAWAY', 32, '#8fe8d8', 'middle', 900);

      // ---- profile geometry (base-up orientation: base at bottom, tip up)
      const tipY = 220, baseY = 1080, halfWidth = 190;
      this.profile = buildProfilePoints(CX, tipY, baseY, halfWidth, 96);
      this.tipY = tipY; this.baseY = baseY; this.halfWidth = halfWidth; this.cx = CX;

      this.skinPath = el('path', {
        fill: 'rgba(120,220,210,0.10)', stroke: '#7fe0cf', 'stroke-width': 5, 'stroke-linejoin': 'round',
      });
      svg.appendChild(this.skinPath);

      // ---- vessel: a gently wavy vertical tube, radius animates down
      const vesselX = CX, vesselTopY = tipY + halfWidth * 0.55, vesselBottomY = baseY - 60;
      this.vesselTopY = vesselTopY; this.vesselBottomY = vesselBottomY; this.vesselX = vesselX;
      this.vesselOutline = el('path', { fill: 'none', stroke: '#ff6a6a', 'stroke-width': 6, 'stroke-linecap': 'round' });
      this.vesselFill = el('path', { fill: 'rgba(255,90,90,0.28)' });
      svg.appendChild(this.vesselFill);
      svg.appendChild(this.vesselOutline);

      // ---- nerve line + travelling pulse
      this.nerveLine = el('line', {
        x1: CX - 40, y1: baseY + 20, x2: vesselX, y2: vesselBottomY,
        stroke: '#ffe98a', 'stroke-width': 4, 'stroke-dasharray': '2 10', opacity: 0.7,
      });
      svg.appendChild(this.nerveLine);
      this.pulse = el('circle', { r: 10, fill: '#ffe98a' });
      svg.appendChild(this.pulse);

      // legend labels
      text(CX, 1190, 'VESSEL NARROWS -> SKIN PULLED INTO CHANNELS', 24, 'rgba(234,252,248,0.75)', 'middle', 700);

      this.svg = svg;
      this.ready = Promise.resolve();
      this.update(o.start || 0);
    }

    update(t) {
      const { start, end, fade, constrictAt, constrictDur, grooveAt, grooveDur, nerveSpeed } = this.opts;
      if (t < start - fade || t > end + fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - start + fade) / fade);
      const fout = Math.min(1, Math.max(0, (end + fade - t) / fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      // ---- vessel constriction: pure fn of t
      const cProg = constrictAt != null ? smooth(clamp01((t - constrictAt) / constrictDur)) : 0;
      const baseR = 34, minR = 10;
      const r = lerp(baseR, minR, cProg);
      const wob = Math.sin(t * 1.3) * 6; // gentle always-on wave, never static
      const segs = 20;
      let vOutline = '', vFillTop = [], vFillBottom = [];
      for (let i = 0; i <= segs; i++) {
        const p = i / segs;
        const y = lerp(this.vesselTopY, this.vesselBottomY, p);
        const wave = Math.sin(p * Math.PI * 2.2 + t * 0.4) * 10 + wob * (1 - p) * 0.3;
        const cx = this.vesselX + wave;
        vFillTop.push([cx - r, y]);
        vFillBottom.push([cx + r, y]);
        vOutline += (i === 0 ? 'M' : 'L') + `${(cx - r).toFixed(1)} ${y.toFixed(1)} `;
      }
      this.vesselOutline.setAttribute('d', vOutline);
      const fillD = 'M ' + vFillTop.map((p) => p.join(' ')).join(' L ')
        + ' L ' + vFillBottom.reverse().map((p) => p.join(' ')).join(' L ') + ' Z';
      this.vesselFill.setAttribute('d', fillD);

      // ---- skin outline: ridges spread from the tip (arc-length only —
      // see file header; NOT a function of any per-ridge random phase)
      const gProg = grooveAt != null ? clamp01((t - grooveAt) / grooveDur) : 0;
      const front = gProg * 1.15; // arc-length fraction the groove front has reached
      const feather = 0.12;
      const ringCount = 5;
      let d = '';
      this.profile.forEach((pt, i) => {
        const a = pt.arcFromTip;
        const activation = clamp01((front - a) / feather * 0.5 + 0.5);
        const ridge = Math.max(0, -Math.sin(a * ringCount * Math.PI * 2)) * activation;
        // push the outline INWARD at ridge peaks (a dent, like the 3D
        // build's grooves) — perpendicular-ish approx via a radial pull
        // toward the vertical centre axis, good enough at this line weight
        const pull = ridge * 14;
        const dirX = pt.x > this.cx ? -1 : (pt.x < this.cx ? 1 : 0);
        const x = pt.x + dirX * pull;
        d += (i === 0 ? 'M' : 'L') + `${x.toFixed(1)} ${pt.y.toFixed(1)} `;
      });
      d += 'Z';
      this.skinPath.setAttribute('d', d);

      // ---- nerve pulse: closed-form cyclePos, same idiom as the 3D
      // build's proton/signal populations
      const x = t * nerveSpeed;
      const cyc = x - Math.floor(x);
      const px = lerp(this.cx - 40, this.vesselX, cyc);
      const py = lerp(this.baseY + 20, this.vesselBottomY, cyc);
      this.pulse.setAttribute('cx', px.toFixed(1));
      this.pulse.setAttribute('cy', py.toFixed(1));
      this.pulse.setAttribute('opacity', String(0.4 + 0.6 * Math.pow(Math.sin(cyc * Math.PI), 2)));
    }
  }

  global.SR.FingerCutawayDiagram = FingerCutawayDiagram;
})(window);
