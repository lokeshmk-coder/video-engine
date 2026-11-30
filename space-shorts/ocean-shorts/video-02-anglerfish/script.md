# Script — "Anglerfish" (text and footage mapping LOCKED)

Beat seconds below are the script-locked TARGET, not the final cut —
actual cut points come from measured VO duration (`scripts/tts.mjs`),
never guessed, same rule as video 1. Actual assembled runtime: **34.03s**
(measured `config/timeline.timing.json`, not the target sum below).

**REVISED after review:** the original hook (abstract 3D glow-merge) had
no actual fish in frame and read as weak on its own. hook is now REAL
footage — the fusion claim moved entirely to `payoff`, which now carries
the full illustrative arc alone and is explicitly scoped to "deep-sea
relatives" rather than implying it of the fish just shown.

| Beat | Target window | Visual | VO line |
|---|---|---|---|
| `hook` | 0-2s | REAL footage (still, same clean macro window as `curious-fact`) | "Meet the anglerfish." |
| `payoff` | 2-8s | 3D illustrative (standalone full arc) | "Some of its deep-sea relatives take romance further. The male fuses into the female. Permanently." |
| `grounding-cut` | 9-15s | REAL footage (Schaefer's anglerfish) | "Not every anglerfish does this — but they're all built the same way. Sit. Wait. Lure." |
| `curious-fact` | 15-21s | real footage | "That rod on its head isn't decoration. It's bait. One flick, and dinner swims right in." |
| `curious-humor` | 21-28s | real footage | "Zero chasing. Zero gym membership. Just vibes and a fishing rod growing out of its face." |
| `button` | 28-33s | 3D callback | "Whether it's fusing for life or fishing for dinner — anglerfish don't do subtle." |
| `outro` | 33-38s | Sciensmith end card | "That's the secret: the deep sea rewrote the rules on romance." |

## CRITICAL ACCURACY CONSTRAINT

The male-fuses-into-female fact (`hook`/`payoff`) applies to deep-sea
**ceratioid** anglerfish generally. The REAL FOOTAGE we have is of
**Schaefer's anglerfish** (*Sladenia shaefersi*), a goosefish (family
Lophiidae) — a different, shallower "walking" relative with **no
confirmed fusion behavior**. `hook`/`payoff` are 3D-illustrative and
must stay generic/abstract — no visual or verbal tie to the specific
fish shown later. `grounding-cut`'s line ("not every anglerfish does
this — but they're all built the same way") is the explicit bridge that
makes this distinction clear to the viewer, not just internally — it
must survive intact.

## Source footage — ONE clip, not raw ROV footage

`assets/footage/anglerfish-dive12-hd.mp4` — NOAA Ocean Exploration,
2019 Southeastern U.S. Deep-sea Exploration, Dive 12. 1280x720, 29.97fps,
H.264+AAC, 63.25s, ~8Mbps. See `assets/CREDITS.md`.

**Content map** (confirmed via contact sheets, not assumed):

| Window | Content |
|---|---|
| 0-6s | NOAA branded intro bumper — unusable, skip entirely |
| 6-7s | Clean, fish first visible: medium/wide shot on rock |
| ~7-9s | "Schaefer's Anglerfish" name-label caption fades in/out over the same shot — factually harmless (correctly names the real species) but avoid trimming through it for a clean frame |
| 9-~28s | Various real shots: medium/wide body shots, extreme macro on head/eye/lure, a stable side-on shot showing the leg-like pectoral fins clearly (~t=32-41 sampled: **no continuous walking motion found** — the fish is stationary across this whole window; likely a static "look at these leg-like fins" shot, not a walking sequence) |
| ~43-48s | A second wide establishing shot (ROV cage visible, fish small/distant) — likely a scene transition, not close/usable |
| ~49-54s | Excellent close macro on head/eye/lure, clean, no caption |
| ~54-59.3s | Credit overlay ("oceanexplorer.noaa.gov / 2019 Southeastern U.S. Deep-sea Exploration" + NOAA logo) fades in **over the continuing live footage** — NOT a cut to black. Avoid trimming through it. |
| ~59.4-62.6s | Clean again after the credit fades — same excellent macro lure shot, uninterrupted, right up to the true end |
| ~62.6-63.25s | Gentle fade to black (not an abrupt cut) — stop trims before this |

