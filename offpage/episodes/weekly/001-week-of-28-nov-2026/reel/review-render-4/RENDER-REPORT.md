# OFFPAGE WEEKLY 001 · Reel · Review render 4 (final revision before publication)

**Status:** review render for final editorial approval. Not final and not locked. Not uploaded, published, scheduled, committed or pushed.
Rendered 29 Nov 2026 from render 3, with the editor's four refinements. Renders 1, 2 and 3 are untouched (checksums below).

## Files in this folder
| File | Purpose |
|---|---|
| `weekly-001-review-4.mp4` | **Corrected review render:** 1080×1920, 30 fps, 128.000 s. SHA-256 `fd7fc045ce2d0cd26abcd0c1f8ea03911da1a6fea9b1aa6f37a3248c959530e1` |
| `weekly-001-review-4-540x960.mp4` | **Phone-size review copy** (12.6 MB) |
| `weekly-001-review-4-original-mix.mp4` | The same picture with the untouched approved mix (no chapter sounds), for comparison |
| `weekly-001-review-4.srt` | Burned-in subtitles (80 cues, unchanged) |
| `transition-sound-audition/` | **Transition-sound audition** (MP3 and WAV): `01` the five slams alone at their real level (5.3 s); `02` the same normalised to −6 dBFS to hear the character (5.3 s); `03` each story change in context, the end of one story into the start of the next (20.9 s); `04` A/B for each story change, render 3 then render 4 (45.8 s) |
| `publishing/caption.txt` | **Instagram caption** with CC BY attributions and links (2,162 characters; limit 2,200) |
| `publishing/first-comment.txt` | Every source and remaining image link (1,909 characters), to post as the first comment |
| `ASSET-REGISTER.md`, `asset-manifest.json` | **Updated asset register** and full provenance |
| `audio/chapter-sfx.json` | Sound design, levels, clearance before each word, audibility measurements |
| `chapters.json`, `render-report.json` | Chapter timings; machine-readable validation results |

## 1. COP31 chapter title
The title now reads "THE CLIMATE TALKS", matching the approved story: progress on selected issues, no overarching agreement. Nothing else on the card changed. (QA frame checked at 1:18.0.)

## 2. Transition sound: paper-slam
**Why render 3's slam could not be heard:** most of its energy was a 58 Hz thump. Phone speakers barely reproduce that, and on headphones it sat under the music in the gap. Measured, it was 25–35 LU below the voice, and it raised the level in its window by less than 1 LU.

**The new sound:** a tactile paper impact made from filtered noise at 350–4500 Hz with paper-fibre crackle. It has a soft 3 ms attack (no click), a 45 ms decay and a 7 kHz low-pass (no harsh top). Underneath sits a subtle low body, a 95→82 Hz sine 5 dB below the impact. The slam is 0.26 s long and ends cleanly: no boom, no whoosh, no reverb tail. It is synthesised with the same building blocks as the approved WEEKLY paper sounds, with no samples.

