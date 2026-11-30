# OFFPAGE WEEKLY 001: final mix report

**Status:** final mix delivered for your listening and approval. **Not frozen; no video render.** Nothing published, uploaded, scheduled, committed or pushed.

**Basis:**
- Refined Concept A (R2), 72 BPM, D natural minor.
- The −16 LUFS target and −2.3 dBTP ceiling are kept, as you decided.
- The isolated 3.6 dB limiter peak is accepted provisionally, and the master was **not** lowered to −16.6 LUFS.

## 1. Deliverables

All files are in this folder.

| File | Purpose | Length | SHA-256 |
|---|---|---|---|
| **`weekly-001-final-mix.wav`** | **Final mix**, 24-bit, 48 kHz, stereo | 128.00 s | `e8d6b17f9f47780c82145aca5f8be18c0b9b75aa46372efb3bc4e60abf61fa3b` |
| **`weekly-001-final-mix.mp3`** | Final mix, 192 kbps (also the **normal-speaker audition**) | 128.0 s | `d6d361598714e532d83c5545804b4df0419eb786f7ea8bc8b44e8536b199a208` |
| `weekly-001-final-phone-speaker-audition.mp3` | **Phone-speaker audition**: the final mix through a 300 Hz–7 kHz simulation | 128.0 s | `0fc20fa26c86a24f4d008f293f50994428d43531a2d3b8c97ddfcf705c309b8c` |
| `weekly-001-final-music.wav` / `.mp3` | Music stem as composed (no voice, no ducking), for reference | 128.00 s | `f501a58001a25e2b…` / `311e4f77c693e210…` |
| `weekly-001-final-mix.pre-trim.wav` | The render before the −0.02 dB ceiling trim (§2), for the record | 128.00 s | `b66f4e005c29d077…` |
| `measurements.json` | Every processing setting, the limiter report, the intelligibility checks | (none) | (none) |
| `stt-check.json` | Speech-to-text, all 291 words, final mix and phone audition | (none) | (none) |
| `verification.json` | 8× true peak, ceiling check, identity with the approved preview, file checksums | (none) | (none) |

## 2. How the final mix was made

1. **The approved R2 processing, unchanged.** The same script (`scripts/weekly/music_mix_preview_r2.py`; only an output-folder option was added) ran on the same frozen narration and the same engine renders. The result is **byte-identical to the approved preview** (`a-r2-mix-preview.wav` = `weekly-001-final-mix.pre-trim.wav`, SHA-256 `b66f4e00…`). The music stem is also byte-identical to `a-r2-music-preview.wav`. Everything approved in R2 is therefore preserved exactly:
   - the revised opening signature (level with the bed, −1.5 dB duck);
   - the shortened, faded transitions;
   - the 1 dB quieter RBI bed;
   - the closing resolution starting after "…not delivered.";
   - the phone-speaker midrange treatment.
2. **Ceiling trim: one static gain of −0.02 dB.**
   - Measured at 8× oversampling to four decimals, the R2 render peaked at **−2.2871 dBTP**, 0.013 dB over your −2.3 dBTP ceiling. The standard 4× meter rounds it to −2.3, which hid this in the preview report.
   - The trim brings it to **−2.3071 dBTP**. It's a pure gain change: no dynamics, no EQ, no change to the limiter's work.
   - Script: `scripts/weekly/final_mix_trim.py`. The untrimmed file is kept.
3. **Format and encoding:** the MP3 and phone audition were encoded from the trimmed WAV (libmp3lame, 192 kbps).

**George's frozen narration** was read only, after its checksum was verified against `FROZEN.json`. In the mix it receives only the master gain, the look-ahead limiter on the full mix, and the −0.02 dB trim: no EQ, no compression.

## 3. Loudness, true peak and limiter

| Measure | Final mix WAV | Final mix MP3 (decoded) | Music stem WAV |
|---|---|---|---|
| Integrated loudness | **−16.0 LUFS** | −16.3 LUFS | −16.0 LUFS |
| True peak, 8× oversampled | **−2.3071 dBTP** ✅ (ceiling −2.3) | −2.4950 dBTP | −4.6407 dBTP |
| True peak, 4× (ebur128) | −2.3 dBTP | −2.5 dBTP | −4.6 dBTP |
| Sample peak | −2.3255 dBFS | (none) | −4.6465 dBFS |
| Loudness range | 2.3 LU | 2.3 LU | 1.7 LU |

The MP3 reads 0.3 LU lower than the WAV because of the encoder's high-frequency band-limiting. It's normal and within tolerance; the WAV is the master.

**Limiter** (look-ahead true-peak limiter on the full mix, 4× oversampled detection, 5 ms look-ahead, 120 ms release, detector ceiling −2.3 dBTP; unchanged from R2):

| Gain before limiter | Max reduction | Mean reduction while active | Time active | Time > 1 dB | Time > 2 dB | Events |
|---|---|---|---|---|---|---|
| +7.4 dB | **3.59 dB** (accepted provisionally) | 0.44 dB | 15.6% | 1.79% | 0.29% | 53 |

## 4. Speech intelligibility

| Check | Result |
|---|---|
| **Speech-to-text, final mix WAV, all 291 approved words** | ✅ **word for word**; "will return to it in December" confirmed |
| **Speech-to-text, phone-speaker audition, all 291 words** | ✅ **word for word**; "will return" confirmed |
| Voice over music during speech (K-weighted), whole Reel | **19.9 dB** (house minimum 18) |
| By section | Open 18.5 · Nepal 19.9 · Equipment 19.8 · **RBI 20.9** · COP31 19.8 · EU 19.8 · Close 19.1 dB |
| Speech band (1–4 kHz), voice over music | 29.8 dB |
| Phone-speaker simulation, voice over music during speech | 23.4 dB |
| Opening signature | Level with the bed (−0.1 dB); 20.0 dB under George |
| Closing signature | Level with the bed (−0.1 dB); plays after George finishes |

## 5. Mono compatibility

| Check | Result |
|---|---|
| Final mix: loudness change when summed to mono | **−0.01 dB** |
| Final mix: L/R correlation | 0.997 (voice-centred) |
| Music stem: L/R correlation | 0.83 (wide but mono-safe) |

## 6. Integrity

| Asset | Result |
|---|---|
| Frozen narration (12 files vs `FROZEN.json`) | ✅ 12/12 unchanged |
| Approved script `script.rev4.json` | ✅ unchanged (part of the frozen set) |
| Carousel | ✅ 58/58 checksums |
| Brand identity kit, music engine snapshot, approved preview files | ✅ not written |
| Git | ✅ nothing staged or committed |

## 7. Remaining issues

1. **The limiter's isolated 3.59 dB peak** is over the 2–3 dB expectation; you accepted it provisionally. It's a single transient, and the limiter is past 2 dB for only 0.29% of the Reel. Please confirm by ear.
2. **The ceiling trim (−0.02 dB)** makes the final WAV differ from the approved preview by that gain alone. The untrimmed render is kept and proven identical to the preview.
3. **Phone loss of the bed** is 6.3–6.7 dB, improved from 7.1 but still above my own 6 dB target. The voice and signature carry on phones; the sub heartbeat is by design felt rather than heard. The phone audition file lets you judge.
4. **I can't listen.** Every finding here is measured. The listening judgement (signature character, transitions, resolution, limiter transparency) is yours.
5. **Not frozen yet.** On your approval I will lock the final mix the same way as the voiceover: read-only, with a checksum manifest. The video render follows only after that, as a separate approval.

## 8. Your decision

**Approve** the final mix, after which I lock it, **or** name changes.