**No literal "walking" motion is shown anywhere in this clip** — confirmed
by fine-sampling the segment where the leg-like fins are most visible
(t≈28-42s at 1s resolution: the fish doesn't move). This is NOT a
problem for this script: `grounding-cut` ("Sit. Wait. Lure.") and
`curious-humor` ("Zero chasing... just vibes") are both explicitly about
the fish NOT moving — the static, ambush-predator nature of the real
footage actually suits this script's comedic angle well, unlike past
cases (pistol shrimp's snap, dumbo's glide window) where the footage
didn't have what the script needed. Flagging this explicitly per the
verification requirement, but it reads as a good match, not a mismatch —
confirm you agree before trims are locked.

## Footage mapping — LOCKED

A sub-1s-resolution re-check (10fps sampling across both proposed
windows) found both original estimates bled further than assumed. Fixed
before locking, not discovered later at assembly time:

| Beat | Locked source window | What changed from the proposal | Why |
|---|---|---|---|
| `hook` | **52.0s** (still, from the same 49.5-53.6s window) | NEW — hook was the abstract 3D glow-merge originally; revised to real footage after review found it had no fish on screen. | Extracted mid-window (2.5s from the cut-in, 1.6s from the credit onset) so it isn't sitting on either edge. This window is a near-static held macro (checked 50/51/52/53s — visually identical), so `curious-fact`'s live video later will inevitably repeat this framing — accepted as minor since the beats are ~13s apart with different treatment (static still here, live motion there). |
| `grounding-cut` | **11.8-17.8s** (6s) | Start moved from ~9s to 11.8s — the name-label caption doesn't fully clear until ~11.7s, ~2.8s later than assumed. | Opens a single continuous push-in take (camera moving closer, no cuts/captions) that stays clean to ~23.3s — ~11.5s of buffer beyond the 6s needed, so an overrun just extends `trim.end` further, no freezeTail required. |
| `curious-fact` | **49.5-53.6s** (4.1s) | End moved from ~54s to 53.6s — the NOAA credit overlay starts fading IN at ~53.7s, not ~54s. Start (49.5s, equipment/wide shot clearing) matched the original estimate exactly. | Best lure/esca macro in the clip, but the clean window is tighter than proposed (4.1s vs 5s) — `freezeTail` added proactively (`assets/stills/curious-fact-tail.jpg` @ 53.6s) rather than risk an overrun exposing the credit text. |
| `curious-humor` | **59.6-62.5s** (2.9s) | Both ends moved in — start from ~59.4s to 59.6s (credit overlay clears slightly later than assumed) and end from 62.6s to 62.5s (fade-to-black visibly begins right at 62.6s). | Second clean macro lure window, same visual register as `curious-fact`. Confirmed even tighter than the ~3.2s originally assumed — `freezeTail` added (`assets/stills/curious-humor-tail.jpg` @ 62.5s), per your instruction. |
| `button` | 3D callback (`glow-button.mp4`), **not** real footage | — | Decided: source clip has nothing usable left after 62.6s, and the script explicitly allowed either treatment. Reuses the exact steady-teal fused state `payoff` ends on (verified frame-matched) as a gentle looping pulse. |

`cropFocus` was checked by rendering the actual 1080x1920 cover-crop at
each locked window (not eyeballed on the raw 16:9 frame) — see
`config/timeline.mjs`'s header comment for why default-center reads
clean on all three and no override was needed.

## 3D illustrative segment (`payoff`/`button`)

See `rig3d/README.md` for the concept/build writeup. Constraints locked
from the brief: abstract/silhouette, NOT anatomically literal, tone
stays curious/wonder not body-horror — soft glow and a gentle merge, no
explicit dissolution imagery. `hook` no longer uses this segment (see
"Footage mapping" above) — `payoff` now carries the full arc alone.
Built assets: `assets/footage/glow-payoff.mp4`, `glow-button.mp4`,
rendered against `tts.mjs`'s measured durations (payoff 6.27s, button
4.69s) so the merge lands naturally within payoff's own runtime.
