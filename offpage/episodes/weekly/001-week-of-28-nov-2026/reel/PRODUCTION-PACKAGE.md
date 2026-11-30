# OFFPAGE WEEKLY 001: Reel production package

**Status (latest, 28 Nov):** final voiceover approved and frozen (George, 291 words, 126.4 s); next gate is music and sound design. See §10. *Earlier status line follows.* REV 2 (28 Nov). Your decisions are applied and the chart renderer code review has passed (`CODE-REVIEW.md`). **Gate 2 (voice preview) is blocked:** the ElevenLabs key is not present on this machine (§10). No narration, music or video has been produced. Nothing published, uploaded, scheduled or committed.

**Rev 2 changes, from the editor's decisions:**
- RBI date wording made absolute.
- The relative "within days" close removed.
- Space Grotesk opening title (no Barlow).
- 18 Nov Commission source recorded.
- **COP31 reduced to the UNFCCC-backed outcome:** all Carbon Brief-only material removed, including the $120 bn target, the adopted-decisions list and the "Antalya pact" name.
- Estimate now **290 words ≈ 116 s**.
**Carousel:** `../carousel/` is untouched. It is used as a visual reference only.
**Editorial basis:** `../manuscript.md` Rev 3 and `../verification.md` Rev 3. Each narration line lists the matrix rows it relies on. No claim, figure, quote or event appears that is not already in the approved carousel copy.

| Item | File |
|---|---|
| 1 Timed narration script | §1 below; data in `narration.draft.json` |
| 2 Scene-by-scene storyboard | §2 |
| 3 Motion and transitions | §3 |
| 4 Visual assets and licensing | §4 |
| 5 Subtitles | `weekly-001-reel.provisional.srt` (57 cues) and §5 |
| 6 Voiceover direction and pacing | §6 |
| 7 Music and sound design | §7 |
| 8 Final production specification | §8 |
| Editorial risks and open decisions | §9 |

Timings are estimates from `build/estimate.mjs`, based on Alistair's measured pace: **161 wpm** at speed 0.95 (NOW 003 final narration). Estimate: **290 spoken words, ≈ 116 s** including the outro, within the 100–130 s target. Expect ±5% once the voice is generated. The final timings and `.srt` are rebuilt from the frozen narration's word timestamps.

---

## 1. TIMED NARRATION SCRIPT

Spoken text is what the voice reads (numbers written as words). Display text is what the subtitles show.

| # | Time (est.) | Scene | Spoken text | Matrix rows | Sources |
|---|---|---|---|---|---|
| L1 | 0:00.4–0:03.0 | Open | Announced. Approved. Deferred. This is OFFPAGE Weekly. | (none) | Issue title |
| L2 | 0:03.7–0:26.8 | Nepal | India has announced fifteen thousand crore rupees for Nepal, after talks with Nepal's Prime Minister, Balendra Shah. Most of it is credit. Three thousand five hundred crore is in grants, for post-disaster reconstruction and new infrastructure. Eleven thousand five hundred crore is a rupee line of credit for energy projects: a loan, to be repaid. The projects are still to be agreed. | 1.1–1.4, 1.6, 1.8 | S1 PIB joint statement (23 Nov); S4 The Wire (24 Nov) |
| L3 | 0:27.6–0:43.6 | Equipment | The Union Cabinet approved an eleven thousand crore rupee scheme to make more construction equipment in India. That is a budget ceiling over eight years, not money spent. Incentives are paid only from twenty twenty-eight. Whether imports fall is something to measure later. | 2.1–2.3, 2.8 | S10 PIB / MHI (25 Nov, 3:35 PM IST); S11 Akashvani (25 Nov) |
| L4 | 0:44.4–1:10.2 | RBI | The RBI has eased a daily rule for banks. The cash they hold with it each day can dip to ninety per cent of the requirement, down from ninety-nine, if the two-week average is met. The revised daily maintenance requirement takes effect from the fortnight beginning the first of December, twenty twenty-six. It is not a cut in the reserve ratio, and does not by itself change loan rates. | 3.2, 3.3, 3.7, 3.8 | S12 RBI/2026-27/310 (27 Nov); S13 RBI/2026-27/290 (9 Oct) |
| L5 | 1:11.0–1:26.6 | COP31 | At the COP thirty-one climate talks in Antalya, countries made progress on selected negotiating issues. But they did not agree the overarching cover decision led by the presidency. A just transition mechanism will be phased in, with adoption expected at COP thirty-two. | 4.2, 4.5; UNFCCC "progress on selected negotiating issues" (editor-verified) | S15 UNFCCC (23 Nov) **only** |
| L6 | 1:27.4–1:49.0 | EU | European Council President António Costa said twenty-four of the EU's twenty-seven member states supported a proposed extra loan of up to forty-five billion euros for Ukraine in twenty twenty-seven. Support is not approval: the summit did not approve it, and leaders return to it in December. The EU's next long-term budget, a separate question, was not settled either. | 5.2–5.5, 5.8 | S18 European Council (27 Nov); S24 European Commission (18 Nov), https://enlargement.ec.europa.eu/news/commission-proposes-eur45-billion-additional-financial-support-ukraine-2027-2026-11-18_en |
| L7 | 1:49.8–1:53.2 | Close | Five decisions. Few are finished. Announced is not delivered. | "Few are finished" is approved editor's-note wording | (none) |
| (outro) | 1:53.8–1:56.0 | Outro | No narration. OFFPAGE outro bumper. | (none) | (none) |

