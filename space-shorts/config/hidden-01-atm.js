/*
 * VIDEO CONFIG — Hidden Tech #1: the ATM. RIG V2 + hybrid footage, series 'hidden'
 * (rig-v2/ui/series-hidden.js). Global audience: US English on screen, no country-specific
 * currency, generic notes only. Every event is anchored to a VO WORD via W(B, beat, word, frac).
 * Modules: rig-v2/world/atm-world.js, rig-v2/ui/overlays-atm.js.
 *
 * No bank, card-network or ATM-maker names or logos anywhere: "YOUR BANK", "ATM'S BANK",
 * "CARD NETWORK" are generic. The code "8F3A…C21" and the thickness values are illustrative.
 */
(function (global) {
  const LINES = [
    ['hook', 'That ATM measured the thickness of every note before it gave you a single one.'],
    ['card', "But let's start at the beginning. You insert your card. That chip isn't just storage. It's a tiny computer."],
    ['code', "For every transaction, it creates a one-time code that only your bank can check. Even if someone copies it, that code won't work twice."],
    ['pin', 'Then you type your PIN. The keypad encrypts every key press the instant you make it. Not even the ATM can read it.'],
    ['network', "Your request travels to the ATM's bank, across a card network, and on to your own bank."],
    ['checks', 'Your bank checks everything: the code, your PIN, your balance, your daily limit, even whether this looks like fraud.'],
    ['approved', 'Approved. And now the machine does the strangest part.'],
    ['notes', "It pulls the notes out one at a time and measures each one's thickness. If two are stuck together, the sensor catches it and drops them into a reject bin."],
    ['seconds', 'All of that, in a few seconds.'],
    ['tip', 'One tip: always cover the keypad. A card skimmer can copy your card, but it still needs your PIN.'],
    ['signature', 'This is Hidden Tech. Follow for the tech you use every day but never see.'],
  ];

  const VO = {
    provider: 'elevenlabs', voice: 'Alistair - Clear, Neutral and Informative', voiceId: 'l30f87tf05uxyknGdDw6',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 0.95 },
    wordTimestamps: true, verifyStt: true, maxTakes: 4,
    // FROZEN 2026-11-05 (rig-v2/scripts/freeze-vo.mjs) — 65.27 s at speed 0.95; STT word for word (network: STT writes "on to" as "onto").
    frozen: true,
    frozenSha256: 'd4d0269a9dbb931356160b77500505c67521c152f0f7e2bb73d67a433fe935c1',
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

  // ---- world layout (m) ----
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const KIOSK = [0, 0, 0];                     // macro shots, the flight's start, the dive, L9, L10
  const STREET = [0, 0, 900], FOV0 = 40;       // the night street plate + a second kiosk
  const PITCH = Math.atan(290 / (960 / Math.tan(FOV0 / 2 * Math.PI / 180)));   // the plate's horizon sits at y = 1250
  const dir = [0, Math.sin(PITCH), -Math.cos(PITCH)];
  const CAM_STREET = add(STREET, [0, 1, 0]);
  const PLATE_D = 40, PLATE_H = 2 * PLATE_D * Math.tan(FOV0 / 2 * Math.PI / 180);
  const PLATE_AT = add(CAM_STREET, dir.map((v) => v * PLATE_D));
  const STREET_ATM = add(STREET, [1.17, 0, -7.63]);
  const CHIP = [0, 300, 0];
  const DISP = [600, 0, 600];
  const PBANK = [70, 0, -120], HUB = [190, 0, -260], YBANK = [320, 0, -120];
  const KEEP = [{ x: 0, z: 0, r: 40 }];
  for (let px = -20; px <= 360; px += 22) for (let pz = -102; pz <= 16; pz += 22) KEEP.push({ x: px, z: pz, r: 16 });
  for (const A of [PBANK, YBANK]) KEEP.push({ x: A[0], z: A[2], r: 30 });
  for (const [dx, dz] of [[0, 0], [0, 60], [0, 120], [40, 30], [-40, 30], [60, 100], [-60, 100]]) KEEP.push({ x: HUB[0] + dx, z: HUB[2] + dz, r: 42 });

  /** Hermite flight through anchors { t, p, v }, keys every 1/15 s; extra numeric fields interpolate linearly */
  function flight(anchors, extra = []) {
    const keys = [];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1], dt = b.t - a.t, n = Math.max(1, Math.round(dt * 15));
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

  // keypad positions (rig-v2/world/atm-world.js AtmKiosk)
  const keyPos = (d) => { const i = d === '0' ? 10 : +d - 1; return [-0.07 + ((i % 3) - 1) * 0.08, 1.225 - Math.floor(i / 3) * 0.066, 0.345]; };
  const PIN = ['5', '2', '9', '0'];

  // ---- event times ----
  const T = (B) => {
    const x = {
      aCut: W(B, 'card', 'at', 0.11) - 0.3, insert: W(B, 'card', 'insert', 0.25), cardWord: W(B, 'card', 'card', 0.35),
      eCut: W(B, 'card', 'that', 0.45) - 0.05, chipWord: W(B, 'card', 'chip', 0.5), chipCut: W(B, 'card', 'isnt', 0.55),
      its: W(B, 'card', 'its', 0.75), tiny: W(B, 'card', 'tiny', 0.8), computer: W(B, 'card', 'computer', 0.85),
      every: W(B, 'code', 'every', 0.05), creates: W(B, 'code', 'creates', 0.15), onetime: W(B, 'code', 'onetime', 0.2), yourBank: W(B, 'code', 'your', 0.4), bankWord: W(B, 'code', 'bank', 0.45), check: W(B, 'code', 'check', 0.5),
      even: W(B, 'code', 'even', 0.6), copies: W(B, 'code', 'copies', 0.7), wont: W(B, 'code', 'wont', 0.85), twice: W(B, 'code', 'twice', 0.95),
      type: W(B, 'pin', 'type', 0.05), keypad: W(B, 'pin', 'keypad', 0.25), encrypts: W(B, 'pin', 'encrypts', 0.3), everyK: W(B, 'pin', 'every', 0.35), key: W(B, 'pin', 'key', 0.42), press: W(B, 'pin', 'press', 0.46), instant: W(B, 'pin', 'instant', 0.55), not: W(B, 'pin', 'not', 0.72), atmK: W(B, 'pin', 'atm', 0.82),
      travels: W(B, 'network', 'travels', 0.15), atmsBank: W(B, 'network', 'bank', 0.4, 0), across: W(B, 'network', 'across', 0.45), net: W(B, 'network', 'network', 0.6), own: W(B, 'network', 'own', 0.85), bankEnd: W(B, 'network', 'bank', 0.92, 1),
      everything: W(B, 'checks', 'everything', 0.15), cCode: W(B, 'checks', 'code', 0.28), cPin: W(B, 'checks', 'pin', 0.38), cBal: W(B, 'checks', 'balance', 0.48), cLim: W(B, 'checks', 'limit', 0.62), cFraud: W(B, 'checks', 'fraud', 0.92),
      and: W(B, 'approved', 'and', 0.25), strangest: W(B, 'approved', 'strangest', 0.65), part: W(B, 'approved', 'part', 0.85),
      pulls: W(B, 'notes', 'pulls', 0.03), one: W(B, 'notes', 'one', 0.12), measures: W(B, 'notes', 'measures', 0.22), thick: W(B, 'notes', 'thickness', 0.34),
      two: W(B, 'notes', 'two', 0.45), stuck: W(B, 'notes', 'stuck', 0.52), sensorW: W(B, 'notes', 'sensor', 0.64), catches: W(B, 'notes', 'catches', 0.7), it2: W(B, 'notes', 'it', 0.74, 1), drops: W(B, 'notes', 'drops', 0.78), reject: W(B, 'notes', 'reject', 0.92), bin: W(B, 'notes', 'bin', 0.96),
      few: W(B, 'seconds', 'few', 0.5),
      cover: W(B, 'tip', 'cover', 0.15), skimmer: W(B, 'tip', 'skimmer', 0.45), copy: W(B, 'tip', 'copy', 0.55), still: W(B, 'tip', 'still', 0.75), pinEnd: W(B, 'tip', 'pin', 0.9),
    };
    x.diveEnd = B.notes.start - 0.25;
    x.seat = B.seconds.start - 0.05;
    return x;
  };

  // shot A: plate frame 62 (card nearly home) lands just after the word "card"
  const A_FROM = (B, x) => Math.round(62 - (x.cardWord + 0.18 - x.aCut) * 30);

  // ---- captions: [script phrase, display text] tile each line; {braced} = gold. No captions on the signature.
  const CAPS = {
    hook: [['That ATM measured', 'That ATM {measured}'], ['the thickness of every note', 'the {thickness} of every note'], ['before it gave you a single one.', 'before it gave you a {single one}.']],
    card: [["But let's start", "But let's start"], ['at the beginning.', 'at the {beginning}.'], ['You insert your card.', 'You {insert your card}.'], ["That chip isn't just storage.", "That {chip} isn't just storage."], ["It's a tiny computer.", "It's a {tiny computer}."]],
    code: [['For every transaction,', 'For {every transaction},'], ['it creates a one-time code', 'it creates a {one-time code}'], ['that only your bank can check.', 'that only {your bank} can check.'], ['Even if someone copies it,', 'Even if someone {copies} it,'], ["that code won't work twice.", "that code won't work {twice}."]],
    pin: [['Then you type your PIN.', 'Then you type your {PIN}.'], ['The keypad encrypts', 'The keypad {encrypts}'], ['every key press', 'every {key press}'], ['the instant you make it.', 'the {instant} you make it.'], ['Not even the ATM', 'Not even the {ATM}'], ['can read it.', 'can read it.']],
    network: [['Your request travels', 'Your {request} travels'], ["to the ATM's bank,", "to the {ATM's bank},"], ['across a card network,', 'across a {card network},'], ['and on to your own bank.', 'and on to {your own bank}.']],
    checks: [['Your bank checks everything:', 'Your bank checks {everything}:'], ['the code, your PIN,', 'the {code}, your {PIN},'], ['your balance, your daily limit,', 'your {balance}, your {daily limit},'], ['even whether this looks like fraud.', 'even whether this looks like {fraud}.']],
    approved: [['Approved.', '{Approved}.'], ['And now the machine', 'And now the machine'], ['does the strangest part.', 'does the {strangest part}.']],
    notes: [['It pulls the notes out', 'It pulls the {notes} out'], ['one at a time', '{one at a time}'], ["and measures each one's thickness.", "and {measures} each one's {thickness}."], ['If two are stuck together,', 'If {two} are {stuck together},'], ['the sensor catches it', 'the {sensor} catches it'], ['and drops them into a reject bin.', 'and drops them into a {reject bin}.']],
    seconds: [['All of that,', 'All of that,'], ['in a few seconds.', 'in a {few seconds}.']],
    tip: [['One tip:', 'One tip:'], ['always cover the keypad.', 'always {cover the keypad}.'], ['A card skimmer can copy your card,', 'A {card skimmer} can copy your card,'], ['but it still needs your PIN.', 'but it still needs {your PIN}.']],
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

  global.SR_CONFIG = {
    meta: { id: 'hidden-01-atm', title: 'What an ATM does in a few seconds', rig: 'v2' },
    series: 'hidden', episode: 1,
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    estimatedTiming: est,
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',

    // footage (Pexels, navyGold grade; rig-v2/scripts/footage.mjs conform):
    //  D1 34679319  night street, right-hand traffic (kept, not flipped); everything behind the road defocused in the conform (shallow-focus look: all signs and billboards unreadable); 3D kiosk composited in the 3D world
    //  B1 9453911   keypad, cropped to the digit columns (no Thai labels / decal in frame); dimmed to the night grade
    //  E1 photo 6214377  blank silver card, push to the chip -> 3D chip macro
    footage: {
      episode: 'hidden-01',
      clips: {
        D1: { src: 'pexels-34679319.mp4', in: 0, dur: 16, zoom: 1.3, crop: [0.98, 0.71], pre: "split[dofA][dofB];[dofB]gblur=sigma=16,format=yuva444p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='255*clip((1285-Y)/70,0,1)'[dofC];[dofA][dofC]overlay=format=auto" },
        B1: { src: 'pexels-9453911.mp4', in: 0, dur: 6, crop: [0.3, 0.5], pre: 'eq=gamma=0.6:brightness=-0.04' },
        E1: { src: 'pexels-photo-6214377.jpg', oversample: 2.5, crop: [0.27, 0.29], zoom: 2 },
      },
    },

    world: (B) => {
      const x = T(B);
      const streetWin = [[0, x.aCut + 0.005], [B.signature.start - 0.3, 1e4]];
      const chipWin = [[x.chipCut - 0.03, B.pin.start + 0.03]];
      const kpWin = [[B.pin.start - 0.03, B.network.start - 0.01]];
      const insWin = [[x.aCut, x.eCut + 0.02]];
      const fliWin = [[B.network.start - 0.01, x.and + 0.02]];
      const diveWin = [[x.and - 0.02, x.diveEnd + 0.02]];
      const dispWin = [[x.diveEnd, x.seat + 0.02]];
      const l9Win = [[x.seat, B.tip.start + 0.02]];
      const l10Win = [[B.tip.start - 0.02, B.signature.start - 0.25]];
      const blocks = [{ at: x.everyK, d: PIN[0] }, { at: x.key, d: PIN[1] }, { at: x.press, d: PIN[2] }, { at: x.instant, d: PIN[3] }];
      const tok = flight([
        { t: B.network.start - 0.4, p: add(KIOSK, [0, 0.9, 0.5]), s: 0, glow: 0, trail: 0 },
        { t: B.network.start, p: add(KIOSK, [0, 1.3, 0.8]), s: 0.12, glow: 0.3, trail: 0 },
        { t: x.travels + 0.15, p: add(KIOSK, [3, 6, -2]), v: [8, 12, -12], s: 1.2, glow: 0.8, trail: 0.6 },
        { t: x.atmsBank + 0.1, p: add(PBANK, [0, 27, 18]), v: [26, 2, -10], s: 3.6, glow: 1.2, trail: 1 },
        { t: x.net + 0.05, p: add(HUB, [0, 32, 40]), v: [14, 0, 0], s: 4.2, glow: 1.3, trail: 1 },
        { t: x.bankEnd + 0.2, p: add(YBANK, [0, 13, 17]), v: [2, -2, 0], s: 2.0, glow: 1.2, trail: 0.6 },
        { t: x.bankEnd + 0.6, p: add(YBANK, [0, 11.6, 14]), s: 0.6, glow: 0.6, trail: 0 },
      ], ['s', 'glow', 'trail']);
      return [
        // the street: plate + kiosk
        { module: 'footagePlane', id: 'plateHook', clip: 'D1', at: PLATE_AT, rot: [PITCH, 0, 0], height: PLATE_H, start: 0, from: 0, fog: false, brightness: 1.75, show: [streetWin[0]] },
        { module: 'footagePlane', id: 'plateEnd', clip: 'D1', at: PLATE_AT, rot: [PITCH, 0, 0], height: PLATE_H, start: B.signature.start - 0.3, from: 195, fog: false, brightness: 1.75, show: [streetWin[1]] },
        { module: 'contactPatch', id: 'streetPatch', at: add(STREET_ATM, [0, 0, 0.1]), show: streetWin },
        { module: 'atmKiosk', id: 'atmStreet', at: STREET_ATM, yaw: -0.2, fill: 2.2, screens: () => [{ at: 0, state: 'insert' }], show: streetWin },
        // the chip
        { module: 'chipMacro', at: CHIP, rot0: 0.46, turnAt: x.chipCut - 0.05, openAt: x.its, fadeAt: 1e9, show: chipWin },
        { module: 'darkCard', scale: 0.62, keys: () => [{ t: 0, p: add(CHIP, [-4.4, -1.35, 1.2]) }, { t: x.copies - 0.2, p: add(CHIP, [-4.4, -1.35, 1.2]) }, { t: x.copies + 0.25, p: add(CHIP, [0, -1.35, 1.2]), ease: 'out' }], show: chipWin },
        // the kiosk: keypad macro, then the flight, the dive, L9 and L10
        { module: 'atmKiosk', id: 'atm', at: KIOSK, lipAt: x.seat, fill: 1.6,
          screens: () => [{ at: 0, state: 'pin0' }, { at: x.everyK, state: 'pin1' }, { at: x.key, state: 'pin2' }, { at: x.press, state: 'pin3' }, { at: x.instant, state: 'pin4' }, { at: B.approved.start, state: 'approved' }, { at: x.seat, state: 'take' }, { at: B.tip.start, state: 'pin0' }],
          presses: () => blocks.map((b) => ({ at: b.at, key: b.d })), show: [insWin[0], kpWin[0], [B.network.start - 0.01, x.travels + 0.9], diveWin[0], l9Win[0], l10Win[0]] },
        { module: 'atmCard', at: [0.205, 1.25, 0], inAt: x.insert - 0.05, homeAt: x.cardWord + 0.28, show: insWin },
        { module: 'cipherBlocks', size: 0.058, presses: blocks.map((b, i) => ({ at: b.at, from: keyPos(b.d), to: [-0.17 + i * 0.068, 1.318, 0.42] })), show: kpWin },
        // the flight
        { module: 'city', keepClear: KEEP, show: [fliWin[0], diveWin[0]] },
        { module: 'smsOffice', id: 'atmsBank', at: PBANK, label: "ATM'S BANK", bubbles: false, show: fliWin },
        { module: 'cardNetwork', at: HUB, show: fliWin },
        { module: 'bankExterior', at: YBANK, label: 'YOUR BANK', show: fliWin },
        { module: 'messageToken', trailSpan: 0.7, show: fliWin, keys: () => [{ t: 0, p: add(KIOSK, [0, 0.9, 0.5]), s: 0, glow: 0, trail: 0, hold: true }, ...tok] },
        // the dispenser
        { module: 'dispenser', at: DISP, show: dispWin, notes: () => [
          { pick: x.pulls, sensor: x.pulls + 0.62, exit: x.pulls + 1.3 },
          { pick: x.one, sensor: x.one + 0.62, exit: x.one + 1.3 },
          { pick: x.measures, sensor: x.measures + 0.62, exit: x.measures + 1.3 },
          { pick: x.thick - 0.15, sensor: x.thick + 0.47, exit: x.thick + 1.15 },
          { double: true, pick: x.two - 0.1, sensor: x.catches, flap: x.drops - 0.22, drop: x.drops + 0.22, land: x.bin + 0.08 },
        ] },
        // L9
        { module: 'noteBundle', at: [0, 0.836, 0.34], n: 12, stackAt: x.seat, pushAt: x.few - 0.1, show: l9Win },
        // L10
        { module: 'coverHand', keys: () => [{ t: 0, p: [-0.75, 0.55, 0.75] }, { t: x.cover - 0.25, p: [-0.75, 0.55, 0.75] }, { t: x.cover + 0.25, p: [-0.075, 1.07, 0.39], ease: 'out' }], show: l10Win },
        { module: 'skimmer', at: [0.205, 1.25, 0.37], startAt: x.skimmer, show: l10Win },
      ];
    },

    camera: (B) => {
      const x = T(B);
      const look0 = add(CAM_STREET, dir.map((v) => v * 10));
      const fl = (anc) => {
        const P = flight(anc.map((a) => ({ t: a.t, p: a.pos, v: a.v }))), L = flight(anc.map((a) => ({ t: a.t, p: a.look, v: a.lv })));
        return P.map((k, i) => ({ t: k.t, pos: k.p, look: L[i].p, focus: L[i].p, fov: 46, aperture: 0, shake: 0.006, ease: 'linear', hold: i === 0 }));
      };
      const C = (t, pos, look, fov, o = {}) => ({ t, pos, look, focus: look, fov, aperture: 0, ...o });
      const Kp = (y) => add(KIOSK, y);
      return [
        // street: locked off (the plate is a tripod shot)
        C(0, CAM_STREET, look0, FOV0, { hold: true }),
        C(x.aCut, CAM_STREET, look0, FOV0, { hold: true }),
        // the card goes into the slot
        C(x.aCut + 0.01, Kp([0.1, 1.4, 0.92]), Kp([0.2, 1.25, 0.42]), 34, { hold: true }),
        C(x.eCut, Kp([0.13, 1.37, 0.84]), Kp([0.205, 1.25, 0.4]), 34, { ease: 'linear' }),
        // chip
        C(x.chipCut - 0.02, add(CHIP, [0, 0, 8.6]), CHIP, 34, { hold: true }),
        C(x.its, add(CHIP, [0, 0.1, 7.6]), add(CHIP, [0, 0.04, 0]), 34, { ease: 'out' }),
        C(B.code.start - 0.1, add(CHIP, [0, 0.1, 7.0]), CHIP, 34),
        C(x.creates - 0.3, add(CHIP, [0, 0.15, 11.2]), add(CHIP, [0, -0.86, 0]), 34, { ease: 'inOut' }),
        C(B.pin.start, add(CHIP, [0, 0.15, 11.0]), add(CHIP, [0, -0.86, 0]), 34),
        // keypad macro: the wipe reveals it; tilt up to the screen on "Not even"
        C(B.pin.start + 0.01, Kp([0.02, 1.17, 1.3]), Kp([-0.06, 1.17, 0.34]), 34, { hold: true }),
        C(x.not - 0.1, Kp([-0.03, 1.2, 1.23]), Kp([-0.06, 1.2, 0.34]), 34, { ease: 'linear' }),
        C(x.not + 0.55, Kp([-0.03, 1.5, 1.68]), Kp([-0.03, 1.46, 0.34]), 34, { ease: 'inOut' }),
        C(B.pin.end + 0.34, Kp([-0.03, 1.5, 1.62]), Kp([-0.03, 1.46, 0.34]), 34),
        // the flight: kiosk -> ATM's bank -> card network -> your bank; holds on your bank through L6 + APPROVED
        ...fl([
          { t: B.network.start - 0.005, pos: Kp([2.4, 1.8, 5.2]), look: Kp([0, 1.35, 0.3]) },
          { t: x.travels + 0.12, pos: Kp([3.5, 4, 11]), look: Kp([3, 6, -2]), v: [3, 8, 2], lv: [12, 14, -18] },
          { t: x.atmsBank + 0.15, pos: add(PBANK, [-4, 20, 104]), look: add(PBANK, [0, 21, 8]), v: [24, 0, -10], lv: [24, 0, -10] },
          { t: x.net + 0.1, pos: add(HUB, [-6, 24, 112]), look: add(HUB, [0, 26, 10]), v: [18, 0, 0], lv: [14, 0, 0] },
          { t: x.bankEnd + 0.1, pos: add(YBANK, [-8, 14, 98]), look: add(YBANK, [0, 19, 11]), v: [8, 0, -6], lv: [2, 0, 0] },
          { t: x.and - 0.02, pos: add(YBANK, [0, 13.5, 86]), look: add(YBANK, [0, 19, 11]) },
        ]),
        // the dive into the cash slot
        C(x.and, Kp([1.25, 1.4, 4.6]), Kp([0, 1.1, 0.3]), 40, { hold: true }),
        C(x.strangest - 0.05, Kp([0.5, 1.1, 2.7]), Kp([0, 0.95, 0.3]), 40, { ease: 'smooth' }),
        C(x.diveEnd - 0.01, Kp([0, 0.84, 0.4]), Kp([0, 0.84, 0.0]), 54, { ease: 'in' }),
        // dispenser: wide; pushes on the sensor at the double; pans to the bin
        C(x.diveEnd + 0.01, add(DISP, [0.05, 6.9, 7.6]), add(DISP, [0.02, -0.42, 0]), 34, { hold: true }),
        C(x.pulls + 0.4, add(DISP, [0, 6.3, 6.9]), add(DISP, [0, -0.42, 0]), 34, { ease: 'out' }),
        C(x.two - 0.1, add(DISP, [0, 6.2, 6.8]), add(DISP, [0, -0.42, 0]), 34),
        C(x.catches, add(DISP, [0.1, 5.0, 5.7]), add(DISP, [0.12, -0.62, 0]), 34, { ease: 'inOut' }),
        C(x.drops - 0.2, add(DISP, [0.1, 4.95, 5.65]), add(DISP, [0.12, -0.62, 0]), 34),
        C(x.reject, add(DISP, [0.6, 5.0, 5.9]), add(DISP, [0.74, -0.72, 0]), 34, { ease: 'inOut' }),
        C(x.seat - 0.01, add(DISP, [0.6, 5.0, 5.85]), add(DISP, [0.74, -0.72, 0]), 34),
        // L9: outside, at the slot
        C(x.seat, Kp([0.36, 1.12, 2.0]), Kp([0, 0.72, 0.36]), 34, { hold: true }),
        C(B.tip.start - 0.03, Kp([0.3, 1.08, 1.82]), Kp([0, 0.72, 0.38]), 34, { ease: 'linear' }),
        // L10: keypad + slot in one frame
        C(B.tip.start - 0.02, Kp([0.1, 1.24, 2.5]), Kp([0.06, 1.0, 0.34]), 34, { hold: true }),
        C(B.signature.start - 0.27, Kp([0.08, 1.22, 2.3]), Kp([0.06, 1.0, 0.34]), 34, { ease: 'linear' }),
        // street again: a slow push (fov only: the plate and the kiosk stay locked together)
        C(B.signature.start - 0.26, CAM_STREET, look0, FOV0, { hold: true }),
        C(B.signature.end + 0.7, CAM_STREET, look0, 37, { ease: 'linear' }),
      ];
    },

    look: (B) => {
      const x = T(B);
      const S = (t, bg, fog, exposure, bloom, maxblur = 0) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur });
      const street = (t) => S(t, '#04060f', 0.00001, 1.0, 0.42), macro = (t) => S(t, '#070d22', 0.002, 1.05, 0.34), city = (t) => S(t, '#0a1430', 0.002, 1.3, 0.6), disp = (t) => S(t, '#070d22', 0.002, 1.1, 0.4);
      return [
        street(0), street(x.aCut), macro(x.aCut + 0.01), macro(B.network.start - 0.01), city(B.network.start), city(x.diveEnd),
        disp(x.diveEnd + 0.01), disp(x.seat - 0.01), macro(x.seat), macro(B.signature.start - 0.27), street(B.signature.start - 0.26), street(1e4),
      ];
    },
    quality: {
      shutter: 0.5,
      motionBlur: (B) => {
        const x = T(B);
        return [
          { start: x.travels, end: x.bankEnd + 0.2, samples: 8 },     // the flight
          { start: x.strangest, end: x.diveEnd, samples: 8 },         // the dive
          { start: x.pulls, end: x.bin + 0.1, samples: 4 },           // notes on the belt
        ];
      },
    },

    captions: { cues: (B) => captionCues(B) },

    sfxGen: {
      reuseFrom: 'phone-04-fastag',
      cues: [
        { name: 'card-insert', prompt: 'plastic bank card sliding into an ATM card reader slot, short smooth slide ending in a soft mechanical click and motor catch', seconds: 1.2 },
        { name: 'keypad-beep', prompt: 'single metal ATM keypad button press with a short clean electronic beep, dry and close', seconds: 0.5 },
        { name: 'note-feed', prompt: 'banknote feed mechanism inside a cash machine, fast rubber rollers whirring and paper flicking through, mechanical, continuous', seconds: 3.0 },
        { name: 'sensor-tick', prompt: 'tiny precise electronic sensor tick, one very short high click, clean and digital', seconds: 0.5 },
        { name: 'reject-clunk', prompt: 'small metal flap flipping then paper dropping into a metal bin, short mechanical clunk, close', seconds: 1.0 },
        { name: 'cash-present', prompt: 'ATM cash presenter motor, short electric whirr pushing a stack of paper out of a slot, ending with a soft stop', seconds: 1.6 },
      ],
      music: (B, dur) => {
        const cuts = [0, B.code.start - 0.2, B.network.start - 0.3, B.approved.start - 0.2, B.notes.start - 0.2, B.tip.start - 0.2, B.signature.start - 0.3, dur];
        const styles = [
          ['night city ambience', 'low analog synth pad', 'curious, restrained', 'sparse'],
          ['precise digital arpeggio 100 bpm', 'soft sequenced bass pulse', 'technical, focused', 'light'],
          ['steady sequenced pulse 100 bpm', 'glassy digital texture', 'flowing, purposeful', 'calm'],
          ['confident lift', 'fuller synth pad with soft arpeggio', 'resolved', 'open'],
          ['mechanical ticking pulse 100 bpm', 'tight sequenced synth', 'tense, machine-like, intricate', 'light'],
          ['drier pulse', 'slight tension', 'matter of fact', 'quiet'],
          ['warm resolving pad', 'pulse fades away', 'gentle, settled ending'],
        ];
        const names = ['hook and chip', 'code and keypad', 'network and checks', 'approved', 'dispenser', 'tip', 'outro'];
        return { plan: {
          positive_global_styles: ['modern tech documentary underscore', 'minimal electronic', 'background music for narration', 'instrumental'],
          negative_global_styles: ['vocals', 'acoustic drums', 'melody lead', 'loud', 'sudden changes'],
          sections: styles.map((st, i) => ({ section_name: names[i], positive_local_styles: st, negative_local_styles: ['vocals', 'drums'], duration_ms: Math.round((cuts[i + 1] - cuts[i]) * 1000), lines: [] })),
        } };
      },
    },
    mix: { bedUnderDb: 15, bedUnderMin: 18 },        // static 15 dB under + VO-keyed duck -> ~20 dB under the VO

    sfx: (B) => {
      const x = T(B);
      return [
        { name: 'car-pass', at: 0.4, gain: -24, dur: 1.6, fade: 0.5 },
        { name: 'card-insert', at: x.cardWord - 0.22, gain: -9 },
        { name: 'gate-scan', at: x.chipCut - 0.1, gain: -15 },
        { name: 'chip-hum', at: x.its - 0.1, gain: -12 },
        { name: 'directory-ticks', at: x.creates, gain: -18, dur: 0.9, fade: 0.3 },
        { name: 'return-whoosh', at: x.yourBank, gain: -14 },
        { name: 'qr-beep', at: x.check, gain: -13 },
        { name: 'debit-tone', at: x.wont, gain: -10 },
        { name: 'keypad-beep', at: x.type, gain: -13 },
        { name: 'gate-scan', at: x.keypad - 0.1, gain: -16 },
        { name: 'keypad-beep', at: x.everyK, gain: -11 },
        { name: 'keypad-beep', at: x.key, gain: -11 },
        { name: 'keypad-beep', at: x.press, gain: -11 },
        { name: 'keypad-beep', at: x.instant, gain: -11 },
        { name: 'fibre-zip', at: x.travels, gain: -14 },
        { name: 'return-whoosh', at: x.atmsBank, gain: -14 },
        { name: 'return-whoosh', at: x.net, gain: -14 },
        { name: 'hub-hum', at: x.cCode - 1.2, gain: -22, dur: 5.5, fade: 1.2 },
        { name: 'pin-tap', at: x.cCode, gain: -13 }, { name: 'pin-tap', at: x.cPin, gain: -13 }, { name: 'pin-tap', at: x.cBal, gain: -13 }, { name: 'pin-tap', at: x.cLim, gain: -13 }, { name: 'pin-tap', at: x.cFraud, gain: -13 },
        { name: 'credit-tone', at: B.approved.start, gain: -9 },
        { name: 'radio-whoosh', at: x.strangest - 0.3, gain: -13 },
        { name: 'note-feed', at: x.pulls - 0.05, gain: -15, dur: 3.0, fade: 0.3 },
        { name: 'sensor-tick', at: x.pulls + 0.62, gain: -11 }, { name: 'sensor-tick', at: x.one + 0.62, gain: -11 }, { name: 'sensor-tick', at: x.measures + 0.62, gain: -11 }, { name: 'sensor-tick', at: x.thick + 0.47, gain: -11 },
        { name: 'note-feed', at: x.two - 0.1, gain: -17, dur: 1.5, fade: 0.3 },
        { name: 'debit-tone', at: x.catches, gain: -8 },
        { name: 'reject-clunk', at: x.bin + 0.03, gain: -7 },
        { name: 'cash-present', at: x.few - 0.15, gain: -10 },
        { name: 'keypad-beep', at: x.cover, gain: -22 },
        { name: 'debit-tone', at: x.skimmer, gain: -15 },
        { name: 'scale-shimmer', at: B.signature.start - 0.1, gain: -26, dur: 4.5, fade: 1.2 },
      ];
    },

    overlays: (B) => {
      const x = T(B);
      const aFrom = A_FROM(B, x);
      const keyLabelT = x.everyK;
      return [
        { type: 'seriesBadge', episode: 1, start: 0, end: B.signature.start },
        // Frame 0: the street + the ATM, hook card
        { type: 'hookCard', start: 0, end: B.card.start + 0.15, top: 236, size: 196, lines: ['THIS ATM', 'MEASURED'], sub: 'every note before|giving it to you', subSize: 54, subWidth: 860 },
        { type: 'captionShade', start: 0, end: x.aCut, top: 1180, bottom: 1560, peak: 0.6 },
        { type: 'flash', at: x.aCut, dur: 0.25, peak: 0.25, color: '#fff3d6' },
        // L2: the card goes in
        { type: 'captionShade', start: x.aCut, end: x.chipCut },
        // L2: the blank card, push to its chip; hand-off to the 3D chip
        { type: 'kenBurns', id: 'E1', clip: 'E1', start: x.eCut, end: x.chipCut, view: [{ t: x.eCut, zoom: 1.5, cx: 0.5, cy: 0.5 }, { t: x.chipCut, zoom: 4.2, cx: 0.5, cy: 0.5, ease: 'in' }] },
        { type: 'flash', at: x.chipCut, dur: 0.28, peak: 0.42, color: '#fff3d6' },
        { type: 'goldLabel', start: x.tiny, end: B.card.end + 0.25, anchor: { world: add(CHIP, [0, 0.1, 0.1]) }, offset: [-200, -370], text: 'A tiny computer' },
        { type: 'captionShade', start: x.chipCut, end: B.pin.start },
        // L3: the code
        { type: 'goldLabel', start: x.every, end: x.even, anchor: { world: add(CHIP, [0, 0.1, 0.1]) }, offset: [-40, -350], text: 'New code every transaction', size: 40 },
        { type: 'codeFlight', start: x.creates - 0.3, end: B.pin.start - 0.05, text: '8F3A…C21', from: [540, 700], bank: [790, 400], bankAt: x.onetime + 0.2, popAt: x.creates, settleAt: x.onetime + 0.5, flyAt: x.yourBank, landAt: x.bankWord + 0.35, tickAt: x.check },
        { type: 'codeClone', start: x.even, end: B.pin.start - 0.05, text: '8F3A…C21', at: [540, 1010], showAt: x.copies + 0.2, stampAt: x.wont },
        // L4: typing -> x-ray wipe -> the 3D keypad
        { type: 'footage', id: 'B1', clip: 'B1', start: B.pin.start, end: x.keypad + 0.35, from: 12, wipe: { start: x.keypad - 0.15, end: x.keypad + 0.35, dir: 'down' } },
        { type: 'captionShade', start: B.pin.start, end: B.network.start },
        { type: 'goldLabel', start: keyLabelT, end: x.not - 0.15, anchor: { x: 540, y: 400 }, dot: false, offset: [-250, -180], text: 'Encrypted at the keypad' },
        { type: 'goldLabel', start: x.atmK - 0.1, end: B.pin.end + 0.3, anchor: { x: 540, y: 950 }, offset: [-180, 90], text: "ATM can't read this" },
        // L5
        { type: 'flash', at: B.network.start, dur: 0.25, peak: 0.3, color: '#fff3d6' },
        { type: 'captionShade', start: B.network.start, end: B.checks.start },
        { type: 'popText', start: x.atmsBank - 0.35, end: x.across + 0.1, text: "ATM'S BANK", size: 110, top: 270 },
        { type: 'popText', start: x.across + 0.2, end: x.own - 0.35, text: 'CARD NETWORK', size: 110, top: 270 },
        { type: 'popText', start: x.own - 0.25, end: B.checks.start - 0.1, text: 'YOUR BANK', size: 110, top: 270 },
        // L6
        { type: 'scrim', start: B.checks.start - 0.2, end: x.and + 0.02, peak: 0.86, blur: 30, fade: 0.25 },
        { type: 'bankChecklist', start: B.checks.start - 0.1, end: B.approved.start - 0.05, top: 300, title: 'YOUR BANK CHECKS', items: [{ text: 'CODE', at: x.cCode }, { text: 'PIN', at: x.cPin }, { text: 'BALANCE', at: x.cBal }, { text: 'DAILY LIMIT', at: x.cLim }, { text: 'FRAUD CHECK', at: x.cFraud }] },
        // L7
        { type: 'popText', start: B.approved.start, end: x.and, top: 720, text: 'APPROVED', size: 230 },
        { type: 'edgeFlash', at: B.approved.start, dur: 0.7, color: '#FFB627' },
        { type: 'captionShade', start: x.and, end: B.notes.start },
        { type: 'flash', at: x.diveEnd, dur: 0.32, peak: 0.55, color: '#fff3d6' },
        // L8
        { type: 'thicknessReadout', start: x.diveEnd + 0.1, end: B.seconds.start - 0.08, top: 258, keys: [{ at: x.pulls + 0.62, v: 0.11 }, { at: x.one + 0.62, v: 0.11 }, { at: x.measures + 0.62, v: 0.12 }, { at: x.thick + 0.47, v: 0.11 }, { at: x.catches, v: 0.22, bad: true }] },
        { type: 'goldLabel', start: x.measures - 0.1, end: x.two - 0.1, anchor: { world: add(DISP, [0, 0.28, 0]) }, offset: [-90, -70], text: 'Sensor', size: 40 },
        { type: 'edgeFlash', at: x.catches, dur: 0.8 },
        { type: 'honestyLabel', start: x.diveEnd + 0.2, end: B.seconds.start - 0.08, text: 'Values illustrative' },
        { type: 'captionShade', start: B.notes.start, end: B.tip.start },
        // L9
        { type: 'goldLabel', start: x.seat + 0.1, end: B.tip.start - 0.02, anchor: { world: [0, 0.87, 0.36] }, offset: [-120, -330], text: '~ a few seconds' },
        // L10
        { type: 'captionShade', start: B.tip.start, end: B.signature.start },
        { type: 'goldLabel', start: x.copy - 0.1, end: B.signature.start - 0.25, anchor: { world: [0.205, 1.27, 0.42] }, offset: [60, -300], text: 'Skimmer: copies the card', color: '#FF4D4D' },
        { type: 'goldLabel', start: x.still - 0.05, end: B.signature.start - 0.25, anchor: { world: [-0.06, 1.14, 0.44] }, offset: [10, 330], text: 'Still needs your PIN' },
        // L11
        { type: 'flash', at: B.signature.start - 0.26, dur: 0.3, peak: 0.25, color: '#fff3d6' },
        { type: 'seriesSignature', beats: B },
      ];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
