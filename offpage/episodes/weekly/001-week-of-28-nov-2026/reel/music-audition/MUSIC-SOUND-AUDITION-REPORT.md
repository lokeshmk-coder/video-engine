# OFFPAGE WEEKLY 001: music and sound design

## ▶ CURRENT: Concept A, refined preview (r2), for editorial approval

**Status:** REFINED PREVIEW for your approval. **Not the final mix or master.** No video render; nothing published, uploaded, scheduled or committed. The original audition record (concepts A and B) follows below, unchanged, for history.

**Listen:**

| File | Contents |
|---|---|
| `../music-preview-a-r2/a-r2-mix-preview.mp3` | Music + George, full length, 128.0 s |
| `../music-preview-a-r2/a-r2-music-preview.mp3` | Music only, 128.0 s |
| `../music-preview-a-r2/a-r2-mix-phone-sim.mp3` | The mix through a phone-speaker simulation |

### R1. What changed from audition A (your decisions of 28 Nov)

| Decision | How it was done | Result |
|---|---|---|
| **Keep Concept A** (72 BPM, D natural minor, evolving pad + low strings, sub heartbeat, felt-piano/bell signature, neutral mood, no melody under narration) | New preset `weekly-a-r2.base.toml` and arrangement `weekly-001-audition-a-r2.json`, built from A. The audition-A files are unchanged. | Same composition; the changes are listed below |
| **Opening signature: modest exemption from ducking** | The engine now renders the bed and the felt-piano/bell part separately, so they can be treated separately. During the signature the felt piano ducks **−1.5 dB** (the bed ducks −4 dB) and gets half the speech-band cut (−2 dB instead of −4 dB). Its level is set to **match the bed**. In audition A it sat about **10 dB under** the bed, which is why it risked going unnoticed. | Signature level with the bed (−0.1 dB); **20.0 dB under George** during the words. Recognisable, never over him. |
| **Transitions: shorter decay** | The note is shortened from 10 sixteenths to 3 (0.62 s), **and** faded out from +0.30 s, reaching silence at least 0.05 s before the next story's first word. Same felt-piano note and synthesised paper texture; no whooshes, no impacts. | Silent before each next word: Nepal 0.05 s, Equipment 0.15 s, RBI 0.08 s, COP31 0.05 s, EU 0.06 s, Close 0.08 s |
| **RBI: keep the reduction** | Unchanged: upper pad out, heartbeat once a bar, engine section gain −3 dB | Music under the RBI explanation is **1 dB quieter** than under the other stories: 20.9 dB voice-over-music against 19.8–19.9 |
| **Closing: final chord after "Announced is not delivered."** | The closing signature lands on the **first beat at least 0.25 s after the last word**: 126.67 s, 0.65 s after "delivered." ends (126.02 s). Its notes are eighth notes (126.67 / 127.08 / 127.50 s), stacking to the tonic triad. The final chord and bed start at 126.67 s, after the words. The closing signature is matched to the bed (no ducking: speech has ended). | A clean, intentional resolution; nothing sounds under the last words except the existing bed |
| **Phone speakers: midrange harmonics, no more sub** | (1) Gentle saturation on the pad (0.20) and the heartbeat (0.25), with the heartbeat's low-pass opened from 220 to 900 Hz so its harmonics pass. (2) A quiet upper-mid pad layer an octave up (~590–880 Hz, level 40), **left out under RBI**. (3) Pad high-pass raised from 60 to 90 Hz, so less of the bed sits where phones can't reproduce it. **No sub-bass increase.** Two earlier attempts were measured and rejected: a lower-octave layer made phone loss *worse* (7.19 dB). | Phone loss of the bed: **7.14 → 6.67 dB** (engine check); in the mix's pauses, **6.3 dB**. Better, though still above the 6 dB target I set myself: the remaining loss is mostly the sub heartbeat, which is meant to be felt rather than heard. The voice still dominates on the phone simulation (23.4 dB). |
| **Mastering: −16 LUFS, transparent look-ahead limiting** | Gain to −16 LUFS, then a look-ahead true-peak limiter on the full mix: 4× oversampled detection, 5 ms look-ahead, 120 ms release, detector ceiling −2.3 dBTP for −2 dBTP. **George's recording gets no EQ or compression**; only this master gain and limiter touch it. | §R3 |
| **Duration 127–128 s** | The closing signature moved to right after the words and the outro tightened to 1.33 s plus a 0.4 s fade. Narration untouched. | **128.00 s** |
| **Section automation** (added to keep the house standard) | George's short opening and closing lines are quieter than his narration average, so the bed sat closer to him there (opening 17.7 dB). Any section under **18.5 dB** voice-over-music is trimmed by the shortfall, with 0.3 s ramps. | Only the opening needed it (−0.76 dB). Every section is now 18.5–20.9 dB. |

