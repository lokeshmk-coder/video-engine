/*
 * VIDEO CONFIG — Inside Your Phone #2: "Where your ₹20 chai payment goes" (UPI).
 * RIG V2 (rig-v2/index-v2.html, three@0.160.0). Series style v2: rig-v2/ui/series-v2.js.
 *
 * One continuous journey through one world (metres). The gold ₹20 token is in
 * every journey shot S1-S10; the camera flies between scenes (motion-blurred);
 * the only hard moment is the L2 freeze (flash + ambient time stops until the
 * clock stops at 2.00 s).
 *
 * TIMING: every event is anchored to a VO WORD via W(B, beat, word, fallback):
 * with the frozen VO (config/phone-02-upi.timing.json, word timestamps) it is
 * the word's real start; until then the fallback fraction of the estimated beat.
 * Captions use the same alignment (CAPS below), so freezing re-times everything.
 *
 * VO: script from the 2026-10-26 brief, wording never edited. TTS text uses
 * pronunciation respellings only ("N P C I", "U P I"; rupees as words).
 * Voice: Varsha (picked at Checkpoint A, 2026-10-28). L11 = the Tripti soundbox take.
 */
(function (global) {
  const say = (s) => s.replace(/\bNPCI\b/g, 'N P C I').replace(/\bUPI\b/g, 'U P I');
  const LINES = [
    ['hook', 'The twenty rupees you just paid for chai passed through four different organisations before the shopkeeper\'s speaker said "received".'],
    ['freeze', "Let's freeze those two seconds and follow your money."],
    ['qr', "At zero seconds, you scan the QR code. That square isn't a picture. It's text: the shopkeeper's UPI ID and his name."],
    ['pin', "You type your PIN. Before it leaves your phone, it's locked by a secure module built by NPCI, the organisation that runs UPI. Even your payment app can't read it. Only your bank can unlock it."],
    ['radio', 'Your request leaves as radio waves to a tower a few hundred metres away, turns into light, and races through fibre-optic cable.'],
    ['appbank', "First stop: your app's bank. It checks the request and sends it to the heart of UPI: NPCI's central switch."],
    ['lookup', "The switch looks up the shopkeeper's UPI ID in a giant directory and finds which bank he uses."],
    ['yourbank', 'But first, it asks your bank: is this really you, and do you have twenty rupees? Your bank unlocks your PIN, checks your balance, and takes out twenty rupees.'],
    ['shopbank', "Then the switch tells the shopkeeper's bank: add twenty rupees."],
    ['back', 'Now the good news races back. To your phone: payment successful. And to the little speaker on the counter, through its own SIM card.'],
    ['soundbox', 'Twenty rupees received.', { voice: 'soundbox' }],
    ['total', 'All of that, in about two seconds.'],
    ['scale', "And it's not just you. Last month, India made more than eight hundred million UPI payments every single day. That's over nine thousand every second."],
    ['history', 'In its first year, UPI handled under two crore payments. Today, it does that in about half an hour.'],
    ['signature', "There's a whole world inside your phone. Send this to someone who pays for chai with UPI."],
  ];

  const VO = {
    provider: 'elevenlabs',
    voice: 'Varsha - Warm and Clear', voiceId: 'kL06KYMvPY56NluIQ72m',   // picked at Checkpoint A (2026-10-28)
    // L11 is the existing Tripti take, already small-speaker processed (rig-v2/scripts/audition.mjs)
    soundbox: { name: 'Tripti - Calm and Experienced', voiceId: 'MwUMLXurEzSN7bIfIdXF', file: 'out/phone-02/audition/soundbox_L11.wav' },
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-28 (rig-v2/scripts/freeze-vo.mjs) — 108.67 s; STT matches the script word for word.
    frozen: true,
    frozenSha256: 'b1125a7a3654642d9208b740994c0ad264a1432a85158d7370eeee3ddaa36eb1',
    lines: [{ beat: 'pre', text: '', holdSeconds: 0.15 }].concat(LINES.map(([beat, text, x]) => ({ beat, text: say(text), gapAfter: beat === 'signature' ? 0 : 0.35, ...(beat === 'signature' ? { tail: 0.8 } : {}), ...(x || {}) }))),
  };

  // ---- estimated timing (used only until timing.json exists) ----
  const CPS = 14.5;
  const est = (() => {
    const beats = {}; let t = 0.15;
    for (const [beat, text] of LINES) {
      const d = beat === 'soundbox' ? 1.5 : text.length / CPS;
      beats[beat] = { start: +t.toFixed(3), end: +(t + d).toFixed(3) };
      t += d + 0.35;
    }
    return { fps: 30, duration: +(t - 0.35 + 0.8).toFixed(3), beats, placeholder: true, estimated: true };
  })();

  const seg = (B, k, f) => B[k].start + (B[k].end - B[k].start) * f;
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  /** start of the n-th occurrence of `word` in `beat` (frozen VO), else the fallback fraction */
  const W = (B, beat, word, frac, n = 0) => {
    const L = (B._lines || []).find((l) => l.beat === beat);
    if (L) { const ws = L.words.filter((w) => norm(w.w) === norm(word)); if (ws[n]) return ws[n].start; }
    return seg(B, beat, frac);
  };
  const WE = (B, beat, word, frac, n = 0) => {     // END of that word
    const L = (B._lines || []).find((l) => l.beat === beat);
    if (L) { const ws = L.words.filter((w) => norm(w.w) === norm(word)); if (ws[n]) return ws[n].end; }
    return seg(B, beat, frac);
  };
  const ENTER = 0.32;

  // ---- world layout (m) ----
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const TOKEN0 = [0.0, 1.045, -0.12];
  const QR = [0.17, 1.0, -0.66];                 // standee base (chai-stall anchors.qr)
  const SOUNDBOX = [0.185, 1.0, -0.27];
  const ANTENNA = [0.34, 1.53, -0.3];            // the soundbox's own small tower, a short mast right beside it
  const PHONE_UP = [0.22, 1.25, 0.3];            // phone held up, screen to camera
  const TOWER = [-60, 0, -235], TOWER_TOP = [-60, 33.8, -235];
  const APPBANK = [-40, 0, -330];                // hall origin; facade at z +7, gate at z -14
  const HUB = [0, -20, -420], PANEL = add(HUB, [0, 8, 24]);
  const VAULT = [-160, -20, -470], LOCK = add(VAULT, [0, 3, 4.2]);
  const SHOPBANK = [160, -20, -470], SHOPDOOR = add(SHOPBANK, [0, 3, 1.5]), SHOPLOCK = add(SHOPBANK, [0, 3, 4.2]);
  // S4: the cut-away cable runs under the street from the tower base toward the app's bank
  const FIBRE = [[-60, -5, -238], [-57, -5, -258], [-50, -5, -284], [-43, -5, -304], [-40, -5, -318]];
  const FIBRE_UP = [-40, 1.2, -318];
  const TELE = [1.4, 3.0, 3.6], TELE2 = [1.2, 3.0, 2.4], TOWER_MID = [-60, 19, -235];   // over-the-shoulder telephoto on the tower

  // ---- event times (word anchored; fallback fractions for estimated timing) ----
  const T = (B) => {
    const pinType = W(B, 'pin', 'type', 0.03);
    const x = {
      freezeAt: W(B, 'freeze', 'freeze', 0.12),
      qrStart: W(B, 'qr', 'scan', 0.18), qrText: WE(B, 'qr', 'text', 0.62),
      pinType, pinTaps: [0, 1, 2, 3].map((i) => pinType + 0.35 + i * 0.22),
      xrayOn: W(B, 'pin', 'leaves', 0.16), dotsFly: W(B, 'pin', 'locked', 0.3), module: W(B, 'pin', 'module', 0.4),
      radioOut: W(B, 'radio', 'radio', 0.2), tower: WE(B, 'radio', 'away', 0.48), light: W(B, 'radio', 'light', 0.62), fibre: W(B, 'radio', 'races', 0.75),
      appbank: W(B, 'appbank', "app's", 0.18), checks: W(B, 'appbank', 'checks', 0.35), heart: W(B, 'appbank', 'heart', 0.6),
      looks: W(B, 'lookup', 'looks', 0.12), which: W(B, 'lookup', 'which', 0.74),
      asks: W(B, 'yourbank', 'asks', 0.08), unlocks: W(B, 'yourbank', 'unlocks', 0.62), takes: W(B, 'yourbank', 'takes', 0.88),
      tells: W(B, 'shopbank', 'tells', 0.25), add: W(B, 'shopbank', 'add', 0.78),
      races: W(B, 'back', 'races', 0.15), phone: W(B, 'back', 'phone', 0.3), success: W(B, 'back', 'payment', 0.38) + 0.1,
      speaker: W(B, 'back', 'speaker', 0.62), sim: W(B, 'back', 'sim', 0.88),
      eight: W(B, 'scale', 'eight', 0.45), nine: W(B, 'scale', 'nine', 0.82),
      first: W(B, 'history', 'first', 0.08), payments: WE(B, 'history', 'payments', 0.5), today: W(B, 'history', 'today', 0.58),
    };
    x.lockPin = x.dotsFly + 0.75;
    return x;
  };

  global.SR_CONFIG = {
    meta: { id: 'phone-02-upi', title: 'Where your ₹20 chai payment goes', rig: 'v2' },
    series: 'phone2', episode: 2,
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    estimatedTiming: est,
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',

    // L2: ambient motion stops at "freeze" and restarts with L12 (clock stopped at 2.00)
    freeze: (B) => ({ at: T(B).freezeAt, resume: B.total.start }),

    world: (B) => {
      const x = T(B), end = 1e9;
      return [
        { module: 'chaiStall', at: [0, 0, 0], soundAt: B.soundbox.start, show: [[0, x.radioOut + 3.5], [B.back.start + 2, end]] },
        { module: 'city', keepClear: [{ x: TOWER[0], z: TOWER[2], r: 16 }, { x: APPBANK[0], z: APPBANK[2], r: 30 },
          // line of sight stall -> tower (the S4 telephoto) kept free of buildings
          ...Array.from({ length: 17 }, (_, i) => ({ x: TOWER[0] * i / 16, z: TOWER[2] * i / 16, r: 15 }))], show: [[0, x.fibre - 0.25], [B.appbank.start - 0.1, x.appbank + 1.5], [B.back.start, end]] },
        { module: 'phone', show: [[0, x.radioOut + 3], [B.back.start + 2, B.scale.start + 1]],
          pinStart: x.pinType, pinTaps: x.pinTaps, xray: [x.xrayOn, B.pin.end - 0.4], dotsFly: x.dotsFly, lockAt: x.lockPin, successAt: x.success,
          keys: () => [
            { t: 0, p: [0.42, 0.85, 0.7], r: [-0.4, 0.3, 0.2] },
            { t: B.freeze.start, p: [0.42, 0.85, 0.7], r: [-0.4, 0.3, 0.2], hold: true },
            { t: B.qr.end, p: [0.45, 0.95, 0.5], r: [-0.3, 0.2, 0.1] },
            { t: B.pin.start, p: PHONE_UP, r: [-0.05, -0.08, 0.02] },
            { t: x.radioOut + 3, p: PHONE_UP, r: [-0.05, -0.08, 0.02], hold: true },
            { t: B.back.start + 2, p: PHONE_UP, r: [-0.05, -0.08, 0.02], hold: true },
            { t: x.speaker + 0.4, p: PHONE_UP, r: [-0.05, -0.08, 0.02], hold: true },
            { t: x.sim + 0.5, p: [0.55, 0.8, 0.75], r: [-0.4, 0.3, 0.2], ease: 'inOut' },
            { t: B.scale.start + 1, p: [0.55, 0.8, 0.75], r: [-0.4, 0.3, 0.2], hold: true },
          ] },
        { module: 'qrDecode', at: add(QR, [0, 0, 0.03]), facing: -0.12, start: x.qrStart, printBy: x.qrText, end: B.qr.end - 0.2 },
        { module: 'radioWaves', from: add(PHONE_UP, [0, 0.1, 0]), toward: add(TOWER_TOP, [0, 0, 2]), start: x.radioOut - 0.2, end: x.tower - 0.6, every: 0.26, life: 1.7, show: [[x.radioOut - 0.5, x.tower + 1.5]] },
        { module: 'cellTower', at: TOWER, hitAt: x.tower - 0.1, show: [[B.radio.start, x.fibre + 0.2]] },
        { module: 'fibre', path: FIBRE, start: x.fibre - 0.25, end: B.appbank.start - 0.15, show: [[x.fibre - 0.6, B.appbank.start + 0.6]] },
        { module: 'appBank', at: APPBANK, gateAt: x.checks + 0.4, show: [[x.fibre, B.lookup.start + 1.2]] },
        { module: 'npciSwitch', at: HUB, avoid: [{ p: add(APPBANK, [0, 3, -6]), r: 30 }], scrollStart: x.looks, lockAt: x.which + 0.25, show: [[x.heart - 0.5, B.yourbank.start + 2], [B.shopbank.start - 0.5, B.shopbank.start + 2.5]] },
        { module: 'vault', at: VAULT, unlockAt: x.unlocks, debitAt: x.takes, show: [[B.lookup.end - 1, B.shopbank.start + 1.5]] },
        { module: 'vault', id: 'shopVault', at: SHOPBANK, sign: "SHOP'S BANK", variant: 'credit', unlockAt: 1e9, debitAt: x.add, show: [[B.shopbank.start, B.back.start + 4]] },
        { module: 'returnStreams', show: [[B.back.start - 0.5, B.total.start]], streams: () => [
          // A -> the phone (lands on "payment successful"); approaches from behind the stall so it reads in the phone shot
          { points: [SHOPDOOR, [150, -4, -430], [105, 22, -300], [40, 26, -120], [6, 9, -14], [-1.0, 2.3, -0.8], add(PHONE_UP, [0, 0, 0.012])], start: x.races, end: x.success - 0.15, radius: 0.22, trail: 0.4 },
          // B1a -> into the stall from the side, under the tarp (steady speed)
          { points: [SHOPDOOR, [138, -2, -436], [62, 30, -250], [10, 12, -20], [-3.5, 2.1, -0.9], [0.3, 1.7, -1.05]], start: x.races + 0.3, end: x.sim - 0.35, radius: 0.18, trail: 0.45, headScale: 1.8, ease: 'linear' },
          // B1b -> descends toward the camera into the small tower's tip, in frame during "SIM card"
          { points: [[0.3, 1.7, -1.05], [0.32, 1.62, -0.65], ANTENNA], start: x.sim - 0.35, end: x.sim + 0.45, radius: 0.02, trail: 1, headScale: 0.3, ease: 'linear' },
          // B2 antenna -> soundbox
          { points: [ANTENNA, [0.28, 1.36, -0.28], add(SOUNDBOX, [0, 0.1, 0])], start: x.sim + 0.45, end: B.soundbox.start - 0.08, radius: 0.025, trail: 1, headScale: 0.25 },
        ] },
        { module: 'scaleLand', start: B.scale.start + 0.6, end: B.signature.start + 0.8, show: [[B.scale.start - 0.5, B.signature.start + 2.5]] },
        { module: 'token', trailSpan: 0.7,
          follow: () => [{ start: x.fibre - 0.2, end: B.appbank.start - 0.2, module: 'fibre', stream: 0 }, { start: x.races + 0.3, end: x.sim - 0.35, module: 'returnStreams', stream: 1 }, { start: x.sim - 0.35, end: x.sim + 0.45, module: 'returnStreams', stream: 2 }, { start: x.sim + 0.45, end: B.soundbox.start - 0.08, module: 'returnStreams', stream: 3 }],
          keys: () => [
            { t: 0, p: TOKEN0, s: 0.04, glow: 1.0 },
            { t: x.freezeAt, p: TOKEN0, s: 0.04, glow: 1.0, hold: true },
            { t: x.freezeAt + 0.9, p: [0, 1.085, -0.12], s: 0.04, glow: 1.5, ease: 'out' },
            { t: x.qrStart - 0.3, p: [0.02, 1.16, -0.5], s: 0.03, glow: 1.4, trail: 0.4 },
            { t: x.qrText, p: [0.05, 1.19, -0.48], s: 0.03, glow: 1.4, trail: 0.2, hold: true },
            { t: B.pin.start + 0.6, p: [0.105, 1.33, 0.29], s: 0.018, glow: 1.5, trail: 0.5 },
            { t: x.module, p: [0.11, 1.33, 0.29], s: 0.018, glow: 1.5, hold: true },
            { t: B.pin.end - 0.3, p: add(PHONE_UP, [0, 0.03, 0.01]), s: 0.006, glow: 1.5, ease: 'in' },
            { t: x.radioOut - 0.4, p: add(PHONE_UP, [0, 0.09, 0.005]), s: 0.02, glow: 2.0 },
            { t: x.radioOut + 0.3, p: add(PHONE_UP, [-0.2, 0.5, -1.2]), s: 0.08, glow: 2.2, trail: 1, ease: 'in' },
            { t: x.tower, p: add(TOWER_TOP, [0, 1.5, 3]), s: 1.4, glow: 2.2, trail: 1, ease: 'out' },
            { t: x.light, p: add(TOWER_TOP, [0, 1.5, 3]), s: 1.4, glow: 3.2, trail: 0.3, hold: true },
            { t: x.fibre - 0.25, p: [-60, 1.5, -232], s: 0.9, glow: 3.0, trail: 1, ease: 'in' },
            { t: B.appbank.start - 0.15, p: FIBRE[4], s: 0.3, glow: 2.2, trail: 1, ease: 'linear' },
            { t: B.appbank.start + 0.2, p: FIBRE_UP, s: 0.32, glow: 2.0, trail: 1, ease: 'out' },
            { t: x.appbank + 0.8, p: add(APPBANK, [0, 1.8, 9]), s: 0.32, glow: 1.6, trail: 0.4 },
            { t: x.checks, p: add(APPBANK, [0, 1.7, -10]), s: 0.3, glow: 1.6, trail: 0.6, ease: 'inOut' },
            { t: x.checks + 1.0, p: add(APPBANK, [0, 1.7, -15.5]), s: 0.3, glow: 2.0, trail: 0.6, ease: 'linear' },
            { t: x.heart + 0.4, p: add(APPBANK, [0, 1.5, -22]), s: 0.3, glow: 2.0, trail: 1, ease: 'inOut' },
            { t: B.lookup.start, p: add(PANEL, [-3.5, 3.4, 7.0]), s: 0.5, glow: 1.4, trail: 1, ease: 'inOut' },
            { t: B.lookup.end, p: add(PANEL, [-3.3, 3.2, 7.4]), s: 0.5, glow: 1.3, trail: 0.4, hold: true },
            { t: x.asks + 0.5, p: add(LOCK, [-1.1, 0.4, 1.0]), s: 0.32, glow: 1.6, trail: 1, ease: 'inOut' },
            { t: x.unlocks, p: add(LOCK, [-1.0, 0.5, 1.0]), s: 0.32, glow: 1.6, trail: 0.2, hold: true },
            { t: x.takes - 0.25, p: add(VAULT, [0.9, 3.3, -1.2]), s: 0.0, glow: 1.4, ease: 'in' },
            { t: x.takes + 0.35, p: add(VAULT, [1.45, 3.75, 2.9]), s: 0.3, glow: 1.3, trail: 1.0, ease: 'out' },
            { t: B.yourbank.end, p: add(VAULT, [3.6, 5.2, 6.0]), s: 0.3, glow: 1.2, trail: 1.0, ease: 'in' },
            { t: x.tells, p: add(HUB, [0, 10, 8]), s: 0.4, glow: 1.6, trail: 1, ease: 'inOut' },
            { t: x.add - 0.55, p: add(SHOPDOOR, [-1.4, 0.6, 2.5]), s: 0.32, glow: 1.6, trail: 1, ease: 'inOut' },
            { t: x.add, p: add(SHOPDOOR, [0, 0, -2]), s: 0.0, glow: 1.6, ease: 'in' },
            { t: x.races + 0.3, p: SHOPDOOR, s: 0.3, glow: 1.8, trail: 1 },
            { t: B.soundbox.start, p: add(SOUNDBOX, [0, 0.1, 0]), s: 0.02, glow: 1.6, trail: 0.4 },
            { t: B.total.start, p: add(SOUNDBOX, [-0.07, 0.04, 0.12]), s: 0.02, glow: 1.2, hold: true },
            { t: B.scale.start + 0.8, p: add(SOUNDBOX, [-0.07, 0.04, 0.12]), s: 0.0, glow: 1.0, hold: true },
          ] },
      ];
    },

    // camera: one continuous path; focus = DOF focal point
    camera: (B) => {
      const x = T(B);
      return [
        // S1 hero
        { t: 0, pos: [0.0, 1.07, 0.62], look: [0.0, 1.092, -1.0], focus: TOKEN0, fov: 30, aperture: 0.017, shake: 0.0015, hold: true },
        { t: B.hook.end, pos: [0.0, 1.068, 0.54], look: [0.0, 1.09, -1.0], focus: TOKEN0, fov: 30, aperture: 0.017, shake: 0.0015 },
        // L2 freeze: slow pull-back reveals the stall (time stands still)
        { t: B.freeze.end, pos: [0.12, 1.3, 0.95], look: [0.05, 1.12, -0.35], focus: [0.05, 1.12, -0.3], fov: 36, aperture: 0.006, shake: 0.001 },
        // S2 QR decode
        { t: x.qrStart + 0.3, pos: [0.03, 1.37, 0.16], look: [0.16, 1.135, -0.66], focus: add(QR, [0, 0.2, 0]), fov: 40, aperture: 0.004, shake: 0.001 },
        { t: B.qr.end, pos: [0.04, 1.36, 0.1], look: [0.16, 1.145, -0.66], focus: add(QR, [0, 0.2, 0]), fov: 36, aperture: 0.004, shake: 0.001, hold: true },
        // S3 PIN: the phone, held up
        { t: B.pin.start + 0.8, pos: add(PHONE_UP, [0.02, 0.03, 0.29]), look: add(PHONE_UP, [0, 0.022, 0]), focus: PHONE_UP, fov: 36, aperture: 0.012, shake: 0.0008 },
        { t: x.module, pos: add(PHONE_UP, [0.015, 0.03, 0.24]), look: add(PHONE_UP, [0, 0.03, 0]), focus: PHONE_UP, fov: 36, aperture: 0.012, shake: 0.0008 },
        { t: B.pin.end - 0.6, pos: add(PHONE_UP, [0.015, 0.035, 0.23]), look: add(PHONE_UP, [0, 0.032, 0]), focus: PHONE_UP, fov: 36, aperture: 0.012, shake: 0.0008, hold: true },
        { t: x.radioOut - 0.05, pos: add(PHONE_UP, [0.05, 0.08, 0.42]), look: add(PHONE_UP, [-0.02, 0.12, -0.3]), focus: PHONE_UP, fov: 40, aperture: 0.006, shake: 0.001 },
        // S4 radio -> tower -> down into the fibre
        { t: x.radioOut + 0.45, pos: TELE, look: TOWER_MID, focus: TOWER_MID, fov: 13, aperture: 0, shake: 0.003, ease: 'inOut' },
        { t: x.light, pos: TELE2, look: TOWER_MID, focus: TOWER_MID, fov: 12, aperture: 0, shake: 0.003, hold: true },
        { t: x.fibre - 0.3, pos: [-55, 6, -224], look: [-60, -4, -240], focus: [-60, -4, -240], fov: 50, aperture: 0, shake: 0.01, ease: 'in' },
        { t: B.appbank.start - 0.25, pos: [-38, -3, -306], look: FIBRE[4], focus: FIBRE[4], fov: 50, aperture: 0, shake: 0.01 },
        // S5 app's bank: surface at the facade, push in, follow through the gate
        { t: B.appbank.start + 0.2, pos: [-40, 4, -283], look: add(APPBANK, [0, 9, 7]), focus: add(APPBANK, [0, 9, 7]), fov: 44, aperture: 0, shake: 0.02, ease: 'out' },
        { t: Math.min(x.appbank + 0.6, x.checks - 0.9), pos: [-40, 5, -287], look: add(APPBANK, [0, 8, 7]), focus: add(APPBANK, [0, 8, 7]), fov: 44, aperture: 0, shake: 0.02 },
        { t: x.checks - 0.6, pos: add(APPBANK, [0.7, 2.3, 9]), look: add(APPBANK, [0, 2.6, -14]), focus: add(APPBANK, [0, 1.8, -14]), fov: 46, aperture: 0.0015, shake: 0.01 },
        { t: x.checks + 1.1, pos: add(APPBANK, [0.6, 2.4, 3.5]), look: add(APPBANK, [-0.2, 2.9, -14]), focus: add(APPBANK, [0, 2.2, -14]), fov: 46, aperture: 0.0015, shake: 0.01 },
        { t: x.heart + 0.6, pos: add(APPBANK, [0.5, 2.0, -18]), look: add(APPBANK, [0, 1.4, -30]), focus: add(APPBANK, [0, 1.4, -24]), fov: 50, aperture: 0, shake: 0.01, ease: 'in' },
        // S6 NPCI switch
        { t: B.lookup.start, pos: add(PANEL, [6.0, -3.2, 42]), look: add(PANEL, [0, 0.2, 0]), focus: PANEL, fov: 40, aperture: 0.0005, shake: 0.05 },
        { t: B.lookup.end, pos: add(PANEL, [4.2, -2.6, 33]), look: add(PANEL, [0, -0.9, 0]), focus: PANEL, fov: 40, aperture: 0.0005, shake: 0.05, hold: true },
        // S7 your bank
        { t: x.asks + 0.6, pos: add(LOCK, [2.6, -0.9, 10.5]), look: add(LOCK, [-0.3, 0.9, -2]), focus: LOCK, fov: 40, aperture: 0.002, shake: 0.012, ease: 'inOut' },
        { t: B.yourbank.end, pos: add(LOCK, [2.0, -0.7, 9.0]), look: add(LOCK, [-0.3, 0.8, -2]), focus: LOCK, fov: 40, aperture: 0.002, shake: 0.012, hold: true },
        // S8 via the switch to the shop's bank
        { t: x.tells + 0.2, pos: add(HUB, [-12, 14, 40]), look: add(HUB, [20, 6, -20]), focus: add(HUB, [0, 8, 0]), fov: 46, aperture: 0, shake: 0.04, ease: 'inOut' },
        { t: Math.min(x.add - 0.9, B.shopbank.start + 1.4), pos: add(SHOPLOCK, [2.6, -0.9, 10.5]), look: add(SHOPLOCK, [-0.3, 0.9, -2]), focus: SHOPLOCK, fov: 40, aperture: 0.002, shake: 0.012, ease: 'inOut' },
        { t: B.shopbank.end, pos: add(SHOPLOCK, [2.0, -0.7, 9.0]), look: add(SHOPLOCK, [-0.3, 0.8, -2]), focus: SHOPLOCK, fov: 40, aperture: 0.002, shake: 0.012, hold: true },
        // S9 the good news races back over the city
        { t: x.races + 0.3, pos: add(SHOPDOOR, [8, 4, 14]), look: add(SHOPDOOR, [-6, 3, -4]), focus: SHOPDOOR, fov: 46, aperture: 0, shake: 0.03 },
        { t: x.phone - 0.25, pos: add(PHONE_UP, [0.2, 0.1, 0.36]), look: add(PHONE_UP, [0, 0.03, 0]), focus: PHONE_UP, fov: 40, aperture: 0.004, shake: 0.001, ease: 'out' },
        { t: x.success + 0.6, pos: add(PHONE_UP, [0.1, 0.05, 0.34]), look: add(PHONE_UP, [0, 0.03, 0]), focus: PHONE_UP, fov: 38, aperture: 0.008, shake: 0.001, hold: true },
        { t: x.speaker - 0.2, pos: [0.44, 1.33, 0.62], look: [0.27, 1.3, -0.28], focus: [0.27, 1.2, -0.28], fov: 46, aperture: 0.006, shake: 0.0008, ease: 'inOut' },
        { t: x.sim + 0.25, pos: [0.42, 1.32, 0.56], look: [0.27, 1.29, -0.28], focus: [0.27, 1.2, -0.28], fov: 46, aperture: 0.006, shake: 0.0008, hold: true },
        // S10 the soundbox speaks; clock stops
        { t: B.soundbox.start + 0.2, pos: [0.33, 1.1, 0.16], look: add(SOUNDBOX, [-0.01, 0.06, 0]), focus: SOUNDBOX, fov: 32, aperture: 0.016, shake: 0.0008 },
        { t: B.total.end, pos: [0.3, 1.36, 1.25], look: [0.05, 1.08, -0.35], focus: SOUNDBOX, fov: 34, aperture: 0.006, shake: 0.001 },
        // S11 rise high above the land; S12 holds the view
        { t: B.scale.start + 0.6, pos: [0.2, 9, 6], look: [0, 0, -12], focus: [0, 0, -12], fov: 46, aperture: 0, shake: 0.0, ease: 'in' },
        { t: B.scale.start + 2.2, pos: [0, 380, 120], look: [0, 0, -150], focus: [0, 0, -150], fov: 48, aperture: 0, ease: 'inOut' },
        { t: x.eight, pos: [0, 1750, 250], look: [0, 0, -250], focus: [0, 0, -250], fov: 50, aperture: 0, ease: 'out' },
        { t: B.history.end, pos: [180, 1950, 200], look: [80, 0, -320], focus: [80, 0, -320], fov: 50, aperture: 0, ease: 'linear' },
        // S13 back down to the stall
        { t: B.signature.start + 1.6, pos: [0.4, 2.2, 2.6], look: [0, 1.1, -0.4], focus: [0, 1.1, -0.4], fov: 36, aperture: 0.004, ease: 'inOut' },
        { t: B.signature.end + 1, pos: [0.15, 1.3, 1.15], look: [0, 1.12, -0.4], focus: [0, 1.12, -0.4], fov: 34, aperture: 0.006, shake: 0.001 },
      ];
    },

    // camera follows a moving head: the fibre pulse (S4), stream A racing back over the city (S9)
    cameraFollow: (B) => {
      const x = T(B);
      return [
        { start: x.fibre - 0.05, end: B.appbank.start - 0.3, module: 'fibre', stream: 0, back: 1.2, up: 1.6, side: 6.5, lookAhead: 0.6, blend: 0.4 },
        { start: x.races + 0.2, end: x.phone - 0.75, module: 'returnStreams', stream: 0, back: 16, up: 5, side: 4, lookAhead: 14, blend: 0.25 },
      ];
    },

    // per-scene look: fog density, background (navy family), exposure, bloom, finish
    look: (B) => {
      const x = T(B);
      const S = (t, bg, fog, exposure, bloom, maxblur = 0.02, extra = {}) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur, ...extra });
      return [
        S(0, '#08102a', 0.075, 1.0, 0.55, 0.027),
        S(B.pin.end, '#08102a', 0.075, 1.0, 0.55, 0.027),
        S(x.radioOut + 0.45, '#070d22', 0.0016, 1.05, 0.5),
        S(x.light, '#070d22', 0.0016, 1.05, 0.5),
        S(x.fibre, '#03060f', 0.02, 1.0, 0.55),
        S(B.appbank.start - 0.15, '#03060f', 0.02, 1.0, 0.55),
        S(B.appbank.start, '#070d22', 0.008, 1.0, 0.5),
        S(x.heart + 0.6, '#070d22', 0.008, 1.0, 0.5),
        S(B.lookup.start, '#050914', 0.0055, 0.9, 0.45, 0.012),
        S(B.lookup.end, '#050914', 0.0055, 0.9, 0.45, 0.012),
        S(x.asks + 0.6, '#060b1c', 0.02, 1.0, 0.4, 0.016),
        S(B.yourbank.end, '#060b1c', 0.02, 1.0, 0.4, 0.016),
        S(x.tells + 0.2, '#050914', 0.0055, 0.95, 0.45),
        S(x.add - 0.3, '#060b1c', 0.02, 1.0, 0.4, 0.016),
        S(x.races + 1.6, '#070d22', 0.004, 1.05, 0.5),
        S(x.success - 0.2, '#08102a', 0.075, 1.0, 0.55, 0.027),
        S(B.total.end, '#08102a', 0.075, 1.0, 0.55, 0.027),
        S(B.scale.start + 2.2, '#03060f', 0.00008, 1.1, 0.6),
        S(B.history.end, '#03060f', 0.00008, 1.1, 0.6),
        S(B.signature.start + 1.6, '#08102a', 0.075, 1.0, 0.55, 0.027),
      ];
    },

    // motion blur: 8 sub-frames on fast shots (flights, racing light), 1 on static shots
    quality: {
      shutter: 0.5,                      // 180° shutter
      motionBlur: (B) => {
        const x = T(B);
        return [
          { start: x.radioOut - 0.2, end: B.appbank.start + 0.4, samples: 8 },   // S4: out of the phone, to the tower, into the fibre
          { start: x.checks - 0.4, end: B.lookup.end, samples: 8 },              // gate pass, flight to the switch, directory scroll
          { start: B.yourbank.start, end: x.asks + 0.8, samples: 8 },            // flight to your bank
          { start: x.takes - 0.2, end: x.add + 0.6, samples: 8 },               // ₹20 leaves, via the switch, to the shop's bank
          { start: x.races, end: x.success, samples: 8 },                        // S9 race back
          { start: x.sim - 0.6, end: B.soundbox.start + 0.4, samples: 8 },       // stream lands on the soundbox
          { start: B.scale.start + 0.4, end: B.history.end + 0.3, samples: 8 },  // S11 rise + spark streaks under S11/S12
          { start: B.signature.start - 0.2, end: B.signature.start + 1.8, samples: 8 },   // S13 descent
        ];
      },
    },

    // captions: [script phrase, display text]. The phrases tile each line in order;
    // with the frozen VO each chunk starts on its first word (word timestamps),
    // otherwise proportionally. {braced} = gold. No captions on the signature line.
    captions: {
      cues: (B) => {
        const CAPS = {
          hook: [['The twenty rupees you just', 'The {₹20} you just'], ['paid for chai', 'paid for chai'], ['passed through four', 'passed through {four}'], ['different organisations', 'different organisations'], ["before the shopkeeper's", "before the shopkeeper's"], ['speaker said "received".', 'speaker said "{received}."']],
          freeze: [["Let's freeze", "Let's {freeze}"], ['those two seconds', 'those {two seconds}'], ['and follow your money.', 'and follow your money.']],
          qr: [['At zero seconds,', 'At {zero seconds},'], ['you scan the QR code.', 'you scan the QR code.'], ["That square isn't a picture.", "That square isn't a picture."], ["It's text:", "It's {text}:"], ["the shopkeeper's UPI ID", "the shopkeeper's {UPI ID}"], ['and his name.', 'and his name.']],
          pin: [['You type your PIN.', 'You type your {PIN}.'], ['Before it leaves your phone,', 'Before it leaves your phone,'], ["it's locked by a secure module", "it's {locked} by a secure module"], ['built by NPCI,', 'built by {NPCI},'], ['the organisation that runs UPI.', 'the organisation that runs {UPI}.'], ['Even your payment app', 'Even your payment app'], ["can't read it.", "can't read it."], ['Only your bank can unlock it.', 'Only {your bank} can unlock it.']],
          radio: [['Your request leaves', 'Your request leaves'], ['as radio waves', 'as {radio waves}'], ['to a tower', 'to a tower'], ['a few hundred metres away,', 'a few hundred metres away,'], ['turns into light,', 'turns into {light},'], ['and races through', 'and races through'], ['fibre-optic cable.', '{fibre-optic} cable.']],
          appbank: [["First stop: your app's bank.", "First stop: {your app's bank}."], ['It checks the request', 'It {checks} the request'], ['and sends it', 'and sends it'], ['to the heart of UPI:', 'to the heart of {UPI}:'], ["NPCI's central switch.", "{NPCI}'s central switch."]],
          lookup: [['The switch looks up', 'The switch looks up'], ["the shopkeeper's UPI ID", "the shopkeeper's {UPI ID}"], ['in a giant directory', 'in a giant directory'], ['and finds which', 'and finds which'], ['bank he uses.', '{bank} he uses.']],
          yourbank: [['But first, it asks your bank:', 'But first, it asks {your bank}:'], ['is this really you,', 'is this really you,'], ['and do you have twenty rupees?', 'and do you have {₹20}?'], ['Your bank unlocks your PIN,', 'Your bank unlocks your {PIN},'], ['checks your balance,', 'checks your balance,'], ['and takes out twenty rupees.', 'and takes out {₹20}.']],
          shopbank: [['Then the switch tells', 'Then the switch tells'], ["the shopkeeper's bank:", "the {shopkeeper's bank}:"], ['add twenty rupees.', 'add {₹20}.']],
          back: [['Now the good news races back.', 'Now the good news races back.'], ['To your phone:', 'To your phone:'], ['payment successful.', '{payment successful}.'], ['And to the little speaker', 'And to the little speaker'], ['on the counter,', 'on the counter,'], ['through its own SIM card.', 'through its own {SIM card}.']],
          total: [['All of that,', 'All of that,'], ['in about two seconds.', 'in about {two seconds}.']],
          scale: [["And it's not just you.", "And it's not just you."], ['Last month, India made', 'Last month, India made'], ['more than eight hundred million', 'more than {800 million}'], ['UPI payments', '{UPI} payments'], ['every single day.', 'every single day.'], ["That's over nine thousand", "That's over {9,000}"], ['every second.', 'every second.']],
          history: [['In its first year,', 'In its first year,'], ['UPI handled under', '{UPI} handled under'], ['two crore payments.', '{two crore} payments.'], ['Today, it does that', 'Today, it does that'], ['in about half an hour.', 'in about {half an hour}.']],
        };
        const out = [];
        const order = Object.keys(CAPS);
        for (const beat of order) {
          const parts = CAPS[beat];
          const L = (B._lines || []).find((l) => l.beat === beat);
          const counts = parts.map(([p]) => say(p).split(/\s+/).filter(Boolean).length);
          const total = counts.reduce((a, b) => a + b, 0);
          const nextBeat = order[order.indexOf(beat) + 1];
          const hardEnd = nextBeat ? B[nextBeat].start - 0.05 : B[beat].end + 0.6;
          let wi = 0;
          const starts = [], lastEnds = [];
          parts.forEach(([, text], i) => {
            if (L && L.words.length >= total) {
              starts.push(L.words[wi].start - 0.04); lastEnds.push(L.words[wi + counts[i] - 1].end);
            } else {
              const a = seg(B, beat, wi / total), b = seg(B, beat, (wi + counts[i]) / total);
              starts.push(a); lastEnds.push(b);
            }
            wi += counts[i];
          });
          const beatCues = parts.map(([, text], i) => ({
            text, start: beat === 'hook' && i === 0 ? -ENTER : starts[i],
            end: i < parts.length - 1 ? starts[i + 1] - 0.02 : Math.min(hardEnd, lastEnds[i] + 0.45),
          }));
          // series rule: no chunk on screen < 0.8 s. First borrow time from a neighbour
          // that stays >= 0.8 s; otherwise merge with the neighbour giving the shorter text.
          const len = (c) => c.end - Math.max(0, c.start), plain = (c) => c.text.replace(/[{}]/g, '').length;
          for (let k = 0; k < beatCues.length; k++) {
            const c = beatCues[k], need = 0.82 - len(c);
            if (need <= 0 || beatCues.length === 1) continue;
            const nx = beatCues[k + 1], pv = beatCues[k - 1];
            if (nx && len(nx) - need >= 0.8) { c.end += need; nx.start += need; continue; }
            if (pv && len(pv) - need >= 0.8) { pv.end -= need; c.start -= need; continue; }
            const j = !nx ? k - 1 : !pv ? k + 1 : plain(pv) <= plain(nx) ? k - 1 : k + 1;
            const a = Math.min(k, j), b = Math.max(k, j);
            beatCues.splice(a, 2, { text: beatCues[a].text + ' ' + beatCues[b].text, start: beatCues[a].start, end: beatCues[b].end });
            k = -1;
          }
          out.push(...beatCues);
        }
        return out;
      },
    },

    // sound design: ElevenLabs SFX (rig-v2/scripts/sfx-gen.mjs) placed on VO words; mix: rig-v2/scripts/mix.mjs
    sfx: (B) => {
      const x = T(B);
      return [
        { name: 'freeze-hit', at: x.freezeAt - 0.1, gain: -10 },
        { name: 'qr-beep', at: x.qrStart + 0.1, gain: -12 },
        ...x.pinTaps.map((t) => ({ name: 'pin-tap', at: t, gain: -14 })),
        { name: 'lock-click', at: x.lockPin, gain: -11 },
        { name: 'radio-whoosh', at: x.radioOut - 0.1, gain: -12 },
        { name: 'fibre-zip', at: x.fibre - 0.2, gain: -11 },
        { name: 'gate-scan', at: x.checks + 0.35, gain: -13 },
        { name: 'hub-hum', at: B.lookup.start - 0.6, gain: -18, dur: 7.0, fade: 1.2 },
        { name: 'directory-ticks', at: x.looks, gain: -15 },
        { name: 'vault-clunk', at: x.unlocks, gain: -12 },
        { name: 'debit-tone', at: x.takes, gain: -11 },
        { name: 'credit-tone', at: x.add, gain: -11 },                      // lands with the S8 credit (B2: credit on "add")
        { name: 'return-whoosh', at: x.races, gain: -12 },
        { name: 'soundbox-chime', at: B.soundbox.start - 0.75, gain: -12 },
        { name: 'scale-shimmer', at: B.scale.start + 0.5, gain: -19, dur: 8.0, fade: 2.0 },
      ];
    },

    overlays: (B) => {
      const x = T(B);
      return [
        { type: 'seriesBadge', episode: 2, start: 0, end: B.signature.start },
        { type: 'hookCard', start: 0, end: 3.2, lines: ['YOUR ₹20 CHAI', 'PAYMENT'], sub: 'just passed through 4 organisations|in 2 seconds', subSize: 44, subWidth: 760 },
        { type: 'flash', at: x.freezeAt, dur: 0.5, peak: 0.8 },
        // story clock: 0.00 from L2 to L12, stops at 2.00 on the soundbox
        { type: 'runClock', start: B.freeze.start, end: B.total.end, stopAt: B.soundbox.start, label: 'Timings illustrative', keys: [
          { t: x.qrStart, v: 0.0 }, { t: B.pin.start, v: 0.05 }, { t: x.radioOut, v: 0.25 }, { t: B.appbank.start, v: 0.4 },
          { t: B.lookup.start, v: 0.7 }, { t: B.yourbank.start, v: 0.95 }, { t: B.shopbank.start, v: 1.35 }, { t: B.back.start, v: 1.55 },
          { t: B.soundbox.start, v: 2.0 },
        ] },
        // S3 callout
        { type: 'honestyLabel', start: x.module, end: B.pin.end - 0.2, text: 'Secure PIN module (by NPCI)', color: '#ffffff', size: 40, weight: '700', top: 360, left: 90 },
        // S4 cut-away label (alone at the top while the camera rides the pulse)
        { type: 'honestyLabel', start: x.fibre + 0.1, end: B.radio.end + 0.15, text: 'FIBRE-OPTIC CABLE', source: 'cut-away: jacket · steel armour · glass strands', color: '#ffffff', size: 52, weight: '700', top: 330, left: 60, width: 960, align: 'center' },
        // S10 payoff: the soundbox speaks (replaces the L11 caption)
        { type: 'popText', start: B.soundbox.start + 0.02, end: B.total.start - 0.05, top: 330, text: '₹20|RECEIVED', size: 210 },
        // S7 / S8 balances (fictional)
        { type: 'numberReadout', start: x.asks + 0.8, end: B.yourbank.end + 0.2, top: 600, label: 'YOUR BALANCE', size: 150, keys: [
          { at: 0, value: 1240, prefix: '₹' },
          { at: x.takes, value: 1220, from: 1240, prefix: '₹', dur: 0.3, state: 'debit', flash: 0.9, delta: '−₹20' },
        ] },
        { type: 'edgeFlash', at: x.takes, dur: 0.8 },
        { type: 'numberReadout', start: x.add - 0.85, end: B.shopbank.end + 0.3, top: 600, label: "SHOP'S BALANCE", size: 150, keys: [
          { at: 0, value: 3560, prefix: '₹' },
          { at: x.add, value: 3580, from: 3560, prefix: '₹', dur: 0.3, state: 'credit', delta: '+₹20' },
        ] },
        { type: 'edgeFlash', at: x.add, dur: 0.8, color: '#FFB627' },
        { type: 'honestyLabel', start: x.asks + 0.8, end: B.shopbank.end + 0.3, text: 'Balances illustrative' },
        // S11 scale readouts + source
        { type: 'heroStat', start: x.eight - 0.1, end: x.nine - 0.2, top: 400, value: 80, from: 0, dur: 1.1, unit: 'CRORE / DAY', label: 'UPI PAYMENTS', size: 230, unitSize: 110 },
        { type: 'heroStat', start: x.nine - 0.1, end: B.scale.end + 0.35, top: 400, value: 9000, from: 0, dur: 1.0, suffix: '+', unit: '/ SECOND', label: 'UPI PAYMENTS', size: 230, unitSize: 110 },
        { type: 'honestyLabel', start: x.eight, end: B.scale.end + 0.3, text: 'Source: NPCI, Sept 2026 avg', source: '80.2 crore payments / day' },
        // S12 two bars
        { type: 'barCompare', start: B.history.start - 0.1, end: B.history.end + 0.4, top: 360, left: 108, width: 822, bars: [
          { label: '2016–17 · THE WHOLE YEAR', value: '1.78 crore payments', grow: [x.first, x.payments + 0.3] },
          { label: 'TODAY', grow: [x.today + 0.25, x.today + 0.7], gold: true, hero: { from: 0, to: 30, prefix: '~', unit: ' MINUTES', size: 170, countDur: 0.9 } },
        ] },
        { type: 'honestyLabel', start: B.history.start, end: B.history.end + 0.4, text: 'Source: NPCI data' },
        { type: 'seriesSignature', beats: B, sub: 'Send this to someone who pays for chai with UPI.' },
      ];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
