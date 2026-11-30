/*
 * The director: shots, state curves and the frame renderer.
 *
 * Every chapter boundary below comes from music/timeline.json (derived from
 * the release's MIDI + the engine's analysis by scripts/analyze-music.mjs):
 * Intro / Theme (+ the melody's real entrance one beat later) / Variation /
 * Return / Outro, plus bar lines inside them. Nothing is timed by ear.
 *
 * render(ctx, t) is a pure function of t.
 */
(function (global) {
  const { V, add, sub, mul, norm, len, css, cmul, clamp, lerp, smooth, ease, ease5, ramp, noise1, hash, vlerp } = MV;

  let M = null;        // musical timeline
  let city, glass;     // built worlds
  let W = 1920, H = 1080;
  let C = {};          // canvases

  function init(timeline, w, h) {
    M = timeline;
    W = w; H = h;
    const bar = (n) => M.bars[n - 1]; // bar n (1-based) start time
    const sec = Object.fromEntries(M.sections.map((s) => [s.label, s]));
    M.T = {
      theme: sec.Theme.start, mel: M.melodyEntrance, bar7: bar(7), bar9: bar(9), bar10: bar(10),
      variation: sec.Variation.start, bar13: bar(13), ret: sec.Return.start, bar16: bar(16), bar17: bar(17), bar19: bar(19), bar20: bar(20),
      outro: sec.Outro.start, end: sec.Outro.end, audible: M.audibleEnd, dur: M.audioSeconds,
    };
    city = City.build(2048);    // the song's seed
    glass = Glass.build(2048 + 1);
    const cv = MV.canvas;
    C = {
      a: cv(W, H), b: cv(W, H), bg: cv(W, H), sharp: cv(W / 2, H / 2), veil: cv(W / 2, H / 2),
      person: cv(W, H), tmp: cv(W, H), bloom: cv(W / 6, H / 6), bloom2: cv(W / 6, H / 6),
      grain: [0, 1, 2, 3, 4, 5].map((i) => makeGrain(i)),
    };
    C.comp = { a: MV.makeCompositor(W, H), b: MV.makeCompositor(W, H) };
    buildShots();
  }

  function makeGrain(i) {
    const c = MV.canvas(256, 256), x = c.getContext('2d');
    const img = x.createImageData(256, 256);
    const rng = SR.makeRng(9000 + i);
    for (let p = 0; p < img.data.length; p += 4) {
      const v = 128 + (rng.next() + rng.next() + rng.next() - 1.5) * 70;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = v; img.data[p + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  // ---- shots -------------------------------------------------------------------
  // Catmull-Rom through keyframes; u is the shot's eased progress so every
  // move starts and ends at rest.
  function cr(a, b, c, d, s) {
    const s2 = s * s, s3 = s2 * s;
    return 0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
  }
  function path(keys, u) {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1].u) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const s = clamp((u - k1.u) / (k2.u - k1.u));
    const v = (f) => V(cr(k0[f].x, k1[f].x, k2[f].x, k3[f].x, s), cr(k0[f].y, k1[f].y, k2[f].y, k3[f].y, s), cr(k0[f].z, k1[f].z, k2[f].z, k3[f].z, s));
    const n = (f) => cr(k0[f], k1[f], k2[f], k3[f], s);
    return { pos: v('pos'), target: v('target'), f: n('f'), aperture: n('ap') };
  }
  const prog = (t, a, b) => clamp((t - a) / (b - a));

  let SHOTS = [];
  function buildShots() {
    const T = M.T;
    const CUP = V(13, 81, 242);
    const fdist = (p, q) => len(sub(q, p));
    // the opening frame — the Return comes back to exactly this
    const A0 = { pos: V(46, 93, 186), target: V(15, 87, 250), f: 2350, ap: 0.6 };
    SHOTS = [
      { // INTRO — almost black; the lamp warms up; the cup emerges
        id: 'cup', from: -1, to: T.mel + 0.1,
        cam(t) {
          const k = ease5(prog(t, 0, T.mel + 0.1));
          const pos = vlerp(V(53, 95.5, 179), A0.pos, k);
          return { pos, target: vlerp(V(18, 88, 250), A0.target, k), f: lerp(2250, A0.f, k), aperture: A0.ap, focus: fdist(pos, CUP) };
        },
      },
      { // THEME, first half — over the shoulder: the whole small world
        id: 'room', from: T.theme - 0.8, to: T.bar7 + 0.75,
        cam(t) {
          const k = ease5(prog(t, T.theme - 0.8, T.bar7 + 0.75));
          const pos = vlerp(V(74, 128, 96), V(60, 122, 132), k);
          return { pos, target: vlerp(V(-6, 106, 290), V(0, 100, 290), k), f: lerp(1850, 1950, k), aperture: 0.9, focus: fdist(pos, V(8, 86, 244)) };
        },
      },
      { // THEME, second half — the hand, the cup, the pencilled melody
        id: 'hand', from: T.bar7 - 0.6, to: T.variation + 0.55,
        cam(t) {
          const k = ease5(prog(t, T.bar7 - 0.6, T.variation + 0.55));
          const pos = vlerp(V(64, 99, 199), V(57, 98, 205), k);
          const target = vlerp(V(-2, 88, 262), V(-6, 88, 264), k);
          return { pos, target, f: lerp(2200, 2280, k), aperture: 0.7, focus: fdist(pos, CUP) };
        },
      },
      { // VARIATION — rise past their shoulder to the glass; look down at the
        // street; settle on their reflection over the city
        id: 'window', from: T.variation - 0.6, to: T.ret + 0.6,
        keys: [
          { u: 0, pos: V(44, 126, 148), target: V(-8, 128, 298), f: 1900, ap: 0.9 },
          { u: 0.34, pos: V(-2, 150, 204), target: V(-26, 112, 420), f: 1950, ap: 0.85 },
          { u: 0.64, pos: V(-30, 131, 250), target: V(-42, -60, 700), f: 2000, ap: 0.78 },
          { u: 1, pos: V(-38, 133, 258), target: V(-44, 114, 700), f: 2050, ap: 0.75 },
        ],
        cam(t) {
          const u = prog(t, this.from, this.to);
          const c = path(this.keys, ease5(u));
          const fPerson = fdist(c.pos, V(-12, 136, 226)), fGlass = fdist(c.pos, V(0, 130, 298)) + 25;
          c.focus = lerp(fPerson, fGlass, smooth(0.18, 0.45, u));
          return c;
        },
      },
      { // RETURN — back to the opening frame; the cup comes home on the
        // downbeat of bar 16; then the camera slowly pulls back
        id: 'return', from: T.ret - 0.6, to: T.outro + 1.1,
        keys: [
          { u: 0, pos: A0.pos, target: A0.target, f: A0.f, ap: A0.ap },
          { u: 0.5, pos: V(62, 110, 122), target: V(8, 97, 270), f: 1950, ap: 0.8 },
          { u: 1, pos: V(80, 134, 52), target: V(0, 104, 290), f: 1650, ap: 0.9 },
        ],
        cam(t) {
          const u = prog(t, T.bar16 + 1.2, this.to);
          const c = path(this.keys, ease5(u));
          c.focus = lerp(fdist(c.pos, CUP), fdist(c.pos, V(-4, 110, 226)), smooth(0.3, 0.9, u));
          return c;
        },
      },
      { // OUTRO — the empty chair. almost still. the lamp goes out
        id: 'empty', from: T.outro - 0.9, to: 999, empty: true,
        cam(t) {
          const k = prog(t, T.outro - 0.9, T.dur);
          const pos = vlerp(V(-2, 121, 30), V(-2, 120.5, 42), k);
          return { pos, target: V(-2, 116, 290), f: 1750, aperture: 0.75, focus: fdist(pos, V(5, 92, 246)) };
        },
      },
    ];
  }

  // which shots are on screen at t, and the dissolve weight of the incoming one
  function shotsAt(t) {
    const live = SHOTS.filter((s) => t >= s.from && t < s.to);
    if (live.length === 1) return [{ s: live[0], w: 1 }];
    const [a, b] = live;
    const k = ease((t - b.from) / (a.to - b.from));
    return [{ s: a, w: 1 }, { s: b, w: k }];
  }

  // ---- state curves ------------------------------------------------------------------
  const bez = (a, c, b, k) => vlerp(vlerp(a, c, k), vlerp(c, b, k), k);
  function state(t, shot) {
    const T = M.T;
    const sid = shot ? shot.id : '';
    // lamp: warms up over the intro (like an eye adjusting), goes out with the last chord
    let lampI = ramp(t, 0.6, T.theme - 0.4) * (1 - ramp(t, T.outro + 2.6, T.end + 0.6));
    lampI *= 1 + 0.012 * noise1(3, t * 2.1);
    const winI = 1 + 0.12 * ramp(t, T.variation, T.variation + 4) - 0.12 * ramp(t, T.ret - 1, T.ret + 3);
    const rainAt = (x) => {
      if (x < T.theme) return 0.5;
      if (x < T.variation) return 0.62;
      if (x < T.ret) return lerp(0.62, 1.0, smooth(T.variation, T.variation + 3.5, x));
      if (x < T.outro) return lerp(1.0, 0.68, smooth(T.ret, T.ret + 5, x));
      return 0.62;
    };
    // laptop sleep light breathes once per bar, in phase with the downbeats
    const ph = ((t % M.barSec) + M.barSec) % M.barSec / M.barSec;
    const ledI = 0.1 + 0.9 * Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * ph), 1.6);

    // --- the cup and the right hand ---
    const home = Room.CUP_HOME;
    const held = V(-5, 99, 233);
    const cup = { pos: home, rot: 0.25, fill: 0.5 };
    // reaches for the cup as the first theme phrase answers itself
    let grip = ramp(t, T.mel + 7.4, T.mel + 9.6);
    // absent-minded half-turn of the cup on bar 9
    cup.rot = 0.25 + 0.3 * ramp(t, T.bar9 + 0.3, T.bar9 + 2.8);
    const fidget = Math.sin(t * 0.9) * ramp(t, T.bar7, T.bar7 + 2);
    // lifts it as the variation begins (hidden by their body), holds it to their chest
    const up = ramp(t, T.variation + 0.3, T.variation + 3.2);
    let pos = bez(home, V(4, 98, 238), held, up);
    if (t >= T.ret - 0.6 && sid !== 'window') {
      // RETURN: carried back into the opening frame, set down on bar 16's downbeat
      const enter = V(1, 84.5, 237);
      const down = ease5(prog(t, T.ret + 0.1, T.bar16));
      pos = bez(enter, V(9, 84, 240), home, down);
      cup.fill = 0.38;
      cup.rot = 0.42;
      grip = 1 - ramp(t, T.bar16 + 0.5, T.bar16 + 2.0);
    }
    if (sid === 'empty') { pos = home; grip = 0; cup.fill = 0.38; cup.rot = 0.42; }
    cup.pos = pos;

    // right arm: lap → (over the desk edge) → cup; follows the cup while holding
    const lapW = V(-1, 61, 229), lapE = V(6, 72, 217);
    const gripW = V(pos.x - 7.2, pos.y + 5.6, pos.z - 3.6);
    const gripE = V(pos.x - 2, Math.min(pos.y + 6, 92), Math.max(219, pos.z - 19));
    const g = ease(grip);
    const rWrist = bez(lapW, V(-2, 88, 221), gripW, g);
    const rElbow = vlerp(lapE, gripE, g);

    // head: down over the notebook in the theme, lifts to the window for the variation
    const look = ramp(t, T.variation + 0.9, T.variation + 4.6) * (1 - ramp(t, T.ret - 0.5, T.ret + 3.5));
    const pitch = lerp(0.36, -0.06, look) + 0.03 * noise1(21, t * 0.25);
    const yaw = lerp(0.02, 0.22, look) + 0.02 * noise1(22, t * 0.2);
    const person = {
      present: sid === 'empty' ? 0 : 1,
      breath: Math.sin((2 * Math.PI * t) / 4.7), lean: 1.5 * look,
      pitch, yaw, grip, fidget,
      rWrist, rElbow, lElbow: V(-44, 79, 232), lWrist: V(-30, 78.6, 247),
    };
    const chair = sid === 'empty' ? { pos: V(-8, 0, 197), yaw: 0.2 } : { pos: Figure.CHAIR, yaw: 0 };
    // car light sweeping the ceiling
    const sweeps = [];
    for (const c of City.carsAt(city, t)) {
      const a = 0.05 * Math.exp(-Math.pow(c.x / 1600, 2)) * (0.6 + 0.8 * look);
      if (a > 0.004) sweeps.push({ src: V(c.x, c.y, c.z), col: [1, 0.9, 0.75], a });
    }
    const clock = sid === 'empty' ? '258' : '207';
    return { t, lampI, winI, rain: rainAt(t), rainAt, ledI, cup, person, chair, sweeps, clock, reflectK: 0.16 + 0.26 * look, ambK: 1 };
  }


  // ---- one shot → full frame (pre-post) ------------------------------------------------
  function renderShot(ctx, shot, t, comp) {
    const camO = shot.cam(t);
    const cam = MV.makeCamera(camO, W, H);
    const st = state(t, shot);
    st.bgCanvas = C.bg; st.sharp = C.sharp; st.veil = C.veil;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    comp.target = ctx;
    // outside (draws its own blur + bokeh)
    City.draw(city, ctx, C.sharp.getContext('2d'), cam, st, comp);
    const sig = (z) => cam.coc(z) / 3.2;
    const dz = (p) => cam.depth(p);
    // glass: reflections + rain, at the glass's own focus
    let L = comp.begin(sig(dz(V(cam.pos.x * 0.5, 150, Room.GZ))));
    Figure.drawReflection(L, cam, st);
    Glass.draw(glass, L, cam, st);
    // room objects, far → near
    const objs = [
      { key: 1e6, z: dz(V(cam.pos.x, 150, 290)), draw: Room.drawShell },
      { key: 9e5, z: dz(V(0, 150, 296)), draw: Room.drawFrame },
      { key: 8e5, z: dz(V(-110, 140, 284)), draw: Room.drawCurtains },
      { key: 7e5, z: dz(V(10, 96, 288)), draw: Room.drawSill },
      { key: 6e5, z: dz(V(10, 76, 255)), draw: Room.drawDesk },
      { key: dz(V(-96, 80, 276)), z: dz(V(-96, 80, 276)), draw: Room.drawBooks },
      { key: dz(V(92, 79, 281)), z: dz(V(92, 79, 281)), draw: Room.drawClock },
      { key: dz(V(52, 110, 268)), z: dz(V(45, 112, 264)), draw: Room.drawLamp },
      { key: dz(st.cup.pos) + 0.01, z: dz(st.cup.pos), draw: Room.drawCup },
      { key: dz(V(-14, 100, 222)), z: dz(V(-10, 100, 224)), draw: (c, cm, s) => Figure.draw(c, cm, s, C.person, C.tmp) },
      { key: dz(V(-14, 70, 196)), z: dz(V(-14, 75, 196)), draw: Room.drawChair },
      { key: dz(V(-140, 120, 95)), z: dz(V(-140, 120, 95)), draw: Room.drawForeground },
    ];
    objs.sort((a, b) => b.key - a.key);
    for (const o of objs) {
      if (o.z < cam.near + 2 && o.draw !== Room.drawShell) continue;
      L = comp.begin(sig(Math.max(o.z, 3)));
      L.save(); o.draw(L, cam, st); L.restore();
    }
    comp.flush();
    // the lamp's glow in the air (volumetric haze), and a cool haze from the window
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (st.lampI > 0.003) {
      const bulb = cam.p(Room.LAMP.open);
      if (bulb.z > 5) {
        MV.glow(ctx, cam, Room.LAMP.open, 22, [1.0, 0.6, 0.3], 0.16 * st.lampI);
        MV.glow(ctx, cam, V(26, 100, 250), 80, [0.9, 0.5, 0.22], 0.05 * st.lampI);
      }
    }
    ctx.restore();
    return st;
  }

  // ---- post ----------------------------------------------------------------------
  function post(ctx, t, frame) {
    const T = M.T;
    // bloom: threshold-ish via contrast on a small copy, blurred, screened back
    const b = C.bloom, bx = b.getContext('2d');
    bx.setTransform(1, 0, 0, 1, 0, 0);
    bx.filter = 'brightness(0.9) contrast(3.2) saturate(1.25)';
    bx.drawImage(ctx.canvas, 0, 0, b.width, b.height);
    bx.filter = 'none';
    const b2 = C.bloom2, b2x = b2.getContext('2d');
    b2x.clearRect(0, 0, b2.width, b2.height);
    b2x.filter = `blur(${(W / 1920 * 5).toFixed(2)}px)`; b2x.drawImage(b, 0, 0); b2x.filter = 'none';
    ctx.save();
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.55;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(b2, 0, 0, W, H);
    ctx.restore();
    // grade: lift the blacks toward blue-gray (film black, never digital zero)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgb(7,9,14)'; ctx.fillRect(0, 0, W, H);
    // vignette
    ctx.globalCompositeOperation = 'multiply';
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.35, W / 2, H * 0.5, H * 1.02);
    vg.addColorStop(0, 'rgb(255,255,255)'); vg.addColorStop(1, 'rgb(120,118,125)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // grain (deterministic per frame)
    ctx.save();
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.09;
    const g = C.grain[frame % C.grain.length];
    const ox = Math.floor(hash(frame * 7 + 1) * 256), oy = Math.floor(hash(frame * 13 + 5) * 256);
    const pat = ctx.createPattern(g, 'repeat');
    const sc = Math.max(1, W / 1920 * 1.5);
    ctx.translate(-ox, -oy); ctx.scale(sc, sc);
    ctx.fillStyle = pat; ctx.fillRect(0, 0, (W + 512) / sc, (H + 512) / sc);
    ctx.restore();
    // title — minimal, over the rain, as the lamp dies
    const ta = smooth(T.outro + 4.3, T.outro + 6.3, t) * (1 - smooth(T.end + 0.6, T.end + 2.2, t));
    if (ta > 0.002) {
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s = W / 1920;
      ctx.fillStyle = `rgba(232,226,214,${(0.92 * ta).toFixed(3)})`;
      ctx.font = `400 ${Math.round(50 * s)}px "Cormorant Garamond", Georgia, serif`;
      ctx.letterSpacing = `${Math.round(17 * s)}px`;
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18 * s;
      ctx.fillText('COFFEE AT 2AM', W / 2 + 8 * s, H * 0.3);
      ctx.letterSpacing = `${Math.round(2 * s)}px`;
      ctx.font = `italic 400 ${Math.round(25 * s)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillStyle = `rgba(214,206,194,${(0.68 * ta).toFixed(3)})`;
      ctx.fillText('Music composed by code.', W / 2, H * 0.3 + 54 * s);
      ctx.restore();
    }
    // fades: up from black at the start, down to black at the end
    const fade = smooth(0.0, 2.8, t) * (1 - smooth(T.end + 0.9, T.dur - 0.25, t));
    if (fade < 1) {
      ctx.save(); ctx.globalAlpha = 1 - fade; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }

  function render(ctx, t, frame) {
    const plan = shotsAt(t);
    renderShot(ctx, plan[0].s, t, C.comp.a);
    if (plan.length > 1 && plan[1].w > 0.001) {
      const bx = C.b.getContext('2d');
      renderShot(bx, plan[1].s, t, C.comp.b);
      ctx.save(); ctx.globalAlpha = plan[1].w; ctx.drawImage(C.b, 0, 0); ctx.restore();
    }
    post(ctx, t, frame);
    return plan.map((p) => p.s.id).join('>');
  }

  // a single still for the YouTube thumbnail
  function renderThumb(ctx) {
    const T = M.T;
    const t = T.bar9 - 1.0; // a theme moment: lamp on, rain steady, cup at home
    const shot = {
      id: 'empty', empty: true,
      cam: () => {
        const pos = V(48, 99, 172);
        return { pos, target: V(22, 91, 262), f: 2000, aperture: 0.85, focus: len(sub(V(13, 82, 242), pos)) };
      },
    };
    renderShot(ctx, shot, t, C.comp.a);
    post(ctx, 30, 7);
  }

  global.Film = { init, render, renderThumb, state, shotsAt, get M() { return M; } };
})(window);
