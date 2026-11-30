# RBI line (L4), approved wording: George preview

**Status:** preview for editorial review. **Voice not yet approved; nothing frozen; no full narration.** Chris remains the alternative; all earlier candidates are kept.

| | |
|---|---|
| Audio | `V3-B-george.wav` (normalised for listening, −16 LUFS) · `V3-B-george.raw.mp3` (API original) |
| Wording | Editor-approved final RBI wording, read directly from `narration.draft.json` L4 (rev 3). The preview text matches it exactly. |
| Voice | George – Warm, Captivating Storyteller (`JBFqnCBsd6RMkjVDRZzb`), premade |
| Model / settings | `eleven_multilingual_v2` · stability 0.50 · similarity 0.80 · style 0.15 · speaker boost · **speed 0.95 (house, unchanged)** |
| Length | 26.1 s file, 25.6 s of speech, 162 wpm overall |
| Cost | 419 characters of text-to-speech, plus one speech-to-text check |

## Word-for-word check

✅ **Word for word: no omissions, no substitutions.** The transcription heard:

> "The RBI has eased a daily rule for banks. Banks can let their daily CRR balances fall to 90% of the required amount, down from 99%, provided the two-week average is met. This takes effect from the fortnight beginning the 1st of December 2026. The change affects the daily maintenance requirement, not the prescribed CRR rate. It does not automatically mean lower loan rates."

"90%", "99%" and "1st of December 2026" are the transcription's spellings of the spoken "ninety per cent", "ninety-nine per cent" and "the first of December, twenty twenty-six".

## Pacing by sentence

Script words per minute from transcription timestamps; the gap is the pause after the sentence.

| Sentence | Old L4 (Alistair) | V2 George | **V3 George (approved wording)** |
|---|---|---|---|
| The RBI has eased a daily rule for banks. | 191 | 221 · 0.78 s | 221 · 0.68 s |
| Banks can let their daily CRR balances fall to ninety per cent … met. | 241 | 178 · 0.70 s | **180 · 0.86 s** |
| This takes effect from the fortnight beginning the first of December, twenty twenty-six. | 185 | 184 · 0.76 s | 181 · 0.76 s |
| The change affects the daily maintenance requirement, not the prescribed CRR rate. | 244 | 155 · 0.74 s | **161 · 0.84 s** |
| It does not automatically mean lower loan rates. | (none) | 220 (no pause before it) | **212, after a 0.84 s pause** |

Short sentences always score a high wpm.

**The edit worked:**
- Dropping "And" gives the last sentence **its own beat**: a 0.84 s pause where V2 had none.
- The two formerly rushed sentences stay at about **160–180 wpm** (from 241/244), with speed unchanged.

## Pronunciation: please confirm by ear

- **"CRR"** (twice): read as letters (transcribed "CRR"). ✅
- **Figures and date** transcribed correctly. ✅
- **"fortnight":** natural in George's British accent.
- **Still to check by ear:** stress on "**daily** maintenance requirement" versus "**prescribed** CRR rate" (the contrast the line depends on), and that "does not automatically" doesn't sound dismissive.

## Next, on your approval

1. Approve **George** as the WEEKLY voice (or switch to Chris), and this RBI read.
2. Then I generate the **full-length preview** of the 290-word narration in the approved voice and settings, with the same word-for-word check and pacing report. **It is not frozen until you approve it.**
3. After approval, the RBI scene's word cues move to the new wording. That's a reel-data change only; the chip text is listed in `../rbi-v2/RBI-WORDING-CHECK.md`.

Carousel: unchanged (58/58 checksums). No final narration exists for the Reel.