### R2. Updated sound-design timeline (frozen narration clock)

| Time | Event |
|---|---|
| 0.02 s | Soft low thump (58 Hz glide) + synthesised paper tick |
| 0.42 / 1.25 / 2.29 s | **WEEKLY signature**: tonic → tonic + fifth → minor triad, on "Announced. / Approved. / Deferred." (level with the bed; −1.5 dB duck) |
| 0–6.7 s | Open: bed (i) |
| 5.21 s | Transition note + paper slide → Nepal (silent 0.05 s before "India…") |
| 6.7–33.3 s | Nepal (i–VI): pad, heartbeat, upper-mid layer |
| 31.88 s | Transition → Equipment (silent 0.15 s before) |
| 33.3–50.0 s | Equipment (VI–VII) |
| 49.38 s | Transition → RBI (silent 0.08 s before) |
| 50.0–76.7 s | **RBI (i–iv): thinner, 1 dB quieter**; no upper pad, no upper-mid layer, heartbeat once a bar |
| 77.29 s | Transition → COP31 (silent 0.05 s before) |
| 76.7–96.7 s | COP31 (VI–III) |
| 95.42 s | Transition → EU (silent 0.06 s before) |
| 96.7–123.3 s | EU (iv–VII) |
| 121.04 s | Transition → Close (silent 0.08 s before) |
| 123.3–126.7 s | Close (VII–i): heartbeat stops, bed only. "Announced is not delivered." 124.35–126.02 s |
| **126.67 / 127.08 / 127.50 s** | **Closing signature** (eighth notes) + paper tick; final chord on i from 126.67 s |
| 127.60–128.00 s | Fade; **end 128.00 s** |

### R3. Loudness, true peak and limiter report (mix preview)

| | Value |
|---|---|
| Integrated loudness | **−16.0 LUFS** |
| True peak | **−2.3 dBTP** (ceiling −2.0) |
| Loudness range | 2.3 LU |
| Gain before the limiter | +7.4 dB |
| **Maximum gain reduction** | **3.59 dB** (expected maximum ≈ 2–3 dB) |
| Mean gain reduction while limiting | 0.44 dB |
| Time the limiter is active | 15.6% of the Reel, all brief voice transients |
| Time above 1 dB / above 2 dB of reduction | **1.79% / 0.29%** |
| Limiting events | 53 |

**Reading:** the limiter mostly touches George's peaks by under half a decibel. It goes past 2 dB for about 0.4 s in total, and past 3 dB only on the single strongest transient (3.59 dB). That is slightly above the expected 2–3 dB, on 0.29% of the time. I judge it transparent by the numbers; please confirm by ear.

**If you want a strict ≤ 3 dB maximum:**
- Master at about −16.6 LUFS.
- Or lower the safety margin under the ceiling (the true peak would then be about −2.1 dBTP instead of −2.3).

I haven't forced either. **−14 LUFS was not attempted**, per your instruction; it would need about 5.6 dB on the same peaks.

**Music-only preview:** −16.0 LUFS, true peak −4.6 dBTP, LRA 1.7 LU. Gain only, no limiting.

### R4. Normal-speaker and phone-speaker checks

