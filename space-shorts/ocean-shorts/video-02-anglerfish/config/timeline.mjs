/*
 * TIMELINE CONFIG — "Anglerfish"
 * Ocean vertical, video 2. Hybrid build: hook/payoff/button are a 3D
 * illustrative segment (Three.js rig, see ../rig3d/), the rest is real
 * NOAA footage of Schaefer's anglerfish — see ../script.md for the full
 * content map and the CRITICAL ACCURACY CONSTRAINT (the fusion fact in
 * hook/payoff does NOT apply to the species shown later in real footage;
 * hook/payoff must stay generic/abstract, never visually tied to it).
 *
 * STATUS: trims LOCKED for all real-footage beats below, after a
 * sub-1s-resolution caption-bleed check (see ../script.md's updated
 * content map) found the original "~9-15s"/"~49-54s" proposal windows
 * both bled further than assumed:
 *   - grounding-cut: the "Schaefer's Anglerfish" name-label caption
 *     doesn't fully clear until ~11.7s (not ~9s) — trim.start moved to
 *     11.8s. That start also happens to open a single long continuous
 *     clean take (camera pushing in on the fish, no cuts/captions) that
 *     runs to ~23.3s, so there's ~11.5s of buffer past the 6s needed —
 *     no freezeTail required here.
 *   - curious-fact: the equipment-in-frame wide shot doesn't clear
 *     until 49.5s (matches the original estimate) but the NOAA credit
 *     overlay starts fading IN at ~53.7s (not ~54s) — trim.end pulled
 *     back to 53.6s, leaving only ~4.1s clean. Given a freezeTail was
 *     already known-necessary for curious-humor's even tighter window,
 *     and this window is also tight, added one here too rather than
 *     wait to discover the overrun post-TTS.
 *   - curious-humor: re-checked at 10fps — the credit overlay doesn't
 *     actually clear until ~59.6s (not ~59.4s) and the fade-to-black
 *     visibly starts by ~62.6s (not 62.6s exactly as assumed, confirmed
 *     right at the edge) — trim tightened to 59.6-62.5 (~2.9s, even
 *     tighter than the ~3.2s originally assumed). freezeTail added per
 *     your instruction.
 * cropFocus was checked by rendering the actual 1080x1920 cover-crop at
 * each window (not eyeballed on the raw 16:9 frame): default center
 * (0.5) reads clean for all three — the source is 1280x720 and the
 * cover-crop to a 9:16 frame is height-constrained (scale factor forced
 * by height, per scaleCropFragment), so no horizontal crop reaches far
 * enough from center to clip the fish either way. No cropFocus override
 * needed on any of the three real-footage beats.
 *
 * REVISED after review: hook's abstract glow-merge had no actual fish
 * in frame and read as weak on its own — hook is now REAL footage (a
 * still from the same clean 49.5-53.6s macro window as curious-fact),
 * and payoff now carries the ENTIRE 3D illustrative arc alone (separate
 * -> approach -> merge -> fused hold), explicitly scoped to "deep-sea
 * relatives" so it's never implied of the real-footage fish. button's
 * 3D callback asset is unaffected in concept but was RE-RENDERED so its
 * color/pulse phase still matches wherever payoff's new standalone arc
 * ends. See ../rig3d/README.md for the exact re-authored timing split.
 */
export const VIDEO_ID = 'anglerfish';

export const VOICE = {
  provider: 'elevenlabs',
  name: 'Tony',
  voiceId: '1OaX9RPWpMIJElNXQlIp', // always pinned explicitly, never resolved by name — house rule
  modelId: 'eleven_multilingual_v2',
  voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
};

