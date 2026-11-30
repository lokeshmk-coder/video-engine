/*
 * SHARED VO SOURCE — NOT a renderable video config. This file exists only
 * so `scripts/tts.mjs` has a `config/<id>.js` to load when generating the
 * ONE canonical VO shared by why-do-your-fingers-wrinkle-in-water-3d.js
 * (a fully procedural 3D hand/water rig) and why-do-your-fingers-wrinkle-
 * in-water-footage.js (a real-footage build, not yet built) — same 5-beat
 * script, same voice, so the ONLY difference between the two videos is
 * production method, not words or timing.
 *
 * SUPERSEDES an earlier single-video build under this same id (previous
 * session): that config had its own frozen VO with different wording
 * (coldOpen/cta beat names, a differently-hedged data line). This file
 * intentionally overwrites that — the single-video plan was replaced by
 * the -3d/-footage split per the user's direction. out/why-do-your-
 * fingers-wrinkle-in-water.mp4 (the old shipped render) is left alone; it
 * just no longer corresponds to any live config.
 *
 * WHY SHARED, NOT PER-CONFIG: scripts/lib/common.mjs hardcodes
 * AUDIO_DIR = audio/<CONFIG_ID> and TIMING_FILE = config/<CONFIG_ID>.timing.json
 * off the SR_VIDEO env var — there's no way for two differently-named
 * configs to point at one physical audio directory without editing that
 * shared script. Rather than touch a file every config depends on, the VO
 * is generated ONCE here, then the resulting audio/why-do-your-fingers-
 * wrinkle-in-water/ + timing.json are byte-for-byte COPIED into each
 * variant's own expected path (audio/why-do-your-fingers-wrinkle-in-
 * water-3d/, audio/why-do-your-fingers-wrinkle-in-water-footage/) with the
 * SAME frozenSha256 in both configs. Same bytes everywhere == identical
 * timing everywhere, which is the actual requirement — "somewhere both
 * configs can reference" is satisfied by THIS directory being the source
 * of truth for both copies, not by both configs literally reading one file
 * at runtime.
 *
 * To regenerate: edit the lines below, run
 *   SR_VIDEO=why-do-your-fingers-wrinkle-in-water node scripts/tts.mjs --force-tts
 * then re-copy audio/why-do-your-fingers-wrinkle-in-water/{vo.wav,*.wav}
 * and config/why-do-your-fingers-wrinkle-in-water.timing.json into BOTH
 * variant paths, and update BOTH configs' frozenSha256.
 */
(function (global) {
  const CONFIG = {
    meta: {
      id: 'why-do-your-fingers-wrinkle-in-water',
      title: 'Why Do Your Fingers Wrinkle in Water? (SHARED VO SOURCE — not a video)',
    },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: {
      provider: 'elevenlabs',
      voice: 'Tony',
      voiceId: '1OaX9RPWpMIJElNXQlIp',
      modelId: 'eleven_multilingual_v2',
      voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
      lines: [
        { beat: 'hook', text: "Your fingers don't wrinkle from water. Your nervous system does it on purpose.", gapAfter: 0.2 },
        { beat: 'cold_open', text: "It's not your skin soaking up water. It's a signal from your brain, triggered within minutes of getting wet.", gapAfter: 0.2 },
        { beat: 'mechanism', text: 'Nerves trigger blood vessels under your skin to narrow. That pulls the skin down in specific spots, forming channels — like tire treads.', gapAfter: 0.2 },
        // FACT FLAG: corrected figure (12%, Kareklas et al. 2013, Biology
        // Letters — verified via web search) + the debated-replication
        // clause both already baked into the wording; do not soften or
        // re-harden without asking.
        { beat: 'data', text: "One study found wrinkled fingers moved wet objects about 12% faster than smooth ones. Later research couldn't repeat it — so this part's still debated.", gapAfter: 0.2 },
        { beat: 'close', text: "So next time you're pruney from the bath, it's not damage. It's your nervous system building rain treads, on purpose.", gapAfter: 0.0, tail: 0.4 },
      ],
    },
  };
  global.SR_CONFIG = CONFIG;
})(window);
