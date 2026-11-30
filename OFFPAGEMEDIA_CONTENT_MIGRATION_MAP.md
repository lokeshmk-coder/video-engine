# OFFPAGEMEDIA — Content Migration Map

Date: 2026-11-15. No audio, config or render was changed to produce this map. Durations and formats are from the audit's `ffprobe` pass; spoken-text findings are from the voice-over scripts in the configs and the word lists in the timing files.

## 1. Policy

- **New production** uses only OFFPAGE NOW, OFFPAGE DISCOVER and OFFPAGE FILES. The names Hidden Tech, Inside Your Phone and Evolution's Leftovers are not used on any new video, badge, signature, title or description.
- **Existing videos** stay where they are, unchanged, as an archive. Their configs, audio, frames and renders are not edited or moved.
- **The category given to an old video below is a catalogue label only.** It does not change any file.
- **Re-release is a separate decision per video.** A re-release is built as a new episode with a new id; the original is never overwritten.

## 2. Naming for new production

| Old concept | Replaced by |
|---|---|
| Series badge ("HIDDEN TECH · #2", "INSIDE YOUR PHONE · #3") | Category badge: `OFFPAGE NOW`, `OFFPAGE DISCOVER`, `OFFPAGE FILES` |
| Series signature line ("This is Hidden Tech.") | `OFFPAGE.` wordmark with "Beyond the Obvious" |
| Spoken series sign-off | One brand sign-off per category, written once and reused |
| Episode numbering inside a series | Date-based ids for NOW; slugs for DISCOVER and FILES |
| "Follow Sciensmith" calls to action | `@offpagemedia` |

Topic strands that used to be series (payments technology, vestigial anatomy, black holes) can continue as informal playlists or collections. That is a publishing choice and needs no engine support.

## 3. Old series names in frozen voice-overs

Twelve voice-overs speak an old series name or series phrase. In every case it is in the **final sign-off line**, not in the body.

| Video | Spoken line | Old name spoken | Frozen |
|---|---|---|---|
| hidden-01-atm | "This is Hidden Tech. Follow for the tech you use every day but never see." | **Hidden Tech** | Yes |
| hidden-02-tap | Same line | **Hidden Tech** | Yes |
| hidden-n01-outlook (doodle) | "This is Hidden Tech. Follow for the tech you use every day, especially when it breaks." | **Hidden Tech** | Yes |
| phone-02-upi | "There's a whole world inside your phone. Send this to someone who pays for chai with UPI." | Series phrase "inside your phone" | Yes |
| phone-03-otp | "There's a whole world inside your phone. Send this to someone who shares OTPs too easily." | Series phrase | Yes |
| phone-02-long | "There's a whole world inside your phone. Subscribe, and we'll open up the next part of it." | Series phrase | Yes |
| leftovers-01 to leftovers-06 (six videos) | "Your body is full of leftovers. This was one. Follow for more." | Series word "leftovers" | Yes |

Checked and found clear of spoken series names:

| Video | Finding |
|---|---|
| phone-01-gps | No series phrase in the voice-over script. The series name appears on screen only. |
| phone-04-fastag | Sign-off is "There's a whole world behind every payment…", which names no series. |
| All black hole, Great Oxidation, Mitochondria and one-off science Shorts | No old series or brand name found in the voice-over scripts. |
| Ocean Shorts and the Remotion explainers | The spoken outro is "That's the secret: …" with no brand name. Sciensmith appears only on the end-card graphic. |

One unrendered script has the old brand name: `the-sun-can-break-your-gps` ends with "Follow Sciensmith for the invisible systems running your life." No MP4 exists for it.

### On-screen series branding (not audio)

| Videos | On-screen element |
|---|---|
| hidden-01, hidden-02 | "HIDDEN TECH · #n" badge for the whole runtime; signature card |
| hidden-n01-outlook | "HIDDEN TECH · BREAKING" badge; signature card |
| phone-01 to phone-04, phone-02-long | "INSIDE YOUR PHONE · #n" badge; signature card |
| leftovers-01 to 06 | Series badge, hook title style, signature card |
| Ocean Shorts (4), Remotion explainers (7) | Sciensmith wordmark end card |

## 4. Is a new voice-over needed for re-release?

**For the archive: no.** Nothing needs to change while the videos stay as they are.

**For a re-release under OFFPAGE: only the sign-off line, not the whole voice-over.** The reasons:

