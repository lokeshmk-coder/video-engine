/*
 * VIDEO CONFIG — "How UPI Works: Where Your ₹20 Goes in 2 Seconds" (phone-02-long).
 * 16:9 long-form (1920x1080, 30 fps) on RIG V2, reusing the phone-02 world.
 * VO script: the 2026-11-02 brief, wording never edited (say() = respellings only).
 */
(function (global) {
  const say = (s) => s.replace(/\bNPCI\b/g, 'N P C I').replace(/\bUPI\b/g, 'U P I');
  // [chapter id, on-screen title, card number, paragraphs [[beat, script text, extra?]]]
  const CHAPTERS = [
    ['cold', 'Cold open', null, [
      ['p1', 'You scan a QR code, type four digits, and two seconds later, the speaker at the chai shop says, "Twenty rupees received."'],   // reworded 2026-11-03 (Checkpoint A review)
      ['p2', "In those two seconds, your twenty rupees passed through four different organisations, crossed the city as light, and got checked, debited and credited. Today, we'll freeze those two seconds and follow your money all the way. And by the end, you'll know why some payments fail, what happens to your money when they do, and the one rule that keeps scammers away from your account."],
    ]],
    ['ch1', 'The QR code', '01', [
      ['p3', "It starts with that black-and-white square. A QR code isn't a picture. It's text, written in a pattern your camera can read. Scan a shop's UPI code and that text says something like: pay murugan dot tea at bank, name: Murugan Tea Stall."],
      ['p4', "That's the shopkeeper's UPI ID. Think of it as an address, not an account number. His account number and bank details stay hidden; the ID only points to them. That's the first clever idea in UPI: you can pay anyone without knowing anything private about them."],
    ]],
    ['ch2', 'The PIN', '02', [
      ['p5', 'Then you type your UPI PIN. This is the most important moment of the whole journey.'],
      ['p6', "Your PIN never travels as plain numbers. Before it leaves your phone, it's encrypted by a secure module built by NPCI, the organisation that runs UPI. The payment app you're using can't read it. The networks in between can't read it. Only one place in the world can unlock it: your own bank."],
      ['p7', "Keep that in mind. It'll matter later."],
    ]],
    ['ch3', 'The trip', '03', [
      ['p8', 'Now your request leaves the phone. It goes out as radio waves to a mobile tower, usually just a few hundred metres away. At the tower, it becomes pulses of light and races through fibre-optic cable, glass strands thinner than a hair, across the city.'],
      ['p9', "Its first stop is your payment app's bank. Every UPI app works through a partner bank. That bank checks that the request is properly formed and comes from your registered phone, then sends it on to the heart of the system."],
    ]],
    ['ch4', "NPCI's switch", '04', [
      ['p10', "That heart is NPCI's central switch. NPCI, the National Payments Corporation of India, isn't a bank, and it doesn't hold anyone's money. It was set up by the Reserve Bank and India's banks as a not-for-profit, to run the rails that money moves on."],
      ['p11', 'Its switch is like a giant traffic junction. Requests from every app and every bank in the country pour into it, and each one has to be routed correctly.'],
      ['p12', "First, it looks up the shopkeeper's UPI ID in a directory and finds out which bank he uses. Now it knows both ends of the journey: your bank, and his."],
    ]],
    ['ch5', 'Debit first, credit second', '05', [
      ['p13', "Here's where the order matters. The switch doesn't touch the shopkeeper's account yet. First it goes to your bank and asks two questions: is this really you, and do you have twenty rupees?"],
      ['p14', 'Your bank unlocks your PIN, the only place that can, and checks it. It checks your balance. Then it takes out twenty rupees.'],
      ['p15', "Only after your bank confirms the debit does the switch go to the shopkeeper's bank and say: add twenty rupees."],
      ['p16', "Debit first, credit second. That order means money is never added on one side before it's actually taken from the other."],
    ]],
    ['ch6', 'The good news', '06', [
      ['p17', 'Now the confirmation races back along the same path. Your phone shows: payment successful.'],
      ['p18', 'And the little speaker on the counter? It has its own SIM card. A message reaches it over the mobile network, and it reads it out loud:'],
      ['p18b', 'Twenty rupees received.', { voice: 'soundbox' }],
      ['p19', "That's the whole journey. Phone, tower, fibre, your app's bank, NPCI's switch, your bank, the shop's bank, and back. In about two seconds."],
    ]],
    ['ch7', 'When it fails', '07', [
      ['p20', "But sometimes it doesn't work. You've probably seen it: money cut from your account, but the shop never got it."],
      ['p21', 'Remember the order: debit first, credit second. A failure in between is exactly when this happens. Your bank took the money out, but the credit on the other side failed or timed out.'],
      ['p22', "Your money isn't lost. It's stuck in the middle, and the rules say it has to come back. Under the Reserve Bank's rules, a failed UPI payment like this must be reversed automatically by the next day. If it isn't, the bank has to pay you one hundred rupees for every extra day of delay."],
      ['p23', "So if it happens, don't panic. If the shop didn't get the money, you may need to pay again, but the first twenty rupees will come back to you. Check the status in your app, and if it hasn't returned by the next day, raise a complaint right there in the app."],
    ]],
    ['ch8', 'The one rule', '08', [
      ['p24', 'Now, back to the PIN. Remember: it only unlocks your bank to take money out.'],
      ['p25', "That gives you one simple rule. You never need to enter your UPI PIN to receive money. Never. If anyone asks you to enter your PIN, or scan a QR code, so they can send you money, a refund, a prize, or cashback, it's a scam. Entering your PIN sends money from your account."],
      ['p26', 'This trick was so common that in October 2025, NPCI shut down person-to-person collect requests, the feature scammers used to send fake payment requests.'],
      ['p27', 'PIN means paying. Always.'],
    ]],
    ['ch9', 'The scale', '09', [
      ['p28', "And this happens at an unbelievable scale. In September 2026, India made more than eight hundred million UPI payments every single day. That's over nine thousand every second, each one making that same journey."],
      ['p29', 'In its first year, 2016 to 2017, UPI handled under two crore payments in total. Today, it handles that many in about half an hour.'],
    ]],
    ['outro', 'Outro', null, [
      ['p30', 'So the next time you pay twenty rupees for chai, remember: your money just crossed the city as light, passed through a giant switch, got checked by your bank, and landed in the shop\'s account, all before you put your phone back in your pocket.'],
      ['p31', "There's a whole world inside your phone. Subscribe, and we'll open up the next part of it."],
    ]],
  ];
  const GAP_IN = 0.35, GAP_CH = 0.8, PRE = 0.3, TAIL = 8.0;
  const PARAS = [];
  CHAPTERS.forEach(([ch, , , ps], ci) => ps.forEach(([beat, text, x], pi) => {
    const lastInCh = pi === ps.length - 1, last = lastInCh && ci === CHAPTERS.length - 1;
    PARAS.push({ beat, chapter: ch, script: text, text: say(text), gapAfter: last ? 0 : lastInCh ? GAP_CH : GAP_IN, ...(last ? { tail: TAIL } : {}), ...(x || {}) });
  }));

  const VO = {
    provider: 'elevenlabs',
    voice: 'Varsha - Warm and Clear', voiceId: 'kL06KYMvPY56NluIQ72m',
    soundbox: { name: 'Tripti - Calm and Experienced', voiceId: 'MwUMLXurEzSN7bIfIdXF', file: 'out/phone-02/audition/soundbox_L11.wav' },
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    verifyStt: true,               // freeze-vo: STT word-for-word check against `script`, re-take on mismatch
    // FROZEN 2026-11-02, RE-FROZEN 2026-11-03 with the reworded p1 only (freeze-vo --only p1; every other
    // clip reused bit-for-bit) — 381.98 s; STT 32/32 word for word.
    frozen: true,
    frozenSha256: '39632d11209cecdba8c72a7584ca35856b781fafd7e741fccd483819bd22380b',
    lines: [{ beat: 'pre', text: '', holdSeconds: PRE }].concat(PARAS),
  };

  // ---- estimated timing (until timing.json exists) ----
  const est = (() => {
    const beats = {}; let t = PRE;
    for (const p of PARAS) {
      const d = p.voice === 'soundbox' ? 1.5 : p.script.split(/\s+/).length / 2.45;
      beats[p.beat] = { start: +t.toFixed(3), end: +(t + d).toFixed(3) };
      t += d + p.gapAfter;
    }
    return { fps: 30, duration: +(t + TAIL).toFixed(3), beats, placeholder: true, estimated: true };
  })();

  // ---- word anchors (frozen VO word timestamps; fallback = fraction of the estimated beat) ----
  const seg = (B, k, f) => B[k].start + (B[k].end - B[k].start) * f;
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const W = (B, beat, word, frac, n = 0) => {
    const L = (B._lines || []).find((l) => l.beat === beat);
    if (L) { const ws = L.words.filter((w) => norm(w.w) === norm(word)); if (ws[n]) return ws[n].start; }
    return seg(B, beat, frac);
  };
  const WE = (B, beat, word, frac, n = 0) => {
    const L = (B._lines || []).find((l) => l.beat === beat);
    if (L) { const ws = L.words.filter((w) => norm(w.w) === norm(word)); if (ws[n]) return ws[n].end; }
    return seg(B, beat, frac);
  };

  // ---- world layout (m) — the phone-02 world, except the two banks: they stand in FRONT of
  // the switch (x = ±22, z = -400) so one 16:9 frame holds your bank, the switch and his ----
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const TOKEN0 = [0.0, 1.045, -0.12];
  const QR = [0.17, 1.0, -0.66];
  const SOUNDBOX = [0.185, 1.0, -0.27];
  const ANTENNA = [0.34, 1.53, -0.3];
  const PHONE_UP = [0.22, 1.25, 0.3];
  const PH = (d) => add(PHONE_UP, d);
  const TOWER = [-60, 0, -235], TOWER_TOP = [-60, 33.8, -235], TOWER_MID = [-60, 19, -235];
  const APPBANK = [-40, 0, -330];
  const HUB = [0, -20, -420], PANEL = add(HUB, [0, 8, 24]);
  const VAULT = [-22, -20, -400], LOCK = add(VAULT, [0, 3, 4.2]);
  const SHOPBANK = [22, -20, -400], SHOPDOOR = add(SHOPBANK, [0, 3, 1.5]), SHOPLOCK = add(SHOPBANK, [0, 3, 4.2]);
  const STUCK = [12, -13, -388];                   // CH7: between the switch and the shop's bank, short of its door
  const FIBRE = [[-60, -5, -238], [-57, -5, -258], [-50, -5, -284], [-43, -5, -304], [-40, -5, -318]];
  const FIBRE_UP = [-40, 1.2, -318];
  const TELE = [1.4, 3.0, 3.6], TELE2 = [1.2, 3.0, 2.4];
  // the two-banks wide (CH4 end, CH5 diagram, CH7): high over the switch, both vaults in frame
  const BANKS_POS = [0, -6, -336], BANKS_LOOK = [0, -15, -405];
  const PHONE_R = [-0.05, -0.08, 0.02];
  // phone on the left third, callouts on the right (16:9 close-up)
  const phoneShot = (t, d = [0, 0.02, 0.32], lookX = 0.07, extra = {}) => ({ t, pos: PH(d), look: PH([lookX, d[1], 0]), focus: PHONE_UP, fov: 32, aperture: 0.012, shake: 0.0008, ...extra });
  const AERIAL = (t, pos, look, extra = {}) => ({ t, pos, look, focus: look, fov: 40, aperture: 0, shake: 0.02, ...extra });

  // ---- event times ----
  const T = (B) => {
    const w = (b, word, f, n) => W(B, b, word, f, n), we = (b, word, f, n) => WE(B, b, word, f, n);
    const ch = {};
    for (const [id, , , ps] of CHAPTERS) ch[id] = B[ps[0][0]].start;
    const x = {
      ch,
      // cold open
      c_scan: w('p1', 'scan', 0.03), c_type: w('p1', 'type', 0.23), c_speaker: w('p1', 'speaker', 0.6), c_twenty: w('p1', 'twenty', 0.77),
      c_four: w('p2', 'four', 0.13), c_crossed: w('p2', 'crossed', 0.22), c_checked: w('p2', 'checked', 0.3), c_debited: w('p2', 'debited', 0.34), c_credited: w('p2', 'credited', 0.37),
      freeze: w('p2', 'freeze', 0.45), c_why: w('p2', 'why', 0.67), c_what: w('p2', 'what', 0.75), c_rule: w('p2', 'rule', 0.87),
      // CH1
      square: w('p3', 'square', 0.1), picture: w('p3', 'isnt', 0.2), itsText: w('p3', 'text', 0.3), scanShop: w('p3', 'scan', 0.5), pay: w('p3', 'pay', 0.75), name: w('p3', 'name', 0.88), stall: w('p3', 'stall', 0.97),
      idThat: w('p4', 'thats', 0.0), address: w('p4', 'address', 0.2), account: w('p4', 'account', 0.25), number: w('p4', 'number', 0.28), hidden: w('p4', 'hidden', 0.48), points: w('p4', 'points', 0.57), clever: w('p4', 'clever', 0.67), anyone: w('p4', 'anyone', 0.86), privat: w('p4', 'private', 0.94),
      // CH2
      pinType: w('p5', 'type', 0.06), important: w('p5', 'important', 0.55),
      plain: w('p6', 'plain', 0.1), leaves: w('p6', 'leaves', 0.17), encrypted: w('p6', 'encrypted', 0.22), module: w('p6', 'module', 0.28), payApp: w('p6', 'payment', 0.56), networks: w('p6', 'networks', 0.7), onlyOne: w('p6', 'only', 0.82), ownBank: w('p6', 'own', 0.96),
      keep: w('p7', 'keep', 0.0),
      // CH3
      reqLeaves: w('p8', 'leaves', 0.07), radio: w('p8', 'radio', 0.2), tower: we('p8', 'tower', 0.28), metres: w('p8', 'few', 0.37), light: w('p8', 'light', 0.6), races: w('p8', 'races', 0.65), glass: w('p8', 'glass', 0.79), across: w('p8', 'across', 0.93),
      firstStop: w('p9', 'first', 0.02), partner: w('p9', 'partner', 0.4), checks: w('p9', 'checks', 0.55), formed: w('p9', 'properly', 0.65), registered: w('p9', 'registered', 0.77), heart: w('p9', 'heart', 0.92),
      // CH4
      hubHeart: w('p10', 'heart', 0.02), npciName: w('p10', 'national', 0.3), notBank: w('p10', 'isnt', 0.43), noMoney: w('p10', 'doesnt', 0.52), setUp: w('p10', 'set', 0.62), rails: w('p10', 'rails', 0.9),
      junction: w('p11', 'traffic', 0.15), every: w('p11', 'every', 0.38), routed: w('p11', 'routed', 0.86),
      looks: w('p12', 'looks', 0.06), which: w('p12', 'which', 0.47), bothEnds: w('p12', 'both', 0.7), yourBank12: w('p12', 'your', 0.86), his: w('p12', 'his', 0.97),
      // CH5
      order: w('p13', 'order', 0.05), notYet: w('p13', 'doesnt', 0.16), firstGoes: w('p13', 'first', 0.4), asks: w('p13', 'asks', 0.56), q1: w('p13', 'is', 0.74), q2: w('p13', 'do', 0.85),
      unlocks: w('p14', 'unlocks', 0.07), balance: w('p14', 'checks', 0.58, 1), takes: w('p14', 'takes', 0.8),
      confirms: w('p15', 'confirms', 0.13), tells: w('p15', 'switch', 0.4), add: w('p15', 'add', 0.77),
      d1: w('p16', 'debit', 0.0), d2: w('p16', 'credit', 0.15), never: w('p16', 'never', 0.5),
      // CH6
      racesBack: w('p17', 'races', 0.24), phoneShows: w('p17', 'phone', 0.6), success: w('p17', 'payment', 0.75) + 0.1,
      speaker: w('p18', 'speaker', 0.07), sim: w('p18', 'sim', 0.35), mobile: w('p18', 'mobile', 0.67), loud: w('p18', 'loud', 0.94),
      j: ['phone', 'tower', 'fibre', "app's", 'n', 'your', "shop's", 'back'].map((k, i) => w('p19', k, 0.12 + i * 0.09)), aboutTwo: w('p19', 'about', 0.88),
      // CH7
      cut: w('p20', 'cut', 0.55), shopNever: w('p20', 'never', 0.82),
      remember: w('p21', 'remember', 0.0), f1: w('p21', 'debit', 0.12), f2: w('p21', 'credit', 0.2), between: w('p21', 'between', 0.4), took: w('p21', 'took', 0.66), failed: w('p21', 'failed', 0.88), timed: w('p21', 'timed', 0.93),
      stuck: w('p22', 'stuck', 0.1), reversed: w('p22', 'reversed', 0.57), nextDay: w('p22', 'next', 0.66), hundred: w('p22', 'one', 0.85),
      panic: w('p23', 'panic', 0.1), payAgain: w('p23', 'pay', 0.3), comeBack: w('p23', 'first', 0.4), status: w('p23', 'status', 0.6), complaint: w('p23', 'raise', 0.85),
      // CH8
      unlocks8: w('p24', 'unlocks', 0.5),
      rule: w('p25', 'rule', 0.07), never25: w('p25', 'never', 0.12), neverDot: w('p25', 'never', 0.33, 1), anyone25: w('p25', 'anyone', 0.38), refund: w('p25', 'refund', 0.6), prize: w('p25', 'prize', 0.68), cashback: w('p25', 'cashback', 0.75), scam: w('p25', 'scam', 0.81), sends: w('p25', 'sends', 0.92),
      trick: w('p26', 'trick', 0.03), shut: w('p26', 'shut', 0.45), collect: w('p26', 'collect', 0.6),
      pinMeans: w('p27', 'pin', 0.0), always: w('p27', 'always', 0.6),
      // CH9
      eight: w('p28', 'eight', 0.38), nine: w('p28', 'nine', 0.72),
      first29: w('p29', 'first', 0.03), payments29: we('p29', 'payments', 0.55), today: w('p29', 'today', 0.7),
    };
    x.lockPin = x.encrypted + 0.75;
    x.pinTaps = [0, 1, 2, 3].map((i) => x.pinType + 0.4 + i * 0.22);
    x.coldTaps = [0, 1, 2, 3].map((i) => x.c_type + 0.25 + i * 0.18);
    x.calm = Math.max(B.p31.start - 7, (B.p31.end + TAIL) - 20);   // final 20 s: no key info (end screen)
    return x;
  };

  global.SR_CONFIG = {
    meta: { id: 'phone-02-long', title: 'How UPI Works: Where Your ₹20 Goes in 2 Seconds', rig: 'v2' },
    series: 'phone2', episode: 2,
    render: { width: 1920, height: 1080, fps: 30 },
    vo: VO, chapters: CHAPTERS.map(([id, title, num, ps]) => ({ id, title, num, first: ps[0][0] })),
    estimatedTiming: est,
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',
    T,

    // ambient motion (steam, bulb) stands still from "freeze" until the journey is over (p19)
    freeze: (B) => ({ at: T(B).freezeAt || T(B).freeze, resume: B.p19.start }),

    world: (B) => {
      const x = T(B), end = 1e9, D = B.p31.end + TAIL + 1;
      return [
        { module: 'chaiStall', at: [0, 0, 0], soundAt: B.p18b.start, show: [[0, 101], [206.5, 243.2], [270.8, 287.6], [292.4, 308.8], [311.2, D]] },
        { module: 'city', keepClear: [{ x: TOWER[0], z: TOWER[2], r: 16 }, { x: APPBANK[0], z: APPBANK[2], r: 30 },
          ...Array.from({ length: 17 }, (_, i) => ({ x: TOWER[0] * i / 16, z: TOWER[2] * i / 16, r: 15 }))],
          show: [[0, x.races - 0.25], [B.p9.start - 0.1, x.checks - 0.5], [B.p17.start + 0.5, x.remember + 0.6], [B.p23.start - 0.4, B.p24.start - 0.1], [x.rule - 0.6, x.sends - 0.7], [B.p26.start - 0.4, D]] },
        // phones: cold-open PIN, the main phone (CH2 PIN / x-ray, CH6 success), CH7 pending, CH8 scam prompt
        { module: 'phone', id: 'phoneCold', show: [[0, 3.6]], pinStart: x.c_type, pinTaps: x.coldTaps,
          keys: () => [{ t: 0, p: [0.42, 0.85, 0.7], r: [-0.4, 0.3, 0.2] }, { t: 1.2, p: [0.42, 0.85, 0.7], r: [-0.4, 0.3, 0.2], hold: true }, { t: x.c_type - 0.1, p: PHONE_UP, r: PHONE_R, ease: 'inOut' }, { t: 4, p: PHONE_UP, r: PHONE_R, hold: true }] },
        { module: 'phone', show: [[x.ch.ch1 - 1, x.reqLeaves + 3], [B.p17.start + 2, B.p18.start + 1]],
          pinStart: x.pinType, pinTaps: x.pinTaps, xray: [x.leaves, B.p7.end + 0.2], dotsFly: x.encrypted, lockAt: x.lockPin, successAt: x.success,
          keys: () => [
            { t: 0, p: [0.42, 0.85, 0.7], r: [-0.4, 0.3, 0.2] },
            { t: B.p4.end, p: [0.42, 0.85, 0.7], r: [-0.4, 0.3, 0.2], hold: true },
            { t: B.p5.start + 0.4, p: PHONE_UP, r: PHONE_R, ease: 'inOut' },
            { t: B.p18.start + 1, p: PHONE_UP, r: PHONE_R, hold: true },
          ] },
        { module: 'screenPhone', id: 'phone7', show: [[B.p20.start - 1.5, x.remember + 0.6], [B.p23.start - 0.4, B.p24.start - 0.1]], screens: [{ at: 0, s: 'pay' }, { at: x.cut - 0.2, s: 'pending' }],
          keys: () => [{ t: 0, p: PHONE_UP, r: PHONE_R }, { t: D, p: PHONE_UP, r: PHONE_R, hold: true }] },
        { module: 'screenPhone', id: 'phone8', show: [[x.anyone25 - 0.8, x.sends - 0.7]], screens: [{ at: 0, s: 'scam' }],
          keys: () => [{ t: 0, p: PHONE_UP, r: PHONE_R }, { t: D, p: PHONE_UP, r: PHONE_R, hold: true }] },
        { module: 'qrDecode', at: add(QR, [0, 0, 0.03]), facing: -0.12, start: x.itsText + 0.4, printBy: x.pay + 1.6, end: B.p3.end + 0.6, show: [[x.ch.ch1 - 1, B.p4.start + 2]] },
        // CH3 trip
        { module: 'radioWaves', from: PH([0, 0.1, 0]), toward: add(TOWER_TOP, [0, 0, 2]), start: x.radio - 0.2, end: x.tower - 0.4, every: 0.26, life: 1.7, show: [[x.radio - 0.5, x.tower + 1.5]] },
        { module: 'cellTower', at: TOWER, hitAt: x.tower - 0.1, show: [[B.p8.start, x.races + 0.3]] },
        { module: 'fibre', path: FIBRE, start: x.races - 0.2, end: B.p9.start - 0.15, show: [[x.races - 0.6, B.p9.start + 0.6]] },
        { module: 'appBank', at: APPBANK, gateAt: x.checks + 0.6, show: [[x.races, x.hubHeart + 1.0]] },
        // CH4 switch (+ the CH5 / CH7 wides)
        { module: 'npciSwitch', at: HUB, avoid: [{ p: add(APPBANK, [0, 3, -6]), r: 30 }, { p: add(VAULT, [0, 3, 0]), r: 14 }, { p: add(SHOPBANK, [0, 3, 0]), r: 14 }],
          scrollStart: x.looks, lockAt: x.which + 0.25, show: [[x.heart - 0.5, B.p17.start + 2.5], [x.remember - 0.5, B.p23.start - 0.3]] },
        { module: 'vault', at: VAULT, unlockAt: x.unlocks, debitAt: x.takes, show: [[x.bothEnds - 1.5, B.p16.end + 0.6]] },
        { module: 'vault', id: 'shopVault', at: SHOPBANK, sign: "SHOP'S BANK", variant: 'credit', unlockAt: 1e9, debitAt: x.add, show: [[x.bothEnds - 1.5, x.racesBack + 1.5]] },
        { module: 'vault', id: 'vault7', at: VAULT, unlockAt: x.took - 1.2, debitAt: x.took, show: [[x.remember - 0.5, B.p23.start - 0.3]] },
        { module: 'vault', id: 'shopVault7', at: SHOPBANK, sign: "SHOP'S BANK", variant: 'credit', unlockAt: 1e9, debitAt: 1e9, show: [[x.remember - 0.5, B.p23.start - 0.3]] },
        { module: 'flicker', at: STUCK, start: x.failed, end: x.stuck + 1.5, size: 5, show: [[x.failed - 0.2, x.stuck + 2]] },
        { module: 'vault', id: 'vault8', at: VAULT, unlockAt: x.unlocks8, debitAt: x.sends, show: [[B.p24.start - 1, B.p24.end + 0.4], [x.sends - 0.7, B.p25.end + 0.4]] },
        // CH6 the good news races back
        { module: 'returnStreams', show: [[B.p17.start - 0.5, B.p19.start]], streams: () => [
          { points: [SHOPDOOR, [32, -4, -380], [28, 22, -300], [16, 26, -120], [6, 9, -14], [-1.0, 2.3, -0.8], PH([0, 0, 0.012])], start: x.racesBack, end: x.success - 0.15, radius: 0.22, trail: 0.4 },
          { points: [SHOPDOOR, [26, -2, -385], [40, 30, -250], [10, 12, -20], [-3.5, 2.1, -0.9], [0.3, 1.7, -1.05]], start: x.speaker, end: x.mobile, radius: 0.18, trail: 0.45, headScale: 1.8, ease: 'linear' },
          { points: [[0.3, 1.7, -1.05], [0.32, 1.62, -0.65], ANTENNA], start: x.mobile, end: x.mobile + 0.9, radius: 0.02, trail: 1, headScale: 0.3, ease: 'linear' },
          { points: [ANTENNA, [0.28, 1.36, -0.28], add(SOUNDBOX, [0, 0.1, 0])], start: x.mobile + 0.9, end: B.p18b.start - 0.08, radius: 0.025, trail: 1, headScale: 0.25 },
        ] },
        // the journey drawn over the city (cold open: "crossed the city as light")
        { module: 'returnStreams', id: 'journeyLines', show: [[x.c_crossed - 0.5, x.freeze - 0.5]], streams: () => [
          { points: [PH([0, 0.05, 0]), [-4, 12, -40], [-30, 40, -150], add(TOWER_TOP, [0, 3, 0]), [-50, 25, -290], add(APPBANK, [0, 14, 8])], start: x.c_crossed - 0.2, end: x.c_checked + 0.6, hold: x.freeze - 0.6, radius: 0.5, headScale: 9 },
        ] },
        { module: 'scaleLand', start: B.p28.start + 0.6, end: B.p29.end + 0.8, show: [[B.p28.start - 0.5, B.p29.end + 2.5]] },
        // the gold ₹20: CH1-CH6 journey (+ cold-open counter, outro counter)
        { module: 'token', trailSpan: 0.7,
          follow: () => [{ start: x.races - 0.15, end: B.p9.start - 0.2, module: 'fibre', stream: 0 }, { start: x.speaker, end: x.mobile, module: 'returnStreams', stream: 1 }, { start: x.mobile, end: x.mobile + 0.9, module: 'returnStreams', stream: 2 }, { start: x.mobile + 0.9, end: B.p18b.start - 0.08, module: 'returnStreams', stream: 3 }],
          keys: () => [
            { t: 0, p: TOKEN0, s: 0.04, glow: 1.0 },
            { t: x.freeze, p: TOKEN0, s: 0.04, glow: 1.0, hold: true },
            { t: x.freeze + 0.9, p: [0, 1.085, -0.12], s: 0.04, glow: 1.5, ease: 'out' },
            { t: B.p2.end, p: [0, 1.085, -0.12], s: 0.04, glow: 1.5, hold: true },
            { t: x.square, p: [-0.08, 1.17, -0.56], s: 0.03, glow: 1.4, trail: 0.4 },
            { t: x.pay, p: [-0.07, 1.19, -0.55], s: 0.03, glow: 1.4, trail: 0.2 },
            { t: B.p4.end, p: [-0.06, 1.19, -0.55], s: 0.03, glow: 1.4, trail: 0.1, hold: true },
            { t: B.p5.start + 0.9, p: PH([-0.115, 0.08, -0.01]), s: 0.018, glow: 1.5, trail: 0.5 },
            { t: B.p6.end, p: PH([-0.11, 0.08, -0.01]), s: 0.018, glow: 1.5, hold: true },
            { t: B.p7.end, p: PH([0, 0.03, 0.01]), s: 0.006, glow: 1.5, ease: 'in' },
            { t: x.reqLeaves, p: PH([0, 0.09, 0.005]), s: 0.02, glow: 2.0 },
            { t: x.radio + 0.3, p: PH([-0.2, 0.5, -1.2]), s: 0.08, glow: 2.2, trail: 1, ease: 'in' },
            { t: x.tower, p: add(TOWER_TOP, [0, 1.5, 3]), s: 1.4, glow: 2.2, trail: 1, ease: 'out' },
            { t: x.light, p: add(TOWER_TOP, [0, 1.5, 3]), s: 1.4, glow: 3.2, trail: 0.3, hold: true },
            { t: x.races - 0.2, p: [-60, 1.5, -232], s: 0.9, glow: 3.0, trail: 1, ease: 'in' },
            { t: B.p9.start - 0.15, p: FIBRE[4], s: 0.3, glow: 2.2, trail: 1, ease: 'linear' },
            { t: B.p9.start + 0.2, p: FIBRE_UP, s: 0.32, glow: 2.0, trail: 1, ease: 'out' },
            { t: x.partner, p: add(APPBANK, [0, 1.8, 9]), s: 0.32, glow: 1.6, trail: 0.4 },
            { t: x.checks + 0.2, p: add(APPBANK, [0, 1.7, -10]), s: 0.3, glow: 1.6, trail: 0.6, ease: 'inOut' },
            { t: x.checks + 1.2, p: add(APPBANK, [0, 1.7, -15.5]), s: 0.3, glow: 2.0, trail: 0.6, ease: 'linear' },
            { t: x.heart + 0.5, p: add(APPBANK, [0, 1.5, -22]), s: 0.3, glow: 2.0, trail: 1, ease: 'inOut' },
            { t: x.hubHeart + 1.2, p: add(PANEL, [-3.5, 3.4, 7.0]), s: 0.5, glow: 1.4, trail: 1, ease: 'inOut' },
            { t: B.p12.end, p: add(PANEL, [-3.3, 3.2, 7.4]), s: 0.5, glow: 1.3, trail: 0.4, hold: true },
            { t: x.asks + 0.5, p: add(LOCK, [-1.1, 0.4, 1.0]), s: 0.32, glow: 1.6, trail: 1, ease: 'inOut' },
            { t: x.unlocks, p: add(LOCK, [-1.0, 0.5, 1.0]), s: 0.32, glow: 1.6, trail: 0.2, hold: true },
            { t: x.takes - 0.25, p: add(VAULT, [0.9, 3.3, -1.2]), s: 0.0, glow: 1.4, ease: 'in' },
            { t: x.takes + 0.35, p: add(VAULT, [1.45, 3.75, 2.9]), s: 0.3, glow: 1.3, trail: 1.0, ease: 'out' },
            { t: x.confirms, p: add(VAULT, [3.6, 5.2, 6.0]), s: 0.3, glow: 1.2, trail: 1.0 },
            { t: x.tells + 0.3, p: add(HUB, [0, 10, 8]), s: 0.4, glow: 1.6, trail: 1, ease: 'inOut' },
            { t: x.add - 0.55, p: add(SHOPDOOR, [-1.4, 0.6, 2.5]), s: 0.32, glow: 1.6, trail: 1, ease: 'inOut' },
            { t: x.add, p: add(SHOPDOOR, [0, 0, -2]), s: 0.0, glow: 1.6, ease: 'in' },
            { t: x.racesBack, p: SHOPDOOR, s: 0.0, glow: 1.8 },
            { t: x.speaker - 0.01, p: SHOPDOOR, s: 0.0, glow: 1.8, hold: true },
            { t: x.speaker, p: SHOPDOOR, s: 0.3, glow: 1.8, trail: 1 },
            { t: B.p18b.start, p: add(SOUNDBOX, [0, 0.1, 0]), s: 0.02, glow: 1.6, trail: 0.4 },
            { t: B.p19.start, p: add(SOUNDBOX, [-0.07, 0.04, 0.12]), s: 0.02, glow: 1.2, hold: true },
            { t: B.p19.end, p: add(SOUNDBOX, [-0.07, 0.04, 0.12]), s: 0.0, glow: 1.0, hold: true },
            { t: B.p30.start - 0.01, p: TOKEN0, s: 0.0, glow: 1.0, hold: true },
            { t: B.p30.start + 1.5, p: TOKEN0, s: 0.04, glow: 1.2 },
          ] },
        // CH7: the failed payment — debit, out toward the shop's bank, STALLS between; next day: back home
        { module: 'token', id: 'token7', trailSpan: 0.7, show: [[x.took - 0.5, x.nextDay + 2.5]], keys: () => [
          { t: 0, p: add(VAULT, [0.9, 3.3, -1.2]), s: 0.0, glow: 1.4 },
          { t: x.took, p: add(VAULT, [0.9, 3.3, -1.2]), s: 0.0, glow: 1.4, hold: true },
          { t: x.took + 0.6, p: add(VAULT, [1.45, 3.75, 2.9]), s: 0.3, glow: 1.3, trail: 1.0, ease: 'out' },
          { t: x.failed - 0.4, p: add(HUB, [0, 14, 6]), s: 0.4, glow: 1.6, trail: 1, ease: 'inOut' },
          { t: x.failed + 0.2, p: STUCK, s: 0.45, glow: 1.6, trail: 0.6, ease: 'out' },
          { t: x.nextDay + 0.2, p: STUCK, s: 0.45, glow: 1.2, trail: 0.0, hold: true },
          { t: x.nextDay + 0.9, p: add(HUB, [-6, 12, 8]), s: 0.4, glow: 1.8, trail: 1, ease: 'inOut' },
          { t: x.nextDay + 1.6, p: add(VAULT, [0.9, 3.3, -1.2]), s: 0.0, glow: 1.8, trail: 1, ease: 'in' },
        ] },
        // CH8: entering the PIN sends money OUT of your account
        { module: 'token', id: 'token8', trailSpan: 0.6, show: [[x.sends - 0.4, B.p25.end + 0.4]], keys: () => [
          { t: 0, p: add(VAULT, [0, 3.0, -2.5]), s: 0.0, glow: 1.6 },
          { t: x.sends - 0.05, p: add(VAULT, [0, 3.0, -2.5]), s: 0.0, glow: 1.6, hold: true },
          { t: x.sends + 0.25, p: add(VAULT, [0.4, 3.3, 2.0]), s: 0.35, glow: 1.8, trail: 1, ease: 'out' },
          { t: x.sends + 1.3, p: add(VAULT, [9, 6.5, 14]), s: 0.35, glow: 1.8, trail: 1, ease: 'in' },
        ] },
      ];
    },

    camera: (B) => {
      const x = T(B), D = B.p31.end + TAIL;
      return [
        // ---- COLD OPEN: scan -> PIN -> soundbox (whips), then up over the city, then the freeze
        { t: 0, pos: [1.9, 1.75, 3.4], look: [0.05, 1.12, -0.45], focus: [0.1, 1.1, -0.5], fov: 30, aperture: 0.004, shake: 0.002 },
        { t: x.c_scan + 0.85, pos: [0.32, 1.32, 0.42], look: add(QR, [0, 0.12, 0]), focus: add(QR, [0, 0.12, 0]), fov: 34, aperture: 0.006, shake: 0.0012 },
        { t: x.c_type - 0.15, pos: [0.3, 1.31, 0.38], look: add(QR, [0, 0.13, 0]), focus: add(QR, [0, 0.12, 0]), fov: 34, aperture: 0.006, shake: 0.0012 },
        { t: x.c_type + 0.25, pos: PH([0, 0.03, 0.3]), look: PH([0, 0.02, 0]), focus: PHONE_UP, fov: 34, aperture: 0.012, shake: 0.0008 },
        { t: B.p1.start + 2.8, pos: PH([0.01, 0.03, 0.27]), look: PH([0, 0.02, 0]), focus: PHONE_UP, fov: 34, aperture: 0.012, shake: 0.0008 },
        { t: x.c_speaker - 0.9, pos: [0.36, 1.17, 0.25], look: add(SOUNDBOX, [0, 0.06, 0]), focus: SOUNDBOX, fov: 32, aperture: 0.014, shake: 0.0008 },
        { t: B.p1.end, pos: [0.33, 1.13, 0.12], look: add(SOUNDBOX, [0, 0.07, 0]), focus: SOUNDBOX, fov: 30, aperture: 0.014, shake: 0.0008 },
        { t: x.c_four - 0.3, pos: [6, 14, 22], look: [-6, 2, -40], focus: [-6, 2, -40], fov: 40, aperture: 0, shake: 0.01, ease: 'inOut' },
        AERIAL(x.c_crossed, [20, 48, 60], [-28, 4, -150]),
        AERIAL(x.c_credited + 0.4, [34, 70, 34], [-36, 0, -210]),
        { t: x.freeze - 0.15, pos: [0.25, 1.25, 0.85], look: TOKEN0, focus: TOKEN0, fov: 32, aperture: 0.012, shake: 0.001, ease: 'inOut' },
        { t: x.c_why - 1.5, pos: [0.05, 1.12, 0.48], look: TOKEN0, focus: TOKEN0, fov: 30, aperture: 0.016, shake: 0.001 },
        { t: x.c_rule - 1.0, pos: [-0.35, 1.2, 0.42], look: TOKEN0, focus: TOKEN0, fov: 30, aperture: 0.016, shake: 0.001 },
        { t: B.p2.end + 0.2, pos: [-0.25, 1.3, 0.25], look: [0.1, 1.1, -0.5], focus: [0.1, 1.1, -0.5], fov: 34, aperture: 0.01, shake: 0.001 },
        // ---- CH1 the QR code
        { t: x.square + 0.6, pos: [0.0, 1.22, 0.12], look: add(QR, [0, 0.15, 0]), focus: add(QR, [0, 0.14, 0]), fov: 34, aperture: 0.006, shake: 0.001 },
        { t: x.itsText, pos: [0.08, 1.2, 0.05], look: add(QR, [0, 0.16, 0]), focus: add(QR, [0, 0.15, 0]), fov: 34, aperture: 0.006, shake: 0.001 },
        { t: x.scanShop, pos: [-0.04, 1.23, 0.07], look: add(QR, [0, 0.19, 0]), focus: add(QR, [0, 0.2, 0]), fov: 34, aperture: 0.005, shake: 0.001 },
        { t: x.pay, pos: [0.16, 1.24, 0.02], look: add(QR, [-0.01, 0.2, 0]), focus: add(QR, [0, 0.25, 0]), fov: 34, aperture: 0.005, shake: 0.001 },
        { t: B.p3.end + 0.2, pos: [0.2, 1.26, 0.06], look: add(QR, [-0.01, 0.2, 0]), focus: add(QR, [0, 0.25, 0]), fov: 34, aperture: 0.005, shake: 0.001 },
        { t: x.address, pos: [0.9, 1.45, 1.3], look: [0.0, 1.1, -0.5], focus: [0, 1.1, -0.5], fov: 34, aperture: 0.02, shake: 0.0015 },
        { t: x.hidden, pos: [-0.4, 1.5, 1.4], look: [0, 1.1, -0.5], focus: [0, 1.1, -0.5], fov: 34, aperture: 0.02, shake: 0.0015 },
        { t: x.clever, pos: [-1.2, 1.55, 1.0], look: [0, 1.1, -0.5], focus: [0, 1.1, -0.5], fov: 36, aperture: 0.014, shake: 0.0015 },
        { t: x.privat, pos: [-1.0, 1.5, 0.6], look: [0.1, 1.15, -0.4], focus: [0.1, 1.1, -0.4], fov: 36, aperture: 0.012, shake: 0.0015 },
        // ---- CH2 the PIN (phone left, callouts right)
        phoneShot(x.pinType + 0.2, [-0.05, 0.02, 0.36], 0.07),
        phoneShot(x.important + 1.6, [0.02, 0.025, 0.3], 0.07),
        phoneShot(x.module, [0.01, 0.03, 0.25], 0.06),
        phoneShot(x.payApp, [-0.03, 0.035, 0.22], 0.055),
        phoneShot(x.onlyOne, [0.0, 0.04, 0.2], 0.05),
        phoneShot(B.p7.end, [0.0, 0.035, 0.16], 0.035),
        // ---- CH3 the trip: out of the phone, telephoto on the tower, down into the fibre, the app's bank
        { t: x.reqLeaves + 0.6, pos: PH([0.05, 0.08, 0.42]), look: PH([-0.02, 0.12, -0.3]), focus: PHONE_UP, fov: 40, aperture: 0.006, shake: 0.001 },
        { t: x.radio + 0.8, pos: TELE, look: TOWER_MID, focus: TOWER_MID, fov: 13, aperture: 0, shake: 0.003, ease: 'inOut' },
        { t: x.light, pos: TELE2, look: add(TOWER_MID, [4, 5, 0]), focus: TOWER_MID, fov: 11, aperture: 0, shake: 0.003 },
        { t: x.races - 0.3, pos: [-55, 6, -224], look: [-60, -4, -240], focus: [-60, -4, -240], fov: 50, aperture: 0, shake: 0.01, ease: 'in' },
        { t: B.p9.start - 0.25, pos: [-38, -3, -306], look: FIBRE[4], focus: FIBRE[4], fov: 50, aperture: 0, shake: 0.01 },
        { t: B.p9.start + 0.3, pos: [-40, 4, -283], look: add(APPBANK, [0, 9, 7]), focus: add(APPBANK, [0, 9, 7]), fov: 44, aperture: 0, shake: 0.02, ease: 'out' },
        { t: x.partner + 0.6, pos: [-37, 5, -290], look: add(APPBANK, [-2, 8, 7]), focus: add(APPBANK, [0, 8, 7]), fov: 44, aperture: 0, shake: 0.02 },
        { t: x.checks - 0.4, pos: add(APPBANK, [0.7, 2.3, 9]), look: add(APPBANK, [0, 2.6, -14]), focus: add(APPBANK, [0, 1.8, -14]), fov: 46, aperture: 0.0015, shake: 0.01 },
        { t: x.formed + 0.8, pos: add(APPBANK, [0.6, 2.4, 3.5]), look: add(APPBANK, [-0.2, 2.9, -14]), focus: add(APPBANK, [0, 2.2, -14]), fov: 46, aperture: 0.0015, shake: 0.01 },
        { t: x.heart - 0.3, pos: add(APPBANK, [0.4, 2.2, -6]), look: add(APPBANK, [0, 2.4, -18]), focus: add(APPBANK, [0, 2, -18]), fov: 48, aperture: 0.001, shake: 0.01 },
        { t: x.heart + 0.8, pos: add(APPBANK, [0.5, 2.0, -18]), look: add(APPBANK, [0, 1.4, -30]), focus: add(APPBANK, [0, 1.4, -24]), fov: 50, aperture: 0, shake: 0.01, ease: 'in' },
        // ---- CH4 the switch: wide reveal (fact card left), traffic-junction orbit, directory, both ends
        { t: x.hubHeart + 1.0, pos: add(HUB, [30, 12, 75]), look: add(HUB, [-14, 8, 0]), focus: add(HUB, [0, 8, 0]), fov: 44, aperture: 0, shake: 0.04, ease: 'out' },
        { t: x.notBank, pos: add(HUB, [18, 4, 58]), look: add(HUB, [-12, 10, 0]), focus: add(HUB, [0, 8, 0]), fov: 44, aperture: 0, shake: 0.04 },
        { t: x.setUp, pos: add(HUB, [6, 0, 52]), look: add(HUB, [-12, 9, 0]), focus: add(HUB, [0, 8, 0]), fov: 44, aperture: 0, shake: 0.04 },
        { t: B.p10.end, pos: add(HUB, [-8, -2, 48]), look: add(HUB, [-10, 10, 0]), focus: add(HUB, [0, 8, 0]), fov: 44, aperture: 0, shake: 0.04 },
        { t: x.junction + 0.4, pos: add(HUB, [-40, 30, 90]), look: add(HUB, [0, 6, 0]), focus: add(HUB, [0, 6, 0]), fov: 50, aperture: 0, shake: 0.03 },
        { t: x.routed, pos: add(HUB, [-80, 16, 30]), look: add(HUB, [0, 8, 0]), focus: add(HUB, [0, 8, 0]), fov: 50, aperture: 0, shake: 0.03 },
        { t: x.looks - 0.1, pos: add(PANEL, [6.0, -3.2, 42]), look: add(PANEL, [0, 0.2, 0]), focus: PANEL, fov: 40, aperture: 0.0005, shake: 0.05, ease: 'inOut' },
        { t: x.bothEnds - 0.9, pos: add(PANEL, [4.2, -2.6, 30]), look: add(PANEL, [0, -0.9, 0]), focus: PANEL, fov: 40, aperture: 0.0005, shake: 0.05 },
        { t: x.bothEnds + 0.6, pos: BANKS_POS, look: BANKS_LOOK, focus: BANKS_LOOK, fov: 36, aperture: 0, shake: 0.04, ease: 'inOut' },
        { t: B.p12.end + 0.6, pos: add(BANKS_POS, [4, -2, -6]), look: BANKS_LOOK, focus: BANKS_LOOK, fov: 36, aperture: 0, shake: 0.04 },
        // ---- CH5 debit first, credit second
        { t: x.notYet + 1.0, pos: add(SHOPLOCK, [-8, 6, 30]), look: add(SHOPLOCK, [0, 0, 0]), focus: SHOPLOCK, fov: 40, aperture: 0, shake: 0.03 },
        { t: x.asks + 0.6, pos: add(LOCK, [2.6, -0.9, 10.5]), look: add(LOCK, [2.6, 0.9, -2]), focus: LOCK, fov: 40, aperture: 0.002, shake: 0.012, ease: 'inOut' },
        { t: x.unlocks + 0.3, pos: add(LOCK, [2.2, -0.8, 9.6]), look: add(LOCK, [2.3, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.002, shake: 0.012 },
        { t: x.takes, pos: add(LOCK, [1.8, -0.6, 8.8]), look: add(LOCK, [1.9, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.002, shake: 0.012 },
        { t: x.confirms + 0.4, pos: add(LOCK, [1.6, -0.5, 8.4]), look: add(LOCK, [1.7, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.002, shake: 0.012 },
        { t: x.tells + 0.5, pos: add(HUB, [-8, 8, 50]), look: add(HUB, [22, 2, 18]), focus: add(HUB, [0, 8, 0]), fov: 46, aperture: 0, shake: 0.04, ease: 'inOut' },
        { t: x.add - 0.5, pos: add(SHOPLOCK, [-2.6, -0.9, 10.5]), look: add(SHOPLOCK, [-2.6, 0.9, -2]), focus: SHOPLOCK, fov: 40, aperture: 0.002, shake: 0.012, ease: 'inOut' },
        { t: B.p15.end + 0.2, pos: add(SHOPLOCK, [-2.0, -0.7, 9.0]), look: add(SHOPLOCK, [-2.2, 0.8, -2]), focus: SHOPLOCK, fov: 40, aperture: 0.002, shake: 0.012 },
        { t: x.d1 + 0.5, pos: BANKS_POS, look: BANKS_LOOK, focus: BANKS_LOOK, fov: 36, aperture: 0, shake: 0.04, ease: 'inOut' },
        { t: B.p16.end + 0.4, pos: add(BANKS_POS, [6, -3, -4]), look: add(BANKS_LOOK, [2, 0, 0]), focus: BANKS_LOOK, fov: 36, aperture: 0, shake: 0.04 },
        // ---- CH6 the good news: race back (follow A), phone, follow B over the city, soundbox, rise
        { t: x.racesBack + 0.3, pos: add(SHOPDOOR, [8, 4, 14]), look: add(SHOPDOOR, [-6, 3, -4]), focus: SHOPDOOR, fov: 46, aperture: 0, shake: 0.03 },
        { t: x.phoneShows - 0.2, pos: PH([0.2, 0.1, 0.36]), look: PH([0, 0.03, 0]), focus: PHONE_UP, fov: 40, aperture: 0.004, shake: 0.001, ease: 'out' },
        { t: x.success + 1.2, pos: PH([0.1, 0.05, 0.34]), look: PH([0, 0.03, 0]), focus: PHONE_UP, fov: 38, aperture: 0.008, shake: 0.001 },
        { t: x.speaker + 0.2, pos: [0.44, 1.33, 0.62], look: [0.27, 1.3, -0.28], focus: [0.27, 1.2, -0.28], fov: 46, aperture: 0.006, shake: 0.0008, ease: 'inOut' },
        { t: x.mobile + 0.2, pos: [0.44, 1.33, 0.62], look: [0.27, 1.3, -0.28], focus: [0.27, 1.2, -0.28], fov: 46, aperture: 0.006, shake: 0.0008 },
        { t: x.loud, pos: [0.4, 1.28, 0.48], look: [0.25, 1.22, -0.28], focus: SOUNDBOX, fov: 44, aperture: 0.008, shake: 0.0008 },
        { t: B.p18b.start + 0.2, pos: [0.33, 1.1, 0.16], look: add(SOUNDBOX, [-0.01, 0.06, 0]), focus: SOUNDBOX, fov: 32, aperture: 0.016, shake: 0.0008 },
        { t: x.j[0], pos: [0.3, 1.36, 1.25], look: [0.05, 1.08, -0.35], focus: SOUNDBOX, fov: 34, aperture: 0.006, shake: 0.001 },
        { t: x.j[4], pos: [2.5, 9, 14], look: [-2, 1, -12], focus: [-2, 1, -12], fov: 40, aperture: 0, shake: 0.004 },
        AERIAL(B.p19.end + 0.4, [18, 58, 58], [-26, 2, -160]),
        // ---- CH7 when it fails
        phoneShot(B.p20.start + 1.0, [0, 0.02, 0.34], 0.075, { ease: 'inOut' }),
        phoneShot(x.remember + 0.2, [0.03, 0.03, 0.28], 0.07),
        { t: x.f1, pos: BANKS_POS, look: BANKS_LOOK, focus: BANKS_LOOK, fov: 36, aperture: 0, shake: 0.04, ease: 'inOut' },
        { t: x.took - 0.9, pos: add(BANKS_POS, [-6, -4, -10]), look: add(BANKS_LOOK, [-6, 0, 0]), focus: BANKS_LOOK, fov: 36, aperture: 0, shake: 0.04 },
        { t: x.took + 0.2, pos: add(LOCK, [3.4, -0.4, 12]), look: add(LOCK, [0.6, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.001, shake: 0.012, ease: 'inOut' },
        { t: x.failed - 0.3, pos: [-6, -10, -368], look: STUCK, focus: STUCK, fov: 34, aperture: 0, shake: 0.02, ease: 'inOut' },
        { t: x.stuck + 0.4, pos: [-2, -11, -372], look: STUCK, focus: STUCK, fov: 30, aperture: 0.001, shake: 0.015 },
        { t: x.reversed - 0.8, pos: [0, -10.5, -374], look: add(STUCK, [-1, 0.3, 0]), focus: STUCK, fov: 30, aperture: 0.001, shake: 0.015 },
        { t: x.nextDay - 0.2, pos: add(BANKS_POS, [0, -4, -14]), look: BANKS_LOOK, focus: BANKS_LOOK, fov: 38, aperture: 0, shake: 0.04, ease: 'inOut' },
        { t: x.nextDay + 1.6, pos: add(LOCK, [3.6, 0.2, 13]), look: add(LOCK, [3.2, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.001, shake: 0.012, ease: 'inOut' },
        { t: B.p22.end, pos: add(LOCK, [2.8, -0.3, 11]), look: add(LOCK, [2.8, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.001, shake: 0.012 },
        phoneShot(x.panic, [0, 0.02, 0.34], 0.08, { ease: 'inOut' }),
        phoneShot(x.comeBack, [0.03, 0.03, 0.3], 0.08),
        phoneShot(x.complaint, [-0.02, 0.03, 0.3], 0.08),
        phoneShot(B.p23.end + 0.3, [0, 0.04, 0.27], 0.075),
        // ---- CH8 the one rule
        { t: B.p24.start + 0.8, pos: add(LOCK, [-1.8, -0.3, 6.5]), look: add(LOCK, [-1.2, 0.4, 0]), focus: LOCK, fov: 36, aperture: 0.002, shake: 0.01, ease: 'inOut' },
        { t: B.p24.end + 0.2, pos: add(LOCK, [-1.4, -0.2, 5.6]), look: add(LOCK, [-1.1, 0.4, 0]), focus: LOCK, fov: 36, aperture: 0.002, shake: 0.01 },
        { t: x.never25, pos: [0.6, 1.5, 1.6], look: [0, 1.1, -0.4], focus: [0, 1.1, -0.4], fov: 34, aperture: 0.02, shake: 0.0015, ease: 'inOut' },
        { t: x.anyone25 - 0.6, pos: [-0.4, 1.45, 1.5], look: [0, 1.1, -0.4], focus: [0, 1.1, -0.4], fov: 34, aperture: 0.02, shake: 0.0015 },
        phoneShot(x.anyone25 + 0.3, [0, 0.02, 0.33], 0.075, { ease: 'inOut' }),
        phoneShot(x.prize, [0.02, 0.03, 0.29], 0.075),
        phoneShot(x.sends - 0.9, [0.0, 0.025, 0.26], 0.06),
        { t: x.sends - 0.1, pos: add(LOCK, [3.2, -0.5, 11]), look: add(LOCK, [1.0, 0.6, -2]), focus: LOCK, fov: 40, aperture: 0.001, shake: 0.012, ease: 'inOut' },
        { t: B.p25.end + 0.3, pos: add(LOCK, [3.8, -0.2, 12.5]), look: add(LOCK, [2.2, 1.0, -2]), focus: LOCK, fov: 40, aperture: 0.001, shake: 0.012 },
        AERIAL(B.p26.start + 1.2, [30, 40, 60], [-20, 0, -120], { shake: 0.01 }),
        AERIAL(B.p27.start, [12, 44, 42], [-24, 0, -140], { shake: 0.01 }),
        AERIAL(B.p27.end + 0.5, [6, 46, 36], [-24, 0, -150], { shake: 0.01 }),
        // ---- CH9 the scale: rise high above the land
        { t: B.p28.start + 2.4, pos: [0, 380, 120], look: [0, 0, -150], focus: [0, 0, -150], fov: 48, aperture: 0, shake: 0, ease: 'inOut' },
        { t: x.eight, pos: [0, 1750, 250], look: [0, 0, -250], focus: [0, 0, -250], fov: 50, aperture: 0, ease: 'out' },
        { t: B.p28.end, pos: [120, 1850, 230], look: [40, 0, -290], focus: [40, 0, -290], fov: 50, aperture: 0, ease: 'linear' },
        { t: B.p29.end, pos: [320, 1620, 110], look: [150, 0, -340], focus: [150, 0, -340], fov: 50, aperture: 0, ease: 'linear' },
        // ---- OUTRO: back down to the stall, slow pull-out; the last 20 s drift (end screen)
        { t: B.p30.start + 3.2, pos: [0.6, 2.6, 3.2], look: [0, 1.1, -0.4], focus: [0, 1.1, -0.4], fov: 36, aperture: 0.004, shake: 0, ease: 'inOut' },
        { t: x.calm, pos: [1.3, 1.9, 4.6], look: [0, 1.1, -0.5], focus: [0, 1.1, -0.5], fov: 34, aperture: 0.004, shake: 0.001 },
        { t: B.p31.end, pos: [3.2, 3.2, 9.5], look: [-0.5, 1.6, -3], focus: [0, 1.1, -0.5], fov: 34, aperture: 0.003, shake: 0.001, ease: 'linear' },
        { t: D, pos: [5.5, 5.0, 14], look: [-1.5, 2.5, -8], focus: [0, 1.1, -0.5], fov: 34, aperture: 0.002, shake: 0.001, ease: 'linear' },
      ];
    },

    cameraFollow: (B) => {
      const x = T(B);
      return [
        { start: x.races - 0.05, end: B.p9.start - 0.3, module: 'fibre', stream: 0, back: 1.2, up: 1.6, side: 6.5, lookAhead: 0.6, blend: 0.4 },
        { start: x.racesBack + 0.2, end: x.phoneShows - 0.9, module: 'returnStreams', stream: 0, back: 16, up: 5, side: 4, lookAhead: 14, blend: 0.3 },
        { start: x.speaker + 0.6, end: x.mobile - 0.7, module: 'returnStreams', stream: 1, back: 14, up: 6, side: -5, lookAhead: 12, blend: 0.4 },
      ];
    },

    look: (B) => {
      const x = T(B);
      const S = (t, bg, fog, exposure, bloom, maxblur = 0.02, extra = {}) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur, ...extra });
      const STALL = (t) => S(t, '#08102a', 0.075, 1.0, 0.55, 0.027);
      const AIR = (t) => S(t, '#070d22', 0.0016, 1.05, 0.5);
      const HUBL = (t) => S(t, '#050914', 0.0055, 0.9, 0.45, 0.012);
      const VAULTL = (t) => S(t, '#060b1c', 0.02, 1.0, 0.4, 0.016);
      return [
        STALL(0), STALL(B.p1.end),
        AIR(x.c_four - 0.3), AIR(x.c_credited + 0.4),
        STALL(x.freeze - 0.15), STALL(B.p8.start + 0.5),
        AIR(x.radio + 0.8), AIR(x.light),
        S(x.races, '#03060f', 0.02, 1.0, 0.55), S(B.p9.start - 0.15, '#03060f', 0.02, 1.0, 0.55),
        S(B.p9.start, '#070d22', 0.008, 1.0, 0.5), S(x.heart + 0.6, '#070d22', 0.008, 1.0, 0.5),
        HUBL(x.hubHeart + 1.0), HUBL(x.notYet + 1.0),
        VAULTL(x.asks + 0.6), VAULTL(x.confirms + 0.4),
        HUBL(x.tells + 0.5), VAULTL(x.add - 0.3), VAULTL(B.p15.end + 0.2),
        HUBL(x.d1 + 0.5), HUBL(B.p16.end + 0.4),
        S(x.racesBack + 1.6, '#070d22', 0.004, 1.05, 0.5),
        STALL(x.phoneShows - 0.2), STALL(x.j[0]),
        AIR(x.j[4]), AIR(B.p19.end + 0.4),
        STALL(B.p20.start + 1.0), STALL(x.remember + 0.2),
        HUBL(x.f1), HUBL(x.took - 0.9), VAULTL(x.took + 0.2), HUBL(x.failed - 0.3), HUBL(x.nextDay - 0.2), VAULTL(x.nextDay + 1.6), VAULTL(B.p22.end),
        STALL(x.panic), STALL(B.p23.end + 0.3),
        VAULTL(B.p24.start + 0.8), VAULTL(B.p24.end + 0.2),
        STALL(x.never25), STALL(x.sends - 0.9), VAULTL(x.sends - 0.1), VAULTL(B.p25.end + 0.3),
        AIR(B.p26.start + 1.2), AIR(B.p27.end + 0.5),
        S(B.p28.start + 2.4, '#03060f', 0.00008, 1.1, 0.6), S(B.p29.end, '#03060f', 0.00008, 1.1, 0.6),
        STALL(B.p30.start + 3.2),
      ];
    },

    // motion blur: 8 sub-frames on flights, whips and the spark fields; 1 on held shots
    quality: {
      shutter: 0.5,
      motionBlur: (B) => {
        const x = T(B);
        const mb = (start, end) => ({ start, end, samples: 8 });
        return [
          mb(x.c_scan + 0.3, x.c_type + 0.35), mb(B.p1.start + 2.8, x.c_speaker - 0.8), mb(B.p1.end - 0.1, x.c_crossed + 0.3), mb(x.c_credited + 0.3, x.freeze + 0.1),
          mb(x.reqLeaves - 0.3, B.p9.start + 0.5), mb(x.checks - 0.6, x.hubHeart + 1.2),
          mb(B.p10.end - 0.2, x.routed + 0.3), mb(x.looks - 1.6, x.looks + 0.2), mb(x.bothEnds - 1.0, x.bothEnds + 0.8),
          mb(x.notYet - 0.5, x.asks + 0.8), mb(x.takes - 0.2, x.add + 0.6), mb(B.p15.end + 0.1, x.d1 + 0.7),
          mb(x.racesBack - 0.1, x.phoneShows), mb(x.speaker - 0.2, B.p18b.start + 0.4), mb(x.j[2], B.p20.start + 1.1),
          mb(x.remember + 0.1, x.f1 + 0.1), mb(x.took - 1.0, x.failed + 0.3), mb(x.reversed - 0.9, x.nextDay + 1.7), mb(B.p22.end, x.panic + 0.1),
          mb(B.p23.end + 0.2, B.p24.start + 0.9), mb(B.p24.end + 0.1, x.never25 + 0.1), mb(x.anyone25 - 0.7, x.anyone25 + 0.4), mb(x.sends - 0.95, x.sends + 1.4), mb(B.p25.end + 0.2, B.p26.start + 1.3),
          mb(B.p27.end + 0.3, B.p30.start + 3.3),
        ];
      },
    },

    // ---- SOUND (rig-v2/scripts/sfx-gen.mjs, mix.mjs) ----
    // cue prompts generated for this episode; the 15 phone-02 cues are reused as files
    sfxGen: {
      reuseFrom: 'phone-02-upi',
      cues: [
        { name: 'timeout-glitch', prompt: 'short digital glitch stutter, signal dropping out, crackle then silence, subtle', seconds: 1.0 },
        { name: 'calendar-flip', prompt: 'single paper calendar page flipping over, crisp, close', seconds: 0.8 },
        { name: 'reversal-whoosh', prompt: 'smooth reverse whoosh swooping back home, soft and reassuring, ends with a gentle settle', seconds: 1.6 },
        { name: 'warning-buzz', prompt: 'short low electronic warning buzz, two pulses, not harsh', seconds: 0.9 },
        { name: 'stamp', prompt: 'heavy rubber stamp slammed onto paper on a desk, single thud', seconds: 0.7 },
      ],
      // one composition, a style per chapter group (CH7/CH8 tenser, CH9 bigger), never busier than a bed
      music: (B, dur) => {
        const ch = (b) => B[b].start;
        const cuts = [0, ch('p3') - 0.6, ch('p10') - 0.6, ch('p20') - 0.6, ch('p28') - 0.6, ch('p30') - 0.6, dur];
        const styles = [
          ['soft night ambience', 'warm low synth pad', 'gentle anticipation', 'very sparse'],
          ['steady soft pulse 90 bpm', 'warm pad', 'light curious arpeggio far in the background', 'calm'],
          ['steady pulse 90 bpm', 'slightly fuller pad', 'subtle digital shimmer', 'confident, flowing'],
          ['minor-key pad', 'slow tense low pulse', 'slight unease', 'restrained, quiet'],
          ['broad swelling pad', 'wider stereo', 'uplifting sense of scale', 'still unobtrusive'],
          ['warm resolving pad', 'pulse fades away', 'gentle, settled ending'],
        ];
        const names = ['cold open', 'qr pin trip', 'switch debit credit good news', 'fails one rule', 'scale', 'outro'];
        return { plan: {
          positive_global_styles: ['ambient electronic underscore', 'background music for narration', 'instrumental'],
          negative_global_styles: ['vocals', 'drums', 'melody lead', 'loud', 'sudden changes'],
          sections: styles.map((st, i) => ({ section_name: names[i], positive_local_styles: st, negative_local_styles: ['vocals', 'drums'], duration_ms: Math.round((cuts[i + 1] - cuts[i]) * 1000), lines: [] })),
        } };
      },
    },
    mix: { bedUnderDb: 15, bedUnderMin: 18 },      // bed static level 15 dB under the VO; with the sidechain duck it measures ~20 dB under (Checkpoint B review); QA floor 18 dB
    sfx: (B) => {
      const x = T(B);
      const c = (name, at, gain, extra = {}) => ({ name, at, gain, ...extra });
      const hum = (a, b) => { const out = []; for (let t = a; t < b; t += 7) out.push(c('hub-hum', t, -19, { dur: 8, fade: 1.5 })); return out; };
      const shimmer = (a, b) => { const out = []; for (let t = a; t < b; t += 7) out.push(c('scale-shimmer', t, -20, { dur: 8, fade: 2 })); return out; };
      return [
        // cold open
        c('qr-beep', x.c_scan + 0.45, -13), ...x.coldTaps.map((t) => c('pin-tap', t, -15)), c('soundbox-chime', x.c_twenty - 0.7, -14),
        c('radio-whoosh', x.c_four - 0.7, -14), c('fibre-zip', x.c_crossed - 0.1, -13), c('freeze-hit', x.freeze - 0.1, -10),
        // CH1-CH3
        c('qr-beep', x.itsText + 0.4, -14), ...x.pinTaps.map((t) => c('pin-tap', t, -14)), c('lock-click', x.lockPin, -11),
        c('radio-whoosh', x.radio - 0.1, -12), c('fibre-zip', x.races - 0.2, -11), c('gate-scan', x.checks + 0.55, -13),
        // CH4-CH5
        ...hum(x.hubHeart - 0.6, x.bothEnds + 1), c('directory-ticks', x.looks, -15),
        c('vault-clunk', x.unlocks, -12), c('debit-tone', x.takes, -11), c('credit-tone', x.add, -11),
        // CH6
        c('return-whoosh', x.racesBack, -12), c('soundbox-chime', B.p18b.start - 0.75, -12),
        // CH7
        c('debit-tone', x.took, -11), c('warning-buzz', x.failed, -15), c('timeout-glitch', x.timed - 0.05, -12),
        c('calendar-flip', x.nextDay, -12), c('reversal-whoosh', x.nextDay + 0.4, -13), c('credit-tone', x.nextDay + 1.6, -12),
        // CH8
        c('vault-clunk', x.unlocks8, -13), c('warning-buzz', x.scam, -13), c('debit-tone', x.sends, -11), c('stamp', x.shut, -10),
        // CH9
        ...shimmer(B.p28.start + 0.5, B.p29.end),
      ];
    },

    captions: { cues: () => [] },     // long-form: no burned-in captions (SRT sidecar: rig-v2/scripts/srt-v2.mjs)

    overlays: (B) => {
      const x = T(B), ch = x.ch;
      const card = (id, num, title, size, right) => ({ type: 'chapterCard', start: ch[id] - 0.55, end: ch[id] + 1.9, num, title, size, ...(right ? { x: 1020 } : {}) });
      const SRC = (start, end, text, source) => ({ type: 'honestyLabel', start, end, text, source, left: 120, bottom: 150 });
      return [
        { type: 'seriesBadge', episode: 2, start: 0, end: B.p2.end + 0.3, left: 96, top: 60, size: 36 },
        // cold open
        { type: 'popText', start: x.c_twenty - 0.05, end: B.p1.end + 0.25, top: 300, text: '₹20|RECEIVED', size: 190 },
        { type: 'callout', start: x.c_four - 0.1, end: x.c_crossed + 1.2, x: 120, y: 230, kicker: 'Your ₹20 passes through', text: '{4} organisations', size: 84,
          items: [{ at: x.c_four + 0.3, text: "Your app's bank", icon: '1' }, { at: x.c_four + 0.6, text: 'NPCI', icon: '2' }, { at: x.c_four + 0.9, text: 'Your bank', icon: '3' }, { at: x.c_four + 1.2, text: "The shop's bank", icon: '4' }] },
        { type: 'callout', start: x.c_checked - 0.1, end: x.freeze - 0.3, x: 120, y: 300, kicker: 'In 2 seconds', items: [
          { at: x.c_checked, text: '{Checked}', icon: 'check', size: 64 }, { at: x.c_debited, text: '[Debited]', icon: 'dot', iconColor: '#FF4D4D', size: 64 }, { at: x.c_credited, text: '{Credited}', icon: 'dot', size: 64 }] },
        { type: 'flash', at: x.freeze, dur: 0.5, peak: 0.8 },
        { type: 'heroText', start: x.freeze + 0.15, end: B.p2.start + 13.4, y: 250, text: 'WHERE YOUR {₹20}|GOES', size: 170, sub: 'Two seconds, frozen' },
        { type: 'callout', start: x.c_why - 0.2, end: B.p2.end + 0.3, right: 150, y: 260, align: 'left', kicker: 'By the end', items: [
          { at: x.c_why, text: 'Why some payments {fail}', icon: '1' }, { at: x.c_what, text: 'Where your money {goes} then', icon: '2' }, { at: x.c_rule, text: 'The {one rule} vs scammers', icon: '3' }] },
        // story clock: CH1-CH6 only, top-right, clear of the right 5 %
        { type: 'runClock', start: ch.ch1 - 0.4, end: B.p19.end + 0.2, stopAt: B.p18b.start, right: 120, top: 56, label: 'Timings illustrative', keys: [
          { t: ch.ch1, v: 0.0 }, { t: B.p4.end, v: 0.0 }, { t: x.pinType, v: 0.05 }, { t: x.reqLeaves, v: 0.25 }, { t: B.p9.start, v: 0.4 },
          { t: ch.ch4, v: 0.7 }, { t: x.firstGoes, v: 0.95 }, { t: B.p15.start, v: 1.35 }, { t: ch.ch6, v: 1.55 }, { t: B.p18b.start, v: 2.0 } ] },
        // CH1
        card('ch1', '01', 'The QR code'),
        { type: 'tag', start: x.picture, end: x.itsText - 0.1, x: 1180, y: 300, text: 'NOT A PICTURE', color: 'white', size: 74, stamp: true },
        { type: 'tag', start: x.itsText, end: x.scanShop - 0.3, x: 1180, y: 300, text: "IT'S {TEXT}", color: 'gold', size: 84, stamp: true },
        { type: 'callout', start: x.pay - 0.1, end: B.p3.end + 0.5, x: 1330, y: 440, kicker: 'The QR code says', mono: true, upper: false, size: 46, text: 'pay to|{murugan.tea@bank}|name|{Murugan Tea Stall}' },
        { type: 'addressCard', start: x.idThat - 0.05, end: x.points + 1.2, x: 150, y: 330, lineAt: x.address - 0.4, cardAt: x.account, labelAt: x.number },
        { type: 'callout', start: x.clever - 0.4, end: B.p4.end + 0.4, x: 120, y: 300, kicker: "UPI's first clever idea", items: [
          { at: x.anyone - 0.2, text: 'Pay {anyone}', icon: 'check', size: 78 }, { at: x.privat - 0.4, text: 'Know {nothing private}', icon: 'check', size: 78 }] },
        // CH2
        card('ch2', '02', 'The PIN', null, true),
        { type: 'callout', start: x.important - 0.2, end: B.p5.end + 0.3, right: 160, y: 330, text: 'The most|{important} moment', font: 'title', size: 120 },
        { type: 'callout', start: x.plain - 0.1, end: x.encrypted - 0.15, right: 160, y: 330, kicker: 'Your PIN', text: 'Never travels as|[plain numbers]', size: 76 },
        { type: 'callout', start: x.encrypted, end: x.payApp - 0.3, right: 160, y: 330, kicker: 'Encrypted on your phone by', text: '{Secure PIN module}|built by {NPCI}', size: 76 },
        { type: 'callout', start: x.payApp - 0.2, end: B.p7.end + 0.3, right: 160, y: 300, kicker: 'Who can read your PIN?', itemSize: 60, items: [
          { at: x.payApp, text: 'The payment app', icon: 'cross' }, { at: x.networks, text: 'Networks in between', icon: 'cross' }, { at: x.onlyOne, text: '{Only your own bank}', icon: 'check' }] },
        { type: 'tag', start: x.keep, end: B.p7.end + 0.3, right: 160, y: 700, text: 'Remember this', color: 'gold', size: 64, font: 'caption' },
        // CH3
        card('ch3', '03', 'The trip', null, true),
        { type: 'callout', start: x.radio, end: x.light - 0.4, x: 120, y: 240, kicker: 'Radio waves to a mobile tower', text: '{A few hundred} metres away', size: 70 },
        { type: 'callout', start: x.light, end: x.glass - 0.3, x: 120, y: 240, kicker: 'At the tower', text: 'Becomes {pulses of light}', size: 70 },
        { type: 'callout', start: x.glass - 0.1, end: B.p8.end + 0.4, x: 120, y: 200, kicker: 'Fibre-optic cable', text: 'Glass strands|{thinner than a hair}', size: 70 },
        { type: 'callout', start: x.firstStop, end: x.checks - 0.5, x: 120, y: 220, kicker: 'Stop 1', text: "Your payment {app's bank}", size: 72, items: [{ at: x.partner - 0.4, text: 'Every UPI app works through a {partner bank}', size: 46 }] },
        { type: 'callout', start: x.checks - 0.2, end: x.heart - 0.2, x: 120, y: 260, kicker: 'Checks', itemSize: 60, items: [
          { at: x.formed, text: 'Request {properly formed}', icon: 'check' }, { at: x.registered, text: 'Your {registered phone}', icon: ['phone', 'sim', 'check'] }] },
        // CH4
        card('ch4', '04', "NPCI's switch"),
        { type: 'callout', start: x.npciName - 0.6, end: B.p10.end + 0.3, x: 120, y: 200, kicker: 'National Payments Corporation of India', text: '{NPCI}', font: 'title', size: 150, itemSize: 56, items: [
          { at: x.notBank, text: '[NOT] a bank', icon: 'cross' }, { at: x.noMoney, text: 'Holds [no] money', icon: 'cross' }, { at: x.setUp, text: 'Not-for-profit · set up by {RBI + banks}', icon: 'dot' }, { at: x.rails, text: 'Runs the {rails} money moves on', icon: 'dot' }] },
        { type: 'callout', start: x.junction - 0.2, end: B.p11.end + 0.3, x: 120, y: 230, kicker: 'A giant traffic junction', text: 'Every {app}|Every {bank}', font: 'title', size: 130 },
        { type: 'callout', start: x.looks, end: x.bothEnds - 1.2, x: 120, y: 260, kicker: 'Directory lookup', mono: true, upper: false, size: 52, text: '{murugan.tea@bank}|→ shop\'s bank' },
        { type: 'tag', start: x.yourBank12, end: B.p12.end + 0.5, x: 300, y: 250, text: 'YOUR BANK', color: 'white', size: 70 },
        { type: 'tag', start: x.his, end: B.p12.end + 0.5, x: 1340, y: 250, text: 'HIS BANK', color: 'gold', size: 70 },
        // CH5
        card('ch5', '05', 'Debit first, credit second', 104),
        { type: 'callout', start: x.order - 0.1, end: x.notYet - 0.1, x: 120, y: 260, text: 'The {order} matters', font: 'title', size: 130 },
        { type: 'tag', start: x.notYet, end: x.firstGoes - 0.2, x: 1060, y: 330, text: "SHOP'S ACCOUNT: [NOT YET]", color: 'white', size: 64 },
        { type: 'callout', start: x.asks, end: B.p13.end + 0.4, right: 160, y: 300, kicker: 'Your bank is asked', itemSize: 62, items: [
          { at: x.q1, text: 'Is this {really you}?', icon: '1' }, { at: x.q2, text: 'Do you have {₹20}?', icon: '2' }] },
        { type: 'numberReadout', start: x.balance - 0.2, end: B.p14.end + 0.4, top: 300, left: 1100, width: 700, label: 'YOUR BALANCE', labelSize: 38, size: 140, keys: [
          { at: 0, value: 1240, prefix: '₹' }, { at: x.takes, value: 1220, from: 1240, prefix: '₹', dur: 0.3, state: 'debit', flash: 0.9, delta: '−₹20' }] },
        { type: 'edgeFlash', at: x.takes, dur: 0.8 },
        { type: 'tag', start: x.confirms, end: x.tells + 0.4, right: 160, y: 300, text: 'DEBIT {CONFIRMED}', color: 'white', size: 70 },
        { type: 'numberReadout', start: x.add - 0.8, end: B.p15.end + 0.4, top: 300, left: 120, width: 700, label: "SHOP'S BALANCE", labelSize: 38, size: 140, keys: [
          { at: 0, value: 3560, prefix: '₹' }, { at: x.add, value: 3580, from: 3560, prefix: '₹', dur: 0.3, state: 'credit', delta: '+₹20' }] },
        { type: 'edgeFlash', at: x.add, dur: 0.8, color: '#FFB627' },
        { type: 'honestyLabel', start: x.balance - 0.2, end: B.p15.end + 0.4, text: 'Balances illustrative', left: 120, bottom: 150 },
        { type: 'stepDiagram', start: x.d1 - 0.1, end: B.p16.end + 0.4, y: 150, arrowAt: x.d2 + 0.35, arrowLabel: 'ALWAYS IN THIS ORDER', steps: [
          { x: 452, num: '1', title: 'DEBIT', sub: 'Your bank', color: 'red', at: x.d1 }, { x: 1468, num: '2', title: 'CREDIT', sub: "Shop's bank", color: 'gold', at: x.d2 }] },
        { type: 'callout', start: x.never - 0.2, end: B.p16.end + 0.4, x: 96, width: 1728, y: 700, align: 'center', text: 'Never {added} before it\'s {taken}', size: 64 },
        // CH6
        card('ch6', '06', 'The good news'),
        { type: 'tag', start: x.sim - 0.1, end: x.mobile - 0.3, x: 1080, y: 280, text: 'ITS OWN {SIM CARD}', color: 'white', size: 70, font: 'caption' },
        { type: 'tag', start: x.mobile - 0.2, end: x.loud + 0.3, x: 960, y: 280, text: 'OVER THE {MOBILE NETWORK}', color: 'white', size: 64, font: 'caption' },
        { type: 'popText', start: B.p18b.start + 0.02, end: B.p19.start - 0.05, top: 260, text: '₹20|RECEIVED', size: 190 },
        { type: 'journeyStrip', start: x.j[0] - 0.4, end: B.p19.end + 0.4, y: 770, x0: 150, x1: 1730, stops: [
          { label: 'Phone', at: x.j[0] }, { label: 'Tower', at: x.j[1] }, { label: 'Fibre', at: x.j[2] }, { label: "App's bank", at: x.j[3] }, { label: 'NPCI', at: x.j[4] },
          { label: 'Your bank', at: x.j[5] }, { label: "Shop's bank", at: x.j[6] }, { label: 'And back', at: x.j[7] }] },
        { type: 'heroText', start: x.aboutTwo - 0.1, end: B.p19.end + 0.4, y: 260, text: '~{2 SECONDS}', size: 180 },
        // CH7
        card('ch7', '07', 'When it fails'),
        { type: 'callout', start: x.cut - 0.2, end: B.p20.end + 0.4, right: 160, y: 300, itemSize: 64, items: [
          { at: x.cut, text: 'Your account [−₹20]', icon: 'dot', iconColor: '#FF4D4D' }, { at: x.shopNever, text: 'Shop: [nothing]', icon: 'cross' }] },
        { type: 'stepDiagram', start: x.f1 - 0.1, end: x.took - 1.0, y: 150, arrowAt: x.f2 + 0.3, arrowLabel: 'A FAILURE IN BETWEEN', steps: [
          { x: 452, num: '1', title: 'DEBIT', sub: 'Your bank', color: 'red', at: x.f1 }, { x: 1468, num: '2', title: 'CREDIT', sub: "Shop's bank", color: 'gold', at: x.f2 }] },
        { type: 'numberReadout', start: x.took - 0.3, end: B.p22.end + 0.3, top: 110, left: 120, width: 560, align: 'left', label: 'YOUR BALANCE', labelSize: 38, size: 110, keys: [
          { at: 0, value: 1240, prefix: '₹' }, { at: x.took, value: 1220, from: 1240, prefix: '₹', dur: 0.3, state: 'debit', flash: 0.9, delta: '−₹20' },
          { at: x.nextDay + 1.6, value: 1240, from: 1220, prefix: '₹', dur: 0.4, state: 'credit', delta: '+₹20 REVERSED' }] },
        { type: 'edgeFlash', at: x.took, dur: 0.8 },
        { type: 'tag', start: x.timed - 0.05, end: x.stuck - 0.15, x: 1140, y: 300, text: 'TIMED OUT', color: 'red', size: 96, flicker: [x.timed - 0.05, x.timed + 0.9] },
        { type: 'tag', start: x.stuck, end: x.reversed - 0.9, x: 1080, y: 300, text: 'STUCK IN THE MIDDLE', color: 'red', size: 84, stamp: true, sub: 'Not lost' },
        { type: 'calendarFlip', start: x.reversed - 0.7, end: B.p22.end + 0.3, x: 1360, y: 150, flipAt: x.nextDay, from: 'TODAY', to: 'NEXT DAY' },
        { type: 'callout', start: x.reversed - 0.3, end: B.p22.end + 0.3, x: 120, y: 470, kicker: 'Auto-reversal', text: 'By the {next day} (T+1)', size: 70,
          items: [{ at: x.hundred - 0.2, text: 'Late? {₹100 / day} compensation', icon: 'dot', size: 54 }] },
        SRC(x.reversed - 0.3, B.p22.end + 0.3, 'Source: RBI TAT framework', 'failed UPI payments (customer debited, not credited)'),
        { type: 'callout', start: x.panic - 0.4, end: B.p23.end + 0.4, right: 140, y: 170, kicker: 'If it happens', itemSize: 50, itemGap: 18, items: [
          { at: x.panic - 0.2, text: "{Don't panic}", icon: 'check' }, { at: x.payAgain - 0.2, text: 'Shop not paid? You may pay again', icon: 'dot' },
          { at: x.comeBack, text: 'The first {₹20} comes back', icon: 'check' }, { at: x.status, text: 'Check the {status} in your app', icon: 'check' },
          { at: x.complaint, text: 'Not back by next day?|{Raise a complaint} in the app', icon: 'check' }] },
        // CH8
        card('ch8', '08', 'The one rule', null, true),
        { type: 'callout', start: B.p24.start + 0.6, end: B.p24.end + 0.3, right: 160, y: 300, kicker: 'Your PIN', text: 'Only unlocks your bank|to take money {out}', size: 72 },
        { type: 'heroText', start: x.never25 - 0.05, end: x.anyone25 - 0.4, y: 280, text: 'NO PIN|TO {RECEIVE}', size: 200, sub: 'Never' },
        { type: 'callout', start: x.anyone25 - 0.2, end: x.scam - 0.1, right: 160, y: 270, kicker: 'Asked for your PIN to get…', itemSize: 64, items: [
          { at: x.anyone25 + 1.6, text: 'Money', icon: 'dot' }, { at: x.refund, text: 'A refund', icon: 'dot' }, { at: x.prize, text: 'A prize', icon: 'dot' }, { at: x.cashback, text: 'Cashback', icon: 'dot' }] },
        { type: 'crossMark', start: x.scam, end: x.sends - 0.75, cx: 640, cy: 520, size: 460 },
        { type: 'tag', start: x.scam + 0.1, end: x.sends - 0.75, x: 1180, y: 420, text: "IT'S A SCAM", color: 'red', size: 120, stamp: true },
        { type: 'tag', start: x.sends, end: B.p25.end + 0.4, right: 160, y: 300, text: 'Money goes [OUT]', color: 'white', size: 84, sub: 'Entering your PIN = paying' },
        { type: 'edgeFlash', at: x.sends, dur: 0.8 },
        { type: 'requestCard', start: x.trick - 0.2, end: B.p26.end + 0.4, x: 1100, y: 170, title: 'PAYMENT REQUEST', from: '"Cashback desk" requests', amount: '₹5,000', stampAt: x.shut, stamp: 'DISCONTINUED', stampSub: 'Oct 2025 (P2P)' },
        { type: 'callout', start: x.collect - 0.3, end: B.p26.end + 0.4, x: 120, y: 300, kicker: 'Shut down by NPCI', text: 'Person-to-person|{collect requests}', size: 76 },
        { type: 'heroText', start: x.pinMeans - 0.05, end: B.p27.end + 0.6, y: 300, text: 'PIN = {PAYING}', size: 230, sub: 'Always' },
        // CH9
        card('ch9', '09', 'The scale'),
        { type: 'heroStat', start: x.eight - 0.1, end: x.nine - 0.2, top: 300, value: 800, from: 0, dur: 1.1, suffix: '+', unit: 'MILLION / DAY', label: 'UPI PAYMENTS', size: 210, unitSize: 100 },
        { type: 'heroStat', start: x.nine - 0.1, end: B.p28.end + 0.35, top: 300, value: 9000, from: 0, dur: 1.0, suffix: '+', unit: '/ SECOND', label: 'UPI PAYMENTS', size: 210, unitSize: 100 },
        SRC(x.eight, B.p28.end + 0.3, 'Source: NPCI, Sept 2026 avg', '80.2 crore payments / day'),
        { type: 'barCompare', start: B.p29.start - 0.1, end: B.p29.end + 0.4, top: 300, left: 560, width: 860, bars: [
          { label: '2016–17 · THE WHOLE YEAR', value: '1.78 crore payments', grow: [x.first29, x.payments29 + 0.3] },
          { label: 'TODAY', grow: [x.today + 0.25, x.today + 0.7], gold: true, hero: { from: 0, to: 30, prefix: '~', unit: ' MINUTES', size: 150, countDur: 0.9 } }] },
        SRC(B.p29.start, B.p29.end + 0.4, 'Source: NPCI data'),
        // OUTRO: nothing after x.calm (final 20 s = end screen)
      ];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
