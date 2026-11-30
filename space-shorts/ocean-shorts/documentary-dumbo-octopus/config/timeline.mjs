/*
 * TIMELINE CONFIG — "Dumbo Octopus" documentary (~4:00-4:20)
 * Real script received and locked (see ../script.md). 10 segments
 * (species-recap added in a later round).
 *
 * REFORMATTED from 1080x1920 vertical to 1920x1080 landscape (YouTube
 * auto-classifies a sub-3-minute 9:16 video as a Short regardless of
 * intent — 16:9 avoids that). cropFocus needs NO re-tuning for any
 * real-footage beat: all four sources are exactly 16:9
 * (1280x720/640x360/1920x1080/1280x720 all reduce to 16:9 precisely),
 * matching the new 1920x1080 canvas exactly — scaleCropFragment's
 * scale-to-cover step lands on 1920x1080 with ZERO pixels to crop in
 * either dimension, so cropFocus is a complete no-op regardless of
 * value (confirmed by rendering an actual frame through the real
 * filter for each source, not just computed). This is the reverse of
 * the vertical cut, which had to crop into every source to force a
 * 16:9 clip into a 9:16 frame.
 *
 * Footage sources (../assets/CREDITS.md has the full verification):
 *   pattern              file                              clean window(s)
 *   'arctic-dumbo'        arctic-dumbo-2016-hd.mp4          5.2-35.5s   (1280x720)
 *   'gulf2014-dumbo'      gulf2014-dumbo-sd.mp4             5.0-91.5s   (640x360 — SD, see note below)
 *   'dumbo-ex1907-dumbo1' dumbo-ex1907-dumbo1.mp4           15-19s and 24-37.5s (1920x1080, from video-01)
 *   'stepping-stones'     stepping-stones-2021-dumbo.mp4    16-26s and 32-81s (1280x720; 26-32s is a corner species-label, not a hard cut)
 *
 * COLD-OPEN SOURCE CHOICE (your instruction: use judgment, flag it):
 * chose Stepping Stones (Cirrothauma magna) over Gulf 2014 and SE-US
 * 2019. Reasoning: (1) it's HD, Gulf 2014 is SD-only — weakest
 * technical choice for the very first frame viewers see; (2) SE-US is
 * already reused verbatim as segment 8's callback — opening on it too
 * would show the same clip twice; (3) Gulf's whole point is the
 * "croissant" reveal in segment 5 — flashing it unexplained in the cold
 * open would either spoil or dilute that payoff; (4) Stepping Stones'
 * vivid orange/pink coloration against dark water is the most visually
 * distinctive of the four, and its own segment (7) doesn't pay off
 * until much later, so a brief unexplained tease now -> fuller reveal
 * later is a deliberate tease/payoff structure, not a coincidence.
 * Trimmed from the 16-26s block specifically (not 32-81s) so cold-open
 * and segment 7 never replay the exact same frames.
 *
 * STEPPING STONES NON-CONTIGUOUS WINDOW: the confirmed clean footage is
 * two blocks (16-26s, 32-81s) split by a 6s corner species-label. Rather
 * than build a new "skip a mid-range gap" mechanism (assemble.mjs's trim
 * only supports one contiguous {start,end} per beat), segment 7 uses
 * ONLY the 32-81s block (49s — already far more than any plausible VO
 * length for that segment) and cold-open uses ONLY the 16-26s block.
 * Simpler than building a skip-mechanism for a gap neither beat needs.
 *
 * GULF 2014 IS SD (640x360) — the other three sources are HD. Flagged,
 * not yet resolved: once this beat is actually composited, worth a look
 * at whether the softness reads as acceptable "found footage" texture
 * next to three HD sources, or needs a sharpen pass. Not evaluated yet.
 *
 * MULTI-CAPTION vs single-card: the three long real-footage segments
 * (arctic, gulf-of-mexico, stepping-stones) use `multiCaption.sentences`
 * — see ../scripts/lib/align-captions.mjs. The six short segments (one
 * or two sentences each) use the ordinary single `caption.captionLine`
 * card, same as every Shorts video — multi-caption would be overkill
 * for a line that short.
 *
 * title-intro / map-transition-1 / map-transition-2: the black-screen
 * gap is CLOSED — map-transition.html is now composited as all three
 * beats' actual background, not just a caption bar on black:
 *   - title-intro: STATIC still (assets/stills/title-map.jpg) — no
 *     traveling-dot animation, nothing is transitioning yet. Rendered
 *     two candidates and compared before picking: all-three-pins-lit
 *     (chosen) vs. arctic-pin-only. Went with all-three because the
 *     line itself ("not one animal... scattered across the deep sea")
 *     is about the whole family across every site, not a single
 *     starting point — arctic-only reads as "we start here", which
 *     undersells the line.
 *   - map-transition-1 (assets/footage/map-arctic-gulf.mp4) /
 *     map-transition-2 (map-gulf-atlantic.mp4): full animated
 *     traveling-dot + progressive line-draw, rendered via
 *     captions/cards/render-map-clip.mjs at each beat's EXACT measured
 *     duration (6.130083s / 3.250813s from timeline.timing.json, not
 *     an earlier placeholder — the direction-check pass only ever
 *     produced short check stills, never a duration-matched clip).
 */
