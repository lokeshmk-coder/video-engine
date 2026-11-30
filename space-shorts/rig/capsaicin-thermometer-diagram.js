/*
 * CAPSAICIN THERMOMETER DIAGRAM — stylized (no realistic anatomy) 2D SVG
 * overlay covering beats 2-4 of config/why-does-spicy-food-feel-hot.js:
 * a simple tongue surface with "sensor" nodes drawn as fire alarms, and a
 * thermometer showing how capsaicin trips those sensors without real heat.
 * Same overlay contract as every DOM/SVG panel in this rig (see
 * rig/atmosphere-composition-diagram.js's own header): full-bleed on the
 * config's dark 3D scene.background (no rounded card — this project's
 * "no inset cards" preference, same as the footage beats), deterministic
 * `update(t)`, no timers/CSS animations — every motion below is a pure
 * function of `t` so Playwright's frame-by-frame capture stays exact.
 *
 * FOUR MODES (one class, `mode` opt), sharing the same tongue/thermometer
 * drawing primitives so beat 4's callback reads as the same mechanism:
 *   'alarm'   beat 2 — one thermometer rises continuously; at `tripAt` the
 *             3 sensor nodes + thermometer flash red (the "hurt" moment).
 *   'compare' beat 3 — TWO thermometers side by side, "REAL HEAT" (climbs
 *             to 43C, trips normally) vs "CHILI" (idles at 37C — labeled
 *             "YOUR MOUTH" — but capsaicin dots latch onto its sensor at
 *             `grabsAt` and trip the alarm anyway at `noHeatAt`); a flame
 *             flash fires at `readsFireAt` for "Your brain still reads
 *             fire." ONLY "43°C"/"37°C" are drawn as numbers, per the brief.
 *   'stuck'   beat 4, "Capsaicin won't dissolve in it" — the chili-side
 *             tongue+dots, already latched, with a blue wave sweeping past
 *             while the dots stay put (water doesn't remove them) and a
 *             "WATER ✗" label.
 *   'sweep'   beat 4, "...pull capsaicin off your tongue" — same setup, a
 *             white wave at `pullAt` sweeps the dots away, "MILK ✓" label.
 *
 * MOTION (review requirement — beats 2-3 run ~12s on this one diagram,
 * nothing may read static for >2s): the whole illustration sits in a
 * root <g> that scales up 10-15% across this overlay's OWN [start,end]
 * (a fresh push-in per cut, not shared across beats), plus three
 * sub-layers (tongue, thermometer, labels) drift independently via small
 * sine offsets at different frequencies/phases — real parallax, not one
 * group moving as a block. Mercury height, sensor pulse, and capsaicin
 * drift are all continuous functions of t too, so something is always
 * moving even between keyed moments. Text labels get only a few px of
 * drift (they stay within the required 8% edge margin — this is "a
 * parallax layer", not free motion).
 *
 * opts (all modes):
 *   start, end, fade?(0.4)
 * opts (mode 'alarm'):
 *   tripAt        absolute second the trip flash fires ("hurt")
 * opts (mode 'compare'):
 *   grabsAt, noHeatAt, readsFireAt   absolute seconds (see MODES above)
 * opts (mode 'stuck' | 'sweep'):
 *   pullAt        ('sweep' only) absolute second the wave/sweep peaks
 *   label         'WATER ✗' | 'MILK ✓'
 */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, x) => a + (b - a) * x;
  const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

  // ---- shared primitives ---------------------------------------------
  // simple stylized tongue: a rounded pill shape with a center groove —
  // deliberately NOT anatomical (per the brief), just a legible "tongue"
  // silhouette a viewer reads at a glance.
  function buildTongue(parent, cx, cy) {
    const g = el('g', {});
    g.appendChild(el('path', {
      d: `M ${cx - 190} ${cy - 40}
          C ${cx - 190} ${cy - 190}, ${cx + 190} ${cy - 190}, ${cx + 190} ${cy - 40}
          C ${cx + 190} ${cy + 160}, ${cx + 90} ${cy + 300}, ${cx} ${cy + 300}
          C ${cx - 90} ${cy + 300}, ${cx - 190} ${cy + 160}, ${cx - 190} ${cy - 40} Z`,
      fill: 'url(#tongueGrad)', stroke: 'rgba(0,0,0,0.35)', 'stroke-width': 4,
    }));
    g.appendChild(el('path', {
      d: `M ${cx} ${cy - 150} L ${cx} ${cy + 260}`,
      stroke: 'rgba(120,20,30,0.35)', 'stroke-width': 6, 'stroke-linecap': 'round',
    }));
    parent.appendChild(g);
    return g;
  }

  // a "sensor" drawn as a small fire-alarm bell: circle body + a little
  // bell-dome, gray/dim by default, flashes red + rings when tripped.
  // `scale` (default 1) grows the WHOLE icon (body/ring/stroke widths
  // together, via one group transform) — review found the default size
  // unreadable at 360x640 for the chili-sensor trip in 'compare' mode,
  // "the whole point" of beat 3.
  function buildSensor(parent, x, y, scale) {
    scale = scale || 1;
    const g = el('g', { transform: `translate(${x},${y}) scale(${scale})` });
    const ring = el('circle', { r: 34, fill: 'none', stroke: '#ff4d4d', 'stroke-width': 4, opacity: 0 });
    const body = el('circle', { r: 20, fill: '#6b7280', stroke: '#e5e7eb', 'stroke-width': 3 });
    const dome = el('path', { d: 'M -11 -4 Q 0 -20 11 -4 Z', fill: '#4b5563' });
    const clapper = el('circle', { cx: 0, cy: 10, r: 4, fill: '#e5e7eb' });
    g.appendChild(ring); g.appendChild(body); g.appendChild(dome); g.appendChild(clapper);
    parent.appendChild(g);
    return { g, ring, body, x, y, scale };
  }

  // vertical thermometer: glass tube + bulb, mercury fill height driven by
  // a 0..1 `frac` (0 = 0C .. 1 = 50C, so 43C -> 0.86, 37C -> 0.74), a
  // dashed 43C trip line, and text labels supplied by the caller.
  function buildThermometer(parent, x, topY, bottomY, tempLabel, subLabel) {
    const tubeW = 46, bulbR = 46;
    const g = el('g', {});
    g.appendChild(el('rect', {
      x: x - tubeW / 2, y: topY, width: tubeW, height: bottomY - topY, rx: tubeW / 2,
      fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.5)', 'stroke-width': 3,
    }));
    g.appendChild(el('circle', {
      cx: x, cy: bottomY + bulbR * 0.55, r: bulbR,
      fill: 'rgba(255,255,255,0.08)', stroke: 'rgba(255,255,255,0.5)', 'stroke-width': 3,
    }));
    // 43C trip line (dashed), same absolute scale for both thermometers
    const tripY = topY + (bottomY - topY) * (1 - 0.86);
    g.appendChild(el('line', {
      x1: x - tubeW / 2 - 22, x2: x + tubeW / 2 + 22, y1: tripY, y2: tripY,
      stroke: '#ff5252', 'stroke-width': 3, 'stroke-dasharray': '8 7', opacity: 0.85,
    }));
    const mercury = el('rect', {
      x: x - tubeW / 2 + 6, y: bottomY, width: tubeW - 12, height: 0, rx: (tubeW - 12) / 2,
      fill: '#ff8a3d',
    });
    const bulbFill = el('circle', { cx: x, cy: bottomY + bulbR * 0.55, r: bulbR - 8, fill: '#ff6a3d' });
    g.appendChild(bulbFill); g.appendChild(mercury);
    const glow = el('circle', {
      cx: x, cy: bottomY + bulbR * 0.55, r: bulbR + 14, fill: 'none',
      stroke: '#ff4d4d', 'stroke-width': 6, opacity: 0,
    });
    g.appendChild(glow);
    parent.appendChild(g);
    return { g, mercury, glow, tubeW, topY, bottomY, x };
  }

  function setMercury(th, frac) {
    const f = clamp01(frac);
    const full = th.bottomY - th.topY;
    const h = full * f;
    th.mercury.setAttribute('y', th.bottomY - h);
    th.mercury.setAttribute('height', h);
  }

  class CapsaicinThermometerDiagram {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.4, mode: 'alarm' }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', pointerEvents: 'none', opacity: '0', zIndex: '9',
      });
      mountEl.appendChild(this.root);

      const svg = el('svg', { width: '100%', height: '100%', viewBox: '0 0 1080 1920', preserveAspectRatio: 'xMidYMid slice' });
      this.root.appendChild(svg);
      this.svg = svg;

      const defs = el('defs', {});
      const grad = el('radialGradient', { id: 'tongueGrad', cx: '40%', cy: '30%', r: '75%' });
      grad.appendChild(el('stop', { offset: '0%', 'stop-color': '#ff9f8a' }));
      grad.appendChild(el('stop', { offset: '100%', 'stop-color': '#e2564a' }));
      defs.appendChild(grad);
      svg.appendChild(defs);

      // three independently-drifting layers (parallax) inside one
      // push-in root group
      this.pushRoot = el('g', {});
      svg.appendChild(this.pushRoot);
      this.tongueLayer = el('g', {});
      this.thermoLayer = el('g', {});
      this.labelLayer = el('g', {});
      this.pushRoot.appendChild(this.tongueLayer);
      this.pushRoot.appendChild(this.thermoLayer);
      this.pushRoot.appendChild(this.labelLayer);

      const text = (parent, x, y, value, size, fill, anchor, weight) => {
        const n = el('text', {
          x, y, 'text-anchor': anchor || 'middle',
          'font-family': '"Arial Black", Arial, sans-serif',
          'font-size': size, 'font-weight': weight || 900, fill: fill || '#fff',
        });
        n.textContent = value;
        n.style.filter = 'drop-shadow(0 3px 8px rgba(0,0,0,0.8))';
        parent.appendChild(n);
        return n;
      };
      this._text = text;

      if (o.mode === 'alarm') this._buildAlarm();
      else if (o.mode === 'compare') this._buildCompare();
      else this._buildDots(); // 'stuck' | 'sweep'

      this.ready = Promise.resolve();
      this.update(o.start || 0);
    }

    // ---- MODE: alarm (beat 2) -------------------------------------------
    _buildAlarm() {
      buildTongue(this.tongueLayer, 340, 560);
      this.sensors = [
        buildSensor(this.tongueLayer, 260, 520),
        buildSensor(this.tongueLayer, 380, 470),
        buildSensor(this.tongueLayer, 340, 650),
      ];
      this.thermo = buildThermometer(this.thermoLayer, 800, 460, 1300);
      this._text(this.labelLayer, 800, 1420, '43°C', 46, '#fff');
      this._text(this.labelLayer, 800, 400, 'YOUR TONGUE', 30, 'rgba(255,255,255,0.75)');
    }

    // ---- MODE: compare (beat 3) -----------------------------------------
    _buildCompare() {
      // REAL HEAT (left)
      this.thermoReal = buildThermometer(this.thermoLayer, 300, 420, 1260);
      this._text(this.labelLayer, 300, 1360, '43°C', 42, '#fff');
      this._text(this.labelLayer, 300, 360, 'REAL HEAT', 32, '#8fd6ff');
      // CHILI (right) — tongue+sensor icon riding alongside its own thermometer
      this.thermoChili = buildThermometer(this.thermoLayer, 760, 420, 1260);
      this._text(this.labelLayer, 760, 1360, '37°C', 42, '#fff');
      this._text(this.labelLayer, 760, 360, 'CHILI', 32, '#ffb37a');
      this._text(this.labelLayer, 760, 1400, 'YOUR MOUTH', 24, 'rgba(255,255,255,0.7)');
      // sensor icon — "the whole point" of beat 3, per review, and was
      // unreadable at 360x640: scaled 2.5x (was 1x). A 2.5x icon placed
      // to the SIDE of the thermometer (an earlier pass's fix for the
      // tube-overlap bug) doesn't fit there anymore — its own ring-pulse
      // radius plus the beat's up-to-1.13x push-in would breach the 8%-
      // edge-margin rule. Moved BELOW the thermometer/labels instead,
      // centered on the tube's own x, where it has room to be this big
      // and stay clear of every edge at max push-in (checked: worst-case
      // extent ~139px clear of the right edge, ~93px clear of the
      // caption band).
      this.chiliSensor = buildSensor(this.tongueLayer, 760, 1500, 2.5);
      this.tongueLayer.insertBefore(el('line', {
        x1: 760, y1: 1430, x2: 760, y2: 1450, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 3,
      }), this.chiliSensor.g);
      // capsaicin molecules — scaled ~2x (r 12->24) to match the bigger
      // sensor; latch offset (80px from center) sized to clear the
      // sensor's own scaled body (radius 50) with a visible gap, not
      // overlap it. Start scattered above-right, drift down, latch at
      // grabsAt.
      this.dots = [0, 1, 2].map((i) => {
        const d = el('circle', { r: 24, fill: '#ffb703', stroke: 'rgba(0,0,0,0.3)', 'stroke-width': 2 });
        this.tongueLayer.appendChild(d);
        return { el: d, seed: i, angle: (i / 3) * Math.PI * 2, startX: 920 + i * 20, startY: 1280 + i * 40 };
      });
      // flame/brain flash — a radiating burst above center, fires at
      // readsFireAt ("...still reads fire."). Enlarged again (scale
      // 1.7->2.6, glow r 70->110) and given a real HOLD (not just a fast
      // attack/decay) per review — it read as a blink, not a beat.
      this.flame = el('g', { opacity: 0 });
      const flameGlow = el('circle', { cx: 0, cy: 0, r: 110, fill: '#ff5a36', opacity: 0.4, filter: 'blur(22px)' });
      const flamePath = el('path', {
        d: 'M 0 -40 C 20 -10, 20 20, 0 40 C -20 20, -14 0, -4 -8 C -8 6, 2 6, 4 -6 C 8 -18, 2 -32, 0 -40 Z',
        fill: '#ff6a3d', stroke: '#ffcf6b', 'stroke-width': 2, transform: 'scale(2.6)',
      });
      this.flame.appendChild(flameGlow);
      this.flame.appendChild(flamePath);
      this.flame.setAttribute('transform', 'translate(540,230)');
      this.labelLayer.appendChild(this.flame);
    }

    // ---- MODE: stuck | sweep (beat 4) -----------------------------------
    _buildDots() {
      buildTongue(this.tongueLayer, 540, 620);
      this.sensor = buildSensor(this.tongueLayer, 540, 560);
      // sensor already tripped/glowing (carried over from beat 3's ending)
      this.sensor.ring.setAttribute('opacity', 0.5);
      this.sensor.body.setAttribute('fill', '#ff5252');
      this.dots = [0, 1, 2].map((i) => {
        const ang = (i / 3) * Math.PI * 2;
        const d = el('circle', { r: 13, fill: '#ffb703', stroke: 'rgba(0,0,0,0.3)', 'stroke-width': 2 });
        this.tongueLayer.appendChild(d);
        return { el: d, ang, baseX: 540 + Math.cos(ang) * 50, baseY: 560 + Math.sin(ang) * 50 };
      });
      // sweeping wave band (blue for 'stuck' = fails, white for 'sweep' = works)
      this.wave = el('rect', {
        x: -300, y: 260, width: 220, height: 700, rx: 40,
        fill: this.opts.mode === 'sweep' ? 'rgba(255,255,255,0.55)' : 'rgba(120,190,255,0.5)',
      });
      this.tongueLayer.appendChild(this.wave);
      this._text(this.labelLayer, 540, 1500, this.opts.label || '', 54, this.opts.mode === 'sweep' ? '#8fffb0' : '#ff8a8a');
    }

    update(t) {
      const { start, end, fade } = this.opts;
      if (t < start || t > end) { this.root.style.opacity = '0'; return; }
      const envIn = Math.min(1, (t - start) / fade);
      const envOut = Math.min(1, (end - t) / fade);
      const env = Math.max(0, Math.min(envIn, envOut));
      this.root.style.opacity = String(env);

      const local = t - start;
      const dur = Math.max(0.001, end - start);

      // continuous push-in (10-15%) fresh for THIS overlay's own window,
      // plus independent parallax drift per layer — always moving, even
      // between keyed moments.
      const push = 1 + 0.13 * smooth(local / dur);
      this.pushRoot.setAttribute('transform', `translate(540,960) scale(${push}) translate(-540,-960)`);
      const dx1 = Math.sin(local * 0.6) * 7, dy1 = Math.cos(local * 0.5) * 5;
      const dx2 = Math.sin(local * 0.45 + 1.4) * 9, dy2 = Math.cos(local * 0.55 + 1.4) * 6;
      const dx3 = Math.sin(local * 0.35 + 2.6) * 3;
      this.tongueLayer.setAttribute('transform', `translate(${dx1},${dy1})`);
      this.thermoLayer.setAttribute('transform', `translate(${dx2},${dy2})`);
      this.labelLayer.setAttribute('transform', `translate(${dx3},0)`);

      if (this.opts.mode === 'alarm') this._updateAlarm(t, local, dur);
      else if (this.opts.mode === 'compare') this._updateCompare(t, local, dur);
      else this._updateDots(t, local, dur);
    }

    _updateAlarm(t, local, dur) {
      const { tripAt, start } = this.opts;
      const rampDur = Math.max(0.2, (tripAt ?? this.opts.end) - start);
      const frac = 0.86 * smooth(Math.min(1, local / rampDur)); // rises to the 43C line
      setMercury(this.thermo, frac);
      const tripped = tripAt != null && t >= tripAt;
      // gentle idle pulse always running (pre-trip: subtle glass shimmer;
      // post-trip: alarm-red breathing) so nothing here is ever static
      const pulse = 0.5 + 0.5 * Math.sin(local * 3.2);
      if (tripped) {
        const since = t - tripAt;
        const flash = Math.max(0, 1 - since / 0.5);
        this.thermo.glow.setAttribute('opacity', String(0.35 + 0.45 * pulse + flash * 0.6));
        this.sensors.forEach((s, i) => {
          s.body.setAttribute('fill', '#ff5252');
          const ringPulse = clamp01(((since + i * 0.12) % 0.9) / 0.9);
          s.ring.setAttribute('r', String(28 + ringPulse * 26));
          s.ring.setAttribute('opacity', String((1 - ringPulse) * 0.8));
        });
      } else {
        this.thermo.glow.setAttribute('opacity', String(0.06 + 0.05 * pulse));
      }
    }

    _updateCompare(t, local, dur) {
      const { grabsAt, noHeatAt, readsFireAt, start } = this.opts;
      // REAL HEAT climbs continuously, trips in sync with the chili side
      const realRampDur = Math.max(0.2, (noHeatAt ?? this.opts.end) - start);
      setMercury(this.thermoReal, 0.86 * smooth(Math.min(1, local / realRampDur)));
      const realTripped = noHeatAt != null && t >= noHeatAt;
      const pulse = 0.5 + 0.5 * Math.sin(local * 3.2);
      this.thermoReal.glow.setAttribute('opacity', String(realTripped ? 0.4 + 0.4 * pulse : 0.05));

      // CHILI idles at 37C with a tiny wobble — never perfectly static
      const wobble = Math.sin(local * 1.6) * 0.01;
      setMercury(this.thermoChili, 0.74 + wobble);

      // capsaicin dots: drift toward the chili sensor, latch at grabsAt
      const latched = grabsAt != null && t >= grabsAt;
      const latchProgress = grabsAt != null ? smooth(clamp01((t - (grabsAt - 0.9)) / 0.9)) : 0;
      this.dots.forEach((d, i) => {
        const driftX = Math.sin(local * 0.8 + d.seed) * 14;
        const driftY = Math.cos(local * 0.7 + d.seed) * 10;
        // 80px offset clears the sensor's own scaled body (radius 50,
        // see buildSensor's scale=2.5) with a visible gap, evenly spaced
        // around it via d.angle (was d.seed used directly as radians —
        // clustered on one side, not spread around the sensor)
        const targetX = this.chiliSensor.x + Math.cos(d.angle) * 80;
        const targetY = this.chiliSensor.y + Math.sin(d.angle) * 80;
        const x = lerp(d.startX + driftX, targetX, latchProgress);
        const y = lerp(d.startY + driftY, targetY, latchProgress);
        d.el.setAttribute('cx', x);
        d.el.setAttribute('cy', y);
      });

      // chili sensor: tripped at noHeatAt despite low temperature
      const tripped = noHeatAt != null && t >= noHeatAt;
      if (tripped) {
        const since = t - noHeatAt;
        const flash = Math.max(0, 1 - since / 0.5);
        this.chiliSensor.body.setAttribute('fill', '#ff5252');
        const ringPulse = clamp01((since % 0.9) / 0.9);
        this.chiliSensor.ring.setAttribute('r', String(28 + ringPulse * 26));
        this.chiliSensor.ring.setAttribute('opacity', String((1 - ringPulse) * 0.8 + flash * 0.4));
      } else if (latched) {
        this.chiliSensor.body.setAttribute('fill', '#c2410c');
      }

      // brain/flame flash on "reads fire" — was attack(0.25s) then
      // immediately decaying over the next 0.6s, which read as a blink,
      // not a beat. Now: attack 0.2s -> HOLD near-full for >=0.6s -> decay
      // 0.4s, so it's unmistakably on screen while "reads fire" is heard.
      if (readsFireAt != null) {
        const since = t - readsFireAt;
        if (since >= 0) {
          let inOut;
          if (since < 0.2) inOut = smooth(since / 0.2);
          else if (since < 0.8) inOut = 1;
          else inOut = Math.max(0, 1 - (since - 0.8) / 0.4);
          const bob = Math.sin(local * 4) * 4;
          this.flame.setAttribute('opacity', String(inOut));
          this.flame.setAttribute('transform', `translate(540,${230 + bob}) scale(${0.9 + 0.3 * inOut})`);
        }
      }
    }

    _updateDots(t, local, dur) {
      const mode = this.opts.mode;
      const { pullAt, start, end } = this.opts;
      // dots idle-jitter around their latched position always (never static)
      this.dots.forEach((d) => {
        const jx = Math.sin(local * 1.3 + d.ang * 3) * 3;
        const jy = Math.cos(local * 1.1 + d.ang * 3) * 3;
        d.el.setAttribute('cx', d.baseX + jx);
        d.el.setAttribute('cy', d.baseY + jy);
      });

      if (mode === 'stuck') {
        // blue wave sweeps left->right across the whole window, repeating
        // once, then holds clear — dots never move with it (water fails)
        const sweepDur = Math.min(1.4, dur * 0.7);
        const p = ((local % sweepDur) / sweepDur);
        const x = lerp(-260, 1200, p);
        this.wave.setAttribute('x', x);
        this.wave.setAttribute('opacity', local < sweepDur * 1.6 ? '0.6' : '0');
      } else {
        // 'sweep': white wave crosses once, timed so its center hits the
        // tongue right at pullAt, and drags the dots off-screen with it
        const center = (pullAt != null ? pullAt : (start + end) / 2) - start;
        const halfSpan = 0.6;
        const p = clamp01((local - (center - halfSpan)) / (halfSpan * 2));
        const x = lerp(-260, 1200, p);
        this.wave.setAttribute('x', x);
        this.wave.setAttribute('opacity', '0.75');
        const swept = smooth(p);
        this.dots.forEach((d, i) => {
          const jx = Math.sin(local * 1.3 + d.ang * 3) * 3;
          const jy = Math.cos(local * 1.1 + d.ang * 3) * 3;
          const ex = lerp(d.baseX + jx, 1300, swept);
          d.el.setAttribute('cx', ex);
          d.el.setAttribute('cy', d.baseY + jy);
          d.el.setAttribute('opacity', String(1 - swept));
        });
      }
    }
  }

  global.SR.CapsaicinThermometerDiagram = CapsaicinThermometerDiagram;
})(window);
