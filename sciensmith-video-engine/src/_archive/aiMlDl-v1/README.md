# aiMlDl v1 — archived 2026-08-29

This is the **first build** of AI Fundamentals video 2, "AI vs. Machine
Learning vs. Deep Learning". It was fully reworked from scratch (new
script, new voice — Brian instead of Daniel, new visual metaphors) and
these files are kept as a record of real work and real lessons, **not**
as live code. Nothing here is imported by any composition; the directory
is excluded from `tsconfig.json` so its now-dangling relative imports
(`../components/...`, `./aiMlDl/...`) don't fail the typecheck.

## Why it was reworked

1. **Guessed internal-beat timing across four components.** `RuleFlow`,
   `SpamSplit`, `LayerStack` and `WhyItMattersPanels` were all built
   before their scenes' phrase-level narration timestamps had been
   extracted, so their `activateAt` / `drawFrom` / `appearAt` values
   were estimates. `NestingCallout`'s three takeaway lines were the
   worst case — on screen ~10-20s ahead of the narration they
   paraphrase. Re-timed after the fact from `silencedetect`, but the
   pattern had already spread across the video. (This is the incident
   behind ARCHITECTURE.md section 1 rule (b) and the section 5 gotcha.)
2. **A subtitle sync issue that was never fully root-caused.** The
   published `.srt` was verified against manifest math + source-mp3
   `silencedetect` and still played back desynced. A later pass keyed it
   to `silencedetect` run on the final rendered MP4's own audio track
   and got the residual to ~0, attributing the ~40-50ms lead to the
   Remotion audio pipeline (mp3 decode → 48k resample → mix → AAC
   encode) — but this was mitigation, not a confirmed root cause, and
   the video never got a clean listen-check on it.

## What's here

| File | What it was |
|---|---|
| `AIvsMLvsDL.tsx` | The v1 composition — 7 `SceneTransition` scenes, persistent `ConceptNest`, `NestingCallout` defined inline. |
| `ConceptNest.tsx` | Concentric AI ⊃ ML ⊃ DL rings, self-drawing. Was in `src/components/`. |
| `LayerStack.tsx` | Discrete stacked cards, edge → shape → recognition. Was in `src/components/`. |
| `RuleFlow.tsx` | Mechanical if/then chess-rule cascade (AI beat). Was in `src/aiMlDl/`. |
| `SpamSplit.tsx` | Hand-written spam rules being dodged vs. labelled examples (ML beat). Was in `src/aiMlDl/`. |
| `WhyItMattersPanels.tsx` | Two "AI"-labelled machines, 1985 rulebook vs. modern DL (why-it-matters beat). Was in `src/aiMlDl/`. |
| `narration.aiMlDl-v1.mjs` | The v1 narration script (Daniel voice). |

The v1 Daniel narration audio + its manifest are archived separately at
`public/audio/_archive/aiMlDl-v1/`.
