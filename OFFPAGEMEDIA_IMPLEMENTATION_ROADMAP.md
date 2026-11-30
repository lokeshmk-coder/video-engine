# OFFPAGEMEDIA — Implementation Roadmap

Date: 2026-11-15. This is the order of work once you approve. Nothing here has started. Effort figures are estimates in working sessions (one session is roughly half a day of implementation plus your review).

## 1. Sequence

| Stage | Outcome | Depends on | Effort |
|---|---|---|---|
| 0. Recovery checkpoint | Local commits and a tag mark the pre-migration state | Your approval (gate G0) | 1 |
| 1. Inputs | Reference board, wordmark, fonts and textures are on disk | You | — |
| 2. Scaffolding | `offpage/` folder, brand file, shared tools copied and decoupled | G1 | 2 |
| 3. Paper engine core | Palette, type, formats, pieces, shadows, textures, cutouts | Stage 2 | 5–7 |
| 4. Style frames | Static frames for NOW, DISCOVER and FILES, checked against the board | Stage 3 | 1–2 |
| 5. Motion | Torn-paper transitions, stop-motion cadence, annotation set | G2 | 3–4 |
| 6. NOW template and kit | Reusable news scenes and props | Stage 5 | 3–4 |
| 7. Test clip | Ten seconds, all gates passing | Stage 6 | 1 |
| 8. First OFFPAGE NOW episode | Publish-ready video and package | G3, G4 | 2–3 |
| 9. DISCOVER and FILES templates | Second and third category in production | After the first release | 4–6 each |
| 10. Back-catalogue re-releases | Selected old videos re-issued | Your choice per video | 1–2 per rig v2 video |

Stages 3 to 7 are about 13 to 18 sessions before the first episode starts.

## 2. Stage detail

### Stage 0 — Recovery checkpoint

- Seven local commits as listed in the migration plan, each shown to you as a file list first.
- A local tag on the result.
- A new local branch for all OFFPAGE work.
- No push, no fetch, no change to the remote.

Done when: `git status` shows only the items you chose to leave untracked.

### Stage 1 — Inputs from you

| Input | Blocks |
|---|---|
| Reference board and extracted artifacts | Style frames; every "does this match" judgement |
| `OFFPAGE.` wordmark file | Signature card, badge, thumbnails |
| Approval to download Space Grotesk, Playfair Display, Inter and IBM Plex Mono | Any on-brand render |
| Paper texture source (your scans or generated) | Realistic paper |
| Voice for NOW | First voice-over |

### Stage 2 — Scaffolding

- Create `offpage/` with `brand/`, `tools/`, `paper/`, `episodes/`.
- Write `brand.mjs`, `categories.mjs`, `formats.mjs` from the finalised decisions.
- Copy doodle's engine, characters, page and scripts into `offpage/paper/`; copy the helper functions it borrows from `space-shorts/scripts/lib/` and `rig-v2/scripts/` into `offpage/tools/lib/`.
- Decide dependency handling: its own `node_modules` (0.4 GB, needs `npm install`, which needs your approval) or reuse of `space-shorts/node_modules`.
- Regression check: capture a set of frames from the original `space-shorts/doodle/` before and after, and confirm they are identical.

Done when: the copied engine renders the Outlook episode's frames identically from its new location, and the original is untouched.

### Stage 3 — Paper engine core

Order chosen so each step is visible in a still frame.

1. Palette and type roles from the brand file.
2. Format table: 9:16, 1:1, 16:9, with zone-based layout helpers.
3. `piece()`: cut-paper shape with texture and shadow.
4. Torn and scissor-cut edge generators.
5. Layer list with z-order and parallax.
6. Image preloader and `cutout()` with monochrome duotone.
7. Captions in Inter on paper strips; labels in IBM Plex Mono.
8. Palette gate: fail if a colour outside the brand set is drawn.

Done when: one still per format shows layered cutouts, a photo cutout, a headline, a caption and a source label, all passing text QA.

### Stage 4 — Style frames (gate G2)

- Three to five stills per category.
- Compared side by side with the reference board.
- You approve or mark corrections. No animation work starts before this.

### Stage 5 — Motion

- Transitions: tear-away, page turn, drop-in, lift-off.
- Cadence: position and rotation jitter on the boil clock; large moves stepped on twos or threes.
- Annotations: highlighter, circle, underline, arrow, margin note, redaction bar, stamp, timestamp.

Done when: a transition reel of each move is approved.

### Stage 6 — NOW template and kit

- Scenes: headline card, "what happened", scale or number card, explainer analogy, "what we know / what we don't", source strip, signature.
- Kit: restyle the useful doodle props (server, phone, envelope, router, globe, clock, person) as paper cutouts; add document, screen, map and chart pieces.
- SFX set: paper slide, tear, stamp, pencil, highlighter. The Outlook episode's prompts are a starting list.

### Stage 7 — Test clip (gate G3)

Ten seconds through the whole chain: voice-over, mix, QA, capture, encode, subtitles, thumbnail. Every gate must pass.

## 3. First production release — OFFPAGE NOW

### 3.1 Recommendation

Make the first release a **60 to 75 second OFFPAGE NOW explainer of a current technology incident**: an outage, a breach, or a major product failure that affects ordinary users.

Reasons:
- It is the one format already proven end to end in this repository (the Outlook episode on doodle, 66.5 s, QA pass, −14.0 LUFS).
- The story shape is known: what happened, how many were affected, what actually broke, what the company says, what it means for you.
- It uses kit pieces and templates, so it tests the new engine without needing bespoke illustration.

