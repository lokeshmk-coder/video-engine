/**
 * Narration script for "How Does a Machine Actually 'Learn'?" — AI
 * Fundamentals video 3 (videoId `aiLearn`), following `aiOrigin` (video 1)
 * and `aiMlDl` (video 2).
 *
 * LOCKED SCRIPT — the 7 content beats' wording is frozen by the task
 * brief, do not rewrite. One on-screen visual per beat. Topic scope is
 * deliberately narrow: training data + feedback, explained like teaching
 * a skill through trial and correction. NO neural-network diagram or
 * explanation anywhere in this video — that is video 4's job; only a soft
 * visual tease is allowed at the very tail of beat 7.
 *
 * An 8th beat, `outro`, was added on top of the 7 locked content beats
 * (confirmed with the requester): the standard Sciensmith wordmark +
 * closing line, matching videos 1 (aiOrigin) and 2 (aiMlDl), which both
 * end that way. The video-4 tease still lives in beat 7's narration; the
 * outro is the brand sign-off after it.
 *
 * Plain-language rule: this audience has no tech background. The script
 * avoids "algorithm", "parameters", "model", "training loop" etc. on
 * purpose — keep any on-screen text to the same register.
 *
 * `id` becomes the scene id in this video's Timeline (src/Timeline.ts) and
 * the output filename stem: public/audio/aiLearn/{id}-narration.mp3
 *
 * Self-contained (ARCHITECTURE.md §6): every line stands on its own. The
 * closing line of beat 7 ("Next time, we'll open up what's actually
 * happening inside the machine...") is the forward tease to video 4.
 *
 * Voice: Josh (Rsz5u2Huh1hPlPr0oxRQ — "Slow, Natural and Calm",
 * informative_educational). Brian (nPczCjzI2devNBz1zQrb, the aiMlDl voice)
 * was dropped for this video as too bassy for a clear beginner explainer;
 * Josh was picked by ear from a 5-way audition (Josh / Ryan / Bill /
 * Marcos / Anuj — samples kept at public/audio/voice-tests/aiLearn/).
 * Callum ("Husky Trickster") and Dylan (not on the account) from the
 * brief's candidate list were excluded. Brian's id stays in VOICES for
 * possible future use.
 *
 * Internal multi-beat timing (per-line reveals in dataAsExamples /
 * guessAndCheck, the loop-tick counter in adjustLoop, the try/check/adjust
 * ring in feedbackIsTheEngine, the good-vs-bad panel reveal in
 * whyItMatters) is measured from a phrase-level silencedetect table built
 * from the REAL chosen-voice audio BEFORE any component's timing is
 * finalized — never estimated (ARCHITECTURE.md §1 rule b, §5).
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard — "How Does a Machine Actually ‘Learn’?"',
    text: "Every smart app you use didn't start out smart. Something had to teach it. So how does a machine actually learn?",
  },
  {
    id: 'humanAnalogy',
    visual:
      'Real licensed photo: a child learning to ride a bicycle — wobbling, then riding steady. (Wikimedia Commons / Pexels / Pixabay / Unsplash; PD or CC only, attribution recorded in CREDITS.md.) Search: "child learning bicycle wobble".',
    text: "Think about how a kid learns to ride a bike. Nobody hands them a manual. They try, they wobble, they fall — and slowly their body figures out how to balance.",
  },
  {
    id: 'dataAsExamples',
    visual:
      'Real licensed photos: a grid of cat and non-cat photos, each tagged "cat" / "not cat". (PD or CC only, attribution in CREDITS.md.) Search: "cat photo", "dog photo", "house plant" for the non-cat tiles.',
    text: "A machine learns in a similar way. You show it lots of examples instead of writing rules. Show it a thousand photos and tell it which ones are cats — that's how it starts to learn what a cat looks like.",
  },
  {
    id: 'guessAndCheck',
    visual:
      'Real licensed photo of one cat → machine guesses "cat?" → a built checkmark / X graphic overlays the verdict (the check/X can be a simple built graphic, not a photo).',
    text: "At the start, its guesses are almost random. But every time it guesses, someone tells it if it was right or wrong.",
  },
  {
    id: 'adjustLoop',
    visual:
      'Built loop graphic: guess → check → small tweak → repeat, with a try-counter climbing (1 → 100 → 10,000).',
    text: "Every wrong guess is not wasted — it's a clue. The machine tweaks itself a tiny bit after each one, so next time, it does a little better.",
  },
  {
    id: 'feedbackIsTheEngine',
    visual:
      'The loop from the previous beat simplifies into one spinning icon — try / check / adjust as a single turning ring, counter still climbing into the millions.',
    text: "Do this loop enough times — sometimes millions of times — and 'a little better' turns into 'usually right.' That loop — try, check, adjust — is really the whole secret behind how machines learn.",
  },
  {
    id: 'whyItMatters',
    visual:
      'Split real-photo panel: "good examples" vs "bad / unfair examples". Soft, out-of-focus tease of a node-and-edge shape appears at the very end — video 4 only, never explained here. (Photos PD or CC only, attribution in CREDITS.md.)',
    text: "There's a catch though. A machine only learns from what you show it. Show it good examples, it learns well. Show it bad or unfair examples, it learns those too — just as confidently. Next time, we'll open up what's actually happening inside the machine while all this is going on.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background (TitleCard, dark variant)',
    text: "That's the secret: understand it first, and it stops being boring.",
  },
];