export const VIDEO_ID = 'dumbo-documentary';

export const VOICE = {
  provider: 'elevenlabs',
  name: 'Tony',
  voiceId: '1OaX9RPWpMIJElNXQlIp', // always pinned explicitly, never resolved by name — house rule
  modelId: 'eleven_multilingual_v2',
  voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
};

export const BEATS = [
  {
    id: 'cold-open',
    targetStart: 0, targetEnd: 12,
    vo: "This animal has been found under Arctic ice, deep in the Gulf of Mexico, and in the middle of the Atlantic. And most people have never even heard its name.",
    caption: { card: 'line-caption-cold-open.png', captionLine: "This animal has been found under Arctic ice, deep in the Gulf of Mexico, and in the middle of the Atlantic. And most people have never even heard its name." },
    footage: {
      pattern: 'stepping-stones', required: true,
      trim: { start: 16.1, end: 26.0 },
      note: 'Cold-open source choice: Stepping Stones (Cirrothauma magna), see file header for why. Trimmed from the 16-26s block (NOT the 32-81s block segment 7 uses) so the two beats never replay the same frames. Measured VO (9.57s) initially overran a too-conservative 16.5-25.5 window (9.0s) by 0.57s — widened to the full verified-clean 16.1-26.0 (9.9s) to fit with margin.',
    },
  },
  {
    id: 'title-intro',
    targetStart: 12, targetEnd: 20,
    vo: "Meet the dumbo octopus — not one animal, but a whole family of them, scattered across the deep sea.",
    caption: { card: 'line-caption-title-intro.png', captionLine: "Meet the dumbo octopus — not one animal, but a whole family of them, scattered across the deep sea." },
    footage: { pattern: 'title-map', stillsOk: true, required: true, note: 'Static map still (all three sites lit, no lines) — see file header for why this over an arctic-only frame.' },
  },
  {
    id: 'arctic',
    targetStart: 20, targetEnd: 50,
    vo: "This one was filmed nearly 3,000 feet down, under the ice of the Chukchi Borderlands, in the Arctic Ocean. Dumbo octopuses don't swim like normal octopuses — they don't jet-propel. They fly, flapping ear-like fins instead. It's slower. It's stranger. And down here, where nothing's in a hurry, it works just fine. And they're not picky eaters. Dumbo octopuses swallow their prey whole — worms, crustaceans, anything small enough to fit — because at this depth, you don't waste energy chewing.",
    multiCaption: {
      sentences: [
        "This one was filmed nearly 3,000 feet down, under the ice of the Chukchi Borderlands, in the Arctic Ocean.",
        "Dumbo octopuses don't swim like normal octopuses — they don't jet-propel.",
        "They fly, flapping ear-like fins instead.",
        "It's slower.",
        "It's stranger.",
        "And down here, where nothing's in a hurry, it works just fine.",
        "And they're not picky eaters.",
        "Dumbo octopuses swallow their prey whole — worms, crustaceans, anything small enough to fit — because at this depth, you don't waste energy chewing.",
      ],
    },
    footage: {
      pattern: 'arctic-dumbo', required: true,
      trim: { start: 5.2, end: 35.5 },
      freezeTail: { pattern: 'arctic-tail', at: 35.5 },
      note: 'Adding the new eating-behavior lines pushed measured VO to 32.04s — 1.74s PAST the full 30.3s clean window (5.2-35.5). freezeTail added (assets/stills/arctic-tail.jpg, extracted at the exact 35.5s clean-window boundary) rather than expose the fade-to-black/credit card that starts right after. Checked, not assumed — see check-footage.mjs output.',
    },
  },
  {
    id: 'map-transition-1',
    targetStart: 50, targetEnd: 55,
    vo: "Thousands of miles south, in the Gulf of Mexico, explorers found something even stranger.",
    caption: { card: 'line-caption-map-transition-1.png', captionLine: "Thousands of miles south, in the Gulf of Mexico, explorers found something even stranger." },
    footage: { pattern: 'map-arctic-gulf', required: true, note: 'Animated map clip, rendered to this beat\'s exact measured duration (6.130083s) — see file header.' },
  },
  {
    id: 'gulf-of-mexico',
    targetStart: 55, targetEnd: 100,
    vo: "This one's been nicknamed the 'croissant octopus' — because of this. Its legs, coiled up like pastry. Nobody had ever documented this posture before. Scientists still aren't entirely sure why it does this — maybe resting, maybe conserving energy a mile below the surface. What we do know: dumbo octopuses have almost no muscle. Their bodies are closer to jelly than flesh. Every movement here is slow, deliberate, and cheap — because down here, calories are precious. Those fins aren't just for swimming, either. The fingerlike cirri lining their arms help them feel for prey in total darkness — this animal has never once seen daylight, and never needs to.",
    multiCaption: {
      sentences: [
        "This one's been nicknamed the 'croissant octopus' — because of this.",
        "Its legs, coiled up like pastry.",
        "Nobody had ever documented this posture before.",
        "Scientists still aren't entirely sure why it does this — maybe resting, maybe conserving energy a mile below the surface.",
        "What we do know: dumbo octopuses have almost no muscle.",
        "Their bodies are closer to jelly than flesh.",
        "Every movement here is slow, deliberate, and cheap — because down here, calories are precious.",
        "Those fins aren't just for swimming, either.",
        "The fingerlike cirri lining their arms help them feel for prey in total darkness — this animal has never once seen daylight, and never needs to.",
      ],
    },
    footage: {
      pattern: 'gulf2014-dumbo', required: true,
      trim: { start: 5.0, end: 91.5 },
      note: 'Full verified-clean window (~86.5s) — see CREDITS.md. SD source (640x360) — see file header note.',
    },
  },
  {
    id: 'map-transition-2',
    targetStart: 100, targetEnd: 105,
    vo: "And in the North Atlantic, they found something rarer still.",
    caption: { card: 'line-caption-map-transition-2.png', captionLine: "And in the North Atlantic, they found something rarer still." },
    footage: { pattern: 'map-gulf-atlantic', required: true, note: 'Animated map clip, rendered to this beat\'s exact measured duration (3.250813s) — see file header.' },
  },
  {
    id: 'stepping-stones',
    targetStart: 105, targetEnd: 135,
    vo: "This species has only ever been seen a handful of times — known from just four damaged specimens, ever collected, before this footage. Scientists believe it might be the largest cirrate octopus species alive. And here it is, caught alive on camera, above a seamount most humans will never know exists. Scientists still aren't sure how many species like this are out there. Every expedition that finds one adds a data point to a map that's still mostly blank.",
    multiCaption: {
      sentences: [
        "This species has only ever been seen a handful of times — known from just four damaged specimens, ever collected, before this footage.",
        "Scientists believe it might be the largest cirrate octopus species alive.",
        "And here it is, caught alive on camera, above a seamount most humans will never know exists.",
        "Scientists still aren't sure how many species like this are out there.",
        "Every expedition that finds one adds a data point to a map that's still mostly blank.",
      ],
    },
    footage: {
      pattern: 'stepping-stones', required: true,
      trim: { start: 32.0, end: 81.0 },
      note: 'Uses ONLY the 32-81s block (49s) — see file header on why the 16-26s block is reserved for cold-open instead.',
    },
  },
  {
    id: 'species-recap',
    targetStart: 135, targetEnd: 148,
    vo: "Three sightings. Three different species. All finned, all fragile, all built the same strange way — proof that 'dumbo octopus' isn't one animal. It's an entire deep-sea family we're only starting to map.",
    caption: { card: 'line-caption-species-recap.png', captionLine: "Three sightings. Three different species. All finned, all fragile, all built the same strange way — proof that 'dumbo octopus' isn't one animal. It's an entire deep-sea family we're only starting to map." },
    footage: {
      // NEW montage mechanism (see assemble.mjs's applyMontage()): several
      // short sequential cuts from DIFFERENT already-sourced files in one
      // beat, instead of one pattern/trim. No new sourcing — reuses the
      // same three confirmed-clean sources, at moments each OTHER beat
      // doesn't reach (picked only after seeing where arctic/gulf-of-mexico
      // /stepping-stones' measured durations actually land — see their
      // notes below for the exact numbers this was checked against).
      montage: [
        { pattern: 'arctic-dumbo', trim: { start: 15.0 } },       // NOT genuinely unused — see note below
        { pattern: 'gulf2014-dumbo', trim: { start: 68.0 } },     // gulf-of-mexico plays 5.0 -> 5.0+39.94=44.94s — 68.0 is well clear, the open-water swim, visually distinct from the close macro shown earlier
        { pattern: 'stepping-stones', trim: { start: 70.0 } },    // stepping-stones plays 32.0 -> 32.0+30.88=62.88s — 70.0 is well clear, inside the same 32-81 clean block
      ],
      required: true,
      note: 'Checked against ACTUAL measured durations (arctic 32.04s, gulf-of-mexico 39.94s, stepping-stones 30.88s), share = 14.07/3 = 4.69s each. Gulf and Stepping Stones picks are genuinely unused by their own beats (verified above). Arctic is NOT: arctic\'s own overrun (see that beat\'s note) means its freezeTail-covered segment now spans the ENTIRE 5.2-35.5 clean window, so no genuinely-fresh Arctic moment exists. Picked 15.0s (mid-window, a different pose than the freeze-tail\'s 35.5s frame) rather than pretend an unused moment exists — flagging this rather than silently reusing without saying so.',
    },
  },
  {
    id: 'se-us-callback',
    targetStart: 135, targetEnd: 148,
    vo: "And off the southeastern U.S. coast — the same family, a different ocean, doing the exact same thing: flying slowly through the dark, completely unbothered.",
    caption: { card: 'line-caption-se-us-callback.png', captionLine: "And off the southeastern U.S. coast — the same family, a different ocean, doing the exact same thing: flying slowly through the dark, completely unbothered." },
    footage: {
      pattern: 'dumbo-ex1907-dumbo1', required: true,
      trim: { start: 24.0, end: 37.5 },
      note: 'Reuses video-01\'s largest clean block (~13.5s, resting/stable) — established in that video\'s own diligence, not re-verified here. Short single-sentence VO should fit comfortably.',
    },
  },
  {
    id: 'outro',
    targetStart: 148, targetEnd: 158,
    vo: "That's the secret: this isn't one octopus. It's a whole family, quietly living out its life in nearly every ocean on Earth — and almost nobody's ever seen it.",
    caption: { card: 'endcard.html', text: null },
    footage: { pattern: null, required: false, note: 'Sciensmith end card graphic only, no footage.' },
  },
];
