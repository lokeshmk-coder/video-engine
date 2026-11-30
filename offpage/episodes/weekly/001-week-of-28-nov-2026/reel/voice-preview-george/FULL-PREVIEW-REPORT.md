# WEEKLY 001: full-length narration preview, George

**Status:** preview for editorial review. **Not the final voiceover. Not frozen.** No music, mix, render or upload. Nothing committed.

| | |
|---|---|
| **Audio** | `weekly-001-full-preview-george.mp3` (192 kbps review copy). Source: `offpage/reel/narration/auditions/weekly-001-reel/george-full/narration.wav` plus per-line `L1–L7.wav` |
| Script | `narration.draft.json` **rev 3** (sole source; the run stops if L4 differs from the approved RBI text or the total isn't 290 words) |
| Voice | George – Warm, Captivating Storyteller (`JBFqnCBsd6RMkjVDRZzb`), premade |
| Model / settings | `eleven_multilingual_v2` · stability 0.50 · similarity 0.80 · style 0.15 · speaker boost · speed 0.95 (house, from `voices.json`, unchanged) |
| Length | **122.9 s** of narration (122.1 s of speech plus 0.4 s lead-in and tail). With the ~2.2 s outro, the Reel runs **≈ 125 s**, inside 100–130 s. |
| Cost | **2,567 characters** sent: 1 take per line plus 2 retakes of L6 (see §2). Plus 9 speech-to-text checks. |
| Code | `offpage/reel/scripts/weekly/full-preview.mjs` (generation), `preview-analysis.mjs` (analysis, no API calls) |

## 1. Word-for-word check (all 290 words)

| Line | Result | Notes |
|---|---|---|
| L1 open | ✅ | "OFFPAGE" heard as "Off-Page" (correct) |
| L2 Nepal | ✅ | "15,000 crore", "Nepal's Prime Minister Balendra Shah", "3,500 crore", "11,500 crore", "post-disaster" all heard |
| L3 equipment | ✅ | "Union Cabinet", "11,000 crore", "eight years", "2028" |
| L4 RBI (approved wording) | ✅ | "RBI", "CRR" (as letters), "90%", "99%", "two-week", "fortnight", "1st of December 2026", "prescribed CRR rate" |
| L5 COP31 | ✅ | "COP31", "Antalya", "COP32", "just transition" |
| **L6 EU** | ⚠ **flagged in 3 of 3 takes** | Script: "…and leaders **return** to it in December." Heard: "…and leaders **returned** to it in December." See §2. |
| L7 close | ✅ | (none) |

**289 of 290 words confirmed. One word (L6, "return") is heard as a different tense in every take.**

## 2. The L6 issue: "return" heard as "returned"

- **What happens:** the "n" of "return" runs into the "t" of "to", so "return to it" sounds like "returned to it". The transcription heard "returned" in **all three takes**, so a listener may too.
- **Why it matters:** "leaders returned to it in December" states, in the past tense, something that hasn't happened yet (the December summit is still to come).
- **Options:**
  - **(a)** Listen and judge. If you hear "return", keep it.
  - **(b)** A one-word wording change for your approval: "…and leaders **will return** to it in December." Same fact, unambiguous future. Only L6 would be regenerated.
  - I have **not** changed the wording.

## 3. Pacing

**Overall:** 290 words over 122.1 s of speech = **142 wpm**, unhurried and measured. That is slower than the Alistair preview (160 wpm), as the audition suggested.

| Line | Length | Pace |
|---|---|---|
| L1 open | 3.7 s | 113 wpm |
| L2 Nepal | 25.5 s | 146 wpm |
| L3 equipment | 16.6 s | 155 wpm |
| **L4 RBI** | 26.4 s | **157 wpm** (Alistair's old L4: 193) |
| L5 COP31 | 17.4 s | 145 wpm |
| L6 EU | 24.1 s | 145 wpm |
| L7 close | 3.8 s | 144 wpm |

**Sentence level:** no sentence of 8 or more words runs faster than **193 wpm**. The fastest is L6's "Support is not approval: the summit did not approve it…"; the RBI line's long sentence is 171 wpm. **Nothing is rushed by the threshold used** (over 200 wpm for sentences of 8+ words). The full per-sentence table is in `analysis.json`.

**Missing beats** (sentence-to-sentence gaps under 0.25 s):

| Where | Gap | Effect |
|---|---|---|
| **L1** "Announced. / Approved. / Deferred. / This is OFFPAGE Weekly." | 0.02 / 0.09 / 0.16 s | **The three title words run together as a list.** The opening graphics land one strip per word and need a beat each. |
| **L4** "…not the prescribed CRR rate." → "It does not automatically mean lower loan rates." | 0.22 s | In the full-line take the final sentence loses the beat it had in the short RBI preview (0.84 s). This is **inconsistent delivery** between takes of the same text. |
| L2 "Most of it is credit." → "Three thousand…" | 0.19 s | Minor; the hook line runs on |
| L7 "Few are finished." → "Announced is not delivered." | 0.13 s | The closing line comes in quickly |

**No unnatural mid-sentence pauses** (none of 0.55 s or more inside a sentence).

**Possible fix, with no wording or speed change:** generate the four places above sentence by sentence (the R2 technique from the audition) and join them with set breaths: about 0.45 s between the title words and about 0.6–0.8 s before "It does not…" and "Announced is not delivered." In the audition that technique proved it controls the gaps precisely. **Proposed only; awaiting your approval.**

## 4. Pronunciation (names, figures, acronyms, dates)

All terms were recognised by the transcription (§1), so they are clearly enunciated. These still need your ear:

| Item | Listen for |
|---|---|
| crore (×3) | One syllable, "kror" |
| Balendra Shah | "ba-LEN-dra SHAH" |
| Nepal | British "ne-PAWL" is expected from George |
| RBI, CRR, EU | Letters ✅ (transcribed as acronyms) |
| COP thirty-one / thirty-two | "cop" as a word ✅ (transcribed COP31 / COP32) |
| António Costa | Transcribed with the accent: anglicised, but recognised |
| Antalya | "an-TAHL-ya" |
| Dates and years | "the first of December, twenty twenty-six", "twenty twenty-eight", "twenty twenty-seven" ✅ |

## 5. The RBI contrast: "daily maintenance requirement" vs "prescribed CRR rate"

This is a rough proxy from the audio: each word's loudness and length relative to the L4 line's median word. **It is not a substitute for listening.**

| Word | Loudness vs median | Length vs median |
|---|---|---|
| **daily** | **+1.5 dB** | 1.13× |
| maintenance | −1.2 dB | 1.69× |
| requirement, | −2.5 dB | 2.61× (falling phrase end) |
| **prescribed** | −0.3 dB | **2.00×** |
| **CRR** | **+1.5 dB** | 2.04× |
| rate. | −7.5 dB | 1.57× (sentence end) |

**Reading:** "daily" gets a small loudness lift, and "prescribed CRR" gets length and a lift on "CRR". That is a mild contrast in the right places, not a strong one. If it sounds flat to you, the sentence can be generated on its own with "previous text" context, but that only nudges intonation, not dependably. The sure route would be wording, which isn't proposed.

## 6. Your decisions

1. **L6 "return/returned":** (a) keep after listening, or (b) approve "will return".
2. **Beats** (L1 title words, L4 final sentence, optionally L2 and L7): approve the sentence-by-sentence fix, or keep as is.
3. **George as the final voice:** after the above, I regenerate only the affected lines as preview, report again, and freeze **only on your explicit approval**.

Carousel: unchanged (58/58 checksums). No final narration exists (`narration/final/` has no WEEKLY entry). Earlier previews (Alistair, the auditions, the RBI tests) are all kept.
