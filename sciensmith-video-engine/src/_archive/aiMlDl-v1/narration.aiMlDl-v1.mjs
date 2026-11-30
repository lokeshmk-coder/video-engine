/**
 * Narration script for "AI vs. Machine Learning vs. Deep Learning:
 * What's Actually Different?" — the second video in the "AI Fundamentals"
 * subject line (videoId `aiMlDl`), following `aiOrigin`. Voiced by Daniel
 * (see scripts/generate-narration.mjs's VOICES.daniel), same voice as
 * `aiOrigin` — subject-line consistency, the same way electricity/
 * magnets/motor all share Alice.
 *
 * `id` becomes the scene id in this video's Timeline (see src/Timeline.ts)
 * and the output filename stem: public/audio/aiMlDl/{id}-narration.mp3
 *
 * One scene per narration beat — the six beats plus the standard outro,
 * seven scenes total. Each beat is a self-contained unit with its own
 * on-screen visual; internal staging within a beat (e.g. the outer ring
 * vs. middle ring vs. inner ring of ConceptNest) is handled by per-element
 * local `appearAt` timing in Timeline.ts, not by splitting a beat's text
 * across multiple audio files — the same choice aiOrigin made for its
 * long single-beat scenes (turingQuestion was one 21s scene, not three).
 *
 * `outro` uses the standard outro line — see ARCHITECTURE.md's per-video
 * conventions section. Every line here stands on its own: no "as we saw
 * in the last video" references, even though this builds conceptually on
 * aiOrigin (see ARCHITECTURE.md's "Every video must be self-contained").
 * The one forward mention ("build one layer by layer in a future video")
 * is a teaser for a video that doesn't exist yet, not an assumption the
 * viewer has already watched something — that's fine, the same way
 * aiOrigin's `reboot` scene gestures forward.
 *
 * Numbers spoken on screen must be spoken in that scene's own narration:
 * "1970s" (aiOuter), "1985" and "a billion examples" (whyItMatters) are
 * all in-scene.
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard — "AI vs. Machine Learning vs. Deep Learning: What\'s Actually Different?" + "AI Fundamentals" subject tag',
    text: "AI. Machine learning. Deep learning. You've probably heard all three used to mean the same thing — sometimes in the same sentence, about the same product. They're not the same thing. And once you see how they actually relate, a lot of the confusion around AI stops being confusing.",
  },
  {
    id: 'aiOuter',
    visual:
      'ConceptNest outer ring only ("AI") appears; alongside it a rule-based flowchart — if/then branches lighting up sequentially as a chess move plays out. Deliberately mechanical-looking, no neural-net imagery.',
    text: "Start with the biggest one: Artificial Intelligence. AI just means a machine doing something that looks intelligent. That's it — that's the whole bar. It doesn't have to learn anything. It doesn't have to be smart in any deep sense. A chess program from the 1970s, one that just follows thousands of hand-written rules a programmer typed in — 'if the opponent does this, respond with that' — counts as AI. No learning. No data. Just rules, executed well enough to look intelligent.",
  },
  {
    id: 'machineLearning',
    visual:
      'ConceptNest middle ring ("Machine Learning") appears inside the outer one; alongside it a split-screen — left: a person manually typing spam-filter rules that keep getting dodged; right: labeled example emails feeding a system that builds its own pattern.',
    text: "Machine learning is one particular way to build AI — not the only way, just the one that changed everything. Instead of a programmer writing every rule by hand, you show the system examples, and it works out the rules itself. Say you want to catch spam email. The old way: a person writes rules — 'if it says free money, flag it.' Spammers just reword it. The machine learning way: you show the system thousands of real emails, labeled spam or not-spam, and it finds the actual patterns — patterns a human might not have thought to write down. That's the shift. Rules by hand, versus rules learned from data.",
  },
  {
    id: 'deepLearning',
    visual:
      'ConceptNest inner ring ("Deep Learning") appears inside the middle one; alongside it a layered-stack visual — layer 1 lights up on a simple edge, layer 2 combines edges into a shape, layer 3 resolves into recognition. Physically stacked layers, not abstract.',
    text: "Deep learning is one particular way of doing machine learning. Instead of one flat layer of pattern-finding, you stack many layers on top of each other — each layer building on what the last one found. The first layer might notice an edge in an image. The next layer combines edges into a shape. The next combines shapes into 'this is an eye.' Stack enough of these layers, and the system can recognize things — faces, spoken words, handwriting — that no one could write clean rules for by hand. We're going to open this up properly and build one layer by layer in a future video. For now, just hold onto this: deep learning is the specific method inside machine learning that made most of today's AI possible.",
  },
  {
    id: 'nesting',
    visual:
      'ConceptNest payoff — all three rings build/settle together, each labeled (AI / Machine Learning / Deep Learning), ending on a clean static shot. A callout that the old chess program sits in the outer ring only.',
    text: "So here's the actual relationship. AI is the whole territory — any machine acting intelligently, rules or not. Machine learning is a region inside that territory — the part where the machine learns from data instead of being told the rules. And deep learning is a smaller region inside machine learning — the part that learns using stacked layers. Every deep learning system is machine learning. Every machine learning system is AI. But not the reverse — that old chess program was AI, but it was never machine learning at all.",
  },
  {
    id: 'whyItMatters',
    visual:
      'Two labeled machines side by side under the same word "AI": left a hand-written rulebook from 1985, right a deep learning system that watched a billion examples.',
    text: "This isn't just vocabulary. When someone says 'this app uses AI,' that could mean a hand-written rulebook from 1985, or it could mean a deep learning system that watched a billion examples. Same word, wildly different machine. Knowing which one you're actually looking at is the difference between being impressed by marketing and understanding what's really happening.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: "That's the secret: understand it first, and it stops being boring.",
  },
];