1. The old name is confined to the last line of each video.
2. Each line was synthesised as its own clip, and the per-line files are kept in `space-shorts/audio/<id>/`, so the body can be reused byte for byte.
3. Every word-synced visual in the body is keyed to the body's timing, which does not move if only the tail changes.

Recommended method when a re-release is wanted:

| Step | Detail |
|---|---|
| 1 | Create a new config or episode with a new id. Do not edit the original. |
| 2 | Reuse the original body clips unchanged. |
| 3 | Record one new OFFPAGE sign-off line in the same voice and settings. |
| 4 | Assemble a new voice-over track and freeze it under the new id with its own hash. |
| 5 | Replace the badge and signature card with OFFPAGE versions and re-render. |

A caveat: ElevenLabs does not reproduce a voice take exactly, so the new line may differ slightly in tone from the body. A line that follows a pause, as the sign-off does, hides this well. If the match is poor, the alternative is to cut the sign-off and end on the OFFPAGE wordmark card with music only.

**A full new voice-over is recommended only when** the script itself changes: a fact update, a different length, or a change of voice for brand consistency. Full re-voicing means re-deriving every word-synced timing in that video, which is most of the original production effort.

**The on-screen badge is the larger cost.** It runs through the whole video in the phone, Hidden Tech and Leftovers episodes, so removing it means a full frame re-render even when the audio is untouched. Rig v2 renders are resumable and GPU-based; rig v1 renders at about 1 frame per second.

## 5. Re-release recommendation by group

| Group | Videos | Recommendation |
|---|---|---|
| Hidden Tech, rig v2 | hidden-01-atm, hidden-02-tap | Good candidates for OFFPAGE DISCOVER: global framing, recent, strong production. New sign-off line, OFFPAGE badge and signature, full re-render. Navy-and-gold 3D look differs from the paper identity; decide whether that is acceptable for back-catalogue pieces. |
| Hidden Tech, doodle | hidden-n01-outlook | Do not re-release. It is news from a specific week and is now dated. Keep as the reference implementation. |
| Inside Your Phone | phone-01 to phone-04, phone-02-long | Archive. Three are India-specific (UPI, FASTag), and one voice treatment is a soundbox character. Re-release only if India-focused content is in scope. |
| Evolution's Leftovers | leftovers-01 to 06 | Archive as published. Evergreen and re-releasable later as DISCOVER, at the cost of a full rig v1 re-render each. |
| Space, Great Oxidation, Mitochondria, science one-offs | About 34 Shorts | No old brand found in voice-over. Usable as DISCOVER archive as-is. A spot check of rendered frames for any on-screen brand is still owed before republishing. |
| Ocean Shorts | 3 finished | Sciensmith end card only. Re-release needs a new end card and a re-assemble, no new voice-over. |
| Remotion explainers | 7 | Sciensmith end card and classroom styling. Archive. Tone does not match OFFPAGE FILES. |
| Music videos | 2 | Separate brand (The Ghost Composer). Out of scope. |

## 6. Catalogue: existing videos under the three categories

Catalogue label only. "Status" is the old-brand exposure: **Clear** (none found in script), **Sign-off** (spoken in the last line), **Badge** (on screen throughout), **End card** (final card only).

### OFFPAGE NOW

| Video | Engine | Length | Format | Status |
|---|---|---|---|---|
| hidden-n01-outlook — Why Outlook went down | doodle | 66.5 s | 9:16 | Sign-off, Badge |

### OFFPAGE DISCOVER