**Level:** you suggested +3–4 dB as a starting point. I measured that first: at +3.5 dB the slam was still 25–35 LU below the voice and still masked. So each slam is set by measurement to the rule the approved WEEKLY sound effects already follow, **18 LU below the voice** (the next story's speech, BS.1770 momentary loudness, averaged over headphone and phone listening). In peak level that is **11–21 dB above render 3's setting, not 3–4 dB.** I kept it as specified rather than splitting the difference. If it is now too present, every slam can come down together in one step, for example by 4–6 dB.

| Chapter | Slam ends | Next word | Clear before the word | Headphones: slam below the voice | Phone speaker: slam below the voice | Window loudness rise over the approved mix (headphones / phone) |
|---|---|---|---|---|---|---|
| 01 | 5.604 s | 5.764 s | 0.16 s | 18.5 LU | 17.6 LU | +6.4 / +10.8 LU |
| 02 | 32.318 s | 32.578 s | 0.26 s | 19.3 LU | 16.7 LU | +2.7 / +5.5 LU |
| 03 | 49.743 s | 50.003 s | 0.26 s | 17.6 LU | 18.4 LU | +4.7 / +6.8 LU |
| 04 | 77.593 s | 77.854 s | 0.26 s | 17.8 LU | 18.2 LU | +2.8 / +5.6 LU |
| 05 | 95.763 s | 96.022 s | 0.26 s | 18.2 LU | 17.8 LU | +3.0 / +6.2 LU |

- **Clearance:** every slam ends at least 0.12 s before the next spoken word (0.16–0.26 s by the frozen timing). Measured on the narration audio, the words start later still.
- **Unchanged outside the sound:** the audio outside the five 0.26 s windows is **bit-identical to the approved final mix**, checked sample by sample. The music and George's narration are not touched; the slam is only added within its window.
- **Loudness:** the render 4 mix and the delivered MP4 are both **−16.0 LUFS integrated, −2.3 dBTP**, the same as the approved mix. The slam peaks are −11.7 to −17.6 dBFS, well below the ceiling.
- **Audibility is measured, not heard.** The phone figures use a small-speaker simulation (mono, 300 Hz high-pass, 10 kHz low-pass). I cannot listen, so please judge with `transition-sound-audition/03` and `04` on headphones and on a phone speaker before approving.

## 3. XCMG logo check
| Where | What is visible | Action |
|---|---|---|
| Opening, 0:01.3–0:02.3 (full frame) | A close-up of the bucket and arm, no lettering | None |
| Equipment tile, 0:36.9–0:39.7 | "XCMG" was readable on the boom at 0:38.0–0:39.7, while "₹11,000 CR · SCHEME OUTLAY" was on screen. That could suggest an unsupported link between a Chinese manufacturer and India's scheme. | **Cropped:** the shot is held to the bottom edge with a push-in, so the top ≈23 % of the picture, including the boom's lettering, stays out of frame. Checked at 0:37.0, 0:38.5, 0:39.3 and 0:39.5. The clip, label and timing are unchanged. |
| Closing thumbnail, 2:01.7–2:06.7 | 112×72 px; no lettering legible | None |
| Chapter 02 card | Uses the precision-machining frame since render 3 | None |

## 4. Image credits and caption
- **Caption** (`publishing/caption.txt`): the same facts and wording as the approved carousel caption ("Swipe →" removed).
  - It adds the Reel's on-screen source list, exactly as shown in the video.
  - It gives the CC BY attributions in title, author, licence and source form:
    - RBI building: "Mumbai, reserve bank of india 01" by Sailko, CC BY 3.0, licence link and Commons link, "Modified".
    - Costa photo: Dati Bendo / European Union, 2026, CC BY 4.0, licence link and Commons link, "Modified".
  - It credits the GODL-India photos (Prime Minister's Office, India), the public-domain COP31 photo (Press Information Department, Bangladesh) and the Pexels/Pixabay footage.
- **First comment** (`publishing/first-comment.txt`):
  - The full links for every story source: S1, S4, S10, S11, S12, S15, S18, S20 and S24 in the verification register.
  - The full links for the remaining photos.
  - All links are copied from `verification.md` and the asset manifest.
- **Instagram limits:** the full set of links does not fit in one 2,200-character caption. The CC BY links go in the caption and the rest in the first comment. Instagram does not make caption links clickable, so the URLs are there for transparency and licence compliance.

## Validation (delivered MP4)
| Check | Result |
|---|---|
| Inputs | Final mix 2/2, frozen narration 12/12 and carousel 58/58 checksums match. 18 clips, 10 stills and 3 flags match the manifest. |
| Narration | **All 291 words.** Speech-to-text matches the frozen script word for word, with no differences. The narration and script are unchanged. |
| Audio | AAC 48 kHz stereo, **−16.0 LUFS, −2.3 dBTP**. Bit-identical to the approved final mix outside the five slam windows. |
| Sync | A/V duration difference 0 ms; offset against the audio master 0 ms (cross-correlation). |
| Subtitles | 80 cues. The text matches the script, with no overlaps; the shortest cue is 0.80 s and the longest line 30 characters. |
| Video | 1080×1920, 30/1 fps, **3,840/3,840 frames, 128.000 s**. H.264 High, yuv420p, CRF 16. |
| Black frames | None. |
| Layout gate | Passed: safe zone, text at least 28 px, action rail, subtitle plate, no overlaps, including every chapter sheet. |
| Facts | Unchanged: story order, every figure, factual wording, source lines, and the two separate €45 bn PROPOSAL · NOT APPROVED cards. The only on-screen text change is the chapter 04 title. |
| Untouched | Narration, script, final mix, music engine, carousel, brand kit. Render 1 `4eec2f28…`, render 2 `3a40fd5a…`, render 3 `2637f5e4…` (checksums unchanged). Git HEAD `fbd521d`, with nothing staged or committed. |

## Cleanup
- **Removed:** the muted intermediate picture (173 MB) and the render staging copy `reel/out/_public/weekly-001-reel` (3.6 GB).
- **Nothing new downloaded.** All provenance is kept in `asset-manifest.json`.
