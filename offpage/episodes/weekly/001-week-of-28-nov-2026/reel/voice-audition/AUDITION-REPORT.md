# WEEKLY 001: natural voice audition (editor gate)

**Status:** audition samples only, for your choice. **Nothing frozen; no final narration; no full-length narration generated; no Reel render.** Alistair's earlier preview take is **not** approved and is kept only as the reference.

## 1. How it was run (identical conditions)

| | |
|---|---|
| Excerpt (all voice tests) | **L2, verbatim** from `narration.draft.json` rev 2 (62 words, 384 characters). It has ₹ figures (fifteen thousand / three thousand five hundred / eleven thousand five hundred crore), "crore", Nepal, the name Balendra Shah, and ordinary sentences, including the short beat "Most of it is credit." |
| Model | `eleven_multilingual_v2` for every sample |
| Request | `with-timestamps`, `mp3_44100_128` (the same as the narration pipeline) |
| Processing (identical) | 48 kHz stereo PCM, then one loudness pass to **−16 LUFS / −1.5 dBTP** so no sample sounds better just by being louder. Raw API audio is kept as `*.raw.mp3`. |
| Checks | Speech-to-text (scribe_v1) word-for-word against the script; pacing from STT word timestamps (script word counts per sentence over spoken time) |
| Code | `offpage/reel/scripts/weekly/audition.mjs`, `audition-pacing.mjs`. These are new, audition-only scripts; the shared narration script is unchanged. |
| Key | Loaded from `space-shorts/.env` into the process only; never written or printed |

## 2. The samples (listen in this order)

| File | Test | Voice | Category | Settings | Length |
|---|---|---|---|---|---|
| `0-reference-alistair-current.wav` | Reference | Alistair – Clear, Neutral & Informative (`l30f87tf05uxyknGdDw6`) | professional | stability 0.50 · similarity 0.80 · style 0.15 · speaker boost · speed 0.95 (current house settings) | 24.3 s |
| `A-alistair-adjusted.wav` | **A** | Alistair (same voice) | professional | **stability 0.40** · similarity 0.80 (kept) · **style 0.25** · speaker boost · speed 0.95 | 24.3 s |
| `B-george.wav` | **B** | George – Warm, Captivating Storyteller (`JBFqnCBsd6RMkjVDRZzb`), British, middle-aged | premade | house settings | 25.7 s |
| `C-chris.wav` | **C** | Chris – Charming, Down-to-Earth (`iP95p4xoKVk53GoZ742B`), American, middle-aged, "conversational" | premade | house settings | 25.0 s |

**Why these voices:** I chose from the voices already available to the account, so nothing was added to the library and no account settings changed. I went by ElevenLabs' labels and descriptions; **I can't hear the samples, so these are well-reasoned starting points, not judgements of sound.**
- **B, George:** labelled warm and narrative, not news or advertising. British, but an international, unforced accent.
- **C, Chris:** labelled conversational and down-to-earth, closest to "a person explaining a story".
- **I avoided** voices labelled advertisement, social media, high-energy or hyped (for example Bill (Wise), Scotty, Larry, Liam, Charlie), and Daniel ("Steady Broadcaster": a newsreader).
- **Possible next round if neither works:** Andrew ("relaxed and deep", conversational), Josh ("slow, natural and calm"), Marcos ("warm, direct"). Also Ranbir Merchant ("warm & friendly", Indian English, narrative): a strong fit for Indian names and "crore", though less neutral-international.

## 3. Results

**Speech-to-text:** A, B and C are all **word for word: no omissions, no substitutions.** All three were heard as "15,000 crore rupees … Nepal's Prime Minister Balendra Shah … 3,500 crore … 11,500 crore", with the names and "crore" recognised.

**Pacing** (script words per minute per sentence; gaps between sentences in seconds):

| Sentence | Reference | A | B George | C Chris |
|---|---|---|---|---|
| "India has announced … Balendra Shah." | 156 | 158 | 146 | 160 |
| "Most of it is credit." | 250 | 246 | 288 | 313 |
| "Three thousand five hundred crore … infrastructure." | 140 | 139 | 135 | 145 |
| "Eleven thousand five hundred crore … repaid." | 187 | 188 | 176 | 179 |
| "The projects are still to be agreed." | 266 | 256 | 262 | 273 |
| **Whole excerpt** | **156** | **158** | **147** | **151** |
| Gaps between sentences | 0.66 / 0.44 / 0.68 / 0.62 | 0.58 / 0.44 / 0.58 / 0.54 | 0.78 / 0.62 / 0.68 / 0.86 | **0.94 / 0.94 / 0.92 / 0.74** |

