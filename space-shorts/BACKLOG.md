# Backlog

Known issues worth fixing eventually, deliberately not fixed now because
the fix would touch already-shipped output. See PRODUCTION_STANDARDS.md
for the shared-file discipline these follow.

## rig/photo-panel.js — `topPad`/`bottomPad` percent resolves against width, not height

**Found:** 2026-09-25, while building the "Why Can't You Tickle Yourself?"
Short (`config/why-cant-you-tickle-yourself.js`).

**The bug:** `PhotoPanel`'s root element sets `paddingTop`/`paddingBottom`
as a bare CSS `%` string (`o.topPad || '4%'`, `o.bottomPad || '26%'`). CSS
resolves a percentage `padding-top`/`padding-bottom` against the
containing block's **width**, never its height — that's true even for
top/bottom padding, it's just how the spec defines it. In this project's
1080×1920 portrait frame, `'26%'` therefore computes to ~281px (26% of
1080), not the ~499px (26% of 1920) the surrounding code comments clearly
intend ("headroom for a wrapped 2-3 line caption").

**Impact:** usually invisible — most panels don't have a `footer` long
enough to reach the under-reserved zone. Confirmed to actually break
`the-real-reason-challenger-exploded.js`'s `accepted` beat: the `footer`
text ("Overnight temperatures had dropped below freezing") visibly
overlaps the burned-in caption below it.

**Why not fixed immediately:** every shipped photoPanel config was
rendered under this same bug. A pixel-accurate fix (compute the padding
against the frame's real height in JS instead of handing CSS a `%`
string) was built and confirmed to fix Challenger — but it shifts the
photo box's exact vertical position a few dozen pixels for **every**
existing photoPanel config, since they were all rendered under the buggy
behavior. Verified via lossless-PNG code-level A/B (not the deprecated
vs-shipped-H.264 method): fixing it dropped `earths-first-mass-
extinction.js`'s SSIM from 1.000000 to ~0.49-0.62 against its own
previous-code-state render — a real shift, not compression noise.

**When to fix:** the next time a photoPanel-using config with a `footer`
gets re-rendered anyway (so the shift is absorbed into that render, not
sprung on an already-shipped video). At that point:
1. Apply the fix (compute `paddingTop`/`paddingBottom` in px against
   `SR_CONFIG.render.height`, not a CSS `%` string).
2. Re-render that config fully — its own footer/caption spacing will
   visibly improve, not regress.
3. Do NOT batch this into an unrelated video's shared-file change; treat
   each already-shipped config's re-render as its own decision.

## rig/captions.js — caption box intrudes on the Shorts right-side UI safe zone

