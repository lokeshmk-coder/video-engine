/**
 * Narration script for "What Is AI, and Where Did It Actually Start?" —
 * the first video in the "AI Fundamentals" subject line (videoId
 * `aiOrigin`), a new subject distinct from the electricity/magnets/
 * motor/generators line. Voiced by Daniel (see
 * scripts/generate-narration.mjs's VOICES.daniel), same as generators —
 * it tested clearly there.
 *
 * `id` becomes the scene id in this video's Timeline once that gets
 * wired in, and the output filename stem:
 * public/audio/aiOrigin/{id}-narration.mp3
 *
 * `outro` uses the standard outro line ("That's the secret: understand
 * it first, and it stops being boring.") — see ARCHITECTURE.md's
 * per-video conventions section.
 *
 * Every line here was written to stand on its own — see
 * ARCHITECTURE.md's "Every video must be self-contained" rule — this is
 * also the first video in a brand-new subject, so there isn't even a
 * prior AI Fundamentals video for narration to lean on yet.
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard',
    text: "You've probably talked to AI today. But the dream of a thinking machine is a lot older than any computer you've ever used.",
  },
  {
    id: 'turingQuestion',
    visual: 'Timeline component: 1950 marker; simple "person vs. machine behind a wall" question visual (new, not built yet)',
    text: "In 1950, a mathematician named Alan Turing asked one simple question: can a machine think? He proposed a test: type questions to something hidden behind a wall. If you couldn't tell whether a person or a machine was answering, Turing said, that's a kind of intelligence.",
  },
  {
    id: 'dartmouth',
    visual: 'Timeline component: 1956 marker, rising — the term "artificial intelligence" coined',
    text: 'Six years later, in 1956, a small group of scientists met for a summer workshop at Dartmouth College, and gave this whole idea a name for the first time: artificial intelligence.',
  },
  {
    id: 'firstPrograms',
    visual: 'Timeline component continues rising — Logic Theorist, optimistic predictions',
    text: 'That same year, the first real AI program, the Logic Theorist, proved math theorems entirely on its own. Optimism exploded. Researchers predicted human-level machines within twenty years.',
  },
  {
    id: 'winterScene',
    visual: 'Timeline component: two dips — 1974 ("First AI Winter"), 1987 ("Second AI Winter")',
    text: "That prediction didn't hold up. Progress stalled so badly that funding collapsed, not once, but twice - first from 1974 to 1980, and again starting in 1987. Researchers still call these periods AI winters.",
  },
  {
    id: 'reboot',
    visual: 'Neural network visual, loosely brain-modeled (new, not built yet); Timeline component starts rising again',
    text: 'Real progress came back through a different idea entirely. Instead of hand-coding every rule, what if a system could learn from examples on its own? Neural networks, modeled loosely on the brain, were tested for decades, waiting for computers powerful enough to actually run them.',
  },
  {
    id: 'breakthrough',
    visual: 'Timeline component: 2012 marker, sharp rise — image recognition breakthrough',
    text: 'In 2012, one of these learning systems suddenly got dramatically better at recognizing images than anything before it, almost overnight. It proved the whole approach finally worked.',
  },
  {
    id: 'transformerBridge',
    visual: 'Timeline component: 2017 marker — the transformer — bridges to present-day AI',
    text: "In 2017, a new design, nicknamed the transformer, turned out to be remarkably good at understanding language. It's the direct ancestor of the AI you talk to today.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: "That's the secret: understand it first, and it stops being boring.",
  },
];
