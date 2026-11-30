/*
 * VIDEO CONFIG — "Why Does Spicy Food Feel Hot?" See PRODUCTION_STANDARDS.md.
 *
 * SIBLING of config/why-cant-you-tickle-yourself.js — same root pipeline
 * and conventions (photo-panel footage compositing, word-synced
 * phrase-chunked captions, frozen VO, lock guard, 256k AAC). THE ONE
 * VARIABLE UNDER TEST vs. that Short: the opening. Tickle's hook was calm
 * stock footage and got 71% swipe-away despite high views; this hook is
 * ALREADY MID-REACTION at frame 0, in motion, with big text. Everything
 * else (structure, caption style, VO pipeline) is held constant on
 * purpose so this is a clean A/B on the opening alone.
 *
 * SCRIPT IS LOCKED (5 beats, see VO.lines below) — do not edit the
 * wording without checking with the user first; it's the frozen basis
 * for every word-sync constant that gets derived once real timestamps
 * exist (same discipline as the tickle Short's own header comment).
 *
 * VO IS FROZEN as of the 2026-09-26 `npm run tts` run that produced
 * config/why-does-spicy-food-feel-hot.timing.json + audio/why-does-
 * spicy-food-feel-hot/vo.frozen.wav (32.16s, within the 30-45s target).
 * ElevenLabs generation is NOT byte-deterministic across calls, so every
 * word-sync constant added below from here on is keyed to THIS exact
 * audio. DO NOT re-run `npm run tts` for this config without telling the
 * user first and passing --force-tts — it would silently desync every
 * constant from the shipped audio (see scripts/tts.mjs's own FROZEN
 * guard). Never run build.mjs/capture.mjs without --skip-tts after this
 * point.
 *
 * SPOKEN CTA is a SEPARATE frozen clip (audio/.../cta.wav, generated via
 * scripts/gen-cta-clip.mjs — see CONFIG.cta below), mixed in after the
 * main VO's last word WITHOUT touching vo.wav or re-running tts.mjs.
 * Total render duration is extended past the main VO's own 32.16s (see
 * CONFIG.extendDurationTo) to fit it — capture.mjs/rig.js both support
 * this additively.
 *
 * FOOTAGE — see assets/spicy/LICENSES.md. Slot A (hook, Pexels 5741338)
 * is a genuine bite -> flinch reaction found by frame-scanning, the only
 * clip across ~28 search queries with a real spicy-food reaction. Slot D
 * (payoff) originally tried reusing that same clip's own laugh tail, but
 * it only had 0.08s of real motion after the peak — nowhere near beat
 * 5's ~4.76s window, which would have meant a >1.0s freeze-frame (caught
 * on review, against the "nothing static >2s" rule). Slot D is now
 * Pexels 8448098 (different person, 6.5s of continuous real motion,
 * cropped+graded to fix its dim food-truck lighting). Slot B (water,
 * Pexels 6707262) and Slot C (milk, Pexels 8295300) are separate clips.
 *
 * rig/heat-title-overlay.js (hook) and rig/capsaicin-thermometer-
 * diagram.js (beats 2-4) are this Short's two new rig modules — see
 * their own file headers for the mechanism/motion design.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    // FROZEN — enforced by scripts/tts.mjs (refuses to run unless
    // --force-tts is passed) and scripts/build.mjs (refuses to mux unless
    // audio/why-does-spicy-food-feel-hot/vo.wav's sha256 matches
    // frozenSha256 below). frozenSha256 is sha256(audio/why-does-spicy-
    // food-feel-hot/vo.wav) as of the 2026-09-26 generation run — see
    // audio/why-does-spicy-food-feel-hot/vo.frozen.wav, the read-only
    // reference copy the hash was computed from; re-derive with
    // `node -e "import('./scripts/lib/common.mjs').then(m=>console.log(m.sha256File('audio/why-does-spicy-food-feel-hot/vo.wav')))"`
    // if the frozen file is ever deliberately replaced.
    frozen: true,
    frozenSha256: '6aabd389f853c82b7d58083d9c0d25004875460b6d72f35f27722d283cb51f2d',
    wordTimestamps: true,
    lines: [
      { beat: 'hook', text: "Chili isn't actually hot. It hacks your fire alarm.", gapAfter: 0.3 },
      { beat: 'sensors', text: 'Your tongue has heat sensors that trip at about 43 degrees, the point where heat starts to hurt.', gapAfter: 0.35 },
      { beat: 'capsaicin', text: 'Capsaicin, the chemical in chili, grabs those sensors and trips them at normal mouth temperature. No heat. Your brain still reads fire.', gapAfter: 0.35 },
      { beat: 'remedy', text: "That's why water barely helps. Capsaicin won't dissolve in it. Milk works best. Its proteins pull capsaicin off your tongue.", gapAfter: 0.3 },
      { beat: 'close', text: "So chili doesn't burn you. It convinces your nerves you're burning.", gapAfter: 0.0, tail: 1.0 },
    ],
  };

  // ---- WORD-SYNC — REAL, FROZEN, ABSOLUTE timeline seconds, pulled
  // directly from config/why-does-spicy-food-feel-hot.timing.json's real
  // lines[].alignment (vo.wordTimestamps:true) after the frozen `npm run
  // tts` run — same technique as why-cant-you-tickle-yourself.js's own
  // LANDS_AT etc. Derived via:
  //   const t = JSON.parse(fs.readFileSync(TIMING_FILE));
  //   const row = t.lines.find(r => r.key === '<beat>');
  //   const chars = row.alignment.characters.join('');
  //   const idx = chars.toLowerCase().indexOf('<word>');
  //   row.alignment.starts[idx]
  // If the VO is ever regenerated (see the FROZEN warning above),
  // re-derive every constant below the same way.
  const HURT_AT = 9.0079;           // sensors: "...heat starts to hurt." — beat 2 trip
  const GRABS_AT = 12.2831;         // capsaicin: "...grabs those sensors..." — latch
  const NO_HEAT_AT = 15.9871;       // capsaicin: "No heat." — chili alarm trips anyway
  const READS_FIRE_AT = 17.9141;    // capsaicin: "...still reads fire." — flame flash
  const CAPSAICIN2_AT = 20.9805;    // remedy: "Capsaicin won't dissolve in it." (clause 2)
  const MILK_AT = 23.0005;          // remedy: "Milk works best." (clause 3)
  const ITS_PROTEINS_AT = 24.1035;  // remedy: "Its proteins pull..." (clause 4)
  const PULL_AT = 24.9285;          // remedy: "...pull capsaicin off..." — sweep peak
  const AND_TRIPS_AT = 13.4791;     // capsaicin: "...sensors and trips them..." — caption
                                     // re-chunk point (review: the old single
                                     // chunk "GRABS THOSE SENSORS AND TRIPS /
                                     // THEM" orphaned "them" onto its own line)

  // additional word anchors, for WORD_CAPTIONS chunk boundaries only
  // (derived the same way as the constants above)
  const IT_HACKS_AT = 1.591;        // hook: "...hot. It hacks your fire alarm."
  const THAT_TRIP_AT = 5.1759;      // sensors: "...sensors that trip at about..."
  const THE_POINT_AT = 7.6379;      // sensors: "...degrees, the point where..."
  const AT_NORMAL_AT = 14.4081;     // capsaicin: "...trips them at normal mouth..."
  const YOUR_BRAIN_AT = 16.7881;    // capsaicin: "...temperature. Your brain still..."
  const IT_CONVINCES_AT = 29.0943;  // close: "...burn you. It convinces..."

  // ---- SPOKEN CTA — a SEPARATE, separately-frozen clip (NOT part of the
  // main VO above — generated via `SR_VIDEO=why-does-spicy-food-feel-hot
  // node scripts/gen-cta-clip.mjs --text "..." --out cta.wav`, see that
  // script's own header for why this is deliberately outside tts.mjs's
  // frozen-VO flow). CLOSE_END_AT is B.close.end's real, frozen value
  // (31.1609 — the end of "...you're burning.", the main VO's actual last
  // word) restated as a constant here since this file's top-level consts
  // run before any per-render `B` exists.
  const CLOSE_END_AT = 31.1609;
  const CTA_AT = CLOSE_END_AT + 0.3;       // 31.4609 — starts 0.3s after the last VO word
  const CTA_DURATION = 1.9969;             // measured: ffprobe on audio/.../cta.wav
  const CTA_END = CTA_AT + CTA_DURATION;   // 33.4578
  // total render duration extended to fit the CTA + a short tail — see
  // CONFIG.extendDurationTo below (capture.mjs/rig.js's own additive
  // support for rendering past the frozen main VO's own timing.json
  // duration without re-running tts.mjs against it).
  const EXTEND_TO = CTA_END + 0.3;         // 33.7578

  const ESTIMATED_TIMING = (() => {
    const fps = 30;
    const est = (t) => Math.max(0.6, 0.32 + (t ? t.length : 0) * 0.055);
    const beats = {};
    let c = 0;
    VO.lines.forEach((l) => {
      const d = est(l.text);
      beats[l.beat] = { start: +c.toFixed(4), end: +(c + d).toFixed(4) };
      c += d + (l.gapAfter ?? 0) + (l.tail ?? 0);
    });
    return { fps, duration: +c.toFixed(4), beats, estimated: true };
  })();

  const CONFIG = {
    meta: {
      id: 'why-does-spicy-food-feel-hot',
      title: 'Why Does Spicy Food Feel Hot?',
      series: 'Science Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // renders EXTEND_TO seconds of frames (past the frozen main VO's own
    // timing.json duration, 32.1609s) to fit the spoken CTA below without
    // touching/regenerating that frozen VO — see capture.mjs/rig.js's own
    // extendDurationTo support and scripts/gen-cta-clip.mjs.
    extendDurationTo: EXTEND_TO,

    // spoken CTA — see the CTA_AT/CTA_DURATION comment above. `at` is
    // mixed into vo.wav (delayed, not replacing it) by scripts/mux.mjs;
    // frozen the same way as vo.frozen/frozenSha256 above, checked by
    // both build.mjs and mux.mjs (refuse on mismatch).
    cta: {
      text: 'Follow for more everyday science.',
      file: 'cta.wav',
      at: CTA_AT,
      frozen: true,
      frozenSha256: '6e1347c198437331e98b2dbc018d17e1ff20aab5733da1dd1ead33864a9e2736',
    },

    // dark background the beats 2-4 thermometer/sensor diagram (a pure
    // 2D/SVG overlay, no 3D body) sits on directly — full-bleed, same
    // "no inset card" treatment as the footage beats.
    scene: {
      background: 0x03040a,
      fov: 50,
      ambientColor: 0x1a2233,
      ambientIntensity: 0.4,
      lights: [
        { color: 0xff8a5c, intensity: 0.5, distance: 900, position: [80, 120, 140] },
        { color: 0xffd166, intensity: 0.22, distance: 900, position: [-100, -40, -80] },
      ],
      starfield: { seed: 3, layers: [] },
    },

    bloom: { strength: 0.32, radius: 0.4, threshold: 0.9 },

    // no 3D bodies — rig/capsaicin-thermometer-diagram.js is a pure 2D/SVG
    // DOM overlay (see overlays below), not a Three.js body.
    bodies: () => [],

    bursts: [],

    // no camera motion needed (nothing 3D on screen) — a neutral static
    // frame for the whole render. camera-rig.js's curve needs >=2
    // keyframes, so this duplicates the same pose at EXTEND_TO rather
    // than a single point.
    camera: {
      keyframes: () => [
        { t: 0, pos: [0, 20, 220], look: [0, 6, 0] },
        { t: EXTEND_TO, pos: [0, 20, 220], look: [0, 6, 0] },
      ],
    },

    tweens: () => [],

    // rig/heat-title-overlay.js (hook big text + heat-shimmer),
    // rig/capsaicin-thermometer-diagram.js (beats 2-4's sensor/
    // thermometer mechanism + the water/milk/sweep cut list) and the
    // footage panels below are all wired in.
    overlays: (B) => {
      return [
        {
          type: 'photoPanel',
          start: B.hook.start, end: B.sensors.start, fade: 0.06,
          src: 'assets/broll/spicy-hook-flinch.webm',
          fullBleed: true,
          // no `title` opt here — the big hook headline is the separate
          // rig/heat-title-overlay.js entry below, stacked on top, so
          // this shared photo-panel.js file needed no changes at all.
          loop: false,
          dim: 0.15, vignette: 0.3,
        },
        // Checkpoint 3 — rig/heat-title-overlay.js: big hook headline
        // (fontSize 120, >=2x the tickle Short's 54px title) + a
        // continuous, already-moving heat-shimmer, stacked over the
        // flinch footage above. fadeOutAt mirrors photo-panel.js's own
        // titleFadeOutAt convention (tickle's hook: title clears at 2.5s
        // while footage keeps playing to the cut).
        {
          type: 'heatTitleOverlay',
          start: B.hook.start, end: B.sensors.start, fade: 0.1,
          fadeOutAt: 2.5,
          text: "YOUR TONGUE THINKS IT'S ON FIRE",
        },
        {
          type: 'photoPanel',
          // end extended from B.close.end+1.0 to EXTEND_TO to cover the
          // spoken CTA tail too (6.5s of real motion available in this
          // clip; EXTEND_TO uses 33.7578-27.3993=6.3585s of it — still
          // real motion the whole way, no freeze).
          start: B.close.start, end: EXTEND_TO, fade: 0.08,
          // Backup Slot D (different person, Pexels 8448098) — the
          // original plan (reuse 5741338's own laugh tail) only had 0.08s
          // of real motion left after its peak, nowhere near beat 5's
          // ~4.76s window, so it would have been a >1.0s freeze-frame
          // (review caught this). This clip has 6.5s of continuous real
          // smiling/eating motion covering the whole beat with margin —
          // no freeze anywhere. Grade baked into the file (see
          // assets/spicy/LICENSES.md) to match this video's exposure —
          // NO crop (a first pass cropped in, but the source has no 4K
          // variant, so that upscaled an already-1080p clip and read
          // visibly softer than the hook at 1:1 pixels on review;
          // reverted to native res, dark background handled by dim/
          // vignette below instead).
          src: 'assets/broll/spicy-payoff-relief.webm',
          fullBleed: true,
          loop: false,
          dim: 0.15, vignette: 0.3,
        },
        // ---- BEAT 2 (sensors) — rig/capsaicin-thermometer-diagram.js,
        // mode 'alarm'. End extended to B.capsaicin.start (not
        // B.sensors.end) to swallow the 0.35s VO gap — same "no black
        // flash in the gap" fix the tickle Short's own beat 2 used.
        {
          type: 'capsaicinThermometerDiagram',
          mode: 'alarm',
          start: B.sensors.start, end: B.capsaicin.start, fade: 0.08,
          tripAt: HURT_AT,
        },
        // ---- BEAT 3 (capsaicin) — mode 'compare'. End extended to
        // B.remedy.start (same gap-fix pattern).
        {
          type: 'capsaicinThermometerDiagram',
          mode: 'compare',
          start: B.capsaicin.start, end: B.remedy.start, fade: 0.08,
          grabsAt: GRABS_AT, noHeatAt: NO_HEAT_AT, readsFireAt: READS_FIRE_AT,
        },
        // ---- BEAT 4 (remedy) — word-timestamp-keyed cut list (per
        // review): footage B (water) -> diagram 'stuck' (water fails) ->
        // footage C (milk) -> diagram 'sweep' (milk works). Each cut lands
        // exactly on its own clause's real word timestamp, so the visual
        // changes the instant the matching word is spoken, never early.
        {
          type: 'photoPanel',
          // fade tightened to 0.02 (review: "hard cuts" at every beat-4
          // transition — photo-panel.js's fade is symmetric, extending
          // BEFORE start and AFTER end, so a larger fade here would still
          // be visibly cross-fading into/out of the adjacent diagram shot)
          start: B.remedy.start, end: CAPSAICIN2_AT, fade: 0.02,
          // -trim (not the raw archival file): the untrimmed clip's first
          // ~1.8s is her reaching for the glass, eyes closed, not yet
          // drinking — checkpoint 4 review caught this beat showing a
          // static reach instead of "gulping." Trimmed to start exactly
          // where she's already mid-drink (see assets/spicy/LICENSES.md).
          src: 'assets/broll/spicy-water-drink-trim.webm',
          fullBleed: true,
          loop: false,
          dim: 0.15, vignette: 0.3,
        },
        {
          type: 'capsaicinThermometerDiagram',
          mode: 'stuck',
          start: CAPSAICIN2_AT, end: MILK_AT, fade: 0.02,
          // plain "X" not the ✗ unicode glyph — checkpoint 4 review found
          // "Arial Black" renders ✗ via a mismatched fallback font (reads
          // as a stray italic character); "X" is unambiguous in every font.
          label: 'WATER X',
        },
        {
          type: 'photoPanel',
          start: MILK_AT, end: ITS_PROTEINS_AT, fade: 0.02,
          src: 'assets/broll/spicy-milk-pour.webm',
          fullBleed: true,
          loop: false,
          dim: 0.15, vignette: 0.3,
        },
        // end extended to B.close.start (gap-fix pattern) — swallows the
        // 0.3s VO gap before beat 5's own footage panel takes over.
        {
          type: 'capsaicinThermometerDiagram',
          mode: 'sweep',
          start: ITS_PROTEINS_AT, end: B.close.start, fade: 0.02,
          pullAt: PULL_AT,
          label: 'MILK ✓',
        },
      ];
    },

    // word-synced, phrase-chunked captions across ALL FIVE beats (review
    // reversed the earlier plan to suppress narration entirely on beats
    // 3-4): the diagram's own labels ("43°C"/"37°C", REAL HEAT/CHILI,
    // WATER X/MILK ✓) are just numbers and one-word states — they don't
    // carry the sentence meaning ("won't dissolve," "reads fire"), which
    // muted viewers still need as captions. Every chunk boundary below is
    // a REAL word timestamp from the frozen VO's alignment (never an
    // estimate), so no text ever appears before it's spoken. Positioned
    // in the bottom 10% band (opts.bottom) — the diagram's own lowest
    // labels sit no further down than ~78% of frame height even at max
    // push-in (checked against rig/capsaicin-thermometer-diagram.js's
    // own coordinates), leaving a clear gap; confirmed with no overlap on
    // rendered stills (see Checkpoint 5).
    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: (B) => [
        // beat 1 (hook)
        { start: B.hook.start, end: IT_HACKS_AT, text: "Chili isn't actually hot." },
        { start: IT_HACKS_AT, end: B.sensors.start, text: 'It hacks your fire alarm.' },
        // beat 2 (sensors)
        { start: B.sensors.start, end: THAT_TRIP_AT, text: 'Your tongue has heat sensors' },
        { start: THAT_TRIP_AT, end: THE_POINT_AT, text: 'that trip at about 43 degrees,' },
        { start: THE_POINT_AT, end: B.capsaicin.start, text: 'the point where heat starts to hurt.' },
        // beat 3 (capsaicin) — chunk boundaries double as the diagram's
        // own keyed moments (GRABS_AT/NO_HEAT_AT), so the caption changes
        // exactly when the visual does.
        { start: B.capsaicin.start, end: GRABS_AT, text: 'Capsaicin, the chemical in chili,' },
        // re-chunked (was one "grabs those sensors and trips them" chunk
        // that orphaned "them" onto its own wrapped line at this font
        // size) — split on the real word timestamp for "and trips them."
        { start: GRABS_AT, end: AND_TRIPS_AT, text: 'grabs those sensors' },
        { start: AND_TRIPS_AT, end: AT_NORMAL_AT, text: 'and trips them' },
        { start: AT_NORMAL_AT, end: NO_HEAT_AT, text: 'at normal mouth temperature.' },
        { start: NO_HEAT_AT, end: YOUR_BRAIN_AT, text: 'No heat.' },
        { start: YOUR_BRAIN_AT, end: B.remedy.start, text: 'Your brain still reads fire.' },
        // beat 4 (remedy) — same 4 clause boundaries as the footage/
        // diagram cut list, so caption and visual change together.
        { start: B.remedy.start, end: CAPSAICIN2_AT, text: "That's why water barely helps." },
        { start: CAPSAICIN2_AT, end: MILK_AT, text: "Capsaicin won't dissolve in it." },
        { start: MILK_AT, end: ITS_PROTEINS_AT, text: 'Milk works best.' },
        { start: ITS_PROTEINS_AT, end: B.close.start, text: 'Its proteins pull capsaicin off your tongue.' },
        // beat 5 (close)
        { start: B.close.start, end: IT_CONVINCES_AT, text: "So chili doesn't burn you." },
        { start: IT_CONVINCES_AT, end: B.close.end, text: "It convinces your nerves you're burning." },
        // spoken CTA — synced to the actual generated clip's real timing
        // (CTA_AT/CTA_END above), not the old B.close.end-relative guess.
        { start: CTA_AT, end: CTA_END, text: 'Follow for more everyday science.' },
      ],
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