**Found:** 2026-09-27, during CP3 review of "The Day a Computer Beat the
World Chess Champion" (`config/the-day-a-computer-beat-the-world-chess-
champion.js`), checking caption placement against the YouTube Shorts
player's own UI (like/comment/share rail, bottom ~20%).

**The bug:** `Captions`' cue wrapper is a hardcoded `width: 86%`, centered
(`left: 50%`, `transform: translate(-50%, …)`). A centered 86%-wide box
is symmetric, so it overshoots BOTH edges equally — each side extends
~7% past center past the 43% half-width mark, i.e. into the outer ~7% of
the frame on that side. The right-side Shorts UI rail occupies roughly
the outer 15% on that side only (the left side has no competing UI), so
in practice only the right-side overlap matters: the caption box reaches
into about half of that 15% zone (~7-8% of frame width), not all of it.

**Impact:** every existing config's captions/labels are laid out under
this same fixed-width box — this is not specific to any one video.
Usually harmless because caption TEXT is centered and rarely fills the
full 86% width edge-to-edge; only a long unbroken word/line right at the
box's own edge would actually sit under the Shorts UI rail.

**Why not fixed immediately:** `rig/captions.js` is a protected file
(PRODUCTION_STANDARDS.md's protected list) used by every Short in this
project. Narrowing its width shifts wrap points for any caption whose
line is currently close to the 86% edge, which can't be verified safe
without re-rendering everything that uses it.

**When to fix:** as its own scoped task — narrow the caption box (e.g. to
respect the right ~15% Shorts UI zone specifically, since the left side
is unconstrained, so this likely isn't a simple symmetric width change)
and regression-render every existing Short's captions/labels to confirm
no line now wraps differently or sits somewhere new. Do not fold this
into an unrelated video's build.

## scripts/mux.mjs — `-shortest` drops the last captured frame

**Found:** 2026-10-01, building the yawn Short (`config/yawn.js`), whose
last frame is a deliberate loop frame.

**The bug:** `vo.wav` normally ends a fraction of a frame before
`frames / FPS` (e.g. 44.7926 s of audio against 1344 frames = 44.800 s),
and `-shortest` then cuts the video at the end of the audio, so the final
captured PNG never makes it into the mp4. Even with the audio padded to
exactly the video length, `-shortest` still dropped the last frame (tested:
1343 frames with it, 1344 without).

**Impact:** every existing render is most likely one frame short at the
end (~33 ms). Invisible unless the last frame matters.

**Why not fixed globally:** changing the default would alter every
already-shipped config's re-mux. Instead `CONFIG.padAudioToFrames: true`
(opt-in, used by `config/yawn.js`) pads the audio past the frame length
and caps the output with `-t frames/FPS` in place of `-shortest`.

**When to fix:** make it the default the next time the shipped configs
are re-muxed anyway, as its own scoped change.

## rig/photo-panel.js — `loop:false` hold past a clip's end hangs render capture

**Found:** 2026-10-02, building "Why your voice sounds weird on recordings"
(`config/own-voice.js`), whose hook clip was meant to freeze on its last
frame for ~2.5 s.

**The bug:** with `loop:false`, once `t - start` passes the clip's end,
`update()` seeks to `video.duration - 0.02`. That target sits inside the
SAME last frame the previous capture frame already presented, so
`requestVideoFrameCallback` never fires (no new frame is presented) and the
Promise `update()` returns never resolves — `capture.mjs` waits forever on
the first frame past the clip's end (no error, just a stalled capture).

**Impact:** only configs whose `loop:false` panel window outlasts its clip
by more than a frame. Existing shipped configs evidently didn't (they
rendered); the yawn clips all cover their windows.

**Workaround used (no shared-file change):** pad the clip itself with its
last frame cloned for the whole hold (`ffmpeg -vf tpad=stop_mode=clone:
stop_duration=<s>`), so every seek lands on a real, distinct frame — see
`config/own-voice.js`'s `own-voice-hook.webm`.

**When to fix:** as its own scoped change — e.g. in render mode, skip the
seek (and resolve immediately) when the clamped target maps to the frame
already presented. Should be pixel-neutral for every existing config, but
verify with a frame A/B on a `loop:false` config before shipping it.

## rig-v2 — a frame can depend on the frames rendered before it (found 2026-11-04)

**What:** `phone-02-upi` frames 270 / 285 / 300 rendered alone (one browser, in that order)
gave 270 and 300 byte-identical to the shipped render but 285 different. Rendering 270-300
contiguously (as the shipped chunk did, from its chunk start at 270) gave 31/31 identical,
with both `index-v2.html` and the staged `index-next.html`. So some rig-v2 state carries from
frame to frame (a canvas texture or module redrawn only on a state change is the likely kind).

**Impact:** none on a straight or chunk-resumed render (chunks always run in order); `--times`
stills of such a frame can differ slightly from the film. Not fixed: finding the module and
making it stateless could change shipped pixels.

**When to fix:** before relying on single-frame re-renders for patching a film; A/B the
changed module on a contiguous range first.

**Seen again 2026-11-04 (phone-03 sign patch):** after a motion-blur change, re-rendered frames outside the
changed window also drifted (47-76 dB, invisible, worst right after the window). So: re-render from a chunk
boundary, keep only the frames you meant to change, and restore the shipped PNGs for the rest.
