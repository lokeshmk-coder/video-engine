# RBI line (L4) revision: voice preview report

**Status:** preview only. Shortlist voices C (Chris) and B (George); **no voice approved, nothing frozen, no full narration.** All four earlier candidates (reference, A, B, C) are kept unchanged in `../`.

**Wording check:** `RBI-WORDING-CHECK.md`.
- **V1** is your wording exactly. It has three flags: "now" is premature, "daily balances" is ambiguous, and the effective date is missing.
- **V2** is your sentence split with minimal corrections. No fact changed.

## Samples

All samples: model `eleven_multilingual_v2`, **house settings** (stability 0.50, similarity 0.80, style 0.15, speaker boost, **speed 0.95**), `mp3_44100_128` → 48 kHz → −16 LUFS, the same chain as the audition.

| File | Version | Voice | Length | Overall pace | Speech-to-text |
|---|---|---|---|---|---|
| `V2-C-chris.wav` | **V2 (corrected)** | Chris – Charming, Down-to-Earth (`iP95p4xoKVk53GoZ742B`) | 25.6 s | 167 wpm | ✅ word for word |
| `V2-B-george.wav` | **V2 (corrected)** | George – Warm, Captivating Storyteller (`JBFqnCBsd6RMkjVDRZzb`) | 26.4 s | 162 wpm | ✅ word for word |
| `V1-C-chris.wav` | V1 (as proposed) | Chris | 19.8 s | 148 wpm | ✅ word for word |
| `V1-B-george.wav` | V1 (as proposed) | George | 17.0 s | 174 wpm | ✅ word for word |

## Pacing by sentence

Script words per minute, from speech-to-text word timestamps; the gap after each sentence is in seconds.

| Sentence | Old L4 (Alistair) | V2 Chris | V2 George |
|---|---|---|---|
| The RBI has eased a daily rule for banks. | 191 | 216 · gap 0.72 | 221 · gap 0.78 |
| Banks can let their daily CRR balances fall to ninety per cent … provided the two-week average is met. | **241** (the old long sentence) | **181** · gap 0.94 | **178** · gap 0.70 |
| This takes effect from the fortnight beginning the first of December, twenty twenty-six. | 185 | 205 · gap 0.86 | 184 · gap 0.76 |
| The change affects the daily maintenance requirement, not the prescribed CRR rate. | **244** (old "It is not a cut…") | **167** · gap 0.66 | **155** · gap 0.74 |
| And it does not automatically mean lower loan rates. | (part of the above) | 233 | 220 |

Short sentences always score a high wpm.

**Result:** the two sentences that were rushed are now **25–35% slower, with speed unchanged at 0.95**. The improvement comes from the sentence split, not a speed setting. Both voices now sit in the same range as their L2 Nepal reading (≈150–190 wpm for full sentences).

**V1 for comparison:** George reads V1's long sentence at 194 wpm and Chris at 168. V1 is shorter (no opener, no date), but it carries the three verification flags.

## Pronunciation

- **"CRR"** (twice): transcribed as "CRR" in all four takes, so it is read as letters. ✅
- **"ninety per cent" / "ninety-nine per cent"** heard as "90%" / "99%". ✅
- **"the first of December, twenty twenty-six"** heard as "the 1st of December 2026". ✅
- **"fortnight"** recognised. Listen for the American voice (Chris): "fortnight" is a British word and can sound less natural in an American read.
- **Punctuation:** the transcription ran "…CRR rate. And it does not…" together. Check by ear whether each voice gives "And it does not automatically mean lower loan rates" its own beat. Both leave no measurable pause there.

## Effect on total length

V2 adds about **3 s** to the RBI line compared with the old L4 (22.9 s). Combined with Chris's and George's slightly slower reading of the other lines (L2 excerpt: 151 / 147 wpm against Alistair's 156), the full narration would land at roughly **118–122 s**, plus the outro. That is within 100–130 s; this is an estimate, measured properly at the full-length preview.

## Cost

**1,430 characters** of text-to-speech (V1 292 × 2, V2 423 × 2), plus speech-to-text checks: 4 word checks and 8 pacing passes, ≈ 3 min of audio. The pacing was re-run twice, because the first sentence-alignment method mismatched sentence starts; the figures above use 3-word anchors and are consistent.

## Your decisions

1. **RBI wording:** approve V2, or amend it. If V2 is approved, the RBI scene's word cues move as described in the wording check; that's a data change only, made after your approval.
2. **Voice:** C (Chris) or B (George). The other candidates stay available.

After both approvals, I generate the **full-length preview** in the chosen voice. That still isn't the final voiceover; it waits for your sign-off.

Carousel: unchanged (58/58 checksums). No final narration exists for the Reel.
