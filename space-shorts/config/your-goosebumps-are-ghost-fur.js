/*
 * VO CONFIG (TTS-generation only) — "Your Goosebumps Are Ghost Fur".
 *
 * This config exists SOLELY to drive the shared `npm run tts` pipeline
 * (scripts/tts.mjs) so ElevenLabs generation, timing measurement, and
 * vo.wav concatenation are reused unchanged rather than reimplemented.
 * The video itself is NOT rendered through the 3D rig (rig/rig.js) —
 * it's a standalone 2D project at goosebumps-2d/, same pattern as
 * deep-blue-2d/ (which used the-day-a-computer-beat-the-world-chess-
 * champion.js the same way). tts.mjs only reads CONFIG.vo and
 * CONFIG.render.fps, so nothing else is needed here.
 *
 * Output: audio/your-goosebumps-are-ghost-fur/vo.wav +
 * config/your-goosebumps-are-ghost-fur.timing.json — copied into
 * goosebumps-2d/audio/ (vo.wav, vo.timing.json) after generation.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same
 * provider/model as the chess Short (the-day-a-computer-beat-the-world-
 * chess-champion.js) and why-do-your-fingers-wrinkle-in-water-footage.js.
 *
 * VO WORDING IS FROZEN (brief's exact script) — every line below is a
 * verbatim substring of the brief, only split at existing sentence/comma
 * boundaries into shorter TTS calls for tighter caption sync (same
 * "multiple lines per beat" mechanism every other config uses). No word
 * added, removed, or reordered.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    // Gaps bumped up from the first pass (+0.4s each, tail +0.8s): the
    // real ElevenLabs "Tony" take ran 32.96s — under the 36-40s target
    // (not over the 42s hard-stop, so no wording change needed). Padding
    // silence between beats is the correct lever here (brief: "never
    // speed up the audio" — this doesn't touch playback rate or wording,
    // just rest between lines), landing at ~37s.
    lines: [
      { beat: 'hook', text: "Goosebumps are your body trying to fluff up fur you don't have.", gapAfter: 0.8 },

      { beat: 'mechanism', text: 'Almost every hair has its own tiny muscle.', gapAfter: 0.58 },
      { beat: 'mechanism', text: 'Cold or fear fires a nerve, the muscle pulls, and the hair stands up.', gapAfter: 0.8 },

      { beat: 'why', text: 'On a furry animal, that traps warm air.', gapAfter: 0.8 },

      { beat: 'data', text: 'And you have about as many hair follicles as a chimp.', gapAfter: 0.62 },
      { beat: 'data', text: 'Yours just grow tiny hairs.', gapAfter: 0.8 },

      { beat: 'twist', text: 'In 2020, Harvard scientists found that in mice,', gapAfter: 0.56 },
      { beat: 'twist', text: 'the same nerve also wakes the stem cells that grow new hair.', gapAfter: 0.8 },

      { beat: 'close', text: 'So your goosebumps may not be useless after all.', gapAfter: 0.62 },
      { beat: 'close', text: 'Follow for more.', gapAfter: 0.0, tail: 1.4 },
    ],
  };

  global.SR_CONFIG = {
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
  };
})(window);
