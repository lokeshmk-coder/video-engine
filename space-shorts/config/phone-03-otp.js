/*
 * VIDEO CONFIG — Inside Your Phone #3: "Your OTP was checked letter by letter" (OTP / DLT).
 * RIG V2 + hybrid footage (rig-v2/core/rig2-next.js via index-next.html while staged).
 * Series style v2 (rig-v2/ui/series-v2.js). ~60 s vertical.
 *
 * VO: the 2026-11-04 brief, wording never edited; TTS text uses respellings only
 * ("O T P", "S M S"). "482913" is on screen only, never spoken.
 * Voice: Varsha (as ep 2). Every event is anchored to a VO WORD via W(B, beat, word, frac).
 *
 * All brand / bank names are fictional (ABCBNK). Footage: CONFIG.footage (Pexels, navyGold
 * grade, brand-safety masks noted per clip). System scenes are 3D (world/otp-*.js).
 */
(function (global) {
  const say = (s) => s.replace(/\bOTPs\b/g, 'O T Ps').replace(/\bOTP\b/g, 'O T P').replace(/\bSMS\b/g, 'S M S');
  const LINES = [
    ['hook', "Before this OTP reached your phone, a telecom company checked it letter by letter. Here's why."],
    ['pay', 'You tap pay. Your bank\'s server makes up a random code, and remembers it for just a few minutes.'],
    ['relay', 'It hands the message to an SMS company, which passes it to your mobile operator.'],
    ['dlt', "And here's the step most people don't know. In India, every business SMS must match a template registered in advance. The operator compares it character by character. One extra space, and it's blocked."],
    ['sender', "It's also why a random sender can't use your bank's name."],
    ['tower', 'Then it goes out from a tower near you, and your phone buzzes.'],
    ['name', 'Look at the sender name. The letter at the end tells you what it is: T for transactions, S for service, P for promotions, G for government.'],
    ['back', 'You type the code, it races back to your bank, and the bank checks: same code, still in time? Payment approved.'],
    ['scam', 'And remember, that code is the key to your account. No bank will ever ask you for it. Anyone who does is a scammer.'],
    ['signature', "There's a whole world inside your phone. Send this to someone who shares OTPs too easily."],
  ];

  const VO = {
    provider: 'elevenlabs',
    voice: 'Varsha - Warm and Clear', voiceId: 'kL06KYMvPY56NluIQ72m',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.1 },   // 1.1: the 1.0 take ran 74.6 s (> 70 s accept); speed picked at the length check, 2026-11-04
    wordTimestamps: true,
    verifyStt: true, maxTakes: 4,   // freeze-vo: STT word-for-word vs `script`, re-take on mismatch
    // FROZEN 2026-11-04 (rig-v2/scripts/freeze-vo.mjs) — 69.89 s; STT matches the script word for word (all 10 lines).
    frozen: true,
    frozenSha256: '69dfa77429f9fab9d0660254ab17cd5d81e97cc4e73003254ff4f282aa5fc3b5',
    lines: [{ beat: 'pre', text: '', holdSeconds: 0.15 }].concat(LINES.map(([beat, text]) => ({ beat, script: text, text: say(text), gapAfter: beat === 'signature' ? 0 : 0.35, ...(beat === 'signature' ? { tail: 0.6 } : {}) }))),
  };

  const CPS = 14.5;
  const est = (() => {
    const beats = {}; let t = 0.15;
    for (const [beat, text] of LINES) { const d = text.length / CPS; beats[beat] = { start: +t.toFixed(3), end: +(t + d).toFixed(3) }; t += d + 0.35; }
    return { fps: 30, duration: +(t - 0.35 + 0.8).toFixed(3), beats, estimated: true };
  })();

  const seg = (B, k, f) => B[k].start + (B[k].end - B[k].start) * f;
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  /** start of the n-th occurrence of `word` in `beat` (frozen VO), else the fallback fraction */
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
  const ENTER = 0.32;

  // ---- world layout (m): three distinct exteriors on one street; the server hall appears only in L2 ----
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const BANK = [-70, 0, -120], SMSCO = [0, 0, -120], OPER = [70, 0, -120];
  const HALL = BANK;   // phone-02 AppBank interior, shown only before the L3 cut (exteriors hidden until then)
  const KEEP = [];     // a corridor in front of the buildings and clear sky behind them (silhouettes); the rest of the city stays
  for (let px = -140; px <= 140; px += 22) for (let pz = -102; pz <= -14; pz += 22) KEEP.push({ x: px, z: pz, r: 16 });
  for (let px = -130; px <= 130; px += 26) for (let pz = -215; pz <= -125; pz += 30) KEEP.push({ x: px, z: pz, r: 24 });

  /**
   * Dense keys for one continuous move: cubic Hermite through anchors { t, p, v (velocity) },
   * sampled every 1/15 s with linear easing, so the move slows near each anchor without ever stopping.
   * Extra numeric fields (s, glow, trail) interpolate linearly.
   */
  function flight(anchors, posKey = 'p', extra = []) {
    const keys = [];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1], dt = b.t - a.t, n = Math.max(1, Math.round(dt * 15));
      for (let j = i === 0 ? 0 : 1; j <= n; j++) {
        const u = j / n, u2 = u * u, u3 = u2 * u;
        const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
        const key = { t: a.t + dt * u, ease: 'linear', [posKey]: a[posKey].map((v, d) => h00 * v + h10 * dt * (a.v || [0, 0, 0])[d] + h01 * b[posKey][d] + h11 * dt * (b.v || [0, 0, 0])[d]) };
        for (const f of extra) key[f] = Array.isArray(a[f]) ? a[f].map((v, d) => v + (b[f][d] - v) * u) : a[f] + (b[f] - a[f]) * u;
        keys.push(key);
      }
    }
    return keys;
  }

  // ---- the OTP and its registered template (fictional bank) ----
  const CODE = '482913';
  const MSG = `${CODE} is your OTP. Valid for 3 minutes. Do not share it with anyone.`;
  const TPL = '{#var#} is your OTP. Valid for 3 minutes. Do not share it with anyone.';
  const SP_I = MSG.indexOf('3 minutes') + 1;                       // the space after "3"
  const MSG_EXTRA = MSG.slice(0, SP_I) + ' ' + MSG.slice(SP_I);     // ... one extra space
  const EXTRA_I = SP_I + 1;                                         // the extra one (highlighted red)

  // ---- event times (word anchored; fallback fractions for estimated timing) ----
  const T = (B) => {
    const code = W(B, 'pay', 'code', 0.55), typed0 = W(B, 'back', 'type', 0.05) - 0.07;
    const x = {
      hookOut: W(B, 'hook', 'checked', 0.55) - 0.1,
      push0: W(B, 'pay', 'tap', 0.05) + 0.25, pushEnd: W(B, 'pay', 'server', 0.3) - 0.05,
      settle: [0, 1, 2, 3, 4, 5].map((i) => code - 0.25 + i * 0.1),
      remembers: W(B, 'pay', 'remembers', 0.65),
      relay: B.relay.start, company: W(B, 'relay', 'company', 0.36), operator: W(B, 'relay', 'operator', 0.88),
      gateStop: W(B, 'dlt', 'know', 0.12), dltCard: W(B, 'dlt', 'india', 0.2) - 0.2, template: W(B, 'dlt', 'template', 0.42),
      sweep0: W(B, 'dlt', 'compares', 0.6), sweep1: WE(B, 'dlt', 'character', 0.78, 1),
      extraAt: W(B, 'dlt', 'one', 0.83), blocked: W(B, 'dlt', 'blocked', 0.96),
      senderWord: W(B, 'sender', 'sender', 0.4), reject: W(B, 'sender', 'cant', 0.5),
      leak: W(B, 'tower', 'near', 0.45) + 0.1, phoneCut: W(B, 'tower', 'phone', 0.7) - 0.05, buzz: W(B, 'tower', 'buzzes', 0.8),
      push6: W(B, 'name', 'look', 0.0) + 0.05, push6End: W(B, 'name', 'name', 0.09) + 0.1,
      endLetter: W(B, 'name', 'end', 0.22),
      chips: [W(B, 'name', 't', 0.4), W(B, 'name', 's', 0.57), W(B, 'name', 'p', 0.7), W(B, 'name', 'g', 0.83)],
      typed: [0, 1, 2, 3, 4, 5].map((i) => typed0 + i * 0.13),
      races: W(B, 'back', 'races', 0.2), bank: W(B, 'back', 'bank', 0.32), checks: W(B, 'back', 'checks', 0.46),
      same: W(B, 'back', 'same', 0.56), still: W(B, 'back', 'still', 0.67), payment: W(B, 'back', 'payment', 0.83), approved: W(B, 'back', 'approved', 0.9),
      key: W(B, 'scam', 'key', 0.23), no: W(B, 'scam', 'no', 0.46), cross: W(B, 'scam', 'scammer', 0.92) - 0.05,
    };
    x.match = x.sweep1 + 0.1;
    x.extraSweep0 = x.extraAt + 0.05; x.extraSweep1 = W(B, 'dlt', 'space', 0.88) + 0.3;
    x.wipe0 = x.races - 0.25; x.wipe1 = x.wipe0 + 0.6;
    x.back = B.back.start;
    return x;
  };

  // ---- captions: [script phrase, display text] tile each line in order; each chunk starts on its
  // first word (frozen VO word timestamps). {braced} = gold. No captions on the signature line.
  const CAPS = {
    hook: [['Before this OTP', 'Before this {OTP}'], ['reached your phone,', 'reached your phone,'], ['a telecom company checked it', 'a telecom company {checked} it'], ['letter by letter.', '{letter by letter}.'], ["Here's why.", "Here's why."]],
    pay: [['You tap pay.', 'You tap {pay}.'], ["Your bank's server", "Your bank's server"], ['makes up a random code,', 'makes up a {random code},'], ['and remembers it', 'and remembers it'], ['for just a few minutes.', 'for just {a few minutes}.']],
    relay: [['It hands the message', 'It hands the message'], ['to an SMS company,', 'to an {SMS company},'], ['which passes it', 'which passes it'], ['to your mobile operator.', 'to your {mobile operator}.']],
    dlt: [["And here's the step", "And here's the step"], ["most people don't know.", "most people don't know."], ['In India,', 'In {India},'], ['every business SMS', 'every business {SMS}'], ['must match a template', 'must match a {template}'], ['registered in advance.', 'registered in advance.'], ['The operator compares it', 'The operator {compares} it'], ['character by character.', '{character by character}.'], ['One extra space,', 'One {extra space},'], ["and it's blocked.", "and it's {blocked}."]],
    sender: [["It's also why", "It's also why"], ['a random sender', 'a random sender'], ["can't use your bank's name.", "{can't} use your bank's name."]],
    tower: [['Then it goes out', 'Then it goes out'], ['from a tower near you,', 'from a {tower} near you,'], ['and your phone buzzes.', 'and your phone {buzzes}.']],
    name: [['Look at the sender name.', 'Look at the {sender name}.'], ['The letter at the end', 'The {letter at the end}'], ['tells you what it is:', 'tells you what it is:'], ['T for transactions,', '{T} for transactions,'], ['S for service,', '{S} for service,'], ['P for promotions,', '{P} for promotions,'], ['G for government.', '{G} for government.']],
    back: [['You type the code,', 'You type the {code},'], ['it races back to your bank,', 'it races back to your bank,'], ['and the bank checks:', 'and the bank {checks}:'], ['same code,', 'same code,'], ['still in time?', 'still in time?'], ['Payment approved.', 'Payment {approved}.']],
    scam: [['And remember,', 'And remember,'], ['that code is the key', 'that code is {the key}'], ['to your account.', 'to your account.'], ['No bank will ever', '{No bank} will ever'], ['ask you for it.', 'ask you for it.'], ['Anyone who does', 'Anyone who does'], ['is a scammer.', 'is a {scammer}.']],
  };
  function captionCues(B) {
    const out = [], order = Object.keys(CAPS);
    for (const beat of order) {
      const parts = CAPS[beat];
      const L = (B._lines || []).find((l) => l.beat === beat);
      const counts = parts.map(([p]) => say(p).split(/\s+/).filter(Boolean).length);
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
      // series rule: no chunk on screen < 0.8 s (borrow from a neighbour, else merge)
      const len = (c) => c.end - Math.max(0, c.start), plain = (c) => c.text.replace(/[{}]/g, '').length;
      for (let k = 0; k < cues.length; k++) {
        const c = cues[k], need = 0.82 - len(c);
        if (need <= 0 || cues.length === 1) continue;
        const nx = cues[k + 1], pv = cues[k - 1];
        if (nx && len(nx) - need >= 0.8) { c.end += need; nx.start += need; continue; }
        if (pv && len(pv) - need >= 0.8) { pv.end -= need; c.start -= need; continue; }
        const j = !nx ? k - 1 : !pv ? k + 1 : plain(pv) <= plain(nx) ? k - 1 : k + 1;
        const a = Math.min(k, j), b = Math.max(k, j);
        cues.splice(a, 2, { text: cues[a].text + ' ' + cues[b].text, start: cues[a].start, end: cues[b].end });
        k = -1;
      }
      out.push(...cues);
    }
    return out;
  }

  global.SR_CONFIG = {
    meta: { id: 'phone-03-otp', title: 'Your OTP was checked letter by letter', rig: 'v2' },
    series: 'phone2', episode: 3,
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    estimatedTiming: est,

    // footage (Pexels, navyGold grade; rig-v2/scripts/footage.mjs conform). Brand safety per clip:
    //  A  6611945  blank lit screen, no logos; our generic SMS / lock UI composited on the tracked screen
    //  B  8513120  iOS calculator on screen -> whole screen tracked (dark blob) and blurred + desaturated
    //  C  6898096  app screen replaced by our generic pay UI; the card in the other hand blurred
    //  D  34779296 rickshaw number plates + readable shop signs masked (keyed rects)
    //  E  34303139 tower silhouette at dusk — nothing to mask
    footage: {
      episode: 'phone-03',
      clips: {
        A1: { src: 'pexels-6611945.mp4', in: 0.4, dur: 6.9, oversample: 1 },
        C1: { src: 'pexels-6898096.mp4', in: 1.0, dur: 2.2, oversample: 2 },
        E1: { src: 'pexels-34303139.mp4', in: 0.5, dur: 1.8, oversample: 1 },
        D1: { src: 'pexels-34779296.mp4', in: 0.0, dur: 6.6, oversample: 1, pre: 'eq=gamma=1.45:brightness=0.02' },   // night clip: lifted before the grade
        A6: { src: 'pexels-6611945.mp4', in: 8.6, dur: 2.2, oversample: 2 },
        B1: { src: 'pexels-8513120.mp4', in: 0.6, dur: 1.8, oversample: 1 },
      },
    },

    world: (B) => {
      const x = T(B), ext = [[x.relay - 0.01, 1e9]];
      // token anchors: out of the vault door, one flight past the office to the operator; later, one flight back
      const front = (A, y, z) => add(A, [0, y, z]);
      const out = flight([
        { t: x.relay, p: front(BANK, 11.6, 14), s: 0, glow: 0, trail: 0 },
        { t: x.relay + 0.35, p: front(BANK, 15, 22), v: [8, 6, 3], s: 2.6, glow: 1.4, trail: 0.4 },
        { t: (x.relay + 0.35 + x.company) / 2, p: add(BANK, [35, 27, 24]), v: [62, 2, 0], s: 2.6, glow: 1.2, trail: 1 },
        { t: x.company, p: front(SMSCO, 27, 18), v: [26, 0, 0], s: 2.6, glow: 1.2, trail: 0.9 },
        { t: (x.company + x.operator) / 2, p: add(SMSCO, [35, 28, 22]), v: [46, 0, 0], s: 2.6, glow: 1.2, trail: 1 },
        { t: x.operator, p: front(OPER, 25, 20), v: [10, 0, 0], s: 2.6, glow: 1.2, trail: 0.8 },
        { t: B.dlt.start + 1.3, p: front(OPER, 25, 26), s: 2.0, glow: 1, trail: 0 },
      ], 'p', ['s', 'glow', 'trail']);
      const back = flight([
        { t: x.wipe0, p: front(OPER, 25, 26), s: 2.0, glow: 1, trail: 0 },
        { t: x.races, p: front(OPER, 26, 24), v: [-70, 0, 0], s: 2.4, glow: 1.2, trail: 1 },
        { t: x.bank, p: front(BANK, 18, 22), v: [-30, -6, 0], s: 2.4, glow: 1.2, trail: 1 },
        { t: x.checks, p: front(BANK, 11.6, 17), s: 1.6, glow: 1, trail: 0 },
      ], 'p', ['s', 'glow', 'trail']);
      return [
        { module: 'appBank', id: 'hall', at: HALL, label: 'YOUR BANK', gateAt: 1e9, show: [[0, x.relay - 0.01]] },
        { module: 'city', keepClear: KEEP, show: ext },
        { module: 'bankExterior', at: BANK, show: ext },
        { module: 'smsOffice', at: SMSCO, show: ext },
        { module: 'operatorBuilding', at: OPER, show: ext },
        { module: 'messageToken', trailSpan: 0.7, keys: () => [
          { t: 0, p: front(BANK, 11.6, 14), s: 0, glow: 0, trail: 0, hold: true },
          { t: x.relay - 0.01, p: front(BANK, 11.6, 14), s: 0, glow: 0, trail: 0, hold: true },
          ...out,
          ...back,
          { t: x.key - 0.6, p: front(BANK, 11.6, 17), s: 1.6, glow: 1, trail: 0, ease: 'linear' },
          { t: x.key - 0.1, p: front(BANK, 11.6, 17), s: 0, glow: 0, trail: 0, ease: 'linear' },
        ] },
      ];
    },

    // camera: bank's server hall (L2) -> cut outside -> ONE flight past the three exteriors (L3) -> settles on
    // the operator behind the DLT cards (L4/L5) -> the street behind the sender card (L7) -> one flight back
    // to the vault door (L8) -> holds on the door behind the check / key cards (L8/L9)
    camera: (B) => {
      const x = T(B);
      const IN = (A, z, y = 2.2) => ({ pos: add(A, [0, y, z]), look: add(A, [0, 2.2, -14]), focus: add(A, [0, 2.2, -8]) });
      const base = { fov: 48, aperture: 0, shake: 0.01 };
      const K = (keys) => keys.map((k, i) => ({ ...base, ...k, focus: k.look, hold: i === 0 }));
      const posKeys = (anc) => flight(anc.map((a) => ({ t: a.t, p: a.pos, v: a.v })));
      const lookKeys = (anc) => flight(anc.map((a) => ({ t: a.t, p: a.look, v: a.lv })));
      const merge = (anc) => { const P = posKeys(anc), L = lookKeys(anc); return K(P.map((k, i) => ({ t: k.t, pos: k.p, look: L[i].p, ease: 'linear' }))); };
      return [
        { t: 0, ...IN(HALL, 9.5), fov: 46, aperture: 0, shake: 0.004, hold: true },
        { t: x.pushEnd, ...IN(HALL, 9.0), fov: 46, aperture: 0, shake: 0.004 },
        { t: x.relay - 0.01, ...IN(HALL, 5.0), fov: 46, aperture: 0, shake: 0.004, hold: true },
        ...merge([
          { t: x.relay, pos: add(BANK, [-5, 14, 100]), look: add(BANK, [0, 13, 11]) },
          { t: x.relay + 0.5, pos: add(BANK, [-3, 14, 99]), look: add(BANK, [0, 13, 11]), v: [10, 0, 0], lv: [10, 0, 0] },
          { t: x.company, pos: add(SMSCO, [-4, 20, 108]), look: add(SMSCO, [0, 19, 8]), v: [24, 0, 0], lv: [24, 0, 0] },
          { t: x.operator, pos: add(OPER, [-4, 20, 108]), look: add(OPER, [0, 19, 8]), v: [8, 0, -1], lv: [8, 0, 0] },
          { t: B.dlt.start + 1.3, pos: add(OPER, [0, 18, 90]), look: add(OPER, [0, 18, 10]) },
          { t: B.tower.start - 0.01, pos: add(OPER, [0, 18, 78]), look: add(OPER, [0, 18, 10]) },
        ]),
        { t: B.tower.start + 0.05, pos: [0, 26, -40], look: [0, 24, -118], focus: [0, 24, -118], fov: 48, aperture: 0, shake: 0.004, hold: true },
        { t: B.name.end, pos: [-5, 25, -46], look: [0, 24, -118], focus: [0, 24, -118], fov: 48, aperture: 0, shake: 0.004 },
        { t: B.back.start, pos: [-5.2, 25, -46.3], look: [0, 24, -118], focus: [0, 24, -118], fov: 48, aperture: 0, shake: 0.004, hold: true },
        ...merge([
          { t: x.wipe0, pos: add(OPER, [-4, 20, 108]), look: add(OPER, [-2, 19, 8]) },
          { t: x.races, pos: add(OPER, [-10, 20, 108]), look: add(OPER, [-8, 19, 8]), v: [-60, 0, 0], lv: [-60, 0, 0] },
          { t: x.bank + 0.1, pos: add(BANK, [6, 14, 100]), look: add(BANK, [0, 13, 11]), v: [-22, 0, -8], lv: [-22, 0, 0] },
          { t: x.checks, pos: add(BANK, [0, 13, 70]), look: add(BANK, [0, 8, 11]) },
          { t: B.scam.end, pos: add(BANK, [0, 13, 58]), look: add(BANK, [0, 8, 11]) },
        ]),
      ];
    },

    look: (B) => {
      const x = T(B);
      const S = (t, bg, fog, exposure, bloom, maxblur = 0.02) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur });
      return [
        S(0, '#070d22', 0.012, 1.0, 0.5), S(x.relay - 0.01, '#070d22', 0.012, 1.0, 0.5),   // L2: the server hall
        S(x.relay, '#0a1430', 0.002, 1.3, 0.6), S(1e4, '#0a1430', 0.002, 1.3, 0.6),            // the street, from the cut on
      ];
    },
    quality: {
      shutter: 0.5,
      motionBlur: (B) => {
        const x = T(B);
        return [
          // the flight (not across the cut at x.relay; no blur while the SMS COMPANY sign is on screen, so it stays legible)
          { start: x.relay + 0.05, end: x.company - 0.55, samples: 8 },
          { start: x.company + 0.65, end: x.operator + 0.4, samples: 8 },
          { start: x.wipe0, end: x.checks + 0.2, samples: 8 },               // the flight back
        ];
      },
    },

    captions: { cues: (B) => captionCues(B) },

    sfxGen: {
      reuseFrom: 'phone-02-long',
      cues: [
        { name: 'phone-buzz', prompt: 'smartphone vibrating on a table, two short buzzes, close, realistic', seconds: 1.0 },
        { name: 'char-tick', prompt: 'rapid soft digital ticking like characters being checked one by one, steady about 10 ticks per second, clean, quiet', seconds: 2.4 },
        { name: 'block-buzzer', prompt: 'short low electronic rejection buzzer, one firm tone, not harsh', seconds: 0.8 },
        { name: 'block-stamp', prompt: 'heavy rubber stamp slammed down on paper, single solid thud with a tiny paper slap', seconds: 0.7 },
        { name: 'approve-chime', prompt: 'warm bright two-note approval chime, positive, clean, modern banking app style', seconds: 1.0 },
      ],
      // one composition, a style per section, never busier than a bed
      music: (B, dur) => {
        const cuts = [0, B.relay.start - 0.4, B.dlt.start - 0.4, B.tower.start - 0.3, B.back.start - 0.3, B.scam.start - 0.3, B.signature.start - 0.3, dur];
        const styles = [
          ['soft night ambience', 'warm low synth pad', 'gentle curiosity', 'very sparse'],
          ['steady soft pulse 92 bpm', 'warm pad', 'light digital arpeggio far in the background', 'flowing'],
          ['precise ticking pulse', 'minor-key pad', 'focused, slightly tense', 'restrained, quiet'],
          ['lighter pad', 'soft shimmer', 'clear, informative', 'calm'],
          ['confident steady pulse', 'fuller warm pad', 'resolving', 'positive'],
          ['low serious minor pad', 'slow pulse', 'warning, grave but calm', 'quiet'],
          ['warm resolving pad', 'pulse fades away', 'gentle, settled ending'],
        ];
        const names = ['cold open', 'code and relay', 'dlt check', 'tower and sender name', 'race back approved', 'scam warning', 'outro'];
        return { plan: {
          positive_global_styles: ['ambient electronic underscore', 'background music for narration', 'instrumental'],
          negative_global_styles: ['vocals', 'drums', 'melody lead', 'loud', 'sudden changes'],
          sections: styles.map((st, i) => ({ section_name: names[i], positive_local_styles: st, negative_local_styles: ['vocals', 'drums'], duration_ms: Math.round((cuts[i + 1] - cuts[i]) * 1000), lines: [] })),
        } };
      },
    },
    mix: { bedUnderDb: 15, bedUnderMin: 18 },        // static 15 dB under + VO-keyed duck -> ~20 dB under while she speaks

    // sound design: word-anchored cues (rig-v2/scripts/mix.mjs)
    sfx: (B) => {
      const x = T(B);
      return [
        { name: 'fibre-zip', at: x.push0 + 0.1, gain: -15 },
        { name: 'directory-ticks', at: x.settle[0] - 0.45, gain: -16, dur: 0.9, fade: 0.3 },
        { name: 'lock-click', at: x.settle[5], gain: -14 },
        { name: 'return-whoosh', at: x.relay + 0.2, gain: -13 },
        { name: 'gate-scan', at: x.company - 0.05, gain: -16 },
        { name: 'gate-scan', at: x.operator - 0.05, gain: -16 },
        { name: 'hub-hum', at: x.gateStop - 0.5, gain: -21, dur: 14, fade: 2 },
        { name: 'char-tick', at: x.sweep0, gain: -17, dur: x.sweep1 - x.sweep0, fade: 0.2 },
        { name: 'credit-tone', at: x.match, gain: -13 },
        { name: 'char-tick', at: x.extraSweep0, gain: -17, dur: 0.7, fade: 0.15 },
        { name: 'block-buzzer', at: x.blocked, gain: -12 },
        { name: 'block-stamp', at: x.blocked + 0.02, gain: -10 },
        { name: 'warning-buzz', at: x.reject, gain: -15 },
        { name: 'block-stamp', at: x.reject + 0.02, gain: -12 },
        { name: 'radio-whoosh', at: B.tower.start + 0.1, gain: -14 },
        { name: 'reversal-whoosh', at: x.leak - 0.4, gain: -16 },
        { name: 'phone-buzz', at: x.buzz, gain: -9 },
        { name: 'fibre-zip', at: x.push6 + 0.1, gain: -16 },
        { name: 'qr-beep', at: x.endLetter, gain: -15 },
        ...x.chips.map((t) => ({ name: 'pin-tap', at: t, gain: -14 })),
        ...x.typed.map((t) => ({ name: 'pin-tap', at: t, gain: -17 })),
        { name: 'gate-scan', at: x.wipe0, gain: -15 },
        { name: 'return-whoosh', at: x.races - 0.1, gain: -12 },
        { name: 'qr-beep', at: x.same, gain: -13 },
        { name: 'qr-beep', at: x.still, gain: -13 },
        { name: 'approve-chime', at: x.payment, gain: -10 },
        { name: 'scale-shimmer', at: x.key - 0.1, gain: -19, dur: 2.0, fade: 1.0 },
        { name: 'soundbox-chime', at: x.no, gain: -16 },
        { name: 'block-buzzer', at: x.cross, gain: -12 },
      ];
    },

    overlays: (B) => {
      const x = T(B);
      const D = (f, start, from) => start + (f - from) / 30;   // D1 plate frame -> timeline s for a layer
      const dMasks = (start, from) => [
        // number plates (yellow commercial plates at the rear right of each rickshaw; the scooter's under its
        // tail light): near rickshaw, second rickshaw, scooter — D1 plate px keyed every 1 s; the parked car at the start
        ...[[[0, 495, 1285, 55, 45], [30, 452, 1305, 55, 45], [60, 392, 1305, 55, 48], [90, 375, 1325, 60, 50], [120, 465, 1388, 60, 52], [150, 350, 1408, 65, 60], [180, 212, 1458, 75, 65], [197, 142, 1478, 75, 65]],
          [[0, 668, 1234, 40, 38], [30, 602, 1246, 40, 38], [60, 548, 1240, 44, 38], [90, 538, 1250, 44, 40], [120, 598, 1290, 44, 40], [150, 578, 1266, 44, 40], [180, 518, 1290, 44, 40], [197, 468, 1290, 44, 40]],
          [[0, 716, 1298, 58, 55], [30, 686, 1324, 58, 58], [60, 612, 1324, 56, 58], [90, 596, 1324, 58, 58], [120, 686, 1378, 58, 55], [150, 666, 1388, 58, 64], [180, 616, 1378, 58, 64], [197, 596, 1388, 58, 64]]]
          .map((ks) => ({ mode: 'pixelate', amount: 8, feather: 6, radius: 6, keys: ks.map(([f, X, Y, w, h]) => ({ t: D(f, start, from), x: X, y: Y, w, h })) })),
        { mode: 'pixelate', amount: 8, feather: 6, radius: 6, end: D(40, start, from), keys: [{ t: D(0, start, from), x: 0, y: 1280, w: 85, h: 40 }] },
        // shop signs (left side of the street, from ~2 s)
        { mode: 'blur', amount: 14, feather: 34, radius: 30, start: D(55, start, from), keys: [{ t: D(55, start, from), x: 0, y: 860, w: 260, h: 300 }, { t: D(120, start, from), x: 0, y: 800, w: 520, h: 380 }, { t: D(198, start, from), x: 0, y: 760, w: 620, h: 440 }] },
      ];
      return [
        { type: 'seriesBadge', episode: 3, start: 0, end: B.signature.start },
        // F1 — the OTP on the phone, hook card from frame 0
        { type: 'footage', id: 'A1', clip: 'A1', start: 0, end: B.pay.start, screen: { quadFile: 'A1.screen.json' },
          view: [{ t: 0, zoom: 1.18, cx: 0.576, cy: 0.43 }, { t: B.pay.start, zoom: 1.24, cx: 0.59, cy: 0.45, ease: 'inOut' }] },
        { type: 'screenUI', layer: 'A1', ui: 'sms', start: 0, end: B.pay.start, notifyAt: -1 },
        { type: 'hookCard', start: 0, end: x.hookOut, top: 200, size: 180, lines: ['YOUR OTP', 'WAS CHECKED'], sub: 'letter by letter,|before it reached you', subSize: 50, subWidth: 760 },
        { type: 'smsCard', start: 0, end: B.pay.start, left: 470, top: 668, width: 460 },
        // S2 — pay on C, push into the screen -> the bank's server hall
        { type: 'footage', id: 'C1', clip: 'C1', start: B.pay.start, end: x.pushEnd, screen: { quadFile: 'C1.screen.json' },
          masks: [{ mode: 'blur', amount: 20, feather: 30, radius: 40, keys: [{ t: B.pay.start, x: 800, y: 2680, w: 860, h: 680 }] }],   // the card face
          view: [{ t: B.pay.start, zoom: 1.0, cx: 0.5, cy: 0.5 }, { t: x.push0, zoom: 1.06, cx: 0.48, cy: 0.52, ease: 'inOut' }],
          pushIn: { start: x.push0, end: x.pushEnd, quadFile: 'C1.screen.json', reveal: [0.15, 0.45], handoff: 0.3, overshoot: 1.06, ease: 'in' } },
        { type: 'screenUI', layer: 'C1', ui: 'pay', start: B.pay.start, end: x.pushEnd },
        { type: 'scrim', start: x.settle[0] - 0.6, end: x.relay, peak: 0.55 },
        { type: 'digitRoll', start: x.settle[0] - 0.55, end: x.relay + 0.35, settle: x.settle, code: CODE, top: 640 },
        { type: 'validTimer', start: x.remembers, end: x.relay, t0: x.remembers, top: 880 },
        { type: 'flash', at: x.relay, dur: 0.45, peak: 0.55, color: '#fff3d6' },   // the code becomes the token: soft flash over the cut outside
        { type: 'captionShade', start: x.relay, end: x.dltCard + 0.1 },
        { type: 'captionShade', start: x.phoneCut, end: x.push6End + 0.2 },
        { type: 'captionShade', start: x.wipe0, end: x.checks + 0.3 },
        // S4 — the DLT template check (hero), S5 — unregistered sender
        { type: 'scrim', start: x.dltCard - 0.3, end: B.sender.end + 0.2, peak: 0.86, blur: 34 },
        { type: 'templateCheck', start: x.dltCard, end: B.dlt.end + 0.25, top: 330, msg: MSG, tpl: TPL, code: CODE, tplAt: x.template,
          sweep: [x.sweep0, x.sweep1], matchAt: x.match, extraAt: x.extraAt, msgExtra: MSG_EXTRA, extraIndex: EXTRA_I,
          extraSweep: [x.extraSweep0, x.extraSweep1], blockAt: x.blocked },
        { type: 'honestyLabel', start: x.dltCard + 0.3, end: B.dlt.end + 0.2, text: 'DLT check (TRAI rules)', source: 'every business SMS vs its registered template' },
        { type: 'senderReject', start: B.sender.start - 0.1, end: B.sender.end + 0.2, top: 360, sender: 'XY-ABCBNK', listAt: x.senderWord, rejectAt: x.reject },
        { type: 'honestyLabel', start: B.sender.start, end: B.sender.end + 0.2, text: 'Sender IDs are registered too (DLT)', source: 'fictional bank: ABCBNK' },
        // S6 — tower (E) -> street (D, light-leak cut) -> the phone buzzes (A)
        { type: 'footage', id: 'E1', clip: 'E1', start: B.tower.start, end: x.leak, view: [{ t: B.tower.start, zoom: 1.0, cx: 0.5, cy: 0.5 }, { t: x.leak, zoom: 1.06, cx: 0.5, cy: 0.45 }] },
        { type: 'towerRings', start: B.tower.start + 0.1, end: x.leak, x: 556, y: 360, every: 0.3, fall: 700, life: 1.0 },
        { type: 'lightLeak', at: x.leak, dur: 0.6 },
        { type: 'footage', id: 'D6', clip: 'D1', start: x.leak, end: x.phoneCut, from: 72, masks: dMasks(x.leak, 72) },
        { type: 'footage', id: 'A6', clip: 'A6', start: x.phoneCut, end: x.push6End, screen: { quadFile: 'A6.screen.json' },
          view: [{ t: x.phoneCut, zoom: 1.0, cx: 0.5, cy: 0.5 },
            ...[0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3].map((d, i) => ({ t: x.buzz + d, zoom: 1.0, cx: 0.5 + (i % 2 ? 0.004 : -0.004) * (1 - d / 0.3), cy: 0.5, ease: 'linear' })),
            { t: x.buzz + 0.35, zoom: 1.0, cx: 0.5, cy: 0.5 }],
          pushIn: { start: x.push6, end: x.push6End, quadFile: 'A6.screen.json', reveal: [0.15, 0.45], handoff: 0.3, overshoot: 1.06, ease: 'in' } },
        { type: 'screenUI', layer: 'A6', ui: 'sms', start: x.phoneCut, end: x.push6End, notifyAt: x.buzz + 0.04, lit: [{ t: 0, v: 0 }, { t: x.buzz - 0.02, v: 0 }, { t: x.buzz + 0.12, v: 1 }] },
        { type: 'smsCard', start: x.buzz, end: x.push6 + 0.3, popAt: x.buzz, fadeOut: 0.2, left: 120, top: 236, width: 800, body: 'is your OTP. Valid for 3 minutes. Do not share it with anyone.' },
        // S7 — the sender name
        { type: 'scrim', start: x.push6End - 0.25, end: B.name.end + 0.2, peak: 0.86, blur: 34 },
        { type: 'senderName', start: x.push6End - 0.15, end: B.name.end + 0.25, top: 360, name: 'AX-ABCBNK-T', pulseAt: x.endLetter,
          chips: [{ at: x.chips[0], k: 'T', text: 'Transactions' }, { at: x.chips[1], k: 'S', text: 'Service' }, { at: x.chips[2], k: 'P', text: 'Promotions' }, { at: x.chips[3], k: 'G', text: 'Government' }] },
        { type: 'honestyLabel', start: x.chips[0] - 0.2, end: B.name.end + 0.2, text: 'Source: TRAI, since May 2025', source: 'suffix rule for sender IDs' },
        // S8 — typing (B) -> x-ray wipe -> the race back -> checks -> APPROVED
        { type: 'footage', id: 'B1', clip: 'B1', start: B.back.start - 0.1, end: x.wipe1,
          masks: [{ quadFile: 'B1.screen.json', grow: 0.06, mode: 'blur', amount: 26, css: 'grayscale(1) brightness(0.8)', feather: 14 }],   // iOS calculator: unreadable, no colour
          wipe: { start: x.wipe0, end: x.wipe1, dir: 'down' } },
        { type: 'otpBoxes', start: B.back.start - 0.05, end: x.wipe1, top: 300, code: CODE, at: x.typed },
        { type: 'scrim', start: x.checks - 0.1, end: B.scam.end + 0.2, peak: 0.8, blur: 34 },
        { type: 'checkList', start: x.same - 0.1, end: B.back.end + 0.2, top: 400, items: [{ at: x.same, text: 'SAME CODE' }, { at: x.still, text: 'STILL IN TIME' }] },
        { type: 'validTimer', start: x.still - 0.1, end: B.back.end + 0.2, t0: x.remembers, top: 700 },
        { type: 'popText', start: x.payment, end: B.back.end + 0.25, top: 880, text: 'APPROVED', size: 200 },
        { type: 'edgeFlash', at: x.approved, dur: 0.8, color: '#FFB627' },
        // S9 — the code is a key; nobody gets it
        { type: 'keyBubble', start: x.key - 0.35, end: B.scam.end + 0.2, top: 560, code: CODE, keyAt: x.key - 0.1, bubbleAt: x.no, crossAt: x.cross, bubble: 'Sir, please share the OTP' },
        { type: 'edgeFlash', at: x.cross, dur: 0.8 },
        // S10 — the street, calm; signature card
        { type: 'footage', id: 'D10', clip: 'D1', start: B.signature.start - 0.2, end: 1e9, from: 0, masks: dMasks(B.signature.start - 0.2, 0),
          fadeIn: 0.35, view: [{ t: B.signature.start - 0.2, zoom: 1.0, cx: 0.5, cy: 0.55 }, { t: B.signature.end + 0.6, zoom: 1.08, cx: 0.5, cy: 0.55, ease: 'linear' }] },
        { type: 'seriesSignature', beats: B, sub: 'Send this to someone who shares OTPs too easily.' },
      ];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
