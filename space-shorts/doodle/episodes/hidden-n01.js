/*
 * hidden-n01-outlook: "Why did Outlook break?" (Hidden Tech, breaking-news doodle Short).
 * Reads the frozen VO word times (window.DOODLE_TIMING); every on-screen event is anchored to a spoken word.
 * The top part (anchors, captions, sfx cues) is plain data and also loads in Node (mix.mjs, qa.mjs);
 * the scenes below need the engine (window.DOODLE).
 *
 * No logos or brand marks: a generic envelope icon labeled "MAIL" stands in; names appear only as words.
 */
(function () {
  'use strict';
  const T = window.DOODLE_TIMING;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const L = {}; T.lines.forEach((l) => { L[l.key] = l; });
  const w = (k, word, nth = 0) => { const h = L[k].words.filter((x) => norm(x.w) === word); if (!h[nth]) throw new Error(`no word ${k}/${word}/${nth}`); return h[nth].start; };

  // ---------- scene starts ----------
  const S = {
    hook: 0,
    globe: w('L1', 'seventyfour') - 0.06,
    inbox: w('L1', 'and') - 0.03,
    router: w('L1', 'and', 1) - 0.1,
    chart: L.L2.start - 0.1,
    kitchen: L.L3.start - 0.1,
    check: L.L4.start - 0.1,
    failing: L.L5.start - 0.1,
    buried: L.L6.start - 0.1,
    door: w('L6', 'even') - 0.1,
    back: L.L7.start - 0.1,
    hack: L.L8.start - 0.1,
    lever: w('L8', 'trouble') - 0.05,
    relight: w('L8', 'and') - 0.1,
    clock: L.L9.start - 0.1,
    queue: w('L9', 'emails') - 0.03,
    sig: L.L10.start - 0.15,
  };
  // ---------- word anchors used by the scenes and the SFX ----------
  const A = {
    nothing: w('L1', 'nothing'), noNew: w('L1', 'no'), sending: w('L1', 'nothing', 1), wasnt: w('L1', 'wasnt'),
    hundred: w('L2', 'hundred'), reported: w('L2', 'reported'), so: w('L2', 'so'),
    asA: w('L3', 'as'), thousands: w('L3', 'thousands'),
    supervisor: w('L4', 'supervisor'), are: w('L4', 'are'), okay: w('L4', 'okay'), fail: w('L4', 'fail'), check: w('L4', 'check'), sent: w('L4', 'sent'),
    failing: w('L5', 'failing'), lot: w('L5', 'a'), one: w('L5', 'one'),
    handle: w('L6', 'handle'), too: w('L6', 'too'), where: w('L6', 'where'), securely: w('L6', 'securely'), got: w('L6', 'got'), jammed: w('L6', 'jammed'),
    every: w('L7', 'every'), cookBack: w('L7', 'back'), instantly: w('L7', 'instantly'), buried: w('L7', 'buried'), down: w('L7', 'down'), again: w('L7', 'again'),
    hackWasnt: w('L8', 'wasnt'), hack: w('L8', 'hack'), earlier: w('L8', 'earlier'), rolled: w('L8', 'rolled'), little: w('L8', 'little'),
    almost: w('L9', 'almost'), werent: w('L9', 'werent'), stuck: w('L9', 'stuck'), waiting: w('L9', 'waiting'), cook: w('L9', 'cook'),
    hidden: w('L10', 'hidden'), follow: w('L10', 'follow'), especially: w('L10', 'especially'),
  };

  // ---------- captions: [spoken words in the chunk, on-screen text ({..} = gold keyword)] ----------
  const CAPS = {
    L1: [[8, 'This week, people in at least {74 countries}'], [5, 'opened {Outlook} and got nothing.'], [5, 'No new mail. {Nothing sending.}'], [6, "And no, it wasn't {your Wi-Fi.}"]],
    L2: [[11, 'Over {130,000} people reported it within hours.'], [4, 'So what {actually broke?}']],
    L3: [[4, "Picture Microsoft's email system"], [5, 'as a giant {restaurant kitchen,}'], [4, 'with {thousands of cooks.}']],
    L4: [[6, 'A {supervisor} keeps checking every cook:'], [3, '{Are you okay?}'], [7, "Fail the check, and you're {sent home.}"]],
    L5: [[7, 'On Thursday, cooks started {failing} that check.'], [4, '{A lot} of them.'], [8, 'And {one by one,} they were sent home.']],
    L6: [[4, 'The cooks still working'], [6, 'had to handle {every single order,}'], [5, 'and it was {too much.}'], [4, 'Even the {front door,}'], [7, 'where every order gets checked in securely,'], [2, '{got jammed.}']],
    L7: [[4, 'And it got {worse.}'], [5, 'Every cook they brought back'], [5, 'was instantly {buried in orders,}'], [4, 'and {went down again.}']],
    L8: [[6, "Microsoft says it wasn't {a hack.}"], [4, 'It traced the trouble'], [5, 'to an earlier {network upgrade,}'], [5, '{rolled back} a recent change,'], [5, 'and brought the kitchen back'], [5, '{a little at a time.}']],
    L9: [[5, 'It took {almost a day.}'], [3, 'And your emails?'], [3, "They {weren't deleted.}"], [6, 'Most were just {stuck in line,}'], [4, 'waiting for a cook.']],
  };
  const captions = [];
  T.lines.forEach((ln, li) => {
    const defs = CAPS[ln.key]; if (!defs) return;
    if (defs.reduce((a, d) => a + d[0], 0) !== ln.words.length) throw new Error(`caption word count != spoken words for ${ln.key}`);
    let k = 0; const next = T.lines[li + 1];
    defs.forEach(([n, text], ci) => {
      const t0 = ci === 0 ? (li === 0 ? S.globe : ln.start - 0.1) : ln.words[k].start - 0.08;
      captions.push({ line: ln.key, text, t0, t1: 0 }); k += n;
      if (ci === defs.length - 1) captions[captions.length - 1].t1 = Math.min(ln.end + 0.3, (next ? next.start : T.duration) - 0.11);
    });
  });
  captions.forEach((c, i) => { if (!c.t1) c.t1 = captions[i + 1].t0; });
  captions[captions.length - 1].t1 = S.sig;       // L9's last chunk hands over to the signature card

  // ---------- kitchen bookkeeping (shared by the wide shots and the SFX) ----------
  const FAIL_ORDER = [7, 12, 1, 15, 9, 4, 10, 17, 0, 6, 13, 3];       // station indices that fail (of 18)
  const xAt = (k) => A.failing + k * 0.2;
  const leaveAt = (k) => Math.max(xAt(k) + 0.4, A.one - 0.3 + k * 0.14);
  const darkAt = (k) => leaveAt(k) + 0.3;
  const relitAt = (k) => S.relight + 0.3 + k * 0.17;                  // k-th station to come back

  // ---------- SFX cues (names = audio/<id>/sfx/<name>.mp3; gains in dB) ----------
  const sfx = [];
  const cue = (name, at, gain, extra) => sfx.push({ name, at: +Math.max(0, at).toFixed(3), gain, ...(extra || {}) });
  Object.entries(S).forEach(([k, t]) => { if (t > 0) cue('paper-swish', t - 0.05, -17); });
  cue('pencil-scribble', 0.0, -20, { dur: 1.2, fade: 0.3 });
  [0.15, 0.4, 0.65, 0.9].forEach((d) => cue('paper-pop', S.globe + d, -19));
  cue('boing', A.nothing, -15);
  cue('boing', A.sending + 0.15, -17);
  cue('check-ding', A.wasnt, -13);
  cue('pencil-scribble', S.chart + 0.15, -14, { dur: 1.5, fade: 0.3 });
  cue('paper-pop', A.hundred + 0.3, -13);
  cue('boing', A.so, -13);
  [0.1, 0.35, 0.6, 0.85].forEach((d) => cue('paper-pop', S.kitchen + d, -17));
  cue('paper-pop', A.are - 0.1, -15);
  cue('check-ding', A.okay + 0.45, -13);
  cue('alarm-ding', A.check, -13);
  cue('paper-swish', A.sent + 0.1, -15);
  FAIL_ORDER.forEach((_, k) => { if (k % 2 === 0) cue('alarm-ding', xAt(k), -17 - (k > 4 ? 2 : 0)); });
  cue('envelope-rustle', S.buried + 0.3, -13, { dur: 4.2, fade: 0.6 });
  cue('alarm-ding', A.too, -12);
  cue('envelope-rustle', S.door + 0.1, -15, { dur: 3.2, fade: 0.6 });
  cue('boing', A.jammed, -12);
  cue('paper-pop', A.cookBack - 0.05, -14);
  cue('stamp-thud', A.instantly + 0.4, -10);
  cue('envelope-rustle', A.instantly + 0.4, -13, { dur: 1.4, fade: 0.5 });
  cue('boing', A.down, -14);
  cue('pencil-scribble', A.again, -15, { dur: 0.9, fade: 0.3 });
  cue('pencil-scribble', A.hackWasnt, -14, { dur: 0.6, fade: 0.2 });
  cue('stamp-thud', A.hack + 0.12, -8);
  cue('lever-clunk', A.rolled - 0.02, -10);
  for (let k = 0; k < FAIL_ORDER.length; k += 2) cue('check-ding', relitAt(k), -18);
  cue('clock-spin', S.clock + 0.05, -12, { dur: 1.3, fade: 0.3 });
  cue('paper-pop', A.almost, -14);
  cue('paper-pop', A.werent, -15);
  cue('check-ding', A.cook, -12);
  cue('paper-pop', S.sig + 0.1, -13);
  cue('boing', A.hidden + 0.1, -16);
  sfx.sort((a, b) => a.at - b.at);

  const EP = { id: T.id, S, A, captions, sfx, scenes: [] };
  window.DOODLE_EP = EP;
  if (!window.DOODLE || !window.DOODLE.R) return;      // Node: data only

  // =====================================================================================
  //                                      SCENES
  // =====================================================================================
  const D = window.DOODLE, { C, R, withT, popAt, cam, sid, rnd, brnd, rng, clamp, lerp, prog, easeOut, easeIn, easeIO, back, pop, text, tokens, richLine, strip, ground, arrow, check, cross, tag, bubble, rrect } = D;
  const K = D.chars;
  const TAGY = 1426;                                    // fact labels sit just above the bottom safe line

  // big title strip (hook + thumbnails)
  function bigTitle(lines, sub, size = 112) {
    const h = lines.length * (size + 4) + (sub ? 84 : 20) + 40, cy = 212 + h / 2;
    strip(540, cy, 900, h, -0.02, 'title' + lines[0]);
    withT(540, cy, 1, 1, -0.02, () => {
      const top = -h / 2 + 30 + size / 2;
      lines.forEach((ln, i) => richLine(tokens(ln), 0, top + i * (size + 4), size, 1, { key: 'title' + i }));
      if (sub) text(sub, 0, top + lines.length * (size + 4) - 6, { size: 56 });
    });
  }
  const frozenLines = (x, y, dir) => { const c = D.ctx; c.save(); c.strokeStyle = C.ink; c.lineWidth = 4; c.lineCap = 'round'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + dir * 70, y + i * 20); c.lineTo(x + dir * (104 + (i ? 0 : 14)), y + i * 20); c.stroke(); } c.restore(); };

  // ---- S0: HOOK (frame 0 is complete: nothing animates in) ----
  function hook(t) {
    ground(110, 900, 1422, 'hook');
    const sh = Math.sin(t * 40) * 1.5;
    [[170, 830, -0.32, 1, 'worried'], [868, 800, 0.26, -1, 'ooh'], [150, 1150, 0.2, 1, 'ooh'], [836, 1100, -0.22, -1, 'worried']].forEach(([x, y, r, d, e], i) => {
      frozenLines(x, y, -d); K.envelope(x + sh * (i % 2 ? 1 : -1), y, 0.9, { rot: r, expr: e, key: 'hookenv' + i });
    });
    K.phone(500, 1420, 1.3, { expr: 'worried', spin: t * 5, sweat: true, key: 'hookphone' });
    bigTitle(['WHY DID', '{OUTLOOK} BREAK?'], 'for almost a day');
  }

  // ---- S1: globe, ~74 pins ----
  const PINS = (() => { const r = rng(7474), out = []; while (out.length < 74) { const x = r() * 2 - 1, y = r() * 2 - 1; if (x * x + y * y < 0.86 && out.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > 0.012)) out.push({ x, y }); } return out; })();
  function globe(t) {
    const lt = t - S.globe;
    cam(540, 1000, 1 + 0.03 * prog(lt, 0, 2), () => {
      K.globe(500, 960 + Math.sin(t * 2) * 5, 1.15, PINS, clamp((lt - 0.12) / 0.95) * 74.99);
      popAt(t, S.globe + 0.5, 500, 1390, () => tag('AT LEAST {74 COUNTRIES}', 0, 0, { size: 58, hp: easeOut(prog(t, S.globe + 0.7, 0.3)) }));
    });
  }

  // ---- S2: the inbox that never loads ----
  function inbox(t) {
    ground(110, 900, 1442, 'inbox');
    const sweating = t > A.noNew;
    K.phone(500, 1440, 1.42, { expr: sweating ? 'sweating' : 'worried', spin: t * 5, status: t > A.noNew - 0.05 ? 'NO NEW MAIL' : '', key: 'inboxphone', sweat: true });
    // an outgoing envelope that keeps bouncing back
    const p = pop(t, A.sending - 0.1, 0.3);
    if (p > 0) {
      const ph = ((t - A.sending) * 1.7) % 1, bx = 170 - Math.abs(Math.sin(ph * Math.PI)) * 50;
      withT(bx, 860, p, p, 0, () => K.envelope(0, 0, 1, { rot: -0.15 + Math.sin(t * 12) * 0.05, expr: 'worried', key: 'outenv' }));
      sid('wall'); R.line(84, 760, 84, 960, { strokeWidth: 7 });
      const c = D.ctx; c.save(); c.strokeStyle = C.ink; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(84, 780 + i * 34); c.lineTo(62, 800 + i * 34); c.stroke(); } c.restore();
    }
    popAt(t, A.nothing, 850, 800, () => K.envelope(0, 0, 0.9, { rot: 0.2, expr: 'sleeping', key: 'inenv' }));
  }

  // ---- S3: not your Wi-Fi ----
  function routerScene(t) {
    const lt = t - S.router;
    ground(130, 880, 1302, 'router');
    const bob = 1 + Math.sin(t * 6) * 0.015;
    withT(500, 1300, 1, bob, 0, () => K.router(0, 0, 1.5, { waves: Math.floor(clamp(lt / 0.5) * 3.99), expr: 'happy' }));
    const p = prog(t, A.wasnt, 0.3);
    if (p > 0) {
      popAt(t, A.wasnt - 0.05, 782, 780, () => { sid('okbadge'); R.circle(0, 0, 150, { fill: C.green, strokeWidth: 6 }); });
      check(782 + 8, 772, 1.5, p, C.greenD);
    }
    popAt(t, A.wasnt + 0.1, 500, TAGY - 14, () => tag('{NOT YOUR WI-FI}', 0, 0, { size: 64, hp: easeOut(prog(t, A.wasnt + 0.3, 0.3)) }));
  }

  // ---- S4: reports chart ----
  const CHART = [[150, 1296], [290, 1288], [410, 1272], [500, 1236], [575, 1130], [650, 930], [730, 740], [800, 690]];
  function chart(t) {
    const lt = t - S.chart;
    sid('chartaxes');
    arrow([150, 1340], [150, 1000], [150, 640], easeOut(prog(lt, 0.05, 0.4)), { width: 6 });
    arrow([150, 1340], [520, 1340], [890, 1340], easeOut(prog(lt, 0.1, 0.4)), { width: 6 });
    const p = easeIO(prog(lt, 0.3, 1.2)) * (CHART.length - 1);
    if (p > 0) {
      const pts = []; for (let i = 0; i <= Math.floor(p); i++) pts.push(CHART[i]);
      const f = p - Math.floor(p), i = Math.floor(p); if (f > 0.01 && i + 1 < CHART.length) pts.push([lerp(CHART[i][0], CHART[i + 1][0], f), lerp(CHART[i][1], CHART[i + 1][1], f)]);
      sid('chartline');
      if (pts.length > 1) R.curve(pts, { stroke: C.redD, strokeWidth: 10, roughness: 0.9 });
      const e = pts[pts.length - 1]; R.circle(e[0], e[1], 34, { fill: C.red, strokeWidth: 5 });
    }
    // counter
    const cp = prog(t, A.hundred - 0.1, 1.0), n = Math.round(easeOut(cp) * 131) * 1000;
    popAt(t, A.hundred - 0.15, 400, 760, () => {
      const str = n.toLocaleString('en-US') + (cp >= 1 ? '+' : '');
      const wd = D.measure('131,000+', 132);
      D.marker(-wd / 2 - 14, -64, wd + 28, 128, easeOut(prog(t, A.hundred + 0.9, 0.3)), 'counter');
      text(str, 0, 0, { size: 132, key: 'counter', id: 'counter' });
      text('REPORTS', 0, 108, { size: 72 });
    });
    popAt(t, A.reported, 500, TAGY, () => tag('Downdetector peak, via TechRadar', 0, 0, { size: 42 }));
    const q = pop(t, A.so, 0.4);
    if (q > 0) withT(330, 1090, q, q, Math.sin(t * 5) * 0.08, () => { text('?', 8, 8, { size: 330, color: C.gold, key: 'qs', deco: true }); text('?', 0, 0, { size: 330, key: 'q', deco: true }); });
  }

  // ---- kitchen wide shot (S5 intro, S7 failing, S13 relight) ----
  const ROWS = [{ y: 650, s: 0.42, xs: [150, 300, 450, 600, 750, 900] }, { y: 850, s: 0.62, xs: [190, 390, 590, 790] }, { y: 1080, s: 0.8, xs: [150, 380, 610, 840] }, { y: 1320, s: 0.98, xs: [150, 380, 610, 828] }];
  const STN = []; ROWS.forEach((r, ri) => r.xs.forEach((x) => STN.push({ x, y: r.y, s: r.s, row: ri })));
  // state(i) -> { appear (0..1 pop), lit, cook (0..1 scale), expr, red, mark: {type, p}, leave: {p, dir}, spark }
  function kitchen(t, state) {
    ROWS.forEach((row, ri) => {
      const idx = STN.map((s, i) => i).filter((i) => STN[i].row === ri);
      for (const i of idx) {
        const s = STN[i], st = state(i); if (st.appear <= 0) continue;
        withT(s.x, s.y, st.appear, st.appear, 0, () => {
          if (st.cook > 0 && !st.leave) {
            const bob = 1 + Math.sin(t * 7 + i * 1.7) * 0.025;
            withT(0, -4 * s.s, st.cook, st.cook * bob, 0, () => K.person(0, 0, s.s, { key: 'kc' + i, expr: st.expr || 'happy', red: st.red || 0, pose: st.pose || 'cook', prop: st.pose ? null : 'spoon' }));
          }
          K.station(0, 0, s.s, { lit: st.lit, key: 'ks' + i });
          if (st.spark > 0 && st.spark < 1) { const c = D.ctx; c.save(); c.strokeStyle = C.gold; c.lineWidth = 6 * s.s; c.lineCap = 'round'; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, r0 = (60 + st.spark * 70) * s.s, r1 = r0 + 34 * s.s * (1 - st.spark); c.beginPath(); c.moveTo(Math.cos(a) * r0, -110 * s.s + Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, -110 * s.s + Math.sin(a) * r1); c.stroke(); } c.restore(); }
        });
      }
      for (const i of idx) {                      // in front of the row: cooks walking out, and the marks
        const s = STN[i], st = state(i);
        if (st.leave && st.leave.p < 1) {
          const p = st.leave.p, dir = st.leave.dir, dist = dir > 0 ? 1180 - s.x : s.x + 120;
          K.person(s.x + dir * easeIn(p) * dist, s.y + 6 * s.s, s.s, { key: 'kc' + i, expr: 'worried', pose: 'carry', prop: 'suitcase', walk: p * dist / (70 * s.s) / 2, flip: dir < 0 });
        }
        if (st.mark && st.mark.p > 0 && !(st.leave && st.leave.p > 0.15)) (st.mark.type === 'x' ? cross : check)(s.x, s.y - 345 * s.s, 1.25 * s.s + 0.25, st.mark.p);
      }
    });
  }
  const failK = (i) => FAIL_ORDER.indexOf(i);
  const litCount = (t, fn) => STN.reduce((a, _, i) => a + (fn(i) ? 1 : 0), 0);
  function counterTag(n, x) { tag(`STATIONS OPEN: {${n}}`, x, TAGY, { size: 50, id: 'open' }); }

  function kitchenIntro(t) {
    const lt = t - S.kitchen;
    cam(540, 1000, 1 + 0.035 * prog(lt, 0, 5.5), () => {
      kitchen(t, (i) => ({ appear: pop(t, S.kitchen + 0.08 + STN[i].row * 0.24 + (i % 6) * 0.045, 0.3), lit: 1, cook: 1 }));
    });
    popAt(t, A.asA, 500, TAGY, () => tag("Kitchen = Microsoft's email servers", 0, 0, { size: 44 }));
  }
  function failing(t) {
    kitchen(t, (i) => {
      const k = failK(i); if (k < 0) return { appear: 1, lit: 1, cook: 1, expr: t > A.lot ? 'worried' : 'happy' };
      const tiny = STN[i].row === 0, lp = prog(t, leaveAt(k), tiny ? 0.25 : 1.1);
      return { appear: 1, lit: t < darkAt(k) ? 1 : 0, cook: tiny ? 1 - lp : 1, expr: t > xAt(k) ? 'worried' : 'happy', pose: t > xAt(k) ? 'idle' : null,
        mark: { type: 'x', p: prog(t, xAt(k), 0.18) * (tiny && lp >= 1 ? 0 : 1) }, leave: !tiny && lp > 0 ? { p: lp, dir: STN[i].x > 500 ? 1 : -1 } : null };
    });
    counterTag(litCount(t, (i) => failK(i) < 0 || t < darkAt(failK(i))), 500);
  }
  function relight(t) {
    const order = FAIL_ORDER.slice().reverse();
    kitchen(t, (i) => {
      const k = order.indexOf(i); if (k < 0) return { appear: 1, lit: 1, cook: 1 };
      const on = t >= relitAt(k);
      return { appear: 1, lit: on ? 1 : 0, cook: on ? pop(t, relitAt(k), 0.3) : 0, spark: prog(t, relitAt(k), 0.35) };
    });
    counterTag(litCount(t, (i) => order.indexOf(i) < 0 || t >= relitAt(order.indexOf(i))), 330);
    tag('Per Microsoft', 770, TAGY, { size: 42 });
  }

  // ---- S6: the supervisor's health check ----
  function checkScene(t) {
    const G = 1332;
    ground(50, 930, G, 'check');
    const sent = prog(t, A.sent, 0.95);
    K.door(832, G, 0.95, { open: easeOut(prog(t, A.sent - 0.15, 0.35)), sign: 'EXIT', key: 'exitdoor' });
    K.station(128, G, 1.0, { lit: 1, key: 'cs0' });
    const bobA = 1 + Math.sin(t * 7) * 0.02;
    withT(272, G, 1, bobA, 0, () => K.person(0, 0, 1.05, { key: 'cookA', expr: 'happy', pose: 'cook', prop: 'spoon', flip: true }));
    // supervisor: faces cook A, then turns to cook B
    const turned = t > A.fail - 0.2, sx = lerp(446, 486, easeOut(prog(t, A.fail - 0.2, 0.3))), hop = Math.sin(prog(t, A.fail - 0.2, 0.3) * Math.PI) * 26;
    K.person(sx, G - hop, 1.08, { key: 'sup', hat: 'hair', tie: true, expr: 'neutral', pose: 'hold', prop: 'clipboard', flip: !turned });
    // cook B fails and walks out
    const bx = lerp(650, 832, easeIO(sent)), bs = lerp(1.05, 0.86, sent);
    if (sent < 1) {
      D.ctx.save(); D.ctx.globalAlpha = 1 - prog(sent, 0.78, 0.22);
      K.person(bx, G, bs, { key: 'cookB', expr: t > A.check ? 'sweating' : t > A.fail - 0.2 ? 'worried' : 'happy', red: 0.5 * prog(t, A.check, 0.4), pose: sent > 0 ? 'carry' : 'idle', prop: sent > 0 ? 'suitcase' : null, walk: sent > 0 ? sent * 3 : null, flip: sent <= 0 });
      D.ctx.restore();
    }
    if (t < A.fail + 0.1) popAt(t, A.are - 0.12, 410, G - 440, () => bubble('OK?', 0, 0, { size: 72, tx: 30, ty: 110 }));
    check(272, G - 400, 1.5, prog(t, A.okay + 0.45, 0.25));
    if (sent < 0.3) cross(650, G - 400, 1.5, prog(t, A.check, 0.22));
    popAt(t, A.supervisor, 430, TAGY, () => tag('Automated health check', 0, 0, { size: 46 }));
  }

  // ---- S8: the cooks still working, buried ----
  const BX = [210, 500, 780], BG = 1400;
  const PILE = (() => {
    const r = rng(8086), out = []; let guard = 0;
    while (out.length < 84 && guard++ < 5000) {
      const x = 80 + r() * 830, h = 150 + 150 * (1 - Math.abs(x - 490) / 460), y = BG - 14 - Math.pow(r(), 1.5) * h;
      if (BX.some((bx) => (x - bx) ** 2 + (y - (BG - 206)) ** 2 < 68 * 68)) continue;
      out.push({ x, y, rot: (r() - 0.5) * 1.6, kind: r() < 0.5 ? 1 : 0, s: 0.95 + r() * 0.35 });
    }
    BX.forEach((bx, i) => out.push({ x: bx + (i - 1) * 6, y: BG - 322, rot: 0.3 - i * 0.25, kind: i % 2, s: 1.05, hat: true }));
    return out.sort((a, b) => (a.hat ? 1 : 0) - (b.hat ? 1 : 0) || b.y - a.y);
  })();
  function buried(t) {
    const lt = t - S.buried, hot = t > A.too;
    cam(540, 960, 1 + 0.03 * prog(lt, 0, 4.5), () => {
      [150, 330, 510, 690, 870].forEach((x, i) => K.station(x, 800, 0.52, { lit: 0, key: 'bd' + i }));
      sid('bgshelf'); R.line(60, 802, 960, 802, { strokeWidth: 3.5 });
      ground(40, 950, BG, 'buried');
      const red = prog(lt, 0.9, 3.0);
      BX.forEach((x, i) => {
        const jit = hot ? Math.sin(t * 38 + i * 2) * 4 : 0;
        K.person(x + jit, BG - 6, 1.0, { key: 'bc' + i, expr: lt > 1.6 ? 'sweating' : 'worried', red, pose: 'up' });
        K.station(x, BG, 1.0, { lit: 1, key: 'bs' + i });
      });
      PILE.forEach((p, k) => {
        const t0 = S.buried + 0.2 + (k / PILE.length) * 3.3, f = prog(t, t0, 0.42); if (f <= 0) return;
        const yy = lerp(p.y - 1000, p.y, easeIn(f)) - (f >= 1 ? 0 : 0) - Math.sin(prog(t, t0 + 0.42, 0.22) * Math.PI) * 14;
        K.ticket(p.x, yy, p.s, p.rot + (1 - f) * 2, p.kind, 'pile' + k);
      });
      BX.forEach((x, i) => { const q = pop(t, A.too + i * 0.09, 0.3); if (q > 0) withT(x + 96, BG - 330, q, q, 0.12, () => text('!', 0, 0, { size: 150, color: C.redD, deco: true, key: 'bang' + i })); });
    }, hot ? 7 : 0);
  }

  // ---- S9: the front door jams ----
  const CROWD = (() => { const r = rng(909), out = []; for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) out.push({ x: 92 + col * 96 + (r() - 0.5) * 26 + row * 8, y: 1012 + row * 92 + (r() - 0.5) * 22, rot: (r() - 0.5) * 0.5, ph: r() * 6 }); return out.sort((a, b) => a.y - b.y); })();
  function doorScene(t) {
    const G = 1342, jam = t > A.jammed;
    cam(540, 960, 1, () => {
      ground(40, 940, G, 'door');
      K.door(790, G, 1.0, { sign: 'FRONT DOOR', lock: true, key: 'frontdoor' });
      CROWD.forEach((e, i) => {
        const a = easeOut(prog(t, S.door + 0.05 + (CROWD.length - i) * 0.05, 0.5)); if (a <= 0) return;
        const sq = jam ? 1 : 0.5;
        K.envelope(e.x - (1 - a) * 620 + Math.sin(t * 13 + e.ph) * 5 * sq, e.y + Math.cos(t * 11 + e.ph) * 4 * sq, 0.74, { rot: e.rot + Math.sin(t * 9 + e.ph) * 0.1, expr: jam ? (i % 3 ? 'sweating' : 'xeyes') : (i % 2 ? 'worried' : 'neutral'), key: 'crowd' + i });
      });
      K.envelope(540 + Math.sin(t * 13) * 4, 1262, 0.8, { rot: 0.1, expr: 'worried', key: 'crowdlead' });
      K.person(640, G, 1.05, { key: 'doorman', hat: 'cap', expr: t > A.got ? 'sweating' : 'worried', pose: 'hold', prop: 'clipboard', flip: true });
      const q = pop(t, A.jammed, 0.3);
      if (q > 0) withT(300, 860, q, q, -0.08, () => { const wd = D.measure('JAMMED!', 120); sid('jam'); R.rect(-wd / 2 - 30, -78, wd + 60, 156, { fill: C.white, stroke: C.redD, strokeWidth: 8, roughness: 1.8 }); text('JAMMED!', 0, 4, { size: 120, color: C.redD }); });
    }, jam && t < A.jammed + 0.4 ? 9 : 0);
    popAt(t, A.where, 480, TAGY, () => tag('Secure connection step = overwhelmed', 0, 0, { size: 42 }));
  }

  // ---- S10: brought back -> buried -> down ----
  const BUNDLE = (() => { const r = rng(1010), out = []; for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 86; out.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, rot: (r() - 0.5) * 1.8, kind: i % 2, hx: (r() - 0.5) * 330, hy: -18 - r() * 120 * (1 - Math.abs(r() - 0.5)) }); } return out; })();
  function backScene(t) {
    const G = 1100, CX = 372, tDrop = A.instantly + 0.16, tLand = tDrop + 0.26;
    const arrive = prog(t, A.every, A.cookBack - 0.12 - A.every), landed = t >= tLand;
    ground(100, 900, G, 'back');
    K.station(610, G, 1.2, { lit: t > A.cookBack - 0.12 && t < A.down ? 1 : 0, key: 'bks' });
    if (t < A.every) K.zzz(690, G - 210, 1.2);
    // the cook
    if (arrive > 0) {
      const x = lerp(-90, CX, easeOut(arrive)), sq = landed ? lerp(1, 0.2, easeOut(prog(t, tLand, 0.1))) : 1;
      K.person(x, G, 1.15, { key: 'bkc', expr: landed ? 'xeyes' : 'happy', pose: arrive < 1 ? 'idle' : landed ? 'idle' : 'wave', walk: arrive < 1 ? arrive * 4 : null, sy: sq, sx: landed ? lerp(1, 1.5, easeOut(prog(t, tLand, 0.1))) : 1, red: landed ? 0.7 : 0 });
    }
    // the bundle of waiting orders: hangs, wobbles, drops, scatters
    const drop = easeIn(prog(t, tDrop, tLand - tDrop)), by = lerp(650, G - 150, drop), sway = landed ? 0 : Math.sin(t * 2.4) * 0.07 * (1 - drop);
    if (!landed) { sid('rope'); R.line(CX, 430, CX + Math.sin(sway) * 200, by - 96, { strokeWidth: 4 }); }
    const sc = pop(t, S.back + 0.1, 0.4), spread = easeOut(prog(t, tLand, 0.22));
    BUNDLE.forEach((b, i) => {
      const x = CX + lerp(b.x + Math.sin(sway) * 200, b.hx, spread), y = lerp(by + b.y, G + b.hy, spread);
      withT(x, y, sc, sc, 0, () => K.ticket(0, 0, 1.15, b.rot + sway * 2, b.kind, 'bun' + i));
    });
    if (landed && t < tLand + 0.3) { const c = D.ctx, k = prog(t, tLand, 0.3); c.save(); c.strokeStyle = C.ink; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, r0 = 150 + k * 90, r1 = r0 + 50 * (1 - k); c.beginPath(); c.moveTo(CX + Math.cos(a) * r0 * 1.3, G - 60 + Math.sin(a) * r0); c.lineTo(CX + Math.cos(a) * r1 * 1.3, G - 60 + Math.sin(a) * r1); c.stroke(); } c.restore(); }
    // loop: back -> buried -> down
    const LY = 1300, words = [['BACK', 190, A.cookBack], ['BURIED', 500, A.buried], ['DOWN', 808, A.down]];
    const active = t >= A.down ? 2 : t >= A.buried ? 1 : 0;
    words.forEach(([str, x, at], i) => popAt(t, at, x, LY, () => richLine(tokens(i === active || t > A.again + 0.5 ? `{${str}}` : str), 0, 0, 62, easeOut(prog(t, at + 0.1, 0.25)), { key: 'loop' + i })));
    sid('looparrows');
    arrow([268, LY], [320, LY - 26], [392, LY], easeOut(prog(t, A.buried - 0.3, 0.3)));
    arrow([612, LY], [660, LY - 26], [722, LY], easeOut(prog(t, A.down - 0.3, 0.3)));
    arrow([808, LY + 44], [500, LY + 190], [190, LY + 48], easeIO(prog(t, A.again, 0.55)));
  }

  // ---- S11: not a hack ----
  function hackScene(t) {
    const land = A.hack + 0.12, sp = prog(t, land - 0.13, 0.13);
    cam(540, 960, 1, () => {
      ground(130, 880, 1332, 'hack');
      K.hacker(500, 1330, 1.45);
      const p = prog(t, A.hackWasnt, 0.34);
      if (p > 0) { sid('hackx'); const o = { stroke: C.redD, strokeWidth: 22, roughness: 1.4 }, a = clamp(p * 2), b = clamp(p * 2 - 1); R.line(320, 950, 320 + 360 * a, 950 + 370 * a, o); if (b > 0) R.line(680, 950, 680 - 360 * b, 950 + 370 * b, o); }
      if (sp > 0) { D.ctx.save(); D.ctx.globalAlpha = clamp(sp * 1.5); K.stamp(500, 700, lerp(2.3, 1, easeIn(sp)), -0.09, 'NOT A HACK'); D.ctx.restore(); }
    }, t >= land && t < land + 0.25 ? 12 : 0);
    tag('Per Microsoft', 500, TAGY, { size: 42 });
  }

  // ---- S12: the network change is rolled back ----
  function leverScene(t) {
    const pull = prog(t, A.rolled, 0.36), ang = lerp(0.55, -0.55, back(pull)), fwd = pull <= 0;
    ground(120, 890, 1332, 'lever');
    K.leverBox(500, 1330, 1.3, ang, 'NETWORK CHANGE');
    if (fwd) {                                     // trouble sparks around the lever
      const c = D.ctx; c.save(); c.strokeStyle = C.redD; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
      for (let i = 0; i < 4; i++) { const a = -0.3 + i * 0.5 + brnd('spk', i) * 0.2, x0 = 652 + Math.cos(a) * 80, y0 = 880 - Math.sin(a) * 80; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * 22 + 10, y0 - Math.sin(a) * 22 - 8); c.lineTo(x0 + Math.cos(a) * 46, y0 - Math.sin(a) * 46); c.stroke(); }
      c.restore();
      // magnifying glass tracing the trouble to the box
      const m = easeIO(prog(t, S.lever + 0.1, 0.8)), mx = lerp(130, 300, m) + Math.sin(t * 3) * 10, my = lerp(760, 1010, m) + Math.cos(t * 3.4) * 8, ms = pop(t, S.lever + 0.05, 0.3);
      withT(mx, my, ms, ms, 0, () => { sid('magn'); R.line(48, 48, 120, 120, { strokeWidth: 14 }); R.circle(0, 0, 140, { fill: 'rgba(191,217,234,0.55)', strokeWidth: 8 }); });
    } else {
      sid('rbarrow'); arrow([660, 850], [500, 730], [340, 850], easeOut(prog(t, A.rolled, 0.4)), { width: 8, head: 38 });
      popAt(t, A.rolled + 0.12, 500, 610, () => richLine(tokens('{ROLLED BACK}'), 0, 0, 108, easeOut(prog(t, A.rolled + 0.3, 0.3)), { key: 'rb' }));
    }
    tag('Per Microsoft', 500, TAGY, { size: 42 });
  }

  // ---- S14: almost a day ----
  function clockScene(t) {
    const p = easeIO(prog(t, S.clock + 0.05, 1.15)), bob = 1 + Math.sin(prog(t, S.clock, 0.4) * Math.PI) * 0.06;
    ground(180, 820, 1352, 'clock');
    withT(500, 1080, 1 / bob, bob, 0, () => K.clock(0, 0, 1.3, p * Math.PI * 4, p * Math.PI * 12));
    popAt(t, A.almost, 500, 660, () => richLine(tokens('{ALMOST A DAY}'), 0, 0, 112, easeOut(prog(t, A.almost + 0.15, 0.3)), { key: 'aad' }));
  }

  // ---- S15: stuck in line, waiting for a cook ----
  const QPATH = (() => { const out = [[640, 1330]]; for (const x of [520, 400, 280, 160]) out.push([x, 1330]); for (const x of [120, 240, 360, 480, 600, 720, 840]) out.push([x, 1150]); for (const x of [860, 740, 620, 500, 380, 260, 140]) out.push([x, 970]); for (const x of [120, 240, 360, 480, 600, 720, 840]) out.push([x, 790]); return out; })();
  function queue(t) {
    const G = 1400, tServe = A.waiting, shift = easeIO(prog(t, tServe + 0.1, 0.45));
    ground(40, 940, G, 'queue');
    K.person(800, G - 6, 1.0, { key: 'qcook', expr: 'happy', pose: 'cook', prop: 'spoon', flip: true });
    K.station(800, G, 1.0, { lit: 1, key: 'qst' });
    const N = QPATH.length;
    for (let k = N - 1; k >= 1; k--) {
      const a = easeOut(prog(t, S.queue + 0.02 + k * 0.022, 0.3)); if (a <= 0) continue;
      const from = QPATH[k], to = QPATH[k - 1], x = lerp(from[0], to[0], shift), y = lerp(from[1], to[1], shift) + Math.sin(t * 3 - k * 0.7) * 4 - Math.sin(shift * Math.PI) * 14;
      const row = k < 5 ? 0 : Math.floor((k - 5) / 7) + 1;
      withT(x, y - 30, a, a, 0, () => K.envelope(0, 0, 0.72, { expr: k % 5 === 3 ? 'sleeping' : k % 2 ? 'neutral' : 'worried', legs: true, key: 'q' + k, rot: Math.sin(t * 2 + k) * 0.04 * (row % 2 ? 1 : -1) }));
    }
    // the one at the front gets served
    const hop = easeIO(prog(t, tServe, 0.4)), fx = lerp(640, 672, hop), fy = lerp(1300, 1236, hop) - Math.sin(hop * Math.PI) * 90, served = t > A.cook;
    K.envelope(fx, fy - (served ? Math.abs(Math.sin((t - A.cook) * 9)) * 16 : 0), 0.8, { expr: served ? 'happy' : 'neutral', legs: true, wave: served, key: 'q0' });
    check(672, 1120, 1.3, prog(t, A.cook, 0.22));
    popAt(t, A.werent, 500, 620, () => tag('{NOT DELETED}', 0, 0, { size: 66, hp: easeOut(prog(t, A.werent + 0.15, 0.3)) }));
  }

  // ---- S16: signature ----
  function signature(t) {
    const G = 1400;
    ground(80, 900, G, 'sig');
    [[176, 1330, 0], [300, 1120, 1], [812, 1330, 2], [716, 1120, 3]].forEach(([x, y, i]) => {
      popAt(t, S.sig + 0.25 + i * 0.1, x, y - Math.abs(Math.sin(t * 5 + i * 1.3)) * 26, () => K.envelope(0, 0, 0.92, { expr: 'happy', legs: true, wave: true, key: 'sigenv' + i }));
    });
    const hopS = 1 + Math.sin(t * 5) * 0.025;
    popAt(t, S.sig + 0.12, 500, G, () => withT(0, 0, 1 / hopS, hopS, 0, () => K.server(0, 0, 1.25, { expr: 'happy', wave: 2, key: 'sigsrv' })));
    popAt(t, S.sig + 0.05, 540, 520, () => {
      strip(0, 0, 930, 500, -0.012, 'sigcard');
      withT(0, 0, 1, 1, -0.012, () => {
        text('THIS IS', 0, -176, { size: 92 });
        richLine(tokens('{HIDDEN TECH.}'), 0, -62, 150, easeOut(prog(t, A.hidden, 0.35)), { key: 'sigbig' });
        const a = prog(t, A.follow - 0.1, 0.3);
        if (a > 0) { D.ctx.save(); D.ctx.globalAlpha = a; text('Follow for the tech you use every day,', 0, 84, { size: 52 }); text('especially when it breaks.', 0, 150, { size: 52 }); D.ctx.restore(); }
      });
    });
  }

  // ---- badge (every frame) ----
  EP.overlay = function () {
    const a = 'HIDDEN TECH · ', b = 'BREAKING', size = 34, wa = D.measure(a, size), wb = D.measure(b, size);
    sid('badge');
    withT(48, 136, 1, 1, -0.012, () => {
      R.path(rrect(0, 0, wa + wb + 44, 60, 10), { fill: C.ink, strokeWidth: 3, roughness: 1.4 });
      text(a, 22, 31, { size, color: C.white, align: 'left', key: 'badgeA', boil: 0.6 });
      text(b, 22 + wa, 31, { size, color: C.gold, align: 'left', key: 'badgeB', boil: 0.6 });
    });
  };

  const add = (name, draw, extra) => EP.scenes.push({ name, t0: S[name], draw, ...(extra || {}) });
  add('hook', hook, { noCaption: true });
  add('globe', globe); add('inbox', inbox); add('router', routerScene); add('chart', chart);
  add('kitchen', kitchenIntro); add('check', checkScene); add('failing', failing);
  add('buried', buried); add('door', doorScene); add('back', backScene);
  add('hack', hackScene); add('lever', leverScene); add('relight', relight);
  add('clock', clockScene); add('queue', queue); add('sig', signature, { noCaption: true });

  // ---- thumbnails: a = frame 0; b = buried kitchen; c = NOT A HACK ----
  const fr = (t) => Math.round(t * T.fps);
  EP.thumbs = {
    a: () => D.renderFrame(0),
    b: () => D.renderFrame(fr(S.door - 0.12), { noCaption: true, after: () => bigTitle(['WHY {OUTLOOK} BROKE:', 'BURIED IN ORDERS'], null, 96) }),
    c: () => D.renderFrame(fr(S.lever - 0.1), { noCaption: true, after: () => bigTitle(['WAS {OUTLOOK}', 'HACKED?'], null, 124) }),
  };
  D.episode = EP;
})();