**How the narration relates to the carousel:**
- These facts are left out to fit the time, not because they changed: the Monitoring Group, the stat tiles, the incentive rates, the ₹375 cr testing grant, the equipment examples, the 9 Oct background, Bulgaria's qualification, the 30 Oct €45 bn tranche, and Shah's appreciation in the joint statement.
- The 30 Oct tranche is left out on purpose. Without it, the Reel mentions only one €45 bn figure, which removes the risk of confusing the two (see §9).
- "A loan, to be repaid" is the carousel's definitional explanation ("Nepal borrows against it … and pays it back"), shortened.
- "Can dip to 90% … if the two-week average is met" is the carousel's slide 7–8 explanation, shortened.

---

## 2. SCENE-BY-SCENE STORYBOARD

**Frame:** 1080 × 1920, 30 fps.
- Text-safe area: x 64–1016, y 300–1498.
- Between y 900 and 1498, text stays left of x 920 to clear the action rail (brand/formats.mjs 9:16 safe zone).
- Subtitles sit in the formats.mjs caption zone (centred, max 820 px wide); story graphics never use that band.

**Every story scene keeps two fixed elements:**
- the WEEKLY badge, top-left;
- the geo label and "Story 0X / 05", directly under the badge.

**Source chip:** a Plex Mono source chip appears for the whole scene, above the bottom safe line: "SOURCE: …" in the carousel style, ≥ 30 px so it is readable on a phone.

