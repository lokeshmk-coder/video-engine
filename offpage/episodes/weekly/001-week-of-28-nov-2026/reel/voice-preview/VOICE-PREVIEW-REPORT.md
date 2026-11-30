# WEEKLY 001: Alistair voice preview, comparison report (gate 2)

**Status:** preview take for editorial approval. **Not frozen; not the final voiceover.** Nothing published, uploaded or committed.

| | |
|---|---|
| Audio (listen here) | `weekly-001-voice-preview-alistair-take1.mp3` (192 kbps copy of the take) |
| Source take | `offpage/reel/narration/auditions/weekly-001-reel/alistair/narration.wav` (sha256 c64a2812…), with per-line `L1–L7.wav/mp3` and `timing.json` |
| Voice / model | Alistair – Clear, Neutral & Informative · eleven_multilingual_v2 · stability 0.5, similarity 0.8, style 0.15, speaker boost, speed 0.95 (the approved NOW settings) |
| Script | `narration/weekly-001-reel.script.json`, identical to `narration.draft.json` rev 2 (sha256 checked; 290 words) |
| Generated | 28 Nov 2026, one run. Takes used: L1–L5 and L7 take 1, L6 take 2 (see §2) |
| API key | Read from `space-shorts/.env` into the process environment only; never written, printed or logged |

## 1. Verdict

**All 290 words are spoken, in order. No omissions, no substitutions, no additions.**

The script's automatic check flagged L4, L5 and L6, but all three are **formatting differences in the speech-to-text comparison**, not spoken errors (§2).

**Duration: 114.4 s of narration** (estimate was 116.0 s). With the ~2.2 s outro the Reel will run about **116.6 s**, inside 100–130 s.

**One pacing concern for your ear:** L4 (RBI) is fast in its two key sentences (§3).

## 2. Word-for-word comparison (speech-to-text, ElevenLabs scribe_v1)

| Line | Automatic check | What the transcription heard | Finding |
|---|---|---|---|
| L1 open | ✅ | "Announced, approved, deferred. This is Off-Page Weekly." | Every word present. The transcription wrote commas between the three words (see §4). "OFFPAGE" heard as "Off-Page", the expected pronunciation. |
| L2 Nepal | ✅ | "…15,000 crore rupees for Nepal after talks with Nepal's Prime Minister Balendra Shah. Most of it is credit. 3,500 crore … 11,500 crore is a rupee line of credit for energy projects, a loan to be repaid. The projects are still to be agreed." | Every word present. Names and "crore" recognised correctly. |
| L3 equipment | ✅ | "…an 11,000 crore rupee scheme … budget ceiling over eight years, not money spent. Incentives are paid only from 2028. Whether imports fall is something to measure later." | Every word present |
| L4 RBI | ⚠ flagged ×3 takes | "…can dip to 90% of the requirement, down from 99 if the two-week average is met. The revised daily maintenance requirement takes effect from the fortnight beginning the 1st of December 2026. It is not a cut in the reserve ratio and does not by itself change loan rates." | **Not a spoken error.** The script's "ninety **per cent**" was written as "90%", and the comparison doesn't treat "per cent" as "percent", so every later word shifted. "Ninety-nine" was spoken, written as "99". The date is complete. |
| L5 COP31 | ⚠ flagged ×3 takes | "At the COP31 climate talks in Antalya, countries made progress on selected negotiating issues, but they did not agree the overarching cover decision led by the presidency. A just transition mechanism will be phased in, with adoption expected at COP32." | **Not a spoken error.** "COP thirty-one" / "COP thirty-two" were written as "COP31" / "COP32". "Antalya" recognised. The full stop after "issues" came out as a comma ("…issues, but they…"); the words are unchanged. |
| L6 EU | ✅ (take 2) | "European Council President António Costa said 24 of the EU's 27 member states supported a proposed extra loan of up to 45 billion euros for Ukraine in 2027. Support is not approval. The summit did not approve it…" | Every word present. Take 1 was flagged only because the comparison splits "António" at the accented "ó" ("ant" + "nio"). Take 2 was transcribed without that split and is the one used. |
| L7 close | ✅ | "Five decisions, few are finished. Announced is not delivered." | Every word present (see §4 on the comma) |

**Before the final voiceover:** the final freeze requires a clean automatic pass, and these three formatting gaps would fail it again. Three folding rules would fix that: "per cent" = "percent"; "COP thirty-one" = "COP31"; accented letters folded before comparison. They go in the shared `scripts/narrate.mjs`, in the same place as its existing "8%" = "8 percent" rule. **That is a change to shared code, so I haven't made it.** I'll make it only on your approval, before generating the final.

## 3. Pacing (measured from word timestamps)

| Line | Words | Seconds | Pace | Notes |
|---|---|---|---|---|
| L1 open | 7 | 3.4 | 122 wpm | Deliberate; see §4 |
| L2 Nepal | 62 | 24.3 | 153 wpm | Even, measured |
| L3 equipment | 43 | 17.6 | 147 wpm | Long full-stop pauses: 1.37 s after "India." and after "twenty-eight." Reads considered rather than slow. Acceptable. |
| **L4 RBI** | 69 | 22.8 | **181 wpm** | **Fastest line.** Sentence rates: 134 / **232** / 178 / **224** wpm. The two sentences that carry the meaning ("can dip to ninety per cent…" and "It is not a cut…") are rushed, and there is a 1.0 s gap between them. |
| L5 COP31 | 42 | 15.6 | 162 wpm | Fine |
| L6 EU | 58 | 21.5 | 162 wpm | Fine; 0.73 s beat after "December." |
| L7 close | 9 | 3.6 | 149 wpm | Fine |
| **Overall** | **290** | **108.9 of speech** | **160 wpm** | On the measured house pace (161) |

**Raw loudness:** −19.6 LUFS, peak −4.7 dBFS, LRA 3.6 LU. These are normal for an unmixed voice track; the mix normalises to −14 LUFS with true peak ≤ −2 dBTP. No clipping.

## 4. Pronunciation and tone: please check by ear

The transcription recognised every hard word correctly: OFFPAGE ("Off-Page"), crore, Balendra Shah, Antalya, António Costa, COP31 and COP32, RBI. That suggests clear pronunciation but doesn't prove it, so please listen for:

1. **L1 "Announced. Approved. Deferred."** The transcription heard commas. Check whether Alistair gives each word its own beat or runs them together as a list. For the title card, three separate beats work best.
2. **"crore"** (×3, L2–L3): should be one syllable, "kror".
3. **"Balendra Shah"** (L2) and **"António Costa"** (L6): stress and accent.
4. **"Antalya"** (L5): "an-TAHL-ya".
5. **L4 pace** (§3): does the RBI line sound rushed against the others?
6. **Tone overall:** the brief is measured editorial, no breaking-news urgency. My read of the numbers is that delivery is even (160 wpm, narrow loudness range); your ear decides.

## 5. Options for you

| Option | What happens |
|---|---|
| **A. Approve as is** | I add the three comparison folds (on your approval of that shared-code change), then generate and freeze the final voiceover with the same settings. A new final take may differ slightly from this preview; it is checked word for word again. |
| **B. Approve with an L4 fix** | Regenerate L4 only, as a preview. The words stay the same; punctuation only, to slow the two key sentences: "…can dip to ninety per cent of the requirement — down from ninety-nine — if the two-week average is met." Speed and settings unchanged. Then return to you. |
| **C. Change wording or pronunciation** | Tell me which line; I'll regenerate only that line and report again. |

The carousel is unchanged: all 58 checksums verified after this run. No final narration exists for the Reel (`narration/final/` has no WEEKLY entry).