| Check | Result |
|---|---|
| Voice over music during speech (K-weighted), whole Reel | **19.9 dB** (house minimum 18) |
| By section | Open 18.5 · Nepal 19.9 · Equipment 19.8 · **RBI 20.9** · COP31 19.8 · EU 19.8 · Close 19.1 dB |
| Speech band (1–4 kHz), voice over music | 29.8 dB |
| Phone-speaker simulation (300 Hz–7 kHz), voice over music | 23.4 dB |
| Music in pauses: full band / phone simulation | −33.7 / −40.1 dBFS (texture present on a phone, 6.3 dB down) |
| Signatures | Opening: level with the bed, 20.0 dB under George. Closing: level with the bed, 14.2 dB under George's speech loudness (it plays after he stops). |
| **Speech-to-text, normal mix, all 291 words** | ✅ **word for word**; L6 "will return to it in December" confirmed |
| **Speech-to-text, phone-speaker simulation, all 291 words** | ✅ all 291 words present. The transcription added "(soft music)" at the end, hearing the outro, which shows the music is audible on a phone. |
| Mono compatibility | Mix loudness change when summed to mono −0.01 dB; music stereo correlation 0.83 |
| Headphones | Measured only (correlation, mono sum, no clipping): **please listen** |

### R5. Files (r2)

| File | Length | SHA-256 (16) |
|---|---|---|
| `music-preview-a-r2/a-r2-mix-preview.wav` (24-bit, 48 kHz) | 128.00 s | `b66f4e005c29d077` |
| `music-preview-a-r2/a-r2-mix-preview.mp3` | 128.0 s | `3f7cbd69012bfa68` |
| `music-preview-a-r2/a-r2-music-preview.wav` | 128.00 s | `f501a58001a25e2b` |
| `music-preview-a-r2/a-r2-music-preview.mp3` | 128.0 s | `311e4f77c693e210` |
| `music-preview-a-r2/a-r2-mix-phone-sim.mp3` | 128.0 s | `dcab0382a5ab4b62` |
| `music-preview-a-r2/measurements.json` | (none) | every setting, the limiter report and all checks |
| `music-audition/a-r2/plan.json` | (none) | fitted sections, events, render checksums |

**Sources:**
- Preset `weekly-a-r2.base.toml` (`30f2f0cae5b026f8`)
- Arrangement `weekly-001-audition-a-r2.json` (`725ec11eb4dfdb28`)
- Engine renders: full `8ff0a096466ad792`, bed `86c0ef9ad2ecc7b2`, felt piano/bell `8b68dba211ba4377`
- Engine `musical` 02b5535 (read-only snapshot), seed 1, `--sample-free`

**Scripts:**
- `scripts/weekly/music-audition.mjs`: gained `--split` and `--stems`.
- `scripts/weekly/music_mix_preview_r2.py`: new. The audition mix script is unchanged.

**Cost:** no text-to-speech; two full-length speech-to-text checks.

### R6. Integrity (checked after all r2 work)

- **Frozen voiceover:** 12/12 files match `FROZEN.json`; `FROZEN.json` itself is unchanged (`5d35ab60e13f908a…`). George's recording was never written; in the mix it receives only the master gain and the limiter.
- **Approved script:** unchanged.
- **Carousel:** 58/58 checksums.
- **Unchanged:** the brand identity kit, the music engine snapshot, the audition-A preset and arrangement (`383fb3e80b6e3342`, `87388ba717656d0a`, so the approved audition stays reproducible) and the existing NOW presets and scripts.
- **Git:** nothing staged or committed.

### R7. Issues found and fixed during r2 (disclosed)

