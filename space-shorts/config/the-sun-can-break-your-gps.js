/*
 * VIDEO CONFIG — "The Sun Can Break Your GPS — Here's How"
 *
 * Claim discipline: this is GPS disruption, not phone destruction. Solar
 * activity perturbs the ionosphere; GNSS signals can be delayed, scattered,
 * or lose lock. The resulting timing error becomes a distance/position error.
 * Sources: NASA Solar Flares FAQ; NOAA Space Weather booklet; ESA navigation
 * guidance. Full source links and the long-form expansion live in the matching
 * description brief.
 */
(function (global) {
  const subKeys = (lines) => {
    const counts = {}; lines.forEach((l) => (counts[l.beat] = (counts[l.beat] || 0) + 1));
    const seen = {}; return lines.map((l) => { seen[l.beat] = (seen[l.beat] || 0) + 1; return counts[l.beat] > 1 ? `${l.beat}_${seen[l.beat]}` : l.beat; });
  };
  const VO = {
    provider: 'elevenlabs', voice: 'Valf', voiceId: 'nNXPmxHfg9PtGzFxr9Zd', modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.5 },
      { beat: 'question', text: 'A storm on the Sun can make GPS wrong.', gapAfter: 0.28 },
      { beat: 'explain', text: 'GPS finds you by measuring exactly how long a signal takes from satellites overhead.', gapAfter: 0.28 },
      { beat: 'explain', text: "But every signal crosses the ionosphere: Earth's electrically charged upper atmosphere.", gapAfter: 0.28 },
      { beat: 'explain', text: 'During a solar storm, that layer turns turbulent. Signals can slow, bend, or flicker.', gapAfter: 0.36 },
      { beat: 'payoff', text: 'GPS mistakes that delay for extra distance. Your location can drift by metres.', gapAfter: 0.28 },
      { beat: 'payoff', text: 'In severe cases, the receiver loses the signal entirely.', gapAfter: 0.36 },
      { beat: 'cta', text: "Your phone isn't broken. The sky is.", gapAfter: 0.0, tail: 0.55 },
      { beat: 'cta_sub', text: 'Follow Sciensmith for the invisible systems running your life.', gapAfter: 0.0, tail: 0.65 },
    ],
  };
  const LINE_KEYS = subKeys(VO.lines);
  const ESTIMATED_TIMING = (() => {
    const fps = 30, est = (text) => Math.max(0.6, 0.32 + (text ? text.length : 0) * 0.055);
    const counts = {}, beats = {}; VO.lines.forEach((l) => (counts[l.beat] = (counts[l.beat] || 0) + 1));
    let cursor = 0;
    VO.lines.forEach((line, i) => { const key = LINE_KEYS[i], duration = line.text ? est(line.text) : (line.holdSeconds || 1); beats[key] = { start: +cursor.toFixed(4), end: +(cursor + duration).toFixed(4) }; cursor += duration + (line.gapAfter || 0) + (line.tail || 0); });
    Object.entries(counts).forEach(([name, count]) => { if (count > 1) beats[name] = { start: beats[`${name}_1`].start, end: beats[`${name}_${count}`].end }; });
    return { fps, duration: +cursor.toFixed(4), beats, estimated: true };
  })();
  const CONFIG = {
    meta: { id: 'the-sun-can-break-your-gps', title: 'The Sun Can Break Your GPS — Here’s How', series: 'Invisible Systems' },
    render: { width: 1080, height: 1920, fps: 30 }, vo: VO, estimatedTiming: ESTIMATED_TIMING,
    scene: { background: 0x02030a, fov: 55, ambientColor: 0x0b1020, ambientIntensity: 0.62,
      lights: [{ color: 0x9ecaff, intensity: 0.32, position: [-140, 70, 70], distance: 1600 }],
      starfield: { seed: 20260909, layers: [
        { count: 2300, spread: 2600, size: 1.1, opacity: 0.42, drift: 0.002, color: 0xbcd3ff },
        { count: 1200, spread: 1700, size: 1.8, opacity: 0.7, drift: 0.005, color: 0xffffff },
      ] } },
    bloom: { strength: 1.0, radius: 0.6, threshold: 0.22 },
    bodies: [
      { id: 'sun', kind: 'star', radius: 13, position: [72, 20, -28], color: 0xffdf9b, emissive: 0xff8d29, emissiveIntensity: 2.7, rimColor: 0xffc36b, rimOpacity: 0.6, rimScale: 1.25, spin: 0.16, coronaColor: 0xff8b32, coronaScale: 5.5, coronaOpacity: 0.92, light: { color: 0xffe0bc, intensity: 2.25, distance: 1700 } },
      { id: 'earth', kind: 'planet', radius: 28, position: [-42, -14, -66], color: 0x276b9b, emissive: 0x0a1d38, emissiveIntensity: 0.34, roughness: 0.85, metalness: 0.1, rimColor: 0x79cfff, rimOpacity: 0.36, rimScale: 1.06, spin: 0.045, seed: 11, surface: { strength: 0.82, freq: 0.1, warp: 0.35, accent: 0x2f815a }, fresnelPower: 3.0 },
    ],
    bursts: [{ id: 'solar-flare', origin: [72, 20, -28], startTime: 0.12, count: 430, seed: 909, speedMin: 8, speedMax: 54, drag: 0.15, size: 2.0, color: 0xff832f, colorCore: 0xfff1c9, life: 18, flashColor: 0xffe7c0, flashSize: 100, flashDuration: 0.45 }],
    camera: { keyframes: (B) => [
      { t: 0, pos: [0, 14, 246], look: [12, 2, -46] },
      { t: B.question.end, pos: [10, 13, 210], look: [26, 4, -47] },
      { t: B.explain_1.start, pos: [20, 12, 182], look: [36, 2, -50] },
      { t: B.explain_3.start, pos: [-8, 18, 164], look: [-16, -4, -57] },
      { t: B.payoff_1.start, pos: [-45, 17, 142], look: [-42, -14, -66] },
      { t: B.cta.start, pos: [-23, 15, 188], look: [4, 1, -49] },
      { t: B.cta_sub.end, pos: [0, 14, 246], look: [12, 2, -46] },
    ] },
    tweens: (B) => [
      { target: 'bloom', at: 0, to: { strength: 1.75 }, duration: 0.05, ease: 'none' },
      { target: 'bloom', at: 0.55, to: { strength: 1.0 }, duration: 1.4, ease: 'power2.out' },
      { target: 'bloom', at: B.explain_3.start, to: { strength: 1.35 }, duration: 0.45, ease: 'power2.in' },
      { target: 'bloom', at: B.payoff_1.start, to: { strength: 0.85 }, duration: 0.6, ease: 'power2.out' },
    ],
    captions: { opts: { size: 41, bottom: '10%' }, cues: (B) => VO.lines.map((line, i) => ({ line, key: LINE_KEYS[i] })).filter(({ line, key }) => line.text && B[key]).map(({ line, key }) => ({ start: B[key].start, end: B[key].end, text: line.text })) },
    overlays: (B) => [{ type: 'gpsDisruptionDiagram', start: B.explain_1.start, end: B.payoff_1.end, fade: 0.32 }],
  };
  global.SR_CONFIG = CONFIG;
})(window);