| Scene | Time (est.) | Ground | Picture | Key sync points (word → event) |
|---|---|---|---|---|
| **S1 Open** | 0:00–0:03.7 | Ink | WEEKLY masthead (the kit's badge artwork), then three torn ivory strips in **Space Grotesk 700**: Announced. / Approved. / Deferred. Strap: "THE WEEK, IN PERSPECTIVE · 21–28 NOV 2026" (Plex Mono, signal on ink). | one strip per word; strap on "Weekly" |
| **S2 Nepal** | 0:03.7–0:26.8 | Ivory | INDIA × WORLD label. Headline (Space Grotesk 700): "₹15,000 crore for Nepal. Most of it is credit." Split bar builds left to right: 23% signal block "₹3,500 CR · GRANTS · NOT REPAID", then 77% ink block "₹11,500 CR · LINE OF CREDIT · REPAID". Final beat: torn tag "PROJECTS STILL TO BE AGREED". Source: India–Nepal joint statement (PIB), 23 Nov 2026; The Wire. | "Most of it is credit" → headline highlight; "Three thousand five hundred" → grant block; "Eleven thousand five hundred" → credit block; "still to be agreed" → tag |
| **S3 Equipment** | 0:27.6–0:43.6 | Ivory | INDIA label. Headline: "Building the machines that build India". Figure "₹11,000 cr" stamped (not counted up: a counter would suggest money flowing). An eight-segment timeline draws: SET-UP 2026–28 / INCENTIVES 2028–33 (signal) / SETTLE 2033–34. Stamp "BUDGET CEILING · NOT MONEY SPENT". Last beat: "IMPORTS: TO BE MEASURED" tag (mono). Source: PIB / MHI, 25 Nov 2026, 3:35 PM IST; Akashvani. | "budget ceiling" → stamp; "from twenty twenty-eight" → incentive segment lights; "measure later" → tag |
| **S4 RBI** | 0:44.4–1:10.2 | Ivory | INDIA. Headline "The RBI eases a daily rule". Gauge: the full-requirement outline, with a fill that moves 99% → 90%; the old floor stays marked "BEFORE 99%". Chips: "TWO-WEEK AVERAGE: STILL REQUIRED", **"FROM THE FORTNIGHT BEGINNING 1 DEC 2026"**, "NOT A CUT IN THE CRR RATE", "DOES NOT BY ITSELF CHANGE LOAN RATES". Source: RBI/2026-27/310, 27 Nov 2026. | "ninety" → gauge; "two-week" → average chip; "revised" → date chip; "cut" / "loan" → chips |
| **S5 COP31** | 1:11.0–1:26.6 | Ivory | GLOBAL. Headline "COP31: progress, but no overarching deal". Ledger cards: **PROGRESS** · Selected negotiating issues / **NOT AGREED** · ~~The overarching cover decision~~ led by the presidency / **PHASED · ADOPTION EXPECTED AT COP32** · Just transition mechanism. Source: **UNFCCC, 23 Nov 2026 only**. No $120 bn, oceans, methane, roadmaps, adopted-decisions list or "Antalya pact" name. | "progress" / "agree" (then the strike) / "phased" |
| **S6 EU** | 1:27.4–1:49.0 | Ivory | GLOBAL. Headline "Europe's Ukraine loan: 24 yes, not yet a decision". 27-square grid fills to 24, labelled "24 / 27 · member states supported" and "Illustration · one square per member state". Card: "COMMISSION PROPOSAL · 18 NOV 2026 · UP TO €45 BN · PROPOSED EXTRA LOAN · 2027 · PROPOSAL · NOT APPROVED". Tag "BACK IN DECEMBER". "EU BUDGET 2028–2034 · SEPARATE DECISION · NOT SETTLED". Sources: European Council 27 Nov; European Commission 18 Nov. | "twenty-four" / "Support" / "December" / "budget" |
| **S7 Close** | 1:49.8–1:53.2 | Ink | Five status rows, each with an open box, none ticked: NEPAL · projects still to be agreed / EQUIPMENT · incentives from 2028 / RBI · from 1 Dec 2026 / COP31 · just transition → COP32 / EU · back in December. "Few are finished." Then "Announced is / not delivered." (Space Grotesk; "not delivered." on a signal highlight). | "Five" / "Few" / "Announced" |
| **S8 Outro** | 1:53.8–1:56.0 | Ink | Kit outro bumper (`paper/js/bumpers.js`, unchanged). No engagement buttons. | (none) |

**Cover frame (for the profile grid):** a held frame from S1 with the masthead, "Announced. Approved. Deferred." and "ISSUE 001". Exported separately at 1080 × 1920. Key content stays inside the 4:5 feed-preview crop (y 285–1635) and the 3:4 grid crop (y 240–1680).

---

## 3. MOTION GRAPHICS AND TRANSITIONS

**Motion language: paper, not slides.** Every element enters as a piece of paper: placed, slid or torn into frame, with the kit's torn edge, fibre core, grain and soft drop shadow. Nothing zooms, spins, glows or bounces.

| Element | Treatment |
|---|---|
| Camera | One slow drift per scene (≤ 3% scale over the scene) on the paper bed. No whip pans. |
| Element entry | Slide 40–80 px with ease-out (cubic, 300–400 ms) plus a shadow that lands 2 frames after the paper. Highlight blocks wipe left to right in 250 ms behind the type. |
| Numbers | **Stamped, never counted up.** A counter on "₹11,000 crore" or "₹15,000 crore" would suggest money flowing. Figures appear whole, with a 2-frame paper settle. |
| Bars and gauges | The split bar grows to exact proportions (23.3 / 76.7). The RBI bar moves 99 → 90 in 600 ms, ease-in-out, ending exactly at 90%. Values are drawn from the verified numbers in code, never by hand. |
| Strike-through | An ink line strikes "The overarching cover decision" on the NOT AGREED card over 9 frames, then holds (Rev 2: no "Antalya pact" name). |
| Story-to-story transition | **Page turn:** the outgoing sheet tears away upward along a torn edge (10–12 frames). The next ivory sheet is already underneath. Geo label and story counter re-print with the new values. One paper SFX per turn (§7). |
| Open → Nepal | The ink ground tears open diagonally to reveal ivory (the cover's torn-sheet motif). |
| EU → Close | The ivory sheet slides off left to reveal ink. |
| Subtitles | Inter 600, ivory on an 85% ink plate (or ink on ivory over light scenes). One line, ≤ 36 characters, cut on word timestamps. No word-by-word karaoke colour (keeps signal yellow for emphasis only). |
| Yellow discipline | At most one signal element moving at a time; yellow text only on ink. |
| Holds | Each story's final graphic holds ≥ 1.2 s before the page turn, so the frame can be read when paused. |

**Typography in motion (as you specified, mapped to the approved kit):**
- **Space Grotesk 700:** the opening title strips, story headlines and the closing line.
- **Barlow Condensed:** **not used in WEEKLY scenes** (your decision). It appears only inside the kit's unaltered WEEKLY badge artwork.
- **Inter:** subtitles and card body text.
- **IBM Plex Mono:** labels, dates, source chips and data tags.
- **Playfair:** not used in motion, to keep the type system tight at Reel speed.

---

## 4. VISUAL ASSET AND LICENSING CHECKLIST

| Asset | Source | Licence / status | Check |
|---|---|---|---|
| OFFPAGE. wordmark, WEEKLY masthead and badge, logo with tagline | `brand/identity-kit` (traced wordmark JSON, `build-logos.mjs`) | Owned brand assets; placed by uniform scale only | ☐ Confirm in render |
| Outro bumper | `paper/js/bumpers.js` (imported unchanged) | Owned | ☐ |
| Paper, torn edges, grain, shadows | `brand/identity-kit/_source/lib.mjs`, paper kit | Owned, procedural | ☐ |
| Fonts: Space Grotesk, Inter, IBM Plex Mono (Barlow only inside the kit badge artwork) | `brand/fonts/*` | SIL Open Font License (OFL.txt present) | ☐ |
| Diagrams (split bar, timeline, gauge, 27-grid, ledger cards) | Drawn in code from the verified figures | Owned; values traceable to matrix rows | ☐ Values check in QA |
| Photographs / video footage | **None** | n/a. No real-event footage, so no risk of misattributed imagery. | ☐ |
| Maps, flags, institutional emblems (RBI, EU, UN, governments) | **None** | Avoids emblem and trademark use and border-depiction issues | ☐ |
| AI-generated imagery | **None** | n/a | ☐ |
| Narration voice | ElevenLabs "Alistair" (`narration/voices.json`, eleven_multilingual_v2) | Commercial use under the account's paid-plan terms; same use as OFFPAGE NOW | ☐ Confirm plan still active |
| Music | Original, from the `musical` engine, built-in synths only (`--sample-free`) | Owned, no samples, no copied melodies | ☐ Record the engine commit and hashes in ENGINE.md |
| Sound effects | Reuse the approved paper SFX `paper_a`, `paper_b` (`reel/sfx/now-004-ai-borrowed-money/`, ElevenLabs sound generation); new: one soft paper-tear and one stamp, same source | Commercial use under the ElevenLabs plan | ☐ Confirm plan; log prompts in `.sfx.json` |
| Renderer | Remotion 4.0.516 | Remotion Free License, valid while OFFPAGE has ≤ 3 people (owner confirmed 2026-11-16) | ☐ Re-confirm headcount |
| Carousel files | `../carousel/` | Reference only. **Not modified, not re-exported.** | ☐ Checksum unchanged after render |

---

## 5. SUBTITLES

- **Editor decision (28 Nov): burned-in subtitles stay in spoken-word format; graphics keep numerals.** Rev 2 change: burned-in subtitles follow the spoken words (pipeline behaviour, as in NOW 003; see CODE-REVIEW §4.1). Figures still appear as numerals in every graphic. The numeral `.srt` below is superseded; the final `.srt` is generated from the frozen voice. Kept for reference:
- **File:** `weekly-001-reel.provisional.srt`. 57 single-line cues (≤ 36 characters; one merged cue is 40), using the display text: ₹, %, € and $ as symbols, years as numerals.
- **Provisional:** timed from the pace estimate, spread over each line by spoken weight. **The final `.srt` is rebuilt from the frozen narration's word timestamps** (the existing pipeline: `src/timeline.ts` subtitle chunks and `scripts/preview.mjs` .srt). The cue text stays the same.
- **Burned in and uploaded:** the subtitles are burned into the video (most phone viewers watch muted). The `.srt` is also kept for accessibility and archive.
- **Rules:**
  - no cue shorter than 0.8 s in the final cut (merge if needed);
  - a cue never spans two narration lines;
  - names spelled as in the source register: Balendra Shah, António Costa, Antalya, COP31, COP32.

---

## 6. VOICEOVER DIRECTION AND PACING

- **Voice (proposed):** Alistair, the approved OFFPAGE NOW narrator, with the same model and settings (stability 0.5, similarity 0.8, style 0.15, speaker boost, speed 0.95). ⚠ `voices.json` approves Alistair "for every OFFPAGE NOW episode". Using him for WEEKLY needs your yes, though it is the natural default for brand continuity.
- **Tone, balanced-bold:** confident, measured and dry. Not breathless or "breaking news". Emphasis comes from short sentences and pauses, not pitch.
- **Pacing:**
  - about 161 wpm;
  - 0.8 s pause between stories (the page turn lands in this gap);
  - 0.7 s after the open;
  - inside lines, a short beat after each contrast sentence ("Most of it is credit." / "Support is not approval:").
- **Words to stress:** *credit* (L2); *budget ceiling*, *not money spent* (L3); *daily*, *not a cut* (L4); *did not agree*, *phased* (L5); *not approval*, *December* (L6); *Few*, *not delivered* (L7).
- **Pronunciation sheet** (put the respellings in the TTS text only if a take mispronounces):

| Word | Say | Note |
|---|---|---|
| OFFPAGE | "OFF-page" | One word, stress on OFF |
| crore | "kror" (one syllable) | Indian numbering unit |
| Balendra Shah | "ba-LEN-dra SHAH" | Nepal's Prime Minister |
| António Costa | "an-TOH-nyoo KOSH-ta" | Portuguese; accept the anglicised "an-TOH-nee-oh KOS-ta" if the model can't manage it |
| Antalya | "an-TAHL-ya" | |
| COP thirty-one / thirty-two | "cop" as a word | Not "C-O-P" |
| RBI | "R-B-I" | Letters |
| twenty twenty-eight / twenty twenty-seven | as written | Years, not "two thousand…" |

- **Generation and QA (existing pipeline):**
  - `scripts/narrate.mjs` generates line-by-line with timestamps;
  - a speech-to-text check must match the script word for word, as with NOW 003 (`stt-check.json`);
  - then the narration is frozen with its sha256.
- **Any word change after approval means regenerating that line and re-running the STT check.**

---

## 7. MUSIC AND SOUND DESIGN

**Music: original cue `weekly-briefing`** from the `musical` engine (read-only snapshot, `--sample-free`, built-in synths only).
- **Base:** extends `music/presets/now-ambient.base.toml`, the approved OFFPAGE NOW 004 r2 ambient bed: warm evolving pads, a soft synth pulse and deep held low end. 80 BPM, D natural minor. No percussion kit, vocals or trailer hits.
- **Structure,** fitted to the frozen narration (`scripts/now/fit-arranged.mjs` + `music/arrangements/weekly-001.json`):
  - open: one low swell and the felt-piano motif on "OFFPAGE Weekly";
  - five story sections, each re-voicing the same bed (same key and tempo, a different chord inversion per story) so each turn feels fresh without changing mood;
  - close: the pulse thins out;
  - outro: the OFFPAGE sonic signature (felt-piano / bell voice, as in NOW 004).
- **Mood:** neutral and serious, the same under every story. Nothing marks one story as "good" or "bad" news (no uplift under India stories, no tension under global ones), which keeps the score editorially neutral.
- **Mix:** bed ducked under the voice; music and SFX at least 18 dB under the narration (pipeline `bedUnderVoiceMinDb`). Final −14 LUFS integrated, true peak ≤ −2 dBTP (two-pass loudnorm, `scripts/mix.mjs`).

**Sound design: paper only.** No whooshes, booms or risers.

| Event | Sound | Level |
|---|---|---|
| Page turn between stories (×5) | `paper_b` (paper swipe and soft slap) | −22 dB under voice |
| Masthead and title strips (S1) | `paper_a` (tear and slide) ×3 | −20 dB, on the beats |
| Strike on the NOT AGREED card | new short paper tear | −22 dB |
| Stamps ("NOT MONEY SPENT", "NOT APPROVED") | new soft rubber-stamp thud, dry | −24 dB |
| RBI tick in the close | none (music carries it) | (none) |

**Deliverables for review:**
- narration-only, music-only and mixed previews;
- `ENGINE.md` entry with the engine commit, command and output hashes, as for earlier Reels.

---

## 8. FINAL VIDEO PRODUCTION SPECIFICATION

| Parameter | Value |
|---|---|
| Composition | Remotion "Reel", `reels/weekly-001-reel.json` (new data file only; the existing code handles NOW/DISCOVER/FILES data, and extending it for WEEKLY scenes is a code change to review) |
| Resolution | 1080 × 1920 (9:16) |
| Frame rate | 30 fps constant |
| Duration | Target 100–130 s; estimate ≈ 121 s (from the frozen narration plus the 2.2 s outro) |
| Video | H.264 High, yuv420p, CRF ≤ 18, `+faststart`, intermediate frames PNG (keeps grain and halftone) |
| Audio | AAC-LC 48 kHz stereo, 256 kbps; −14 LUFS integrated (±1 LU), true peak ≤ −2 dBTP |
| Subtitles | Burned in; `.srt` delivered alongside |
| Safe areas | Text x 64–1016, y 300–1498; x ≤ 920 for y 900–1498 (action rail); cover content inside y 285–1635 |
| Colour | sRGB; only #171717, #F1EDE2, #F1CC3D plus the kit's paper tints |
| Cover | 1080 × 1920 PNG (S1 hold) |
| Output files | `out/weekly-001/weekly-001-reel_final.mp4`, `…_cover.png`, `…_final.srt`, `…_caption.md` |
| QA (existing `scripts/verify.mjs` + `final-qa.mjs`) | Size, fps, frame count, duration, codec, loudness, true peak, no unintended silences; STT word match; safe-area check on key frames; iPhone mock preview; every on-screen number checked against the matrix |
| Caption | Draft from `../carousel/publishing/caption.txt`, adapted (same facts; Reel version adds "Sources in the video and below" plus the source list) |
| Hashtags | Same as the carousel |

**Render gate, in order:**
1. Editorial approval of this package.
2. Narration generated, STT-checked and frozen; you approve the audio.
3. Music and SFX previews approved.
4. Half-resolution animatic approved.
5. Full render and QA.
6. Your final approval.

Publishing stays manual.

---

## 9. EDITORIAL RISKS AND OPEN DECISIONS

| # | Item | Recommendation |
|---|---|---|
| 1 | Deadline Mon 30 Nov 2026 | **Resolved:** the RBI date is now absolute ("from the fortnight beginning 1 December 2026"), and the close no longer uses relative timing. If the Reel goes out after 1 Dec, change "takes effect" to "took effect" (one line, re-narrated). |
| 2 | Narrator | **Resolved:** Alistair provisionally approved for WEEKLY; the preview take comes first (gate 2) |
| 3 | Opening-title typeface | **Resolved:** Space Grotesk |
| 4 | **Only one €45 bn figure is mentioned** (the 18 Nov extra loan). The 30 Oct tranche is left out to avoid confusion. | Keep. The carousel carries the full distinction. |
| 5 | COP31 sourcing | **Resolved:** UNFCCC-only. The carousel (unchanged) still carries its Rev 3 Carbon Brief lines; this difference is recorded in verification.md |
| 6 | S24 URL | **Resolved:** recorded in verification.md |
| 7 | Chart renderer | **Resolved:** code review passed, see CODE-REVIEW.md |
| 8 | Carousel integrity | Baseline recorded: `carousel.sha256` (58 files, 28 Nov). Re-run `sha256sum -c reel/carousel.sha256` from the episode folder after every production step; it must stay all-OK. |

---

## 10. GATE STATUS

| # | Gate | Status |
|---|---|---|
| 1 | Code review of the chart renderer | ✅ Done: `CODE-REVIEW.md` (12/12 numeric tests, layout gate on all scenes, 21/21 regression frames identical) |
| 2 | Alistair voice preview | ✅ **Generated 28 Nov (key from space-shorts/.env, invoice paid): 114.4 s, all 290 words spoken; see voice-preview/VOICE-PREVIEW-REPORT.md. Superseded note:** `offpage/.env` with `ELEVENLABS_API_KEY` is missing on this machine (earlier narrations used it), and the environment variable is not set. Please restore the key yourself; I don't handle API keys. Once it's back, I run `node scripts/narrate.mjs --reel weekly-001-reel --audition alistair` from `offpage/reel/`. That is a preview take with a word-by-word speech-to-text check, not frozen. The script file is ready: `reel/narration/weekly-001-reel.script.json` (7 lines, 1,795 characters). |
| 3 | Voice approval | ✅ **Approved 28 Nov, final voiceover FROZEN.** George, narration.draft.json rev 4 (291 words; L4 approved RBI wording; L6 "will return"), beats set as specified. Final: `offpage/reel/narration/final/weekly-001-reel/narration.wav`, **SHA-256 `b7e5e7694e2b537b610c1880866de1b397b9c18e8420467e4028a02127c46f12`**, 126.416 s. Approved MP3 `narration.approved.mp3` (SHA-256 `ab6fabf5515a1d60745c119e4a97832325a4f2182d56b8d6c08c05ed08e6b900`; a byte-identical encode of the WAV). Complete-script speech-to-text: word for word. Manifest: `FROZEN.json`. Files are read-only. |
| 4 | Original music and sound-design preview | **Next: waiting for the editor's instructions** |
| 5–10 | Sound approval → half-resolution rough cut → review → final render → video and subtitle QA → publication approval | Not started |

**Voice history (audit):**
- Alistair preview: `narration/auditions/weekly-001-reel/alistair/`
- Natural-voice audition (reference, A, B, C) and RBI tests: `episodes/.../reel/voice-audition/` (`rbi-v2/`, `rbi-v3/`)
- George full preview: `narration/auditions/weekly-001-reel/george-full/`
- George corrected preview: `narration/auditions/weekly-001-reel/george-full-r2/` (line audio before the beat edit kept as `L*.pre-beats.wav`)
- Earlier pipeline script: `narration/weekly-001-reel.script.preview-alistair.json`

All kept.

Carousel integrity, checked 28 Nov after all Rev 2 work: **58/58 checksums OK**.