The topic is chosen in the week of production. A news piece cannot be picked now. As a rehearsal that does not depend on the news cycle, the Outlook script can be rebuilt in the paper style as an internal test only; it should not be published, because the event is dated.

Pipeline: the new paper engine with the shared tools. If the paper engine is not ready and a release is needed sooner, the fallback is the existing doodle pipeline with an OFFPAGE palette, which would be off-brand and is not recommended.

### 3.2 Script and research requirements

| Requirement | Standard |
|---|---|
| Sources | At least two independent sources; at least one primary (company status page, official statement, regulator notice) |
| Source ledger | `sources.json`: each claim, URL, publisher, time accessed, exact supporting wording |
| Attribution | Causes and numbers are attributed in the script ("the company says", "according to …") |
| Unknowns | Stated as unknown; no speculation presented as fact |
| Analogy | One at most, clearly framed as a picture, not a description of the real system |
| Names and logos | Company and product names as words only; no logos or brand marks drawn |
| Length | 8 to 12 lines, 150 to 190 words, for 60 to 75 seconds |
| Line structure | Each line stands alone, so one line can be re-voiced if a fact changes |
| Sign-off | The standard OFFPAGE NOW line; no old series names |
| Approval | You approve the script and ledger before any audio is generated (gate G4) |

### 3.3 Visual template

| Beat | Template | Type |
|---|---|---|
| Hook | Torn headline card over a monochrome cutout; yellow highlight on the key word | Space Grotesk Bold |
| Badge and time | `OFFPAGE NOW` label with an "as of" timestamp, visible throughout | IBM Plex Mono |
| Scale | Number card with a source label | Space Grotesk, IBM Plex Mono |
| Explainer | Layered paper diagram or analogy scene from the kit | — |
| Cause | Document cutout with highlighter and margin note | Playfair Display for quoted text |
| Status | "Known / not known" split card | Inter |
| Sign-off | `OFFPAGE.` wordmark, "Beyond the Obvious", `@offpagemedia` | Space Grotesk Bold |
| Captions | Paper strip, two lines at most, yellow keyword | Inter |

Format: 9:16 at 1080×1920, 30 fps. A 1:1 version is rendered from the same scenes if you want it for the Instagram feed.

### 3.4 Voice-over workflow

1. Lines and voice settings in the episode's `vo.mjs`.
2. `tools/vo.mjs` synthesises each line with word timestamps.
3. Each take is transcribed and compared word for word with the script; up to three takes per line.
4. Numbers and names are checked by ear, because transcription normalises them.
5. The track is assembled with fixed gaps and frozen: duration, hash and word timings written to `timing.json`.
6. From this point the tool refuses to regenerate without an explicit override.

### 3.5 Audio and subtitle validation

| Check | Pass condition |
|---|---|
| Voice-over hash | Equals the frozen hash at mix and at encode |
| Speech check | All lines word for word |
| Integrated loudness | −14 LUFS, within 0.5 |
| True peak | At most −1 dBFS |
| Music under voice | At least 18 dB |
| Missing SFX | None |
| Subtitles | One `.srt` from the frozen word timings: at most 2 lines of 42 characters, 1.0 to 6.5 s per cue, no overlaps |
| Subtitle text | Matches the approved script wording, not the transcription |
| Burned-in captions | At most 2 lines, each on screen at least 0.8 s |

### 3.6 Rendering requirements

| Item | Value |
|---|---|
| Resolution and rate | 1080×1920, 30 fps |
| Preview | 540×960, rendered and watched in full before the final |
| Final video | H.264 High, CRF 16, yuv420p, BT.709, fast-start |
| Final audio | AAC 320 kb/s, 48 kHz stereo |
| Frames | PNG sequence; none missing; count equals the timing file |
| Disk space | About 4 GB free per minute of video for frames; clear the frames folder for an episode after its final is approved |
| Manifest | Input hashes, engine version and output hash written next to the final |

These are the settings the doodle encode step already uses.

### 3.7 Final quality checks

| Area | Check |
|---|---|
| Facts | Every source re-opened on the day of release; any change sends the script back to approval |
| Numbers | Each on-screen figure read against the ledger |
| Brand | Only ivory, ink and signal yellow and their permitted derivatives; the four typefaces in their roles; wordmark unaltered |
| Old names | No Sciensmith, Hidden Tech, Inside Your Phone or Leftovers anywhere in audio, frames, subtitles, thumbnail or description |
| Readability | Text QA pass: 28 px minimum, safe zones, caption rules |
| Legibility at phone size | Contact sheet of frames at 180×320 reviewed |
| Motion | Full watch at normal speed with sound, then muted |
| Audio | Mix report pass; listen on phone speaker and headphones |
| Thumbnail | Three options rendered; one chosen |
| Package | Final MP4, `.srt`, thumbnail, description with sources and a "last verified" time, credits file |
| Sign-off | Your approval (gate G5). Publishing is manual and done by you. |

## 4. After the first release

| Next | Why then |
|---|---|
| Measure real turnaround for a NOW piece | Sets what "breaking" can mean in practice |
| DISCOVER template | Reuses the engine; needs bespoke cutouts and a slower pacing profile |
| FILES pilot in 16:9 | Needs chapters, Playfair headline system and longer scenes |
| Re-release of hidden-01 and hidden-02 | Smallest back-catalogue job with the most value |
| Update `REPO_OVERVIEW.md` and standards docs | Once the new structure is real |

## 5. What does not happen without a new decision from you

- Any commit, tag or branch.
- Any `npm install` or font download.
- Any change to an existing engine, config, audio file or render.
- Deleting `space-shorts/frames/` or any other folder to recover disk space.
- Any contact with the git remote.
- Producing or publishing a video.
