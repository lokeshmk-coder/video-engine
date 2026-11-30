/**
 * Narration script for "AI vs. Machine Learning vs. Deep Learning:
 * What's Actually Different?" — AI Fundamentals video 2 (videoId
 * `aiMlDl`), following `aiOrigin`.
 *
 * FULL REWORK, 2026-08-29. This is v2 — a from-scratch rebuild with a
 * new locked script (below, wording frozen — do not rewrite), a new
 * voice (Brian, see scripts/generate-narration.mjs's VOICES.brian — the
 * AI Fundamentals voice going forward), and all-new visual metaphors.
 * The v1 build (Daniel voice, ConceptNest/RuleFlow/SpamSplit/LayerStack/
 * WhyItMattersPanels) is archived at src/_archive/aiMlDl-v1/ — it was
 * reworked because internal-beat timing was guessed across four
 * components and a subtitle-sync issue was never fully root-caused. See
 * that directory's README, GROWTH.md, and ARCHITECTURE.md section 5.
 *
 * `id` becomes the scene id in this video's Timeline (src/Timeline.ts)
 * and the output filename stem: public/audio/aiMlDl/{id}-narration.mp3
 *
 * Seven scenes, one per narration beat (six beats + the standard outro).
 * Each beat is a self-contained unit with its own on-screen visual;
 * internal staging within a beat (RuleDial's switch sequence, SortingGate's
 * mis-sort-then-correct, NestingDolls' outer-to-inner opening, TwoBoxes'
 * reveal) is timed from a phrase-level `silencedetect` table built from
 * the REAL Brian audio BEFORE any component is built — never estimated.
 * That prerequisite is the whole reason v1 was reworked.
 *
 * `outro` uses the standard outro line (ARCHITECTURE.md section 6). Every
 * line stands on its own — no "as we saw in the last video" references,
 * even though this builds conceptually on aiOrigin. Numbers spoken on
 * screen are spoken in their own scene: "1970s" (ai); "1985" and "a
 * billion examples" (whyItMatters).
 */
export const NARRATION_SCRIPT = [
  {
    id: 'hook',
    visual:
      'ConfusionScramble (scene-local) — the three terms "AI" / "Machine Learning" / "Deep Learning" overlap and jitter chaotically for the first ~2s, then settle into clean separated positions as the hook resolves.',
    text: "AI. Machine learning. Deep learning. People use these words like they mean the same thing. They don't. And the difference isn't complicated — once you see it, you'll never mix them up again.",
  },
  {
    id: 'ai',
    visual:
      'RuleDial (scene-local) — a control panel with fixed switches/dials that light up in a hardcoded sequence, no input mechanism visible. Reads as mechanical and unchanging: the "no learning" visual.',
    text: "Artificial Intelligence just means a machine doing something that looks intelligent. That's the entire requirement. It doesn't have to learn. It doesn't have to improve. A chess program from the 1970s, built entirely from rules a programmer typed by hand — 'if the opponent moves here, respond like this' — that's AI. No data. No learning. Just rules, followed well enough to look smart.",
  },
  {
    id: 'ml',
    visual:
      'SortingGate (scene-local) — a conveyor belt with items passing a gate; the gate visibly mis-sorts 1-2 items early on, then repositions itself as labeled examples continue past. The repositioning IS the "learning" moment.',
    text: "Machine learning is one way to build AI — not the only way, but the one that changed everything. Instead of a programmer writing every rule, you show the system examples, and it works out the rules itself. Take a spam filter. The old way: someone writes a rule — 'if it says free money, block it.' Spammers reword it, and the rule's useless. The machine learning way: show the system thousands of real emails, labeled spam or not. It finds the actual pattern — one no human thought to write down. That's the entire shift: rules written by hand, versus rules learned from data.",
  },
  {
    id: 'dl',
    visual:
      'LensStack (scene-local) — a single continuous light beam passing through a series of lenses, sharpening/resolving at each one (raw edge -> shape -> recognizable face). One continuous optical metaphor, NOT discrete stacked cards.',
    text: "Deep learning is one particular way of doing machine learning. Instead of finding a pattern in one step, it stacks layers — each one building on what the last one found. Feed it a photo. One layer picks out edges. The next combines edges into shapes. The next turns shapes into 'this is a face.' Stack enough of these layers, and the system can recognize things nobody could write clean rules for — faces, handwriting, spoken words. That's deep learning: many layers, each one learning something a little more complex than the last.",
  },
  {
    id: 'nesting',
    visual:
      'NestingDolls (scene-local) — a literal nesting-doll illustration that opens outer-to-inner as each sentence of this beat is spoken: outermost = AI, middle = Machine Learning, innermost = Deep Learning. Does NOT reuse any ring visual.',
    text: "So here's the actual shape of it. AI is the whole category — any machine that acts smart, rules or not. Machine learning sits inside that — the part that learns from data instead of being told the rules. And deep learning sits inside machine learning — the part that learns using stacked layers. Every deep learning system counts as machine learning. Every machine learning system counts as AI. But it doesn't work in reverse — that old chess program was AI, full stop. It was never machine learning.",
  },
  {
    id: 'whyItMatters',
    visual:
      'TwoBoxes (scene-local) — two identical closed boxes, both labeled "AI". They open side by side to reveal completely different mechanisms: one a small RuleDial-style panel (1985), the other a small LensStack-style lens series (today / deep learning). The "same word, different machine" payoff.',
    text: "This is why 'this app uses AI' tells you almost nothing. It could mean a rulebook from 1985. It could mean a deep learning model trained on a billion examples. Same word, completely different machine. Knowing the difference is the line between being impressed by marketing, and actually understanding what you're looking at.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: "That's the secret: understand it first, and it stops being boring.",
  },
];