export const BEATS = [
  {
    id: 'hook',
    targetStart: 0, targetEnd: 2,
    // REVISED: hook was an abstract glow-merge with no actual fish in
    // frame — confirmed weak by pulling the frame directly. Now REAL
    // footage, and the fusion claim moved entirely to payoff, correctly
    // scoped to "deep-sea relatives" rather than implied of this shot.
    vo: 'Meet the anglerfish.',
    caption: { card: 'line-caption-hook.png', captionLine: 'Meet the anglerfish.' },
    footage: {
      pattern: 'hook-anglerfish', stillsOk: true, required: true,
      note: 'REAL footage (still), not the old 3D glow — this line makes no fusion claim, so no accuracy-scoping risk showing the actual fish here. Reuses the SAME clean 49.5-53.6s macro window as curious-fact (already verified caption-bleed-clean) — extracted at 52.0s specifically, mid-window, so it isn\'t the exact instant curious-fact\'s cut-in or credit-onset edges sit on. This shot is a near-static held macro (checked 50/51/52/53s — all visually identical), so curious-fact\'s LIVE video later in the same window will inevitably repeat this framing; accepted as a minor concern per your instruction since the beats are ~18s apart with different treatment (static Ken-Burns still here vs. live motion there).',
    },
  },
  {
    id: 'payoff',
    targetStart: 2, targetEnd: 8,
    // REVISED: now carries the ENTIRE illustrative arc alone (separate ->
    // approach -> merge -> fused hold) since hook no longer contributes a
    // 3D lead-in — see rig3d/README.md for the re-authored timing split.
    // Explicitly scoped to "deep-sea relatives", not the real footage
    // fish shown later (script.md's CRITICAL ACCURACY CONSTRAINT).
    vo: "Some of its deep-sea relatives take romance further. The male fuses into the female. Permanently.",
    caption: { card: 'line-caption-payoff.png', captionLine: "Some of its deep-sea relatives take romance further. The male fuses into the female. Permanently." },
    footage: {
      pattern: 'glow-payoff', required: true,
      note: '3D illustrative — STANDALONE now (hook is real footage, contributes no lead-in). Measured VO is 6.27s; re-rendered as its own full separate(t=0)->approach(2.9s)->merge(2.5s, fused by t=5.4s)->hold(~0.9s) arc, split proportionally to the line\'s three sentences so "fuses into the female" lands on the actual merge and "Permanently." lands on the settled glow. Rendered to 7.8s (~1.5s buffer past measured). See rig3d/README.md.',
    },
  },
  {
    id: 'grounding-cut',
    targetStart: 9, targetEnd: 15,
    // This line is the explicit bridge between the illustrative fusion
    // fact and the real (unrelated) species shown from here on — must
    // survive intact, see script.md's accuracy constraint.
    vo: "Not every anglerfish does this — but they're all built the same way. Sit. Wait. Lure.",
    caption: { card: 'line-caption-grounding-cut.png', captionLine: "Not every anglerfish does this — but they're all built the same way. Sit. Wait. Lure." },
    footage: {
      pattern: 'angler', required: true,
      trim: { start: 11.8, end: 20.0 },
      note: 'LOCKED. Name-label caption verified clear (10fps sampling) by 11.7-11.8s — later than the ~9s originally assumed. Opens a long continuous push-in take (clean to ~23.3s); measured VO came in at 6.22s (slightly over the original 6.0s planning window), so trim.end was extended to 20.0s to reflect the real clean headroom — assemble.mjs cuts to the measured 6.22s from trim.start regardless, this end value is documentation/review only.',
    },
  },
  {
    id: 'curious-fact',
    targetStart: 15, targetEnd: 21,
    vo: "That rod on its head isn't decoration. It's bait. One flick, and dinner swims right in.",
    caption: { card: 'line-caption-curious-fact.png', captionLine: "That rod on its head isn't decoration. It's bait. One flick, and dinner swims right in." },
    footage: {
      pattern: 'angler', required: true,
      trim: { start: 49.5, end: 53.6 },
      freezeTail: { pattern: 'curious-fact-tail', at: 53.6 },
      note: 'LOCKED. Equipment-in-frame wide shot clears at 49.5s (confirmed at 10fps — matches original estimate); but the NOAA credit overlay starts fading IN at ~53.7s (not ~54s), so trim.end pulled back to 53.6s — only ~4.1s clean. freezeTail added proactively (same reasoning as curious-humor): held still is assets/stills/curious-fact-tail.jpg, extracted at the exact 53.6s cut instant.',
    },
  },
  {
    id: 'curious-humor',
    targetStart: 21, targetEnd: 28,
    vo: 'Zero chasing. Zero gym membership. Just vibes and a fishing rod growing out of its face.',
    caption: { card: 'line-caption-curious-humor.png', captionLine: 'Zero chasing. Zero gym membership. Just vibes and a fishing rod growing out of its face.' },
    footage: {
      pattern: 'angler', required: true,
      trim: { start: 59.6, end: 62.5 },
      freezeTail: { pattern: 'curious-humor-tail', at: 62.5 },
      note: 'LOCKED. Re-checked at 10fps per your instruction: credit overlay actually clears at ~59.6s (not ~59.4s), and the fade-to-black visibly starts by ~62.6s — trim tightened to 59.6-62.5s, only ~2.9s clean (tighter than the ~3.2s originally assumed). freezeTail held still is assets/stills/curious-humor-tail.jpg, extracted at the exact 62.5s cut instant.',
    },
  },
  {
    id: 'button',
    targetStart: 28, targetEnd: 33,
    vo: "Whether it's fusing for life or fishing for dinner — anglerfish don't do subtle.",
    caption: { card: 'line-caption-button.png', captionLine: "Whether it's fusing for life or fishing for dinner — anglerfish don't do subtle." },
    footage: {
      pattern: 'glow-button', required: true,
      note: 'DECIDED: 3D callback to the fused pair, not real footage (source clip has nothing usable left after 62.6s). RE-RENDERED against payoff\'s new standalone arc (sampled from t=6.0-11.2 of the same configureTiming(2.9, 2.5) timeline, safely inside the post-merge hold) so its color/pulse phase still matches where payoff now ends (verified: payoff\'s actual cut frame at 6.27s ≈ this clip\'s first frame) — a gentle 2-pulse-period loop (5.2s, comfortably over the measured 4.69s).',
    },
  },
  {
    id: 'outro',
    targetStart: 33, targetEnd: 38,
    vo: "That's the secret: the deep sea rewrote the rules on romance.",
    caption: { card: 'endcard.html', text: null },
    footage: { pattern: null, required: false, note: 'Sciensmith end card graphic only, no footage.' },
  },
];