(Short sentences always score a high wpm; compare columns, not rows.)

**What the numbers suggest (please confirm by ear):**
- **A ≈ the reference in timing.** Lower stability and higher style change timbre and inflection, not pace. Listen for whether it sounds less "read".
- **B (George)** is the most unhurried, with even breaths between sentences.
- **C (Chris)** leaves the longest pauses (≈0.9 s) and says "Most of it is credit." quickly. That is a conversational rhythm: a beat, then a quick aside.

**Pronunciation to check by ear:**
- "crore" (one syllable, "kror");
- "Balendra Shah" (ba-LEN-dra SHAH);
- "Nepal's";
- the numbers. The British voices (Alistair, George) and the American (Chris) will differ on "Nepal" (ne-PAWL / nuh-PAHL); either is acceptable.

The transcription can't judge stress or accent, only the words.

## 4. RBI-line (L4) test: Alistair house settings, the whole line, words unchanged

| File | Approach | Sentence 2 ("…can dip to ninety per cent…") | Sentence 4 ("It is not a cut…") | Whole line | Length |
|---|---|---|---|---|---|
| `0-reference-alistair-current-rbi.wav` | Current take | 241 wpm | 244 wpm | 193 wpm | 22.9 s |
| `R1-rbi-punctuation.wav` | Punctuation only: dashes around "down from ninety-nine" and before "and does not" | 237 | 261 | 196 | 22.5 s |
| `R2-rbi-sentence-by-sentence.wav` | Each sentence generated separately with its neighbours as context, joined with 0.45 s breaths | 236 | 268 | 183 | 23.1 s |
| `R3-rbi-line-speed.wav` | **L4 only** at speed 0.88 (the rest of the narration stays at 0.95) | **209** | **219** | **169** | 24.9 s |

**What the RBI test shows:**
- **R1 doesn't work:** the model largely ignores the dashes.
- **R2 adds air between sentences** (gaps up to 1.8 s) but doesn't slow the rushed sentences themselves.
- **R3 is the only one that slows them**, by about 12%, and they are still faster than the other lines' sentences (≈140–190 wpm).
- **The root cause is editorial:** sentence 2 is 26 words with three figures, and sentence 4 is a dense double negative. **A full fix would need a wording change**, for example splitting sentence 2 in two. I haven't made one; the approved wording is unchanged. If you want, I can propose a split for your approval.
- Without a wording change, **R3, alone or combined with R2's breaths, is the best line-level option.** Whichever voice you pick, I'll re-run this test with it.

**RBI transcriptions:** all three are word for word. The automatic check flags them only because the transcription writes "the first of December" as "the 1st of December"; the folds in this report's comparison didn't yet cover "1st" = "first". "Ninety per cent" was heard as "90%" and "ninety-nine" as "99", both correct.

## 5. Cost

| Item | Characters billed (text length) |
|---|---|
| A, B, C: 3 × 384 | 1,152 |
| R1 / R2 / R3 | 388 / 385 / 385 |
| **Total text-to-speech** | **2,310 characters ≈ 3.7% of the Starter plan's 61,977 monthly characters.** The account counter showed 2,246 used at the end (from 1,449); it updates with a delay. |
| Speech-to-text (scribe_v1) | 14 transcriptions of 22–26 s each (≈ 5.6 min of audio): 6 word checks and 8 pacing passes |

**Correction:** the first pacing pass had a unit error that gave identical sentence speeds for every voice. It was discarded and recomputed from speech-to-text timestamps; the tables above are the recomputed values.

## 6. Your choice

1. **Voice:** Reference / A / B / C (or "another round", naming a direction).
2. **RBI line:** R3 (line speed), R3 + R2 breaths, or a wording split for your approval.

After you choose, I'll generate **only a full-length preview** in the chosen voice for your listening approval. Nothing is frozen until you explicitly approve it.

Carousel: unchanged (58/58 checksums verified after this run).
