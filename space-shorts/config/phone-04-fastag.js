/*
 * VIDEO CONFIG — Inside Your Phone #4: "Your car paid the toll" (FASTag / NETC).
 * RIG V2 + hybrid footage. Series style v2 (rig-v2/ui/series-v2.js). ~60 s vertical.
 *
 * VO: the 2026-11-04 brief, wording never edited; TTS text uses respellings only
 * ("N P C I", "U P I", "S M S", "I D", "fast tag"). Voice: Varsha (as eps 2, 3).
 * Every event is anchored to a VO WORD via W(B, beat, word, frac).
 *
 * All bank / plaza names are fictional; no real FASTag, bank or NHAI logos.
 */
(function (global) {
  const say = (s) => s.replace(/\bFASTag\b/g, 'fast tag').replace(/\bNPCI\b/g, 'N P C I').replace(/\bUPI\b/g, 'U P I').replace(/\bSMS\b/g, 'S M S').replace(/\bID\b/g, 'I D');
  const LINES = [
    ['hook', "Your car just paid a toll without stopping. And the sticker that did it doesn't even have a battery."],
    ['tag', 'That FASTag is just a tiny chip and an antenna. As you drive in, a reader above the lane fires radio waves at it.'],
    ['power', 'Those waves power the chip for a split second, just long enough for it to send back one thing: its ID number.'],
    ['number', 'No balance. No name. Just a number.'],
    ['plaza', 'The toll plaza sends that number to its bank, and on to the same organisation that runs UPI: NPCI.'],
    ['lookup', 'NPCI looks the number up: which vehicle, what type, which bank. Then it asks your bank to pay the toll.'],
    ['approved', 'Approved. The barrier lifts, and your phone gets an SMS.'],
    ['scale', "India does this over a crore times a day. That's more than a hundred cars every second."],
    ['cash', 'And no FASTag? Pay in cash, and you pay double.'],
    ['signature', "There's a whole world behind every payment. Send this to someone who drives on highways."],
  ];

  const VO = {
    provider: 'elevenlabs',
    voice: 'Varsha - Warm and Clear', voiceId: 'kL06KYMvPY56NluIQ72m',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.1 },
    wordTimestamps: true,
    verifyStt: true, maxTakes: 4,   // freeze-vo: STT word-for-word vs `script`, re-take on mismatch
    // FROZEN 2026-11-04 (rig-v2/scripts/freeze-vo.mjs) — 56.42 s; STT matches the script word for word (all 10 lines).
    frozen: true,
    frozenSha256: '5423a6f766774cafaa3f1abe1f88d52dfd9b9ccc0ec0023e43f6c5fd54ce390a',
    lines: [{ beat: 'pre', text: '', holdSeconds: 0.15 }].concat(LINES.map(([beat, text]) => ({ beat, script: text, text: say(text), gapAfter: beat === 'signature' ? 0 : 0.35, ...(beat === 'signature' ? { tail: 0.6 } : {}) }))),
  };

  const CPS = 14.5;
  const est = (() => {
    const beats = {}; let t = 0.15;
    for (const [beat, text] of LINES) { const d = text.length / CPS; beats[beat] = { start: +t.toFixed(3), end: +(t + d).toFixed(3) }; t += d + 0.35; }
    return { fps: 30, duration: +(t - 0.35 + 0.6).toFixed(3), beats, estimated: true };
  })();

  const seg = (B, k, f) => B[k].start + (B[k].end - B[k].start) * f;
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  /** start of the n-th occurrence of `word` in `beat` (frozen VO), else the fallback fraction */
  const W = (B, beat, word, frac, n = 0) => {
    const L = (B._lines || []).find((l) => l.beat === beat);
    if (L) { const ws = L.words.filter((w) => norm(w.w) === norm(word)); if (ws[n]) return ws[n].start; }
    return seg(B, beat, frac);
  };
  const ENTER = 0.32;

  // ---- world layout (m) ----
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const MACRO = [0, 300, 0];                 // the tag, huge, alone in the night (no city in those windows)
  const PLAZA = [0, 0, 0], READER = [0, 5.95, 0];
  const PBANK = [70, 0, -120], HUB = [190, 0, -260], YBANK = [320, 0, -120];
  const KEEP = [];                           // lane, flight corridor and the buildings' surroundings stay clear; the rest of the city stays
  for (let pz = -60; pz <= 90; pz += 15) for (const px of [-12, 12]) KEEP.push({ x: px, z: pz, r: 14 });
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

  const TAG_ID = '34161FA8203286...';
  // L8 gold lanes (frame px, footage E1 near -> far): set from the conformed plate
  const LANES = [{ near: [400, 1920], far: [548, 880] }, { near: [560, 1920], far: [556, 880] }, { near: [730, 1920], far: [564, 880], reverse: true }, { near: [900, 1920], far: [572, 880], reverse: true }];

  // ---- event times (word anchored; fallback fractions for estimated timing) ----
  const T = (B) => {
    const x = {
      hookOut: W(B, 'hook', 'sticker', 0.5) + 0.3,
      wipe0: W(B, 'tag', 'tiny', 0.2) - 0.1, chip: W(B, 'tag', 'chip', 0.24), antenna: W(B, 'tag', 'antenna', 0.33),
      driveIn: W(B, 'tag', 'as', 0.43), reader: W(B, 'tag', 'reader', 0.6), fires: W(B, 'tag', 'fires', 0.75), radio: W(B, 'tag', 'radio', 0.82),
      power: W(B, 'power', 'power', 0.1), split: W(B, 'power', 'split', 0.27), sendBack: W(B, 'power', 'send', 0.6), idWord: W(B, 'power', 'i', 0.84),
      balance: W(B, 'number', 'balance', 0.1), name: W(B, 'number', 'name', 0.45), just: W(B, 'number', 'just', 0.65),
      sends: W(B, 'plaza', 'sends', 0.14), itsBank: W(B, 'plaza', 'bank', 0.28), same: W(B, 'plaza', 'same', 0.42), upi: W(B, 'plaza', 'u', 0.66), npci: W(B, 'plaza', 'n', 0.8),
      looks: W(B, 'lookup', 'looks', 0.2), vehicle: W(B, 'lookup', 'vehicle', 0.38), type: W(B, 'lookup', 'type', 0.5), bank: W(B, 'lookup', 'bank', 0.6), asks: W(B, 'lookup', 'asks', 0.75), pay: W(B, 'lookup', 'pay', 0.9), toll: W(B, 'lookup', 'toll', 0.97),
      approved: B.approved.start, lifts: W(B, 'approved', 'lifts', 0.35), phone: W(B, 'approved', 'phone', 0.55), sms: W(B, 'approved', 's', 0.85),
      crore: W(B, 'scale', 'crore', 0.3), hundred: W(B, 'scale', 'hundred', 0.7),
      noTag: W(B, 'cash', 'no', 0.08), cash: W(B, 'cash', 'cash', 0.55), double: W(B, 'cash', 'double', 0.85),
    };
    x.wipe1 = x.wipe0 + 0.6;
    x.bCut = x.lifts - 0.55;     // footage B: conformed frame 32 (the arm starts to rise) lands on "lifts"
    x.bFrom = Math.round(32 - (x.lifts - x.bCut) * 30);
    return x;
  };

  // ---- captions: [script phrase, display text] tile each line; {braced} = gold. No captions on the signature.
  const CAPS = {
    hook: [['Your car just paid a toll', 'Your car just {paid a toll}'], ['without stopping.', 'without {stopping}.'], ['And the sticker that did it', 'And the {sticker} that did it'], ["doesn't even have a battery.", "doesn't even have a {battery}."]],
    tag: [['That FASTag is just', 'That {FASTag} is just'], ['a tiny chip and an antenna.', 'a tiny {chip} and an {antenna}.'], ['As you drive in,', 'As you drive in,'], ['a reader above the lane', 'a {reader} above the lane'], ['fires radio waves at it.', 'fires {radio waves} at it.']],
    power: [['Those waves power the chip', 'Those waves {power} the chip'], ['for a split second,', 'for a {split second},'], ['just long enough for it', 'just long enough for it'], ['to send back one thing:', 'to send back {one thing}:'], ['its ID number.', 'its {ID number}.']],
    number: [['No balance.', 'No {balance}.'], ['No name.', 'No {name}.'], ['Just a number.', 'Just a {number}.']],
    plaza: [['The toll plaza sends that number', 'The toll plaza sends that number'], ['to its bank,', 'to {its bank},'], ['and on to the same organisation', 'and on to the same organisation'], ['that runs UPI:', 'that runs {UPI}:'], ['NPCI.', '{NPCI}.']],
    lookup: [['NPCI looks the number up:', '{NPCI} looks the number up:'], ['which vehicle,', 'which {vehicle},'], ['what type,', 'what {type},'], ['which bank.', 'which {bank}.'], ['Then it asks your bank', 'Then it asks {your bank}'], ['to pay the toll.', 'to {pay} the toll.']],
    approved: [['Approved.', '{Approved}.'], ['The barrier lifts,', 'The barrier {lifts},'], ['and your phone gets an SMS.', 'and your phone gets an {SMS}.']],
    scale: [['India does this', 'India does this'], ['over a crore times a day.', 'over {a crore} times a day.'], ["That's more than a hundred", "That's more than {a hundred}"], ['cars every second.', 'cars {every second}.']],
    cash: [['And no FASTag?', 'And no {FASTag}?'], ['Pay in cash,', 'Pay in {cash},'], ['and you pay double.', 'and you pay {double}.']],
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
    meta: { id: 'phone-04-fastag', title: 'Your car paid the toll', rig: 'v2' },
    series: 'phone2', episode: 4,
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    estimatedTiming: est,
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',

    // footage (Pexels, navyGold grade; rig-v2/scripts/footage.mjs conform). Masks per clip are keyed in overlays below:
    //  A 36754646  night toll lane (Turkey), MIRRORED (left-side driving): plates, rear badge, HGS gantry signs, height sign
    //  B 34672583  real barrier lifting (Indonesia): overpass billboard, taxi rear decal + plate, dark car's plate
    //  C 30028385  dusk dash, MIRRORED (right-hand drive): screen + instrument digits hidden; our TOLL TAG sticker on the glass
    //  D 27756998  hand on wheel: the wheel badge blurred, the oncoming car blurred
    //  E 40505120  Indian highway from high up: plates too small to read at this height
    //  F 6611945   blank lit phone (as ep 3): our generic lock screen + SMS
    footage: {
      episode: 'phone-04',
      clips: {
        A1: { src: 'pexels-36754646.mp4', in: 0, dur: 11, oversample: 1, flip: true },   // right-hand traffic (Turkey): mirrored so the car drives on the left
        B1: { src: 'pexels-34672583.mp4', in: 24.0, dur: 2.4, oversample: 1, pre: 'eq=gamma=0.37:brightness=-0.05' },   // sunny clip: dimmed toward dusk before the grade
        C1: { src: 'pexels-30028385.mp4', in: 3.0, dur: 2.4, oversample: 1, flip: true },   // left-hand-drive cabin: mirrored to right-hand drive
        D1: { src: 'pexels-27756998.mp4', in: 0.2, dur: 6.9, oversample: 1, pre: 'eq=gamma=1.2' },
        E1: { src: 'pexels-40505120.mp4', in: 1.0, dur: 5.6, oversample: 1, pre: 'eq=gamma=0.72' },     // midday clip: dimmed toward dusk before the grade
        F1: { src: 'pexels-6611945.mp4', in: 8.6, dur: 2.2, oversample: 1 },
      },
    },

    world: (B) => {
      const x = T(B);
      const macro = [[0, x.driveIn - 0.01], [B.power.start - 0.03, B.plaza.start - 0.01]];
      const street = [[x.driveIn - 0.01, B.power.start - 0.03]];
      const flightWin = [[B.plaza.start - 0.01, x.bCut + 0.1]];
      const cityWin = [...street, ...flightWin];
      const tok = flight([
        { t: x.sends - 0.45, p: add(PLAZA, [0, 6, 2]), s: 0, glow: 0, trail: 0 },
        { t: x.sends, p: add(PLAZA, [0, 8, 2]), v: [6, 4, -8], s: 3.0, glow: 1.3, trail: 0.4 },
        { t: x.itsBank + 0.15, p: add(PBANK, [0, 27, 18]), v: [20, 1, -6], s: 3.8, glow: 1.2, trail: 1 },
        { t: x.npci, p: add(HUB, [0, 30, 54]), v: [6, 0, -4], s: 4.2, glow: 1.3, trail: 1 },
        { t: x.looks, p: add(HUB, [0, 30, 50]), s: 3.8, glow: 1, trail: 0 },
        { t: x.asks - 0.1, p: add(HUB, [0, 30, 50]), s: 3.8, glow: 1, trail: 0 },
        { t: x.pay, p: add(YBANK, [0, 16, 22]), v: [10, -8, -2], s: 3.4, glow: 1.2, trail: 1 },
        { t: x.toll + 0.1, p: add(YBANK, [0, 11.6, 16]), s: 1.4, glow: 1, trail: 0 },
      ], ['s', 'glow', 'trail']);
      return [
        { module: 'tagMacro', at: MACRO, xrayAt: x.chip - 0.1, powerAt: x.power, powerEnd: B.number.start + 0.4, show: macro },
        { module: 'city', keepClear: KEEP, show: cityWin },
        { module: 'tollGantry', at: PLAZA, litAt: x.reader, show: [...street, [B.plaza.start - 0.01, x.itsBank + 1]] },
        { module: 'driveCar', yaw: 0, tagAt: x.reader, show: street, keys: () => [{ t: x.driveIn - 0.1, p: add(PLAZA, [0, 0, 20]) }, { t: B.tag.end + 0.3, p: add(PLAZA, [0, 0, 3.5]), ease: 'out' }] },
        { module: 'radioWaves', id: 'streetRings', from: add(PLAZA, [0, 5.9, 0]), toward: add(PLAZA, [0, 1.3, 3]), start: x.fires - 0.05, end: B.power.start, every: 0.24, life: 0.95, show: street },
        { module: 'smsOffice', id: 'plazaBank', at: PBANK, label: "TOLL PLAZA'S BANK", bubbles: false, show: flightWin },
        { module: 'npciSwitch', at: HUB, scrollStart: 0, lockAt: 1e9, show: flightWin },
        { module: 'bankExterior', at: YBANK, label: 'YOUR BANK', show: flightWin },
        { module: 'messageToken', face: 'ID', trailSpan: 0.7, show: flightWin, keys: () => [{ t: 0, p: add(PLAZA, [0, 6, 2]), s: 0, glow: 0, trail: 0, hold: true }, ...tok] },
      ];
    },

    // camera: macro on the tag (L2) -> the lane under the gantry -> macro (L3/L4) -> one flight plaza -> bank -> hub (L5)
    // -> holds on the hub behind the lookup (L6) -> flight to your bank -> holds until the barrier footage (L7)
    camera: (B) => {
      const x = T(B);
      const M = (dz, dy = 0.1) => ({ pos: add(MACRO, [0.2, dy, dz]), look: add(MACRO, [0, 0.14, 0]), focus: add(MACRO, [0, 0, 0]), fov: 34, aperture: 0, shake: 0.001 });
      const fl = (anc) => {
        const P = flight(anc.map((a) => ({ t: a.t, p: a.pos, v: a.v }))), L = flight(anc.map((a) => ({ t: a.t, p: a.look, v: a.lv })));
        return P.map((k, i) => ({ t: k.t, pos: k.p, look: L[i].p, focus: L[i].p, fov: 48, aperture: 0, shake: 0.01, ease: 'linear', hold: i === 0 }));
      };
      return [
        { t: 0, ...M(6.6), hold: true },
        { t: x.driveIn - 0.02, ...M(5.9) },
        { t: x.driveIn - 0.01, ...M(5.9), hold: true },
        { t: x.driveIn, pos: add(PLAZA, [5.5, 2.6, 25]), look: add(PLAZA, [0, 3.6, 0]), focus: add(PLAZA, [0, 3, 0]), fov: 42, aperture: 0, shake: 0.004, hold: true },
        { t: B.tag.end, pos: add(PLAZA, [4.4, 2.8, 17]), look: add(PLAZA, [0, 3.7, 0]), focus: add(PLAZA, [0, 3, 0]), fov: 42, aperture: 0, shake: 0.004 },
        { t: B.power.start - 0.04, pos: add(PLAZA, [4.3, 2.8, 16.8]), look: add(PLAZA, [0, 3.7, 0]), focus: add(PLAZA, [0, 3, 0]), fov: 42, aperture: 0, shake: 0.004, hold: true },
        { t: B.power.start - 0.03, ...M(6.2, 0.2), hold: true },
        { t: B.plaza.start - 0.02, ...M(5.4, 0.2) },
        ...fl([
          { t: B.plaza.start - 0.01, pos: add(PLAZA, [-5, 7, 34]), look: add(PLAZA, [0, 7, 0]) },
          { t: x.sends + 0.2, pos: add(PLAZA, [-3, 8, 32]), look: add(PLAZA, [2, 9, -2]), v: [6, 1, -8], lv: [10, 1, -8] },
          { t: x.itsBank + 0.2, pos: add(PBANK, [-4, 20, 108]), look: add(PBANK, [0, 21, 8]), v: [24, 0, -10], lv: [24, 0, -10] },
          { t: x.npci + 0.1, pos: add(HUB, [-8, 30, 118]), look: add(HUB, [0, 28, 30]), v: [4, 0, -4], lv: [2, 0, 0] },
          { t: x.asks - 0.1, pos: add(HUB, [0, 30, 106]), look: add(HUB, [0, 28, 30]) },
          { t: x.pay, pos: add(YBANK, [-6, 14, 104]), look: add(YBANK, [0, 19, 11]), v: [10, 0, -4], lv: [10, 0, 0] },
          { t: x.bCut + 0.1, pos: add(YBANK, [0, 13.5, 92]), look: add(YBANK, [0, 19, 11]) },
        ]),
      ];
    },

    look: (B) => {
      const x = T(B);
      const S = (t, bg, fog, exposure, bloom, maxblur = 0.02) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur });
      const macro = (t) => S(t, '#070d22', 0.01, 1.0, 0.32), street = (t) => S(t, '#0a1430', 0.002, 1.3, 0.6);
      return [
        macro(0), macro(x.driveIn - 0.01), street(x.driveIn), street(B.power.start - 0.04),
        macro(B.power.start - 0.03), macro(B.plaza.start - 0.02), street(B.plaza.start - 0.01), street(1e4),
      ];
    },
    quality: {
      shutter: 0.5,
      motionBlur: (B) => {
        const x = T(B);
        return [
          { start: B.plaza.start + 0.05, end: x.npci + 0.3, samples: 8 },   // the flight to the hub
          { start: x.asks - 0.1, end: x.pay + 0.25, samples: 8 },            // the flight to your bank
        ];
      },
    },

    captions: { cues: (B) => captionCues(B) },

    sfxGen: {
      reuseFrom: 'phone-03-otp',
      cues: [
        { name: 'rfid-ping', prompt: 'short clean electronic RFID reader ping, one high bright beep with a tiny digital tail, modern', seconds: 0.6 },
        { name: 'chip-hum', prompt: 'tiny microchip powering up, quick rising electronic hum that glows and settles, delicate, close', seconds: 1.4 },
        { name: 'barrier-clunk', prompt: 'motorised toll boom barrier arm lifting, small electric motor whir ending in a mechanical clunk', seconds: 1.6 },
        { name: 'car-pass', prompt: 'single car passing by close at moderate speed, smooth whoosh, tyres on asphalt, no horn', seconds: 1.6 },
        { name: 'cash-register', prompt: 'old mechanical cash register ding with a short drawer rattle, single hit, crisp', seconds: 0.9 },
      ],
      music: (B, dur) => {
        const cuts = [0, B.power.start - 0.3, B.plaza.start - 0.3, B.approved.start - 0.3, B.cash.start - 0.3, B.signature.start - 0.3, dur];
        const styles = [
          ['night highway ambience', 'warm low synth pad', 'gentle curiosity', 'sparse'],
          ['precise soft pulse 92 bpm', 'delicate digital shimmer', 'wonder at something tiny', 'light'],
          ['steady pulse 92 bpm', 'fuller warm pad', 'flowing, purposeful', 'calm'],
          ['confident lift', 'bright warm pad', 'scale and motion', 'open'],
          ['drier pulse', 'slight tension', 'matter of fact', 'quiet'],
          ['warm resolving pad', 'pulse fades away', 'gentle, settled ending'],
        ];
        const names = ['hook and tag', 'power and number', 'plaza to npci to bank', 'approved and scale', 'cash', 'outro'];
        return { plan: {
          positive_global_styles: ['ambient electronic underscore', 'background music for narration', 'instrumental'],
          negative_global_styles: ['vocals', 'drums', 'melody lead', 'loud', 'sudden changes'],
          sections: styles.map((st, i) => ({ section_name: names[i], positive_local_styles: st, negative_local_styles: ['vocals', 'drums'], duration_ms: Math.round((cuts[i + 1] - cuts[i]) * 1000), lines: [] })),
        } };
      },
    },
    mix: { bedUnderDb: 15, bedUnderMin: 18 },        // static 15 dB under + VO-keyed duck -> ~20 dB under while she speaks

    sfx: (B) => {
      const x = T(B);
      return [
        { name: 'car-pass', at: 0.3, gain: -18, dur: 1.6, fade: 0.5 },
        { name: 'gate-scan', at: x.wipe0, gain: -15 },
        { name: 'rfid-ping', at: x.reader, gain: -14 },
        { name: 'radio-whoosh', at: x.fires, gain: -14 },
        { name: 'chip-hum', at: x.power - 0.1, gain: -12 },
        { name: 'fibre-zip', at: x.sendBack, gain: -14 },
        { name: 'pin-tap', at: x.balance, gain: -13 },
        { name: 'pin-tap', at: x.name, gain: -13 },
        { name: 'qr-beep', at: x.just, gain: -13 },
        { name: 'return-whoosh', at: x.sends, gain: -13 },
        { name: 'hub-hum', at: x.npci - 0.4, gain: -20, dur: 7.0, fade: 1.5 },
        { name: 'directory-ticks', at: x.looks, gain: -16, dur: 1.0, fade: 0.3 },
        { name: 'pin-tap', at: x.vehicle, gain: -14 },
        { name: 'pin-tap', at: x.type, gain: -14 },
        { name: 'pin-tap', at: x.bank, gain: -14 },
        { name: 'return-whoosh', at: x.asks - 0.1, gain: -13 },
        { name: 'debit-tone', at: x.toll, gain: -11 },
        { name: 'approve-chime', at: x.approved, gain: -10 },
        { name: 'barrier-clunk', at: x.lifts - 0.1, gain: -9 },
        { name: 'phone-buzz', at: x.phone, gain: -9 },
        { name: 'scale-shimmer', at: B.scale.start, gain: -19, dur: 4.5, fade: 1.2 },
        { name: 'credit-tone', at: x.crore, gain: -15 },
        { name: 'credit-tone', at: x.hundred, gain: -15 },
        { name: 'car-pass', at: B.cash.start - 0.2, gain: -17, dur: 1.4, fade: 0.5 },
        { name: 'cash-register', at: x.double, gain: -9 },
      ];
    },

    overlays: (B) => {
      const x = T(B);
      const F = (f, start, from) => start + (f - from) / 30;                // plate frame -> timeline s for a layer
      // A: gantry signs + car plates / badge (plate px; keyed in plate frames)
      const aMasks = (start, from) => [
        ...[[[0, 549, 1000, 145, 82], [30, 484, 1000, 145, 82], [120, 470, 1005, 140, 82], [180, 470, 1005, 140, 82], [240, 448, 1004, 104, 66], [300, 425, 1010, 84, 56], [330, 425, 1010, 84, 56]],
          [[0, 225, 1020, 110, 50], [30, 225, 1020, 110, 50], [120, 250, 1005, 100, 50], [165, 180, 1005, 100, 50]],
          [[0, 385, 790, 40, 40], [30, 385, 790, 40, 40], [120, 255, 660, 90, 80], [180, 125, 525, 120, 100], [240, -150, 190, 200, 170]],
          [[0, 535, 790, 40, 40], [30, 535, 790, 40, 40], [120, 490, 660, 90, 80], [180, 462, 515, 136, 116], [200, 445, 430, 150, 145], [219, 415, 335, 165, 175], [240, 395, 180, 180, 185], [255, 375, -30, 210, 215], [330, 375, -30, 210, 215]]]
          .map((ks, i) => ({ mode: 'blur', amount: i < 2 ? 14 : 12, feather: 8, radius: 8, ...(i === 1 ? { end: F(165, start, from) } : {}), keys: ks.map(([f, X, Y, w, h]) => ({ t: F(f, start, from), x: 1080 - X - w, y: Y, w, h })) })),
        // the gate's height / lane signs (digits would read mirrored); plate px after the flip
        { mode: 'blur', amount: 12, feather: 10, radius: 10, start: F(110, start, from), keys: [[110, 310, 878, 500, 56], [150, 280, 860, 560, 70], [210, 250, 830, 640, 90], [255, 450, 760, 280, 130], [285, 470, 670, 280, 140], [330, 480, 560, 280, 150]].map(([f, X, Y, w, h]) => ({ t: F(f, start, from), x: X, y: Y, w, h })) },
      ];
      return [
        { type: 'seriesBadge', episode: 4, start: 0, end: B.signature.start },
        // Frame 0: the toll lane at night, hook card
        { type: 'footage', id: 'A0', clip: 'A1', start: 0, end: B.tag.start, from: 120, masks: aMasks(0, 120) },
        { type: 'hookCard', start: 0, end: x.hookOut, top: 250, size: 164, lines: ['YOUR CAR PAID', 'THE TOLL'], sub: 'without stopping, and|the sticker has no battery', subSize: 52, subWidth: 800 },
        // L2: windscreen -> x-ray wipe -> the tag, huge
        { type: 'footage', id: 'C1', clip: 'C1', start: B.tag.start, end: x.wipe1,
          masks: [{ mode: 'fill', color: '#040a1c', feather: 16, radius: 12, keys: [{ t: B.tag.start, x: -145, y: 1000, w: 320, h: 560 }] },
            { mode: 'blur', amount: 24, feather: 24, radius: 24, keys: [{ t: B.tag.start, x: 300, y: 1090, w: 800, h: 290 }] }],   // screen + instrument digits (mirrored text)
          wipe: { start: x.wipe0, end: x.wipe1, dir: 'down' } },
        { type: 'windscreenTag', start: B.tag.start, end: x.wipe1, x: 140, y: 230, w: 240, rot: 3 },
        { type: 'goldLabel', start: x.antenna + 0.1, end: x.driveIn - 0.05, anchor: { world: add(MACRO, [0.3, 0.3, 0.05]) }, offset: [-240, -260], text: 'No battery', sub: 'just a chip + an antenna' },
        { type: 'flash', at: x.driveIn, dur: 0.3, peak: 0.45, color: '#fff3d6' },
        { type: 'captionShade', start: x.driveIn, end: B.power.start },
        { type: 'captionShade', start: B.power.start, end: B.number.start },
        { type: 'captionShade', start: x.bCut, end: x.phone },
        { type: 'goldLabel', start: x.reader, end: B.power.start - 0.1, anchor: { world: add(PLAZA, READER) }, offset: [-300, -210], text: 'Reader', sub: 'above the lane' },
        // L3: the rings hit the coil; the chip powers up; the ID flies back
        { type: 'flash', at: B.power.start, dur: 0.25, peak: 0.35, color: '#fff3d6' },
        { type: 'towerRings', start: B.power.start, end: x.split + 0.35, x: 548, y: 180, every: 0.26, fall: 640, life: 0.95 },
        { type: 'goldLabel', start: x.power + 0.1, end: x.sendBack - 0.1, anchor: { world: add(MACRO, [0, 0, 0.06]) }, offset: [-300, -260], text: 'Powered by', sub: 'the radio wave' },
        { type: 'honestyLabel', start: x.split - 0.1, end: x.idWord, text: '~ a split second', color: '#ffffff', size: 44, weight: '700' },
        { type: 'idString', start: x.sendBack - 0.05, end: B.power.end + 0.3, flyAt: x.sendBack, landAt: x.idWord, text: TAG_ID, top: 400, from: [540, 960] },
        // L4
        { type: 'scrim', start: B.number.start - 0.25, end: B.plaza.start, peak: 0.84, blur: 30 },
        { type: 'justNumber', start: B.number.start - 0.1, end: B.number.end + 0.3, top: 330, balanceAt: x.balance, nameAt: x.name, idAt: x.just - 0.05, heroAt: x.just + 0.05 },
        // L5: the flight
        { type: 'flash', at: B.plaza.start, dur: 0.3, peak: 0.4, color: '#fff3d6' },
        { type: 'captionShade', start: B.plaza.start, end: x.looks + 0.1 },
        { type: 'honestyLabel', start: x.upi - 0.2, end: x.looks - 0.1, text: 'NPCI · NETC', source: 'Same NPCI as UPI', color: '#ffffff', size: 56, weight: '700', top: 340, left: 60, width: 960, align: 'center' },
        // L6: lookup; then your bank, debit
        { type: 'scrim', start: x.looks - 0.25, end: x.asks - 0.05, peak: 0.84, blur: 30 },
        { type: 'lookupCard', start: x.looks - 0.1, end: x.asks - 0.05, top: 370, fields: [{ k: 'Vehicle', v: 'CAR', at: x.vehicle }, { k: 'Class', v: '4', at: x.type }, { k: 'Tag', v: 'ACTIVE', at: x.type + 0.4 }, { k: 'Bank', v: 'YOUR BANK', at: x.bank }] },
        { type: 'captionShade', start: x.asks - 0.1, end: x.bCut },
        { type: 'numberReadout', start: x.pay - 0.3, end: x.bCut, top: 300, label: 'YOUR BALANCE', size: 150, keys: [{ at: 0, value: 1240, prefix: '₹' }, { at: x.toll, value: 1155, from: 1240, prefix: '₹', dur: 0.3, state: 'debit', flash: 0.9, delta: '−₹85' }] },
        { type: 'edgeFlash', at: x.toll, dur: 0.8 },
        { type: 'honestyLabel', start: x.pay - 0.3, end: x.bCut, text: 'Balances & toll illustrative' },
        // L7: APPROVED -> the real barrier -> the SMS
        { type: 'scrim', start: x.approved - 0.12, end: x.bCut + 0.04, peak: 0.78, fade: 0.12, blur: 24 },
        { type: 'popText', start: x.approved, end: x.bCut + 0.04, top: 720, text: 'APPROVED', size: 230 },
        { type: 'footage', id: 'B1', clip: 'B1', start: x.bCut, end: x.phone, from: x.bFrom, masks: [
          // overpass billboard, taxi rear (decal + plate), dark car's plate (B1 plate px, keyed in plate frames)
          ...[[[16, 410, 950, 130, 66], [60, 400, 950, 140, 66]],
            [[16, 640, 1000, 130, 90], [32, 620, 1000, 130, 88], [46, 602, 1000, 118, 88], [60, 592, 1000, 110, 88]],
            [[16, 318, 1040, 50, 24], [32, 348, 1036, 50, 24], [46, 372, 1038, 52, 26], [60, 396, 1038, 50, 26]]]
            .map((ks) => ({ mode: 'blur', amount: 12, feather: 8, radius: 8, keys: ks.map(([f, X, Y, w, h]) => ({ t: F(f, x.bCut, x.bFrom), x: X, y: Y, w, h })) })),
        ] },
        { type: 'footage', id: 'F1', clip: 'F1', start: x.phone, end: B.scale.start, screen: { quadFile: 'F1.screen.json' } },
        { type: 'screenUI', layer: 'F1', ui: 'sms', start: x.phone, end: B.scale.start, sender: 'AX-ABCBNK-T', bodyText: '₹85 debited for toll at Plaza 12. Bal ₹1,155', notifyAt: x.phone + 0.04, lit: [{ t: x.phone, v: 0.2 }, { t: x.phone + 0.14, v: 1 }] },
        { type: 'captionShade', start: x.phone, end: B.scale.start },
        { type: 'smsCard', start: x.phone + 0.05, end: B.scale.start, popAt: x.phone + 0.05, left: 120, top: 240, width: 810, code: '₹85', body: 'debited for toll at Plaza 12. Bal ₹1,155' },
        // L8: the highway, gold flowing along the lanes
        { type: 'footage', id: 'E1', clip: 'E1', start: B.scale.start, end: B.cash.start, view: [{ t: B.scale.start, zoom: 1.0 }, { t: B.cash.start, zoom: 1.05 }] },
        { type: 'scrim', start: B.scale.start - 0.02, end: B.cash.start, peak: 0.35, fade: 0.2 },
        { type: 'laneSparks', start: B.scale.start + 0.05, end: B.cash.start, n: 22, speed: 0.34, lanes: LANES, z: 8 },
        { type: 'heroStat', start: x.crore - 0.1, end: x.hundred - 0.3, top: 460, value: 1, from: 0, dur: 0.5, unit: 'CRORE+ / DAY', label: 'FASTAG TOLLS', size: 240, unitSize: 104 },
        { type: 'heroStat', start: x.hundred - 0.1, end: B.scale.end + 0.3, top: 460, value: 100, from: 0, dur: 0.7, suffix: '+', unit: '/ SECOND', label: 'FASTAG TOLLS', size: 240, unitSize: 104 },
        { type: 'honestyLabel', start: x.crore, end: B.scale.end + 0.3, text: 'Source: NPCI NETC, Sept 2026', source: '33.7 crore / month' },
        // L9: back in the lane; the price of no tag
        { type: 'footage', id: 'A9', clip: 'A1', start: B.cash.start, end: B.signature.start, from: 0, masks: aMasks(B.cash.start, 0) },
        { type: 'scrim', start: B.cash.start, end: B.signature.start, peak: 0.45, fade: 0.2 },
        { type: 'splitCost', start: B.cash.start, end: B.signature.start, top: 410, tagAt: x.noTag, cashAt: x.cash, doubleAt: x.double },
        { type: 'honestyLabel', start: x.noTag, end: B.signature.start, text: 'UPI without FASTag: 1.25× · rules from Nov 2025' },
        // L10: hand on the wheel; signature
        { type: 'footage', id: 'D1', clip: 'D1', start: B.signature.start - 0.1, end: 1e9, from: 36, fadeIn: 0.25,
          masks: [{ mode: 'blur', amount: 16, feather: 12, radius: 20, keys: [{ t: B.signature.start - 0.1, x: 120, y: 1390, w: 180, h: 120 }] }, { mode: 'blur', amount: 16, feather: 12, radius: 12, end: B.signature.start + 1.0, keys: [{ t: B.signature.start - 0.1, x: 640, y: 900, w: 130, h: 110 }] }],
          view: [{ t: B.signature.start - 0.1, zoom: 1.0 }, { t: B.signature.end + 0.5, zoom: 1.06, ease: 'linear' }] },
        { type: 'seriesSignature', beats: B, text: 'There\'s a whole world behind every payment.', sub: 'Send this to someone who drives on highways.' },
      ];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
