/*
 * VIDEO CONFIG — "Why Do Your Fingers Wrinkle in Water?" (FOOTAGE variant)
 * See PRODUCTION_STANDARDS.md. Sibling of why-do-your-fingers-wrinkle-in-
 * water-3d.js — SAME shared frozen VO (identical words AND identical
 * timing, not regenerated — see config/why-do-your-fingers-wrinkle-in-
 * water.js for how it was generated once and copied here), so the ONLY
 * thing that differs between the two videos is production method: this
 * one is real Pexels footage (photoPanel) for the human beats + a new
 * purpose-built 2D/SVG cutaway diagram for the mechanism beat, instead of
 * the 3D build's procedural hand+water rig.
 *
 * HYBRID FORMAT, same pattern as why-cant-you-tickle-yourself.js /
 * why-does-spicy-food-feel-hot.js: real footage (assets/broll/wrinkle-*)
 * for hook/cold_open/close, rig/finger-cutaway-diagram.js (this Short's
 * ONE new module — see its own header) for the mechanism beat's vessel/
 * groove cutaway, rig/atp-comparison-diagram.js (unchanged, same
 * component as the 3D variant) for the data beat's chart.
 *
 * WORD-SYNC — REAL, via FORCED ALIGNMENT, not ElevenLabs wordTimestamps:
 * the shared VO was generated WITHOUT vo.wordTimestamps (see why-do-your-
 * fingers-wrinkle-in-water.js), so the 3D variant's own beat-level sync
 * would match exactly — and regenerating now to add word timestamps is
 * exactly what "reuse the exact same frozen audio" forbids. Word-level
 * timing was instead derived by running a local Whisper model
 * (`@xenova/transformers`, `Xenova/whisper-base.en`, pure JS/ONNX, no
 * Python, no network call to any TTS provider) against the ALREADY-FROZEN
 * audio/why-do-your-fingers-wrinkle-in-water-footage/vo.wav — read-only;
 * the wav and its frozenSha256 are untouched. The model's own transcript
 * matched the known script almost exactly (one mishearing, "pruney" ->
 * "pruning" — expected, corrected using the KNOWN word since we already
 * know exactly what was said; forced alignment only needed for the TIMING,
 * not the text). WORD_CAPTIONS below are 2-4(-6) word phrase chunks built
 * from those real timestamps, chunk boundaries on natural phrase/sentence
 * breaks — same convention as why-cant-you-tickle-yourself.js's own
 * WORD_CAPTIONS. To re-derive if the shared VO is ever intentionally
 * replaced: convert vo.wav to 16kHz mono f32 PCM (ffmpeg), run it through
 * the same pipeline with `return_timestamps: 'word'`, re-chunk.
 *
 * NO REGENERATION GUARD: this config's `vo.frozen`/`frozenSha256` matches
 * the shared source exactly (byte-identical audio file, copied not
 * resynthesized) — scripts/tts.mjs will refuse to run against this config
 * without --force-tts, same protection as every frozen VO in this repo.
 *
 * FOOTAGE SOURCING — see assets/wrinkle/LICENSES.md for full sourcing,
 * rejected-candidate notes, and in/out points.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    frozen: true,
    frozenSha256: '030656255810ea0967898133765d42e756efe970eeb7edeeecd8d306c2c644a1',
    lines: [
      { beat: 'hook', text: "Your fingers don't wrinkle from water. Your nervous system does it on purpose.", gapAfter: 0.2 },
      { beat: 'cold_open', text: "It's not your skin soaking up water. It's a signal from your brain, triggered within minutes of getting wet.", gapAfter: 0.2 },
      { beat: 'mechanism', text: 'Nerves trigger blood vessels under your skin to narrow. That pulls the skin down in specific spots, forming channels — like tire treads.', gapAfter: 0.2 },
      { beat: 'data', text: "One study found wrinkled fingers moved wet objects about 12% faster than smooth ones. Later research couldn't repeat it — so this part's still debated.", gapAfter: 0.2 },
      { beat: 'close', text: "So next time you're pruney from the bath, it's not damage. It's your nervous system building rain treads, on purpose.", gapAfter: 0.0, tail: 0.4 },
    ],
  };

  // ---- real word anchors (forced-alignment output, see header) used to
  // drive the mechanism diagram / data chart beats on the actual spoken
  // word, not a beat-proportional guess.
  const NARROW_END_AT = 14.22;     // mechanism: "...to narrow." ends
  const PULLS_START_AT = 14.26;    // mechanism: "That pulls the skin down..."
  const TREADS_END_AT = 20.02;     // mechanism: "...like tire treads." ends
  const ONES_END_AT = 26.16;       // data: "...than smooth ones." ends — chart reveal lands here

  // ---- WORD_CAPTIONS — 2-4(-6) word phrase chunks, real timestamps from
  // forced alignment (see header). "pruney" corrected from the model's
  // "pruning" mishearing — timestamp is real, spelling is the known script.
  const WORD_CAPTIONS = {
    hook: [
      { text: "Your fingers don't wrinkle", start: 0, end: 1.0 },
      { text: 'from water.', start: 1.0, end: 1.92 },
      { text: 'Your nervous system', start: 2.1, end: 2.84 },
      { text: 'does it on purpose.', start: 2.84, end: 4.46 },
    ],
    cold_open: [
      { text: "It's not your skin", start: 4.56, end: 5.56 },
      { text: 'soaking up water.', start: 5.56, end: 6.86 },
      { text: "It's a signal", start: 6.9, end: 7.46 },
      { text: 'from your brain,', start: 7.46, end: 8.64 },
      { text: 'triggered within minutes', start: 9.04, end: 9.64 },
      { text: 'of getting wet.', start: 9.64, end: 10.72 },
    ],
    mechanism: [
      { text: 'Nerves trigger blood vessels', start: 11.0, end: 12.38 },
      { text: 'under your skin', start: 12.38, end: 13.3 },
      { text: 'to narrow.', start: 13.3, end: NARROW_END_AT },
      { text: 'That pulls the skin', start: PULLS_START_AT, end: 15.16 },
      { text: 'down in specific spots,', start: 15.16, end: 16.88 },
      { text: 'forming channels', start: 17.22, end: 17.52 },
      { text: 'like tire treads.', start: 17.52, end: TREADS_END_AT },
    ],
    data: [
      { text: 'One study found', start: 20.04, end: 20.9 },
      { text: 'wrinkled fingers moved', start: 20.9, end: 22.38 },
      { text: 'wet objects about 12%', start: 22.38, end: 24.48 },
      { text: 'faster than smooth ones.', start: 24.48, end: ONES_END_AT },
      { text: "Later research couldn't repeat it,", start: 26.44, end: 27.88 },
      { text: "so this part's", start: 27.88, end: 28.9 },
      { text: 'still debated.', start: 28.9, end: 30.06 },
    ],
    close: [
      { text: 'So next time', start: 30.32, end: 31.16 },
      { text: "you're pruney from the bath,", start: 31.16, end: 32.7 },
      { text: "it's not damage.", start: 32.7, end: 33.74 },
      { text: "It's your nervous system", start: 33.84, end: 34.68 },
      { text: 'building rain treads', start: 34.68, end: 35.96 },
      { text: 'on purpose.', start: 35.96, end: 37.3 },
    ],
  };

  const CONFIG = {
    meta: {
      id: 'why-do-your-fingers-wrinkle-in-water-footage',
      title: 'Why Do Your Fingers Wrinkle in Water? (Footage)',
    },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,

    scene: {
      background: 0x05070a, fov: 50,
      ambientColor: 0x1a2028, ambientIntensity: 0.3,
      lights: [{ color: 0xffffff, intensity: 0.2, distance: 400, position: [0, 40, 40] }],
      starfield: { seed: 1, layers: [] },
    },
    bloom: { strength: 0.2, radius: 0.4, threshold: 0.95 },
    // no 3D bodies — every beat is either real footage or a 2D overlay
    bodies: [],
    bursts: [],

    // static camera — nothing 3D is ever on screen behind the overlays,
    // so there is nothing for it to move across. Every prior footage-
    // heavy config (tickle/spicy) does the same.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 0, 100], look: [0, 0, 0] },
        { t: B.close.end + 0.4, pos: [0, 0, 100], look: [0, 0, 0] },
      ],
    },
    tweens: () => [],

    overlays: (B) => [
      // ---- HOOK + COLD_OPEN — one continuous footage panel. The VO's
      // mechanism CLAIM ("it's a signal from your brain") doesn't have
      // matching footage of its own, so the hook's hand-in-water shot
      // just keeps playing under it (same "footage covers the explaining
      // beat too" pattern tickle/spicy use) — a hard cut only happens
      // when the visual actually needs to change, at mechanism.start.
      {
        type: 'photoPanel',
        start: B.hook.start, end: B.mechanism.start, fade: 0.06,
        src: 'assets/broll/wrinkle-hook-splash.webm',
        fullBleed: true, loop: false, dim: 0.1, vignette: 0.25,
      },
      // ---- MECHANISM — new 2D cutaway diagram (no footage exists for
      // this). Vessel narrows across "Nerves trigger... to narrow"
      // (finishing exactly on NARROW_END_AT), then grooves spread across
      // "That pulls the skin down... tire treads" (PULLS_START_AT ->
      // TREADS_END_AT) — real word anchors from forced alignment, not a
      // proportional guess.
      {
        type: 'fingerCutawayDiagram',
        start: B.mechanism.start, end: B.data.start, fade: 0.08,
        constrictAt: B.mechanism.start,
        constrictDur: NARROW_END_AT - B.mechanism.start,
        grooveAt: PULLS_START_AT,
        grooveDur: TREADS_END_AT - PULLS_START_AT,
        nerveSpeed: 0.8,
      },
      // ---- DATA — same chart component as the 3D variant, corrected
      // 12% figure + citation (see assets/wrinkle/LICENSES.md). No hand
      // to keep visible behind it here (there's no 3D body in this
      // config) — the card is simply the full visual for this beat, same
      // as tickle/spicy's own chart-only beats.
      {
        type: 'atpComparisonDiagram',
        start: B.data.start, end: B.close.start, fade: 0.08,
        title: 'GRIP ON WET OBJECTS',
        // decimals:2 (not 1) — at 1 decimal, 1.12x rounds to "1.1x", which
        // reads as +10% against the VO's spoken "12% faster" (caught on
        // the camera/cut check render).
        style: 'bar', unit: '×', decimals: 2,
        items: [
          { key: 'smooth', label: 'SMOOTH', color: '#8899aa' },
          { key: 'wrinkled', label: 'WRINKLED', color: '#5fd0c0' },
        ],
        // reveal lands exactly on "...than smooth ones." (ONES_END_AT,
        // real word anchor), not a proportional guess
        keyframes: [
          { at: 0, values: { smooth: 1.0, wrinkled: 1.0 } },
          { at: ONES_END_AT - B.data.start, values: { smooth: 1.0, wrinkled: 1.12 } },
        ],
        callout: { text: 'KAREKLAS ET AL., 2013', at: ONES_END_AT - B.data.start + 0.2 },
      },
      // ---- CLOSE — hand emerging from water, held up
      {
        type: 'photoPanel',
        start: B.close.start, end: B.close.end + 0.4, fade: 0.06,
        src: 'assets/broll/wrinkle-close-emerge.webm',
        fullBleed: true, loop: false, dim: 0.05, vignette: 0.2,
      },
    ],

    captions: {
      opts: { size: 42, bottom: '10%' },
      cues: () => [].concat(
        WORD_CAPTIONS.hook, WORD_CAPTIONS.cold_open, WORD_CAPTIONS.mechanism,
        WORD_CAPTIONS.data, WORD_CAPTIONS.close
      ),
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