1. **The engine's stems didn't rebuild its full render** (the leftover was only 16.7 dB below it; the per-section master gains aren't in the stems). Instead, the engine renders the bed and the felt-piano/bell part as two separate complete renders.
2. **The first felt-piano calibration (a least-squares fit) underestimated it by about 21 dB,** because the separate render isn't sample-identical to its part of the full render. It's now calibrated by energy over the note windows.
3. **A placeholder in the felt-piano-only render leaked a drone into the RBI section** (−14.8 dBFS) once that render's loudness was normalised. It's now replaced by a layer of rests; verified silent (−159 dBFS between notes). This also restored the RBI reduction, which the leak had masked.
4. **A +2 dB signature level put the opening at 17.0 dB voice-over-music,** under the house 18 dB, so it was reduced to level with the bed. The section automation then holds every section at ≥ 18.5 dB.
5. **The music-only preview at −16 LUFS** briefly used the ducked mix music and hit −0.3 dBTP; the script's own check stopped it. It's now the music as composed, at −4.6 dBTP.

### R8. Limitations

- **I can't hear the audio.** Whether the signature is recognisable, the transitions feel connected and the resolution satisfies is for your ear; my evidence is measurements.
- **Phone loss** is improved but still above the 6 dB target I set (§R1); the sub heartbeat accounts for most of it, by design.
- **The limiter's maximum** is 3.59 dB, slightly above the expected 2–3 dB (§R3).
- This is a **preview mix and master** for approval. The final mix, with its own checks and the video, follows only after your approval.

### R9. Your decision

**Approve** this refined preview to proceed to the final mix, or name changes; for example: signature +1 dB, a different limiter margin, or a lower master level for a strict ≤ 3 dB limit.

---

# Original audition record (28 Nov): concepts A and B, kept unchanged


**Status:** AUDITION ONLY, for the editor's selection.
- **Not produced:** no final score, no final mix, no mastering, no video render, no publication package.
- **Untouched:** nothing published, uploaded, scheduled or committed. The frozen voiceover, the approved script, the carousel, the brand identity kit and the music engine were not modified.

**Quick listen:**

| Concept | With narration | Music only |
|---|---|---|
| A | `a/a-preview.mp3` (opening + 1 s + closing) | `a/a-music-preview.mp3` |
| B | `b/b-preview.mp3` | `b/b-music-preview.mp3` |

---

## 1. Inspection (gate 1)

| Item | Finding |
|---|---|
| Frozen voiceover | `reel/narration/final/weekly-001-reel/`: 12 files; all match `FROZEN.json` before and after this work (`narration.wav` SHA-256 `b7e5e769…6f12`, 126.416 s). Read only, never written. |
| Script | `script.rev4.json` (291 words), unchanged |
| Carousel | 58/58 checksums OK after this work |
| Music engine | `musical` at commit `02b5535`, from the read-only snapshot `reel/.engine/musical-02b5535`, run with the engine's own venv (music/ENGINE.md). **Not modified.** Every sound is synthesised by the engine (`--sample-free`). Renders are deterministic: seed 1. |
| Existing workflow reused | The preset structure (`extends = "mass_bgm"`, `[[sections]]` with layers, one palette), the theme render command and the analysis report, as in `scripts/now/fit-arranged.mjs` (NOW 004 r2), which is unchanged |
| Production standard found | `scripts/mix.mjs` and `brand/brand.mjs`: **−14 LUFS integrated, true peak ≤ −2 dBTP** (the ceiling allows for AAC encoding), and the bed **≥ 18 dB under the voice** during speech (`bedUnderVoiceMinDb`; the NOW mix uses 21 dB). Outro bumper 1–1.5 s. |

**New files** (no existing file edited):
- `music/presets/weekly-a.base.toml`, `weekly-b.base.toml`
- `music/arrangements/weekly-001-audition-a.json`, `-b.json`
- `scripts/weekly/music-audition.mjs` (fit + render), `scripts/weekly/music_mix_audition.py` (excerpt mix + measurements)
- Fitted presets `music/presets/weekly-001-audition-{a,b}-*.toml`
- Working renders in `music/renders/weekly-001-audition/`

---

## 2. The two concepts

Both concepts share one **WEEKLY sonic signature**, so the series has a single identity, and the same structure. They differ in treatment.

**The WEEKLY signature:** three notes that *stack*:
1. the tonic on "**Announced.**";
2. the tonic plus fifth on "**Approved.**";
3. the full minor triad on "**Deferred.**"

Felt piano with a faint tubular bell. Each note lands on its word (within 0.07 s), so the music marks the beats rather than talking over them. It is a motif of decisions piling up, understated and recognisable. **At the close the same stack returns after "Announced is not delivered."** and resolves on the tonic: the opening idea answered.

| | **Concept A: understated cinematic documentary** | **Concept B: modern editorial documentary** |
|---|---|---|
| Tempo | 72 BPM (bar 3.33 s) | 88 BPM (bar 2.73 s) |
| Key / mode | D natural minor (`natabhairavi`): serious and curious, not menacing | D harmonic minor (`kiravani`): its raised 7th adds a quiet forward pull at the turns; a Carnatic-named scale, which suits an India-first brand without sounding "Indian-themed" |
| Bed | Evolving pad over low strings (60 Hz–2.4 kHz); soft upper cinematic pad for harmony (180 Hz–2 kHz) | Same bed, slightly lower |
| Low pulse | Half-note sub "heartbeat" (a drone patch, 32–220 Hz) | Same heartbeat, **plus** a low eighth-note synth pulse (`cinematic_pulse`, 110 Hz–1.8 kHz) and a quiet quarter-note tick (hats, dark, −14 dB) |
| Lead | Felt piano + faint bell: **signature and transitions only**, never under speech | Same |
| Percussion | None | Tick only. No kick, snare, risers, whooshes or trailer hits. |
| Character | Still, considered, "the page being read" | Gently propulsive, "the week moving" |

**Harmonic direction by story.** Both stay minor-centred and **emotionally neutral**: no major-key lift under any India story, no darker colour under the global ones.

| Scene | A chords | B chords | Treatment |
|---|---|---|---|
| Open | i | i | Bed and signature only; one soft low thump at 0 s |
| Nepal | i → VI | i → VI | A: pad + heartbeat. B: pulse and tick enter. |
| Equipment | VI → VII | VI → V | Same bed; the harmony moves |
| RBI | i → iv | i → iv | **Thinner under the technical explanation**: A drops the upper pad; B drops the tick and plays roots only |
| COP31 | VI → III | VI → III | Wider, open voicing |
| EU | iv → VII | iv → V | Unresolved, heading home (in B the V pulls toward i) |
| Close | VII → i | V → i | Heartbeat, pulse and tick stop: **space for "Announced is not delivered."** |
| Outro | i + signature | i + signature | The stack returns and resolves; ends with a 0.6 s fade at the Reel end (129.7 s) |

**Why this fits the editorial tone:**
- **No melody under the words.** Only sustained harmony and a low pulse sit under speech, so figures, dates, names and the RBI explanation never compete with a tune.
- **The motif carries meaning, not mood.** It mirrors the issue's thesis (announced, approved, deferred), adding a note per decision.
- **Transitions are one quiet note and a paper sound** in the pause before each story, from the same instrument as the signature. They are connected, not decorative, and not whooshes.
- **Nothing tells the listener how to feel** about any story. Credibility comes from restraint.

---

## 3. Sound-design timeline

All times are on the frozen narration's clock. Events are placed to the nearest sixteenth note.

| Time | Event | A | B |
|---|---|---|---|
| 0.02 s | Opening: soft low thump (58 Hz glide, 0.45 s) + paper tick | ✓ | ✓ |
| 0.4 / 1.3 / 2.3 s | **Signature** on "Announced. / Approved. / Deferred." | 0.42 / 1.25 / 2.29 s | 0.34 / 1.36 / 2.22 s |
| 5.2 s | Transition into Nepal: one felt-piano note (chord root) + synthesised paper slide | 5.21 s | 5.28 s |
| 31.9 s | → Equipment | 31.88 s | 31.88 s |
| 49.3 s | → RBI | 49.38 s | 49.26 s |
| 77.2 s | → COP31 | 77.29 s | 77.22 s |
| 95.3 s | → EU | 95.42 s | 95.28 s |
| 121.0 s | → Close | 121.04 s | 121.02 s |
| 124.3–126.0 s | "Announced is not delivered." | Bed only | Bed only |
| 127.5 s | **Closing signature** (stack of 3) + paper tick, resolving on i | 127.50 / 128.33 / 129.17 s | 127.50 / 128.18 / 128.86 s |
| 129.7 s | Reel end (0.6 s fade) | ✓ | ✓ |

**Placement:**
- Every transition note starts in the pause, **0.48–0.74 s before** the next story's first word.
- The Reel ends at **129.7 s**, inside 130 s. The ending lands on the first beat ≥ 0.9 s after the last word; earlier, a whole-bar snap had pushed it to 132.2 s, which I fixed.

**Sound effects:** synthesised in the mix script from filtered noise with fibre crackle (paper), plus a sine glide (thump). **No samples or third-party SFX, so nothing to license.** The loudest effect peak is set 18 dB below the voice's speech loudness.

---

## 4. Mixing method (audition excerpts)

| Stage | Setting |
|---|---|
| **Voice** | **Untouched**: one overall gain per excerpt. No EQ, compression or limiting. |
| Bed level | Static gain so the bed sits **20 dB under the voice during speech** (K-weighted, BS.1770), measured on speech samples |
| **Automation** | −4 dB duck during each word span (word timestamps from the frozen timing, ±0.08 s, spans merged across gaps < 0.6 s, 0.12 s ramps). It recovers in every pause, so the music breathes between sentences instead of sitting at one low level. |
| **Frequency separation** | (1) Every music track is low- or high-passed away from the voice (pads ≤ 2.4 kHz, pulse ≤ 1.8 kHz), with no presence boosts. (2) The engine's master EQ cuts −3 dB (A) / −3.5 dB (B) at 2.8 kHz. (3) In the mix, a further **−4 dB peaking cut at 2.8 kHz (Q 0.9), cross-faded in only while George speaks**. |
| Listening level | **Gain only to −21 LUFS** for every audition file, mix and music alike, so the comparison is level-matched. This is the highest common level at which no file exceeds −2 dBTP. **It is not the final target** (§5). |

All settings and measurements are in `a/measurements.json` and `b/measurements.json`. The fitted sections, events and render checksums are in `a/plan.json` and `b/plan.json`.

---

## 5. Measurements

### Levels

| File | Integrated | True peak | LRA |
|---|---|---|---|
| A mix, opening (0–36.7 s) | −21.0 LUFS | −4.8 dBTP | 1.8 LU |
| A mix, closing (106.7–129.7 s) | −21.0 | −3.9 | 8.1 (the outro after speech) |
| A music only, opening / closing | −21.0 / −21.0 | −14.1 / −14.2 | 1.4 / 2.6 |
| B mix, opening (0–38.2 s) | −21.0 | −4.8 | 1.9 |
| B mix, closing (106.4–129.7 s) | −21.0 | −3.8 | 8.0 |
| B music only, opening / closing | −21.0 / −21.0 | −12.9 / −13.3 | 2.0 / 2.8 |
| Engine render (whole bed, before mixing) | A −13.99 / B −14.01 LUFS | A −6.76 / B −5.68 dBTP | (none) |

No clipping anywhere: the highest true peak in any delivered file is −3.8 dBTP.

### Voice intelligibility

| Measure (during speech) | A open | A close | B open | B close | House minimum |
|---|---|---|---|---|---|
| Voice over bed (K-weighted) | 19.6 dB | 19.6 dB | 19.9 dB | 19.7 dB | ≥ 18 dB ✅ |
| Voice over bed, 1–4 kHz speech band | 34.7 dB | 39.6 dB | 34.4 dB | 36.0 dB | (none) |
| Voice over bed, phone-speaker simulation (300 Hz–7 kHz) | 23.3 dB | 23.9 dB | 24.4 dB | 24.6 dB | (none) |
| **Speech-to-text: script words recovered, normal mix** | **82/82** | **44/44** | **86/86** | **44/44** | (none) |
| **Speech-to-text: script words recovered, phone-speaker version** | **82/82** | **44/44** | **86/86** | **44/44** | (none) |

### Compatibility

| | A | B |
|---|---|---|
| Mono: change in mix loudness when summed to mono | −0.01 dB | −0.01 dB |
| Bed stereo correlation (L/R) | 0.83 | 0.82–0.83 (safe; no phase issues) |
| Bed mono-sum change | −0.6 dB | −0.6 / −0.65 dB |
| Phone loss of the bed alone (engine check, 300 Hz high-pass) | 7.14 dB | 7.41 dB |

**On phone loss:** both exceed the 6 dB target I set in the presets. On a phone speaker the low bed mostly disappears. That's expected for a deliberately low, dark bed, and the voice, the signature (felt piano, mid-range) and the paper SFX all survive (phone-simulation intelligibility above). **Headphone and ordinary-speaker playback:** checked by measurement only (stereo correlation, mono sum, phone simulation). **I can't listen, so please judge by ear.**

### Mastering target: proposal for your decision

The frozen voice has a **peak-to-loudness ratio of about 16–17 dB** (its loudness against its true peaks). So:

| Target | Peak limiting needed on the mix (voice transients only) |
|---|---|
| **−14 LUFS / −2 dBTP** (house standard, as for the NOW Reels) | **≈ 4–5 dB** |
| −16 LUFS / −2 dBTP | ≈ 2–3 dB |

**Proposal:**
- **Keep the house −14 LUFS / −2 dBTP**, for consistency with the OFFPAGE NOW Reels and typical feed loudness.
- Reach it with a **transparent look-ahead true-peak limiter on the mix bus**: slow release, touching only the voice's brief peaks, with gain reduction measured and reported. Don't use compression or dynamic loudness normalisation on George.
- If the limiting is audible on the final mix, fall back to −16 LUFS.

**This is your decision before final mastering.**

---

## 6. Files generated

In `episodes/weekly/001-week-of-28-nov-2026/reel/music-audition/` (SHA-256, first 16 characters):

| File | Length | SHA-256 |
|---|---|---|
| `a/a-preview.mp3` (mix: opening + closing) | 61.1 s | `c3ef4e9188272db9` |
| `a/a-music-preview.mp3` (music only) | 61.1 s | `02c2e7a931d11308` |
| `a/a-mix-open.wav` / `a-mix-close.wav` | 36.7 / 23.4 s | `0a4e886e833d8ef2` / `b041032be6a693a3` |
| `a/a-music-open.wav` / `a-music-close.wav` | 36.7 / 23.4 s | `82caadffd0b25392` / `ebc79766bd1e3c5d` |
| `b/b-preview.mp3` | 63.0 s | `eb66727a285cb32a` |
| `b/b-music-preview.mp3` | 63.0 s | `e4e3c521063695e4` |
| `b/b-mix-open.wav` / `b-mix-close.wav` | 38.2 / 23.7 s | `8284f1ec5d2e1bd8` / `5dcfeaf573f2d7e5` |
| `b/b-music-open.wav` / `b-music-close.wav` | 38.2 / 23.7 s | `87fb5dbfc38e80d1` / `9710e6e36094520c` |
| `a/plan.json`, `b/plan.json` · `a/measurements.json`, `b/measurements.json` | (none) | (none) |

**Working files:** the engine renders in `reel/music/renders/weekly-001-audition/{a,b}/` are audition beds, **unmixed and not final** (§7, point 1).

**Cost:** no text-to-speech. Speech-to-text only: 8 transcriptions of 23–38 s excerpts.

---

## 7. Frozen-asset verification

| Asset | Check | Result |
|---|---|---|
| Final voiceover folder (12 files incl. `narration.wav`, `narration.approved.mp3`, `script.rev4.json`) | Every SHA-256 against `FROZEN.json`, at the start of each script run and after all work | ✅ 12/12 unchanged; read-only |
| `FROZEN.json` itself | Unchanged (SHA-256 `5d35ab60e13f908a…`) | ✅ |
| Carousel | `sha256sum -c reel/carousel.sha256` | ✅ 58/58 |
| Brand identity kit, music engine snapshot, existing presets and scripts | Not written | ✅ |
| Git | Nothing staged or committed | ✅ |

---

## 8. Limitations and issues

1. **I can't hear the audio.** Every judgement of beauty, character, the signature's memorability and how it feels on headphones or a speaker is yours. My checks are measurements.
2. **The engine rendered the full-length bed.** Its `[reel]` bar window doesn't limit theme renders, so each concept's whole bed was rendered once (A 133 s, B 131 s) and the excerpts were cut from it. These are unmixed audition beds, not a final score. If a concept is approved, it will be re-fitted and rendered as the score through the normal gate.
3. **The signature under speech is ducked too.** The opening signature notes coincide with the words, so they get the −4 dB duck and the 2.8 kHz cut. If they're too quiet to register, the next iteration can exempt the signature from the duck. That's a one-setting change.
4. **Transition notes ring into the next story.** They start in the pause but decay for about 2 s, under the first words of the next story. Measured intelligibility is unaffected, but listen for it.
5. **In B, the outro's held pad starts at 125.45 s**, under the word "delivered" (the bar line falls there). In A it starts after the words (126.67 s).
6. **Phone loss** exceeds the 6 dB target (§5). This is a design consequence, reported rather than hidden.
7. **The mastering target is still your decision** (§5).
8. Two script errors were caught and fixed during the work: the plan was written without its excerpt windows, and the first listening normalisation (−16 LUFS gain-only) clipped the voice. **No delivered file contains clipping.**

---

## 9. Your decision

Select **A**, **B**, or a direction for another round (for example "A with B's pulse in Nepal and EU only", or "exempt the signature from ducking"). Also decide the mastering target (§5).

**Nothing proceeds to the final score, final mix, video render or publication package until you approve.**
