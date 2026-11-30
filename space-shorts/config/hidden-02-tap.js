/*
 * VIDEO CONFIG — Hidden Tech #2: Tap to Pay. RIG V2 + hybrid footage, series 'hidden'
 * (rig-v2/ui/series-hidden.js). Global audience: US English on screen, no currency, no brands.
 * Every event is anchored to a VO WORD via W(B, beat, word, frac).
 * Modules: rig-v2/world/tap-world.js, rig-v2/ui/overlays-tap.js; the flight reuses
 * otp-world (messageToken, smsOffice, bankExterior), atm-world (cardNetwork) and city.
 *
 * No terminal-maker, card-network, bank, café or phone-OS names or logos anywhere. The code
 * "A7F2…09C", the stand-in number "8831 0042 7719 5506" and the card's "4821" are fictional.
 */
(function (global) {
  const LINES = [
    ['hook', 'You just paid for a coffee by waving a piece of plastic. No battery. No plug. So where did the power come from?'],
    ['field', 'It came from the card machine. The moment your card gets close, the machine starts sending out an invisible magnetic field.'],
    ['coil', 'Hidden inside your card is a coil of wire, wrapped around the edges. When it enters that field, the coil turns it into just enough electricity to wake up a tiny chip.'],
    ['close', "That's why you have to get so close. Pull your card back a few centimeters, and the chip simply runs out of power."],
    ['talk', "Once it's awake, the chip and the machine have a quick conversation. And the chip does something clever: it signs this one payment with a code that will never work again."],
    ['replay', "So even if someone recorded that conversation, they couldn't replay it."],
    ['phone', 'Pay with your phone, and it goes one step further. Your real card number never even leaves the phone. It sends a stand-in number instead.'],
    ['bank', 'That code races to your bank, your bank says yes, and the machine beeps.'],
    ['seconds', "All of that, before you've even put your card away."],
    ['signature', 'This is Hidden Tech. Follow for the tech you use every day but never see.'],
  ];

  const VO = {
    provider: 'elevenlabs', voice: 'Alistair - Clear, Neutral and Informative', voiceId: 'l30f87tf05uxyknGdDw6',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 0.95 },
    wordTimestamps: true, verifyStt: true, maxTakes: 4,
    // FROZEN 2026-11-12 (rig-v2/scripts/freeze-vo.mjs) — 63.58 s at speed 0.95; every line STT word for word on take 1.
    frozen: true,
    frozenSha256: '79d80596eec8b82e6c3d009163d409837703cbcaa1a7dace29f8fe0085fd5cda',
    lines: [{ beat: 'pre', text: '', holdSeconds: 0.15 }].concat(LINES.map(([beat, text]) => ({ beat, script: text, text, gapAfter: beat === 'signature' ? 0 : 0.35, ...(beat === 'signature' ? { tail: 0.6 } : {}) }))),
  };

  const CPS = 14.5;
  const est = (() => {
    const beats = {}; let t = 0.15;
    for (const [beat, text] of LINES) { const d = text.length / CPS; beats[beat] = { start: +t.toFixed(3), end: +(t + d).toFixed(3) }; t += d + 0.35; }
    return { fps: 30, duration: +(t - 0.35 + 0.6).toFixed(3), beats, estimated: true };
  })();

  const seg = (B, k, f) => B[k].start + (B[k].end - B[k].start) * f;
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const W = (B, beat, word, frac, n = 0) => {
    const L = (B._lines || []).find((l) => l.beat === beat);
    if (L) { const ws = L.words.filter((w) => norm(w.w) === norm(word)); if (ws[n]) return ws[n].start; }
    return seg(B, beat, frac);
  };
  const ENTER = 0.32;

  // ---- world layout (1 unit = 10 cm) ----
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const mul = (a, k) => a.map((v) => v * k);
  const TILT = -0.12;                                          // the terminal leans back; its face normal points up-forward
  const FACE = [0, 1.3 * Math.cos(TILT) - 0.16 * Math.sin(TILT), 1.3 * Math.sin(TILT) + 0.16 * Math.cos(TILT)];
  const N = [0, -Math.sin(TILT), Math.cos(TILT)];
  const along = (d, o = [0, 0, 0]) => add(add(FACE, mul(N, d)), o);
  const CARD_R = [TILT, 0, 0];
  const CHIPW = (d) => along(d, [-0.27, 0.03, 0]);
  const REC = [0.66, 0.78, 0.85];                // held up near the counter by someone off-frame
  const PBANK = [70, 0, -120], HUB = [190, 0, -260], YBANK = [320, 0, -120];
  const KEEP = [{ x: 0, z: 0, r: 40 }];
  for (let px = -20; px <= 360; px += 22) for (let pz = -102; pz <= 16; pz += 22) KEEP.push({ x: px, z: pz, r: 16 });
  for (const A of [PBANK, YBANK]) KEEP.push({ x: A[0], z: A[2], r: 30 });
  for (const [dx, dz] of [[0, 0], [0, 60], [0, 120], [40, 30], [-40, 30], [60, 100], [-60, 100]]) KEEP.push({ x: HUB[0] + dx, z: HUB[2] + dz, r: 42 });

  /** Hermite flight through anchors { t, p, v }, keys every 1/30 s; extra numeric fields interpolate linearly */
  function flight(anchors, extra = []) {
    const keys = [];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1], dt = b.t - a.t, n = Math.max(1, Math.round(dt * 30));
      for (let j = i === 0 ? 0 : 1; j <= n; j++) {
        const u = j / n, u2 = u * u, u3 = u2 * u;
        const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
        const key = { t: a.t + dt * u, ease: 'linear', p: a.p.map((v, d) => h00 * v + h10 * dt * (a.v || [0, 0, 0])[d] + h01 * b.p[d] + h11 * dt * (b.v || [0, 0, 0])[d]) };
        for (const f of extra) key[f] = a[f] + (b[f] - a[f]) * u;
        keys.push(key);
      }
    }
    return keys;
  }

  // ---- event times ----
  const T = (B) => {
    const x = {
      machine: W(B, 'field', 'machine', 0.12, 0), moment: W(B, 'field', 'moment', 0.25), close: W(B, 'field', 'close', 0.4), starts: W(B, 'field', 'starts', 0.6), magnetic: W(B, 'field', 'magnetic', 0.85),
      coilW: W(B, 'coil', 'coil', 0.2, 0), wrapped: W(B, 'coil', 'wrapped', 0.3), enters: W(B, 'coil', 'enters', 0.45), coil2: W(B, 'coil', 'coil', 0.5, 1), turns: W(B, 'coil', 'turns', 0.55), electricity: W(B, 'coil', 'electricity', 0.7), wake: W(B, 'coil', 'wake', 0.85), tiny: W(B, 'coil', 'tiny', 0.9),
      soClose: W(B, 'close', 'close', 0.18), pull: W(B, 'close', 'pull', 0.3), few: W(B, 'close', 'few', 0.45), chipC: W(B, 'close', 'chip', 0.6), runs: W(B, 'close', 'runs', 0.8), power: W(B, 'close', 'power', 0.95),
      awake: W(B, 'talk', 'awake', 0.05), quick: W(B, 'talk', 'quick', 0.25), clever: W(B, 'talk', 'clever', 0.5), signs: W(B, 'talk', 'signs', 0.6), code: W(B, 'talk', 'code', 0.8), never: W(B, 'talk', 'never', 0.9),
      someone: W(B, 'replay', 'someone', 0.15), recorded: W(B, 'replay', 'recorded', 0.25), they: W(B, 'replay', 'they', 0.6), replayW: W(B, 'replay', 'replay', 0.75),
      further: W(B, 'phone', 'further', 0.25), real: W(B, 'phone', 'real', 0.35), neverP: W(B, 'phone', 'never', 0.5), sends: W(B, 'phone', 'sends', 0.75), standin: W(B, 'phone', 'standin', 0.8),
      races: W(B, 'bank', 'races', 0.15), bank1: W(B, 'bank', 'bank', 0.3, 0), yes: W(B, 'bank', 'yes', 0.6), andB: W(B, 'bank', 'and', 0.75), machineB: W(B, 'bank', 'machine', 0.8), beeps: W(B, 'bank', 'beeps', 0.9),
      away: W(B, 'seconds', 'away', 0.9),
    };
    x.wipe = x.machine;                          // L2: footage -> x-ray wipe -> 3D, on "machine"
    x.wipeEnd = x.wipe + 0.55;
    x.l3 = B.coil.start - 0.15;                  // push to the card
    x.l4 = B.close.start - 0.05;                 // cut: the distance shot
    x.l5 = B.talk.start - 0.12;                  // cut: the conversation
    x.l6 = B.replay.start - 0.12;                // the eavesdropper
    x.bIn = B.phone.start - 0.15;                // footage B
    x.bWipe = x.further - 0.2;
    x.flyCut = B.bank.start - 0.06;              // cut to the flight
    x.aBack = x.machineB - 0.1;                  // cut back to the café tap (APPROVED rides over the cut)
    x.cIn = B.seconds.start - 0.12;              // footage C
    x.dIn = B.signature.start - 0.15;            // footage D
    return x;
  };

  // ---- captions: [script phrase, display text] tile each line; {braced} = gold. No captions on the signature.
  const CAPS = {
    hook: [['You just paid for a coffee', 'You just paid for a {coffee}'], ['by waving a piece of plastic.', 'by waving a piece of {plastic}.'], ['No battery. No plug.', 'No {battery}. No {plug}.'], ['So where did the power come from?', 'So where did the {power} come from?']],
    field: [['It came from the card machine.', 'It came from the {card machine}.'], ['The moment your card gets close,', 'The moment your card {gets close},'], ['the machine starts sending out', 'the machine starts sending out'], ['an invisible magnetic field.', 'an invisible {magnetic field}.']],
    coil: [['Hidden inside your card', 'Hidden inside your card'], ['is a coil of wire,', 'is a {coil of wire},'], ['wrapped around the edges.', 'wrapped around the {edges}.'], ['When it enters that field,', 'When it enters that {field},'], ['the coil turns it into', 'the coil turns it into'], ['just enough electricity', 'just enough {electricity}'], ['to wake up a tiny chip.', 'to {wake up} a tiny {chip}.']],
    close: [["That's why you have to get so close.", "That's why you have to get {so close}."], ['Pull your card back', 'Pull your card back'], ['a few centimeters,', 'a {few centimeters},'], ['and the chip simply', 'and the chip simply'], ['runs out of power.', '{runs out of power}.']],
    talk: [["Once it's awake,", "Once it's {awake},"], ['the chip and the machine', 'the chip and the machine'], ['have a quick conversation.', 'have a quick {conversation}.'], ['And the chip does something clever:', 'And the chip does something {clever}:'], ['it signs this one payment', 'it {signs} this one payment'], ['with a code', 'with a {code}'], ['that will never work again.', 'that will {never work again}.']],
    replay: [['So even if someone recorded', 'So even if someone {recorded}'], ['that conversation,', 'that conversation,'], ["they couldn't replay it.", "they {couldn't replay} it."]],
    phone: [['Pay with your phone,', 'Pay with your {phone},'], ['and it goes one step further.', 'and it goes {one step further}.'], ['Your real card number', 'Your {real card number}'], ['never even leaves the phone.', 'never even {leaves the phone}.'], ['It sends a stand-in number instead.', 'It sends a {stand-in number} instead.']],
    bank: [['That code races to your bank,', 'That code {races} to your bank,'], ['your bank says yes,', 'your bank says {yes},'], ['and the machine beeps.', 'and the machine {beeps}.']],
    seconds: [['All of that,', 'All of that,'], ["before you've even put your card away.", "before you've even {put your card away}."]],
  };
  function captionCues(B) {
    const out = [], order = Object.keys(CAPS);
    for (const beat of order) {
      const parts = CAPS[beat];
      const L = (B._lines || []).find((l) => l.beat === beat);
      const counts = parts.map(([p]) => p.split(/\s+/).filter(Boolean).length);
      const total = counts.reduce((a, b) => a + b, 0);
      const nextBeat = order[order.indexOf(beat) + 1] || 'signature';
      const hardEnd = B[nextBeat] ? B[nextBeat].start - 0.05 : B[beat].end + 0.6;
      let wi = 0;
      const starts = [], lastEnds = [];
      parts.forEach((_, i) => {
        if (L && L.words.length >= total) { starts.push(L.words[wi].start - 0.04); lastEnds.push(L.words[wi + counts[i] - 1].end); }
        else { starts.push(seg(B, beat, wi / total)); lastEnds.push(seg(B, beat, (wi + counts[i]) / total)); }
        wi += counts[i];
      });
      const cues = parts.map(([, text], i) => ({ text, start: beat === 'hook' && i === 0 ? -ENTER : starts[i], end: i < parts.length - 1 ? starts[i + 1] - 0.02 : Math.min(hardEnd, lastEnds[i] + 0.45) }));
      const len = (c) => c.end - Math.max(0, c.start), plain = (c) => c.text.replace(/[{}]/g, '').length;
      for (let q = 0; q < cues.length; q++) {
        const cu = cues[q], need = 0.82 - len(cu);
        if (need <= 0 || cues.length === 1) continue;
        const nx = cues[q + 1], pv = cues[q - 1];
        if (nx && len(nx) - need >= 0.8) { cu.end += need; nx.start += need; continue; }
        if (pv && len(pv) - need >= 0.8) { pv.end -= need; cu.start -= need; continue; }
        const j = !nx ? q - 1 : !pv ? q + 1 : plain(pv) <= plain(nx) ? q - 1 : q + 1;
        const a = Math.min(q, j), b = Math.max(q, j);
        cues.splice(a, 2, { text: cues[a].text + ' ' + cues[b].text, start: cues[a].start, end: cues[b].end });
        q = -1;
      }
      out.push(...cues);
    }
    return out;
  }

  // card: distance (units) along the face normal over the 3D part of the film
  const cardKeys = (B, x) => {
    const R = CARD_R, Rin = [TILT, -0.35, 0.1];
    return [
      { t: 0, p: along(1.7, [1.5, -0.25, 0]), r: Rin, hold: true },
      { t: x.moment - 0.05, p: along(1.7, [1.5, -0.25, 0]), r: Rin },
      { t: x.close + 0.15, p: along(0.25), r: R, ease: 'out' },
      { t: x.l4, p: along(0.25), r: R },
      { t: x.l4 + 0.01, p: along(0.2), r: R, hold: true },
      { t: x.pull + 0.15, p: along(0.2), r: R },
      { t: x.chipC, p: along(1.0), r: R, ease: 'inOut' },
      { t: x.l5 - 0.01, p: along(1.0), r: R },
      { t: x.l5, p: along(0.25), r: R, hold: true },
      { t: x.they - 0.3, p: along(0.25), r: R },
      { t: x.they + 0.35, p: along(0.6, [-1.6, 0.3, 0]), r: [TILT, 0.4, 0], ease: 'in' },
    ];
  };

  global.SR_CONFIG = {
    meta: { id: 'hidden-02-tap', title: 'Where tap to pay gets its power', rig: 'v2' },
    series: 'hidden', episode: 2,
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    estimatedTiming: est,
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',

    // footage (Pexels; navyGoldWarm = navyGold a little warmer for café / shop interiors; rig-v2/scripts/footage.mjs conform):
    //  A1 8657611  card tapped on a keypad terminal, warm wood shop counter: the hook (slowed to 0.22x: frame 0 = the tap)
    //  A2 8657611  the same tap, back for "beeps" (0.6x)
    //  B1 5794444  a phone held to a handheld terminal at a café counter (the phone's screen faces the terminal: no OS UI in frame)
    //  C1 13737093 a barista holding out a latte (face out of frame)
    //  D1 9046237  calm café counter, wide (signature)
    footage: {
      episode: 'hidden-02',
      clips: {
        A1: { src: 'pexels-8657611.mp4', in: 7.9, dur: 8.6, speed: 0.22, zoom: 1.35, crop: [0.85, 1], grade: 'navyGoldWarm' },
        A2: { src: 'pexels-8657611.mp4', in: 8.5, dur: 1.9, speed: 0.6, zoom: 1.35, crop: [0.85, 1], grade: 'navyGoldWarm' },
        B1: { src: 'pexels-5794444.mp4', in: 2.0, dur: 2.7, grade: 'navyGoldWarm', pre: 'eq=gamma=1.25:brightness=0.02' },
        C1: { src: 'pexels-13737093.mp4', in: 1.5, dur: 3.4, grade: 'navyGoldWarm' },
        D1: { src: 'pexels-9046237.mp4', in: 1.5, dur: 5.2, grade: 'navyGoldWarm',
          // brand safety: printed can (left), handwritten board, lit POS tablet screen -> blurred
          pre: 'split=4[b][r1][r2][r3];[r1]crop=170:230:0:1080,boxblur=20[m1];[r2]crop=350:250:365:735,boxblur=16[m2];[r3]crop=140:150:605:1145,boxblur=20[m3];[b][m1]overlay=0:1080[o1];[o1][m2]overlay=365:735[o2];[o2][m3]overlay=605:1145' },
      },
    },

    world: (B) => {
      const x = T(B);
      const macro = [[x.wipe - 0.02, x.flyCut + 0.01]];
      const termWin = [[x.wipe - 0.02, x.bIn + 0.02], [x.bWipe - 0.05, x.flyCut + 0.01]];
      const cardWin = [[x.wipe - 0.02, B.replay.end + 0.2]];
      const fliWin = [[x.flyCut - 0.01, x.aBack + 0.02]];
      const tok = flight([
        { t: x.flyCut, p: [0, 3, 0], v: [20, 40, -20], s: 0.6, glow: 0.6, trail: 0 },
        { t: x.races + 0.05, p: add(PBANK, [0, 27, 18]), v: [180, 10, -60], s: 3.6, glow: 1.2, trail: 1 },
        { t: x.bank1 - 0.05, p: add(HUB, [0, 32, 40]), v: [200, 0, 0], s: 4.2, glow: 1.3, trail: 1 },
        { t: x.bank1 + 0.35, p: add(YBANK, [0, 13, 17]), v: [10, -6, 0], s: 2.0, glow: 1.2, trail: 0.6 },
        { t: x.bank1 + 0.8, p: add(YBANK, [0, 11.6, 14]), s: 0.6, glow: 0.6, trail: 0 },
      ], ['s', 'glow', 'trail']);
      const pulses = [];
      // L5: the conversation (alternating), then the signed code leaves the chip
      const P0 = CHIPW(0.25), PF = along(0.02);
      for (let i = 0; i < 8; i++) { const at = x.quick - 0.35 + i * 0.27; pulses.push(i % 2 ? { at, from: PF, to: P0, dur: 0.24 } : { at, from: P0, to: PF, dur: 0.24 }); }
      pulses.push({ at: x.code - 0.05, from: P0, to: PF, dur: 0.45, size: 0.32 });
      // L6: recorded (copies fly to the recorder), then the replay (red)
      const recIn = add(REC, [-0.12, 0.12, 0.05]);
      for (let i = 0; i < 4; i++) {
        const at = x.recorded - 0.1 + i * 0.3;
        pulses.push(i % 2 ? { at, from: PF, to: P0, dur: 0.24 } : { at, from: P0, to: PF, dur: 0.24 });
        pulses.push({ at: at + 0.12, from: along(0.13), to: recIn, dur: 0.38, color: 'white', size: 0.12, arc: 0.15 });
      }
      for (let i = 0; i < 3; i++) pulses.push({ at: x.replayW - 0.1 + i * 0.13, from: recIn, to: along(0.03), dur: 0.32, color: 'red', size: 0.18, arc: 0.2 });
      return [
        { module: 'cafeBackdrop', at: [0, 0, 0], show: macro },
        { module: 'payTerminal', id: 'term', at: [0, 0, 0], tilt: TILT, show: termWin,
          screens: () => [{ at: 0, state: 'tap' }, { at: x.quick - 0.4, state: 'wait' }, { at: x.l6, state: 'tap' }, { at: x.replayW + 0.32, state: 'declined' }, { at: x.bIn, state: 'tap' }] },
        { module: 'fieldLoops', at: FACE, tilt: TILT, show: termWin, range: 1.45,
          intensity: () => [{ t: 0, v: 0 }, { t: x.starts, v: 0 }, { t: x.starts + 0.6, v: 1 }, { t: x.l5 - 0.01, v: 1 }, { t: x.l5, v: 0.45 }, { t: x.l6, v: 0.35 }, { t: x.bIn, v: 0.25 }] },
        { module: 'tapCard', id: 'card', show: cardWin, keys: () => cardKeys(B, x),
          tracks: () => ({
            see: [{ t: 0, v: 0 }, { t: B.coil.start, v: 0 }, { t: B.coil.start + 0.7, v: 1 }, { t: x.l4, v: 1 }, { t: x.l4 + 0.01, v: 0.55 }, { t: x.l5, v: 0.55 }, { t: x.l5 + 0.01, v: 0.2 }],
            coil: [{ t: 0, v: 0 }, { t: x.coilW, v: 0 }, { t: x.coilW + 0.4, v: 0.3 }, { t: x.enters, v: 0.3 }, { t: x.enters + 0.5, v: 1 }, { t: x.pull + 0.9, v: 1 }, { t: x.chipC + 0.15, v: 0 }, { t: x.l5, v: 0 }, { t: x.l5 + 0.01, v: 1 }],
            current: [{ t: 0, v: 0 }, { t: x.turns, v: 0 }, { t: x.turns + 0.4, v: 1 }, { t: x.pull + 0.9, v: 1 }, { t: x.few + 0.6, v: 0 }, { t: x.l5, v: 0 }, { t: x.l5 + 0.01, v: 0.6 }],
            chip: [{ t: 0, v: 0 }, { t: x.wake, v: 0 }, { t: x.wake + 0.35, v: 1 }, { t: x.pull + 0.9, v: 1 }, { t: x.chipC - 0.15, v: 0.35 }, { t: x.runs - 0.05, v: 0 }, { t: x.l5, v: 0 }, { t: x.awake + 0.15, v: 1 }],
          }) },
        { module: 'dataPulses', show: [[x.quick - 0.5, B.replay.end + 0.3]], pulses: () => pulses },
        { module: 'recorder', at: REC, yaw: -0.5, inAt: x.someone - 0.1, recAt: [[x.recorded - 0.1, x.they]], fireAt: x.replayW - 0.1, show: [[x.l6, x.bIn]] },
        { module: 'vaultPhone', id: 'phone', show: [[x.bWipe - 0.05, x.flyCut + 0.01]],
          keys: () => [{ t: 0, p: along(0.5, [0, 0.12, 0]), r: CARD_R, hold: true }],
          screens: () => [{ at: 0, state: 'ready' }, { at: x.real - 0.05, state: 'vault' }],
          tokenKeys: () => [
            { t: 0, p: along(0.55, [0, 0.4, 0]), v: 0, hold: true }, { t: x.sends, p: along(0.55, [0, 0.4, 0]), v: 0 },
            { t: x.standin + 0.2, p: along(0.75, [0, 1.22, 0]), v: 1, ease: 'out' }, { t: x.flyCut - 0.4, p: along(0.75, [0, 1.26, 0]), v: 1 },
            { t: x.flyCut, p: along(0.6, [0, 2.6, 0]), v: 0.6, ease: 'in' }] },
        // the flight: terminal -> STORE'S BANK -> CARD NETWORK -> YOUR BANK
        { module: 'city', keepClear: KEEP, show: fliWin },
        { module: 'smsOffice', id: 'storesBank', at: PBANK, label: "STORE'S BANK", bubbles: false, show: fliWin },
        { module: 'cardNetwork', at: HUB, show: fliWin },
        { module: 'bankExterior', at: YBANK, label: 'YOUR BANK', show: fliWin },
        { module: 'messageToken', trailSpan: 0.5, show: fliWin, keys: () => [{ t: 0, p: [0, 3, 0], s: 0, glow: 0, trail: 0, hold: true }, ...tok] },
      ];
    },

    camera: (B) => {
      const x = T(B);
      const C = (t, pos, look, fov, o = {}) => ({ t, pos, look, focus: look, fov, aperture: 0, ...o });
      const card = (d) => along(d);
      // flight camera rides behind + above the token, looking at it
      const anc = [
        { t: x.flyCut, p: [0, 3, 0], v: [20, 40, -20] },
        { t: x.races + 0.05, p: add(PBANK, [0, 27, 18]), v: [180, 10, -60] },
        { t: x.bank1 - 0.05, p: add(HUB, [0, 32, 40]), v: [200, 0, 0] },
        { t: x.bank1 + 0.35, p: add(YBANK, [0, 13, 17]), v: [10, -6, 0] },
        { t: x.bank1 + 0.8, p: add(YBANK, [0, 11.6, 14]) },
      ];
      const camOff = [-6, 9, 70], lookOff = [0, 3, 0];
      const camFl = flight(anc.map((a) => ({ t: a.t, p: add(a.p, camOff), v: a.v ? mul(a.v, 0.85) : undefined })));
      const lookFl = flight(anc.map((a) => ({ t: a.t, p: add(a.p, lookOff), v: a.v })));
      const fl = camFl.map((k, i) => ({ t: k.t, pos: k.p, look: lookFl[i].p, focus: lookFl[i].p, fov: 42, aperture: 0, ease: 'linear', hold: i === 0 }));
      return [
        // footage under the hook: the 3D camera waits on the L2 framing
        C(0, add(FACE, [1.6, 0.5, 3.1]), add(FACE, [0.15, -0.12, 0.45]), 34, { hold: true }),
        // L2: 3/4 front, slow push
        C(x.wipe, add(FACE, [1.6, 0.5, 3.1]), add(FACE, [0.15, -0.12, 0.45]), 34),
        C(x.l3, add(FACE, [1.3, 0.42, 2.7]), add(FACE, [0.1, -0.1, 0.4]), 34, { ease: 'linear' }),
        // L3: round to face the card; the field comes toward us through it
        C(B.coil.start + 0.9, add(card(0.25), mul(N, 3.0)), card(0.25), 34, { ease: 'inOut' }),
        C(x.wake - 0.3, add(card(0.25), add(mul(N, 2.8), [0.02, 0, 0])), card(0.25), 34, { ease: 'linear' }),
        C(x.tiny + 0.2, add(CHIPW(0.25), add(mul(N, 1.55), [0.12, 0.05, 0])), add(CHIPW(0.25), [0.04, 0.04, 0]), 34, { ease: 'inOut' }),
        C(x.l4 - 0.01, add(CHIPW(0.25), add(mul(N, 1.5), [0.12, 0.05, 0])), add(CHIPW(0.25), [0.04, 0.04, 0]), 34, { ease: 'linear' }),
        // L4: 3/4 side, the gap readable
        C(x.l4, add(FACE, [2.0, 0.75, 2.6]), add(FACE, [-0.1, 0.22, 0.55]), 34, { hold: true }),
        C(x.pull + 0.15, add(FACE, [2.0, 0.75, 2.6]), add(FACE, [-0.1, 0.22, 0.55]), 34, { ease: 'linear' }),
        C(x.chipC, add(FACE, [2.2, 0.8, 3.3]), add(FACE, [-0.25, 0.22, 0.85]), 34, { ease: 'inOut' }),
        C(x.l5 - 0.01, add(FACE, [2.25, 0.82, 3.4]), add(FACE, [-0.25, 0.22, 0.85]), 34, { ease: 'linear' }),
        // L5: from the left, chip and screen in one frame
        C(x.l5, add(FACE, [-1.45, 0.55, 2.6]), add(FACE, [0.02, 0.18, 0.22]), 34, { hold: true }),
        C(x.l6 - 0.01, add(FACE, [-1.3, 0.52, 2.4]), add(FACE, [0.02, 0.18, 0.22]), 34, { ease: 'linear' }),
        // L6: wider, the recorder on the right
        C(x.l6, add(FACE, [0.6, 0.9, 4.5]), add(FACE, [0.42, -0.25, 0.5]), 34, { hold: true }),
        C(x.bIn - 0.01, add(FACE, [0.6, 0.85, 4.25]), add(FACE, [0.42, -0.25, 0.5]), 34, { ease: 'linear' }),
        // L7: the phone, face on (the x-ray wipe reveals it)
        C(x.bIn, add(along(0.5), add(mul(N, 4.9), [0, 0.62, 0])), along(0.5, [0, 0.62, 0]), 34, { hold: true }),
        C(x.flyCut - 0.01, add(along(0.5), add(mul(N, 4.6), [0, 0.66, 0])), along(0.5, [0, 0.66, 0]), 34, { ease: 'linear' }),
        // L8: the flight, then hold on YOUR BANK until the cut back to the café
        ...fl,
        C(x.aBack, add(YBANK, [0, 15, 84]), add(YBANK, [0, 23, 11]), 42, { ease: 'out' }),
        C(1e3, add(YBANK, [0, 15, 84]), add(YBANK, [0, 23, 11]), 42),
      ];
    },

    look: (B) => {
      const x = T(B);
      const S = (t, bg, fog, exposure, bloom, maxblur = 0) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur });
      const cafe = (t) => S(t, '#07080f', 0.03, 1.1, 0.5), city = (t) => S(t, '#0a1430', 0.002, 1.3, 0.6);
      return [cafe(0), cafe(x.flyCut - 0.01), city(x.flyCut), city(1e4)];
    },
    quality: {
      shutter: 0.5,
      motionBlur: (B) => { const x = T(B); return [{ start: x.flyCut, end: x.bank1 + 0.9, samples: 8 }, { start: x.pull, end: x.chipC + 0.1, samples: 3 }]; },
    },

    captions: { cues: (B) => captionCues(B) },

    sfxGen: {
      reuseFrom: 'hidden-01-atm',
      cues: [
        { name: 'field-hum', prompt: 'soft low electronic hum of an invisible magnetic field switching on, smooth gentle pulsing, clean and subtle', seconds: 3.0 },
        { name: 'coil-charge', prompt: 'small electrical charge-up, a smooth rising electronic whine, capacitor charging, clean and short', seconds: 1.6 },
        { name: 'chip-wake', prompt: 'tiny bright digital wake-up chime, two quick ascending notes, clean and modern', seconds: 0.8 },
        { name: 'data-chirp', prompt: 'rapid tiny digital data chirps, a short burst of soft electronic blips going back and forth, clean', seconds: 1.0 },
        { name: 'replay-buzz', prompt: 'short electronic error buzz, access denied, low square wave, dry and clean', seconds: 0.8 },
        { name: 'terminal-beep', prompt: 'single clean confirmation beep of a generic card payment terminal, one short pure high tone, crisp, close', seconds: 0.5 },
      ],
      music: (B, dur) => {
        const x = T(B);
        const cuts = [0, B.field.start - 0.2, B.close.start - 0.2, B.replay.start - 0.2, B.phone.start - 0.2, B.bank.start - 0.2, B.seconds.start - 0.2, dur];
        const styles = [
          ['warm café morning', 'soft felt piano and gentle electric piano', 'curious, light', 'sparse'],
          ['soft pulsing synth pad under warm keys 96 bpm', 'gentle plucked arpeggio', 'wondering, discovery', 'light'],
          ['light steady pulse 96 bpm', 'warm keys with soft plucks', 'clever, playful, focused', 'light'],
          ['slightly darker', 'muted pulse', 'a little suspense', 'quiet'],
          ['bright warm lift', 'soft arpeggio returns', 'confident', 'light'],
          ['quick light momentum', 'pulse builds a little', 'resolving to a warm major chord'],
          ['warm café morning resolution', 'felt piano', 'gentle, settled ending'],
        ];
        const names = ['hook', 'field and coil', 'distance and conversation', 'replay', 'phone', 'bank', 'outro'];
        return { plan: {
          positive_global_styles: ['light warm lo-fi café underscore', 'soft keys and gentle synth', 'background music for narration', 'instrumental'],
          negative_global_styles: ['vocals', 'loud drums', 'melody lead', 'loud', 'sudden changes', 'dark'],
          sections: styles.map((st, i) => ({ section_name: names[i], positive_local_styles: st, negative_local_styles: ['vocals', 'heavy drums'], duration_ms: Math.round((cuts[i + 1] - cuts[i]) * 1000), lines: [] })),
        } };
      },
    },
    mix: { bedUnderDb: 15, bedUnderMin: 18 },        // static 15 dB under + VO-keyed duck -> ~20 dB under the VO

    sfx: (B) => {
      const x = T(B);
      return [
        { name: 'gate-scan', at: x.wipe - 0.05, gain: -16 },
        { name: 'return-whoosh', at: x.moment, gain: -20 },
        { name: 'field-hum', at: x.starts, gain: -13, dur: 3.0, fade: 1.0 },
        { name: 'field-hum', at: x.enters - 0.1, gain: -16, dur: 2.6, fade: 1.0 },
        { name: 'coil-charge', at: x.turns - 0.1, gain: -12 },
        { name: 'chip-wake', at: x.wake, gain: -9 },
        { name: 'debit-tone', at: x.chipC + 0.1, gain: -13 },
        { name: 'chip-wake', at: x.awake - 0.1, gain: -15 },
        { name: 'data-chirp', at: x.quick - 0.35, gain: -13 },
        { name: 'directory-ticks', at: x.signs, gain: -18, dur: 0.9, fade: 0.3 },
        { name: 'reject-clunk', at: x.never, gain: -13 },
        { name: 'data-chirp', at: x.recorded - 0.1, gain: -16 },
        { name: 'replay-buzz', at: x.replayW + 0.3, gain: -9 },
        { name: 'gate-scan', at: x.bWipe, gain: -16 },
        { name: 'keypad-beep', at: x.real - 0.05, gain: -15 },
        { name: 'fibre-zip', at: x.sends, gain: -14 },
        { name: 'fibre-zip', at: x.flyCut, gain: -12 },
        { name: 'return-whoosh', at: x.races, gain: -14 },
        { name: 'return-whoosh', at: x.bank1 - 0.1, gain: -15 },
        { name: 'credit-tone', at: x.yes, gain: -10 },
        { name: 'terminal-beep', at: x.beeps, gain: -5 },
        { name: 'scale-shimmer', at: B.signature.start - 0.1, gain: -26, dur: 4.5, fade: 1.2 },
      ];
    },

    overlays: (B) => {
      const x = T(B);
      const A1_FROM = 0;
      return [
        { type: 'seriesBadge', episode: 2, start: 0, end: B.signature.start },
        // Frame 0: the tap, hook card
        { type: 'footage', id: 'A1', clip: 'A1', start: 0, end: x.wipeEnd, from: A1_FROM, wipe: { start: x.wipe, end: x.wipeEnd, dir: 'down' } },
        { type: 'hookCard', start: 0, end: B.field.start + 0.1, top: 250, size: 200, lines: ['NO BATTERY.'], sub: 'So where did the {power}|come from?', subSize: 60, subWidth: 860 },
        { type: 'captionShade', start: 0, end: x.wipeEnd, top: 1170, bottom: 1580, peak: 0.6 },
        // L2
        { type: 'goldLabel', start: x.magnetic - 0.1, end: B.coil.start + 0.2, anchor: { world: along(0.75, [0.35, 0.2, 0]) }, offset: [-80, -330], text: 'Magnetic field' },
        { type: 'captionShade', start: x.wipeEnd, end: B.phone.start },
        // L3
        { type: 'goldLabel', start: x.coil2, end: x.tiny - 0.1, anchor: { world: along(0.25, [0.35, -0.24, 0]) }, offset: [-60, -620], text: 'Coil = antenna', sub: '+ power supply', size: 52 },
        // L4
        { type: 'distanceReadout', start: x.l4 + 0.1, end: x.l5 - 0.05, top: 250, okUntil: 4, keys: [{ t: 0, v: 2 }, { t: x.pull + 0.15, v: 2 }, { t: x.chipC, v: 10 }] },
        { type: 'goldLabel', start: x.runs - 0.2, end: x.l5 - 0.1, anchor: { x: 300, y: 640 }, dot: false, offset: [0, 0], text: 'Works within ~4 cm', size: 50 },
        // L5
        { type: 'codeStamp', start: x.signs - 0.1, end: x.l6 - 0.05, text: 'A7F2…09C', at: [540, 420], label: 'ONE-TIME CODE', popAt: x.signs, settleAt: x.code + 0.1, stampAt: x.never, stamp: 'USED ONCE', icon: 'tick' },
        // L6
        { type: 'goldLabel', start: x.someone + 0.25, end: x.they - 0.1, anchor: { world: add(REC, [0, 0.2, 0]) }, offset: [-60, -220], text: 'Recorder', color: '#FF4D4D', size: 50 },
        { type: 'codeStamp', start: x.recorded + 0.3, end: x.bIn - 0.05, text: 'A7F2…09C', at: [540, 380], label: 'RECORDED CODE', codeColor: '#d6dcea', popAt: x.recorded + 0.35, stampAt: x.replayW + 0.3, stamp: 'CODE EXPIRED', color: 'red', icon: 'cross' },
        // L7: phone tap footage -> x-ray wipe -> the vault phone
        { type: 'flash', at: x.bIn, dur: 0.25, peak: 0.25, color: '#fff3d6' },
        { type: 'footage', id: 'B1', clip: 'B1', start: x.bIn, end: x.bWipe + 0.5, from: 0, wipe: { start: x.bWipe, end: x.bWipe + 0.5, dir: 'down' } },
        { type: 'captionShade', start: B.phone.start, end: x.flyCut },
        { type: 'goldLabel', start: x.neverP - 0.1, end: x.flyCut - 0.1, anchor: { world: along(0.55, [-0.22, 0.42, 0]) }, offset: [-70, -150], text: 'Real number', sub: 'stays here', size: 50 },
        { type: 'goldLabel', start: x.standin + 0.25, end: x.flyCut - 0.25, anchor: { world: along(0.78, [0.36, 1.05, 0]) }, offset: [40, 150], text: 'Stand-in', sub: 'number sent', size: 50 },
        // L8
        { type: 'flash', at: x.flyCut, dur: 0.25, peak: 0.3, color: '#fff3d6' },
        { type: 'captionShade', start: x.flyCut, end: B.signature.start },
        { type: 'routeStrip', start: x.flyCut + 0.05, end: x.yes - 0.05, top: 260, nodes: [{ text: "STORE'S BANK", at: x.races + 0.0 }, { text: 'CARD NETWORK', at: x.bank1 - 0.1 }, { text: 'YOUR BANK', at: x.bank1 + 0.3 }] },
        { type: 'popText', start: x.yes, end: x.beeps - 0.02, top: 330, text: 'APPROVED', size: 230 },
        { type: 'edgeFlash', at: x.yes, dur: 0.7, color: '#FFB627' },
        { type: 'footage', id: 'A2', clip: 'A2', start: x.aBack, end: x.cIn, from: 0 },
        { type: 'checkPop', at: x.beeps, end: x.cIn - 0.02, x: 560, y: 760, size: 220 },
        // L9
        { type: 'footage', id: 'C1', clip: 'C1', start: x.cIn, end: x.dIn, from: 0, view: [{ t: x.cIn, zoom: 1.0, cx: 0.5, cy: 0.5 }, { t: x.dIn, zoom: 1.12, cx: 0.5, cy: 0.52, ease: 'linear' }] },
        { type: 'goldLabel', start: x.cIn + 0.5, end: x.dIn - 0.1, anchor: { x: 330, y: 560 }, dot: false, offset: [0, 0], text: '~1 second', size: 64 },
        // L10
        { type: 'footage', id: 'D1', clip: 'D1', start: x.dIn, end: 1e3, from: 0 },
        { type: 'seriesSignature', beats: B },
      ];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
