# WEEKLY 001: corrected full-length preview (George, r2)

**Status:** preview for final editorial review. **Not frozen. Not the final voiceover.** No music, mix, render or upload. Nothing committed.

| | |
|---|---|
| **Audio** | `weekly-001-full-preview-george-r2.mp3`. Source: `offpage/reel/narration/auditions/weekly-001-reel/george-full-r2/narration.wav` |
| Script | `narration.draft.json` **rev 4** (L6 future tense; L4 approved RBI wording; **291 words**) |
| Voice / model / settings | George – Warm, Captivating Storyteller · `eleven_multilingual_v2` · stability 0.50 · similarity 0.80 · style 0.15 · speaker boost · speed 0.95 (house, unchanged) |
| Regenerated | **L1, L2, L4, L6, L7** only. L3 and L5 are the earlier George takes, unchanged. |
| Length | **126.4 s** of narration. With the ~2.2 s outro, the Reel runs **≈ 128.6 s** (target 100–130 s; see §5). |
| Cost | **1,286 characters** of text-to-speech, plus speech-to-text checks (9 lines, 3 complete-file passes) |
| Code | `offpage/reel/scripts/weekly/correction-preview.mjs` (generation and assembly), `set-beats.mjs` (pause setting, no API calls), `preview-analysis.mjs` |

## 1. Word-for-word check: complete approved script

- **The complete 291-word preview matches the complete approved script word for word**, checked twice: before and after the pause adjustments.
- Every line (L1–L7) also passes individually.

**L6 future tense, confirmed explicitly:**
- The transcription of the complete preview reads: "Support is not approval. The summit did not approve it, and leaders **will return to it in December**."
- "returned" appears **nowhere** in the transcript.

## 2. The requested beats, measured on the audio

Silence at −40 dB between the two words, measured on the final assembled file:

| Where | First preview | **Corrected (r2)** | Target |
|---|---|---|---|
| "Announced." → "Approved." | 0.09 s | **0.45 s** | distinct beat (0.45 s) |
| "Approved." → "Deferred." | 0.19 s | **0.45 s** | distinct beat (0.45 s) |
| "Deferred." → "This is OFFPAGE Weekly." | 0.26 s | **0.55 s** | (0.55 s) |
| "Most of it is credit." → "Three thousand…" | 0.30 s | **0.65 s** | natural pause |
| "…not the prescribed CRR rate." → "It does not automatically mean lower loan rates." | 0.40 s | **0.84 s** | ≈ 0.84 s |
| "Few are finished." → "Announced is not delivered." | 0.23 s | **0.75 s** | deliberate beat |

**How the pauses were set:**
1. The affected lines were generated sentence by sentence at the requested boundaries, with neighbouring text as context so the intonation flows.
2. Measured on the audio, the generated pauses overshot (for example 1.47 s before "It does not…"), because new pieces start with a little silence that the generator's timestamps don't show.
3. At each requested boundary only, the measured silence was then replaced with silence of exactly the target length. **That is an audio edit only: no words or voice changed, and no regeneration.** The word-for-word check was re-run afterwards (§1).

**Not requested, for reference:** "Five decisions." → "Few are finished." is 0.26 s (a quick pairing); "Support is not approval." → "The summit…" is 0.67 s.

## 3. Pacing

| Line | Length | Pace |
|---|---|---|
| L1 open | 4.7 s | 90 wpm (three single-word beats) |
| L2 Nepal | 26.0 s | 143 wpm |
| L3 equipment (reused) | 16.6 s | 155 wpm |
| L4 RBI | 27.1 s | 153 wpm |
| L5 COP31 (reused) | 17.4 s | 145 wpm |
| L6 EU | 24.8 s | 142 wpm |
| L7 close | 4.4 s | 124 wpm |
| **Overall** | 125.6 s of speech | **139 wpm** |

**Flag:** in L6, "The summit did not approve it, and leaders will return to it in December." runs at **208 wpm** (14 words in 4.0 s). It's the only sentence of 8+ words over 200, so please listen to whether it sounds hurried. If it does, the fix is the same as for the beats: regenerate that one sentence on its own, with no wording change.

Sentence-by-sentence pacing is in `analysis.json`. Its sentence-gap figures come from the generator's timestamps and **understate** real pauses; use the audio measurements in §2.

## 4. Pronunciation

All names, figures, acronyms and dates were transcribed correctly: Off-Page, crore, Balendra Shah, RBI, CRR, 90% / 99%, fortnight, 1st of December 2026, COP31 / COP32, Antalya, António Costa, 24 / 27, 45 billion euros, 2027, 2028.

**The RBI contrast** (a rough proxy; your ear decides):

| Word | Loudness vs median | Length vs median |
|---|---|---|
| "daily" | **+2.2 dB** (first preview: +1.5) | (none) |
| "CRR" in "prescribed CRR rate" | **+1.8 dB** | 2.1× |
| "prescribed" | (none) | 2.0× |

This is a little stronger than the first preview and in the right places.

## 5. Length

At **≈ 128.6 s including the outro**, the Reel is inside the 130 s limit with about 1.4 s to spare. The setting of the beats made it 1.4 s shorter than the uncorrected r2 assembly (127.8 s).

If more room is wanted later, the six 0.8 s pauses between lines (set in the draft) are the place to take it from. That needs no regeneration.

## 6. Your decision

1. **Approve this preview as the final voiceover.** I then freeze it in the pipeline's final location, with its checksum and the complete-script speech-to-text record. Nothing else proceeds (music, rough cut) without your next approval.
2. **Or** name changes, for example the L6 sentence pace (§3), and I regenerate only those, then re-run the checks.

Carousel: unchanged (58/58 checksums). No final narration exists. All earlier previews and auditions are kept.
