/*
 * VIDEO CONFIG — "Why your voice sounds weird on recordings". See
 * PRODUCTION_STANDARDS.md. Structural template: config/yawn.js (full-bleed
 * real footage via rig/photo-panel.js, one diagram overlay for the
 * mechanism beats, word-synced caption chunks, seamless loop).
 *
 * VO IS FROZEN as of the take in config/own-voice.timing.json +
 * audio/own-voice/vo.wav (approved script 2026-10-02; gaps re-laid out
 * with `tts.mjs --reuse-clips`, no re-synthesis). Every word-sync constant
 * below is read off that take's real ElevenLabs alignment
 * (timing.json lines[].alignment). Do not re-run `npm run tts` without
 * re-deriving them — tts.mjs refuses without --force-tts.
 *
 * LOOP: the last rendered frame is pixel-identical to frame 0. Both show
 * frame 0 of assets/broll/own-voice-hook.webm (see the loop-frame overlay);
 * the B6 tail clip (own-voice-loop-end.webm) is the 24 frames immediately
 * before it in the same slowed render, and neither frame carries a caption.
 * padAudioToFrames keeps that last frame in the mp4.
 *
 * Footage (Pexels, no attribution required — assets/own-voice/CREDITS.md),
 * all pre-cropped to 1080x1920 VP9 @ 30 fps (Chromium has no H.264 decoder):
 *   own-voice-loop-end.webm / own-voice-hook.webm
 *       Pexels 5588113, slowed to 0.6x with ffmpeg minterpolate (mci, motion-
 *       compensated) -> 139 frames; frames 0..23 / 24..138. The hook freezes
 *       on its last (grimace) frame for the rest of B1, with a slow push-in.
 *   own-voice-mic.webm         Pexels 6963831 (2732x1440 rendition), 0-1.8 s,
 *                              crop 810x1440 centre. Replaces 7120158, whose
 *                              phone shows a recognisably Telegram-style chat UI.
 *   own-voice-headphones.webm  Pexels 9130472, 2.0-8.6 s
 *   own-voice-cta.webm         Pexels 5321800, 1.0-6.8 s, crop 1215x2160 @ x 1082
 *
 * New rig module: rig/voice-paths.js (B2-B4 diagram).
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same provider/model/
 * voiceSettings as yawn, speed 1.0.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN — sha256(audio/own-voice/vo.wav) BEFORE scripts/sfx.mjs mixes
    // cues in (sfx.mjs keeps that pristine take as vo.wav.orig).
    frozen: true,
    frozenSha256: '335dcd0b4503985b244fa58694c140c77cd868a2f6c782026433c0eacbc03ebb',
    // approved script (2026-10-02), verbatim. B1 is split in two lines so
    // the "hello" voice-memo SFX lands in a clean gap after "Play it back."
    lines: [
      { beat: 'hook', text: 'Record yourself saying hello. Play it back.', gapAfter: 1.15 },
      { beat: 'hook', text: "Cringe? Here's why.", gapAfter: 0.6 },
      { beat: 'twoWays', text: 'You hear your own voice two ways: through the air, and through your skull.', gapAfter: 0.6 },
      { beat: 'bass', text: 'Your skull adds extra bass, so in your head, you sound deeper.', gapAfter: 0.6 },
      { beat: 'air', text: 'A recording only catches the air part.', gapAfter: 0.9 },
      { beat: 'others', text: "That thinner voice is the one everyone else knows. You're the only one used to the deep version.", gapAfter: 0.7 },
      { beat: 'cta', text: 'So be honest. Do you hate your voice on recordings? Yes or no, in the comments.', gapAfter: 0, tail: 1.2 },
    ],
  };

  const FPS = 30;
  const FRAMES = 946;                           // timing.json frames (31.52 s)
  const DURATION = 31.52;
  const LAST_FRAME_T = (FRAMES - 1) / FPS;      // 31.5 — the frame that must equal frame 0
  const TAIL_FRAMES = 24;                       // own-voice-loop-end.webm length
  const TAIL_START = (FRAMES - 1 - TAIL_FRAMES) / FPS; // 30.70 (frame 921)

  // ---- WORD ANCHORS — real word starts (absolute seconds) from timing.json ----
  const BACK_END = 3.02;      // hook_1: "...Play it back." ends -> hello SFX
  const AIR_AT = 9.05;        // twoWays: "through the air,"
  const SKULL_AT = 9.90;      // twoWays: "through your skull" (2nd "through" 9.60, "your" 9.90)
  const BASS_AT = 12.73;      // bass: "extra bass,"
  const ONLY_AT = 16.50;      // air: "only catches the air part"
  const AIR_WORD_AT = 17.38;  // air: "air part." -> cut to the mic shot

  // ---- PATH ANIMATION CUES (also the whoosh SFX times) ----
  const AIR_DRAW = AIR_AT - 0.1;
  const BONE_DRAW = SKULL_AT - 0.15;
  const BONE_FADE = ONLY_AT - 0.05;

  // ---- CAPTIONS — word-synced chunks on phrase boundaries, from the real
  // alignment. Starts at a cut get +0.12s so the pop lands on a settled frame.
  const WORD_CAPTIONS = [
    // hook (frame 0 carries no caption — loop frame)
    { text: 'Record yourself', start: 0.12, end: 0.82 },
    { text: 'saying hello.', start: 0.85, end: 1.75 },
    { text: 'Play it back.', start: 1.93, end: 3.10 },
    { text: 'Cringe?', start: 4.17, end: 4.84 },
    { text: "Here's why.", start: 4.88, end: 5.85 },
    // twoWays
    { text: 'You hear your own voice', start: 6.47, end: 7.68 },
    { text: 'two ways:', start: 7.73, end: 8.52 },
    { text: 'through the air,', start: 8.60, end: 9.35 },
    { text: 'and through your skull.', start: 9.37, end: 10.98 },
    // bass
    { text: 'Your skull adds extra bass,', start: 11.55, end: 13.12 },
    { text: 'so in your head,', start: 13.18, end: 14.02 },
    { text: 'you sound deeper.', start: 14.10, end: 15.22 },
    // air
    { text: 'A recording only catches', start: 15.77, end: 17.24 },
    { text: 'the air part.', start: 17.27, end: 18.15 },
    // others (cut at 18.99)
    { text: 'That thinner voice', start: 19.11, end: 20.03 },
    { text: 'is the one', start: 20.06, end: 20.57 },
    { text: 'everyone else knows.', start: 20.60, end: 21.78 },
    { text: "You're the only one", start: 21.85, end: 22.78 },
    { text: 'used to the deep version.', start: 22.83, end: 24.58 },
    // cta (cut at 25.22) — last cue clears well before the loop tail (30.70)
    { text: 'So be honest.', start: 25.34, end: 26.26 },
    { text: 'Do you hate your voice', start: 26.31, end: 27.30 },
    { text: 'on recordings?', start: 27.33, end: 28.12 },
    { text: 'Yes or no,', start: 28.16, end: 29.20 },
    { text: 'in the comments.', start: 29.23, end: 30.30 },
  ];

  // shared look for the hook panel and the final loop-frame panel — the
  // loop frame must match frame 0 exactly (both at their own start, so
  // the push-in is at scale 1 on both)
  const HOOK_LOOK = { fullBleed: true, dim: 0, vignette: 0.2, loop: false };

  const CONFIG = {
    meta: { id: 'own-voice', title: 'Why Your Voice Sounds Weird on Recordings', series: 'Science Shorts' },
    render: { width: 1080, height: 1920, fps: FPS },
    vo: VO,
    // keep the final (loop) frame — see scripts/mux.mjs padAudioToFrames
    padAudioToFrames: true,

    // dark scene behind the diagram beats; footage beats are opaque panels
    scene: {
      background: 0x03040a,
      fov: 50,
      ambientColor: 0x1a2233,
      ambientIntensity: 0.4,
      starfield: { seed: 7, layers: [] },
    },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    bodies: [],
    bursts: [],
    // no 3D content — static camera (camera-rig needs >= 2 keyframes)
    camera: { keyframes: () => [{ t: 0, pos: [0, 0, 200], look: [0, 0, 0] }, { t: DURATION + 1, pos: [0, 0, 200], look: [0, 0, 0] }] },
    tweens: () => [],

    overlays: (B) => [
      // B1 — calm selfie -> cringe (slowed 0.6x), then holds the grimace
      Object.assign({ type: 'photoPanel', start: 0, end: B.twoWays.start, fade: 0.06,
        src: 'assets/broll/own-voice-hook.webm', videoPushIn: 0.06 }, HOOK_LOOK),
      // B2-B4 — voice paths diagram; AIR draws on "air", BONE on "skull",
      // bass emphasis on "bass", BONE fades on "only catches the air part"
      {
        type: 'voicePathsDiagram', start: B.twoWays.start, end: AIR_WORD_AT, fade: 0.08,
        airAt: AIR_DRAW, boneAt: BONE_DRAW, drawDur: 0.9,
        bassAt: BASS_AT - 0.1, boneFadeAt: BONE_FADE, boneFadeDur: 0.6,
      },
      // B4 — cut to a phone recording the voice on "air part."
      { type: 'photoPanel', start: AIR_WORD_AT, end: B.others.start, fade: 0.06,
        src: 'assets/broll/own-voice-mic.webm', fullBleed: true, vignette: 0.2, videoPushIn: 0.04, loop: false },
      // B5 — smiling, headphones
      { type: 'photoPanel', start: B.others.start, end: B.cta.start, fade: 0.06,
        src: 'assets/broll/own-voice-headphones.webm', fullBleed: true, vignette: 0.2, loop: false },
      // B6 — man recording a voice message
      { type: 'photoPanel', start: B.cta.start, end: TAIL_START, fade: 0.06,
        src: 'assets/broll/own-voice-cta.webm', fullBleed: true, vignette: 0.2, loop: false },
      // B6 tail — the 24 slowed frames right before the hook's frame 0
      Object.assign({ type: 'photoPanel', start: TAIL_START, end: LAST_FRAME_T - 0.5 / FPS, fade: 0.06,
        src: 'assets/broll/own-voice-loop-end.webm', videoPushIn: 0 }, HOOK_LOOK),
      // loop frame — the final frame shows frame 0 of the hook file itself
      Object.assign({ type: 'photoPanel', start: LAST_FRAME_T - 0.5 / FPS, end: DURATION + 1, fade: 0.001,
        // no push-in: this panel starts half a frame early, so any push-in
        // would already be >1 on the last frame; the hook is at exactly 1 on frame 0
        src: 'assets/broll/own-voice-hook.webm', videoPushIn: 0 }, HOOK_LOOK),
    ],

    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: () => WORD_CAPTIONS,
    },
  };

  // exposed for the build's SFX step
  CONFIG.sfxCues = { hello: BACK_END + 0.08, whooshes: [AIR_DRAW, BONE_DRAW, BONE_FADE] };

  global.SR_CONFIG = CONFIG;
})(window);