| Video | Engine | Length | Format | Status |
|---|---|---|---|---|
| why-space-is-silent | rig v1 | 33.3 s | 9:16 | Clear |
| what-if-sun-disappeared | rig v1 | 37.4 s | 9:16 | Clear |
| why-doesnt-moon-fall | rig v1 | 39.3 s | 9:16 | Clear |
| black-hole-eats-earth | rig v1 | 36.4 s | 9:16 | Clear |
| what-happens-if-you-fall-into-a-black-hole | rig v1 | 43.0 s | 9:16 | Clear |
| what-actually-is-a-black-hole | rig v1 | 43.0 s | 9:16 | Clear |
| the-first-real-photo-of-a-black-hole | rig v1 | 34.2 s | 9:16 | Clear |
| whats-at-the-center-of-a-black-hole | rig v1 | 35.2 s | 9:16 | Clear |
| how-close-is-the-nearest-black-hole | rig v1 | 32.0 s | 9:16 | Clear |
| why-doesnt-a-black-hole-suck-you-in | rig v1 | 23.8 s | 9:16 | Clear |
| the-real-reason-challenger-exploded | rig v1 | 45.4 s | 9:16 | Clear |
| earths-atmosphere-before-oxygen | rig v1 | 36.3 s | 9:16 | Clear |
| the-great-oxidation-event | rig v1 | 47.6 s | 9:16 | Clear |
| the-plant-that-poisoned-the-planet | rig v1 | 30.1 s | 9:16 | Clear |
| earths-first-mass-extinction | rig v1 | 41.5 s | 9:16 | Clear |
| the-survivors-that-became-us | rig v1 | 41.5 s | 9:16 | Clear |
| how-plants-ended-one-world-to-build-ours | rig v1 | 25.9 s | 9:16 | Clear |
| the-invasion-inside-your-cells | rig v1 | 17.9 s | 9:16 | Clear |
| why-your-cells-needed-an-invader | rig v1 | 39.8 s | 9:16 | Clear |
| the-cell-that-ate-another-cell | rig v1 | 32.6 s | 9:16 | Clear |
| the-bacterium-still-dividing-inside-you | rig v1 | 39.2 s | 9:16 | Clear |
| the-second-invasion-that-built-plants | rig v1 | 40.9 s | 9:16 | Clear |
| every-complex-cell-runs-on-captured-bacteria | rig v1 | 7.2 s | 9:16 | Clear; render length unexplained |
| how-your-cells-run-a-tiny-turbine | rig v1 | 42.7 s | 9:16 | Clear |
| why-cant-you-tickle-yourself | rig v1 | 31.0 s | 9:16 | Clear |
| why-does-spicy-food-feel-hot | rig v1 | 33.8 s | 9:16 | Clear |
| why-do-your-fingers-wrinkle-in-water (two cuts) | rig v1 | 39.1 s, 37.6 s | 9:16 | Clear |
| yawn | rig v1 | 34.3 s | 9:16 | Clear |
| own-voice | rig v1 | 31.5 s | 9:16 | Clear |
| hiccups | rig v1 | 33.8 s | 9:16 | Clear |
| two-suns | rig v1 | 31.7 s | 9:16 | Clear |
| the-day-a-computer-beat-the-world-chess-champion | deep-blue-2d | 39.7 s | 9:16 | Clear |
| your-goosebumps-are-ghost-fur | goosebumps-2d | 37.1 s | 9:16 | Clear |
| leftovers-01 to leftovers-06 | rig v1 | 40.0–46.2 s | 9:16 | Sign-off, Badge |
| phone-01-gps | rig v1 | 66.2 s | 9:16 | Badge |
| phone-02-upi | rig v2 | 108.7 s | 9:16 | Sign-off, Badge |
| phone-03-otp | rig v2 | 69.9 s | 9:16 | Sign-off, Badge |
| phone-04-fastag | rig v2 | 56.4 s | 9:16 | Badge |
| hidden-01-atm | rig v2 | 65.3 s | 9:16 | Sign-off, Badge |
| hidden-02-tap | rig v2 | 63.6 s | 9:16 | Sign-off, Badge |
| dumbo-octopus | ocean-shorts | 40.0 s | 9:16 | End card |
| anglerfish | ocean-shorts | 34.0 s | 9:16 | End card |

### OFFPAGE FILES

| Video | Engine | Length | Format | Status |
|---|---|---|---|---|
| phone-02-long — How UPI works | rig v2 | 6 min 22 s | 16:9 | Sign-off, Badge |
| the-great-oxidation-event-full (two cuts) | rig v1 | 2 min 25 s | 9:16 and 16:9 | Clear |
| dumbo-documentary | ocean-shorts | 2 min 43 s | 16:9 | End card |
| Electricity, magnets, motor, generators | Remotion | 60–78 s | 16:9 | End card |
| AI origin, AI vs ML vs DL, how a machine learns | Remotion | 82–166 s | 16:9 | End card |

### Not catalogued

Test and component configs (`phone-03-hybrid-test`, `phone-03-hybrid-components`, `phone-02-long-thumbs`), the shared voice-over source config for the wrinkle Short, the unrendered `the-sun-can-break-your-gps`, the shelved pistol-shrimp project, and the two music videos.

## 7. Limits of this map

- "Clear" means no old name in the voice-over script. Rendered frames, burned-in end cards, thumbnails and descriptions were not all inspected.
- Which videos are published, and on which accounts, is not recorded in the repository for most items.
- Asset licences were cleared for the original context. Each re-release under a new brand should re-read that video's credits file first, especially items using Creative Commons share-alike photographs (the chess Short).
