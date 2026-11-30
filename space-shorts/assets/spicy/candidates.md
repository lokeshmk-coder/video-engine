# "Why Does Spicy Food Feel Hot?" — Footage Contact Sheet

All footage from Pexels (free, no attribution required), via the Pexels
video search API (`PEXELS_API_KEY` in `.env`), `orientation=portrait`.
Adults only, no one shown in a bad light, no brand logos. Verified each
candidate past the search-results thumbnail by pulling the SD source file
and frame-scanning it with ffmpeg (not just the 15 sparse Pexels preview
thumbnails) — Pexels has very little literal "person bites a chili and
winces" footage; the searches below (18 queries total: "eating chili",
"spicy food reaction", "hot pepper challenge", "spicy food", "hot sauce
challenge", "spicy challenge", "chili pepper bite", "fire noodle
challenge", etc.) turned up almost entirely food-prep/cooking b-roll with
no person, or calm eating shots. One clip broke that pattern — see Slot A.

Pick one per slot (or tell me to keep searching) by clip ID, then I'll
download, transcode to VP9/WebM, trim to the exact windows below, and move
on to voice generation.

---

## Slot A — HOOK: adult biting into something spicy, clear immediate reaction

**★ Recommended — Pexels 5741338**
![thumb](https://images.pexels.com/videos/5741338/pictures/preview-6.jpg)
- Title: "Woman Trying Spicy Mexican Sauce"
- Source: https://www.pexels.com/video/woman-trying-spicy-mexican-sauce-5741338/
- License: Pexels License (free, no attribution required)
- By: RDNE Stock project · 1080×1920 (native portrait) · 24fps · 21s full clip
- **Frame-scanned finding** (full clip, not just thumbnails): she dips a
  chip into a visibly potent salsa (mortar/molcajete of red salsa in
  frame — reads as "spicy" even though it's not a whole chili), bites it
  at ~t=11.0s, and the reaction — hand snapping up to clap over her
  mouth, eyes going wide — starts at **~t=11.5s** and is fully landed by
  **~t=12.0s**. That's the window that matters for "peaks within 1s":
  - **Proposed trim: source t=11.4s–14.2s** (2.8s) — frame 0 of the
    trimmed clip is already the hand rising to the mouth, peak (full
    hand-clap + widest eyes) lands at ~0.5-0.6s in.
  - This is real, unstaged spicy-food reaction footage, not a generic
    "annoyed woman" stock clip — closest match found to the brief's ask.
- Content note: not literally a whole chili (it's chip+salsa), but the
  reaction is genuine and immediate; VO doesn't claim "chili" until beat
  2, so the hook footage just needs to read as "ate something spicy and
  it hit hard," which this does unambiguously.
- **Bonus**: the SAME clip resolves into a real, sustained open laugh at
  **t≈19.5s–21.0s** (end of clip) — see Slot D below, which proposes
  reusing this clip for the payoff too (bookend structure: same person,
  bite→flinch at the hook, laughing it off at the close).

**2. Pexels 6645802 (backup — weaker, no clear flinch)**
![thumb](https://images.pexels.com/videos/6645802/pictures/preview-9.jpg)
- Title: "A man drinking water and eating noodles"
- Source: https://www.pexels.com/video/a-man-drinking-water-and-eating-noodles-6645802/
- License: Pexels License
- By: RDNE Stock project · 1080×1920 · 68s
- Notes: casual noodle-eating, no distinct wince moment found on frame
  scan — included only as a fallback if you'd rather not reuse 5741338's
  chip-eating footage as a "chili bite."

**No other viable candidate turned up** across 18 search queries — most
results were cooking/prep shots (chopping, grilling, sambal-making) with
no person visible, disqualifying them outright for a "close-up reaction"
hook.

---

## Slot B — WATER: someone gulping water, still visibly suffering

**★ Recommended — Pexels 6707262**
![thumb](https://images.pexels.com/videos/6707262/pictures/preview-8.jpg)
- Title: "A Woman Drinking Water"
- Source: https://www.pexels.com/video/a-woman-drinking-water-6707262/
- License: Pexels License
- By: Mikhail Nilov · 1080×1920 (native portrait) · 17s
- Notes: adult woman on a couch, genuinely drinking (not just pouring)
  from a glass, plain modern interior, no logos, well-lit. VO carries the
  "spicy" framing — footage just needs to show real drinking.

**2. Pexels 7117441 (backup)**
![thumb](https://images.pexels.com/videos/7117441/pictures/preview-8.jpg)
- Title: "A Woman Drinking a Glass of Water"
- Source: https://www.pexels.com/video/a-woman-drinking-a-glass-of-water-7117441/
- License: Pexels License
- By: KATRIN BOLOVTSOVA · 2160×4096 · 27s
- Notes: bedroom setting, adult woman, clean drinking motion, slightly
  more posed/lifestyle-shoot look than 6707262.

**3. Pexels 8093375 (backup — no person)**
- Title: "Pouring of Water to the Glass"
- Source: https://www.pexels.com/video/pouring-of-water-to-the-glass-8093375/
- License: Pexels License · By: Kindel Media · 1080×1920 · 29s
- Notes: pure product shot (pour into glass, black background), no
  person — only usable if you're fine with a no-person cutaway for this
  beat instead of "someone gulping."

---

## Slot C — MILK: glass of milk being poured or drunk

**★ Recommended — Pexels 8295300**
![thumb](https://images.pexels.com/videos/8295300/pictures/preview-8.jpg)
- Title: "Woman Pouring Milk on Her Glass"
- Source: https://www.pexels.com/video/woman-pouring-milk-on-her-glass-8295300/
- License: Pexels License
- By: Anna Pou · 2160×3840 · 13s
- Notes: adult woman, plain home kitchen table, pouring milk into a
  clear glass — no visible branding on the carton/container in frame.

**2. Pexels 8478030 (backup)**
![thumb](https://images.pexels.com/videos/8478030/pictures/preview-8.jpg)
- Title: "Person Pouring Milk in a Drinking Glass"
- Source: https://www.pexels.com/video/person-pouring-milk-in-a-drinking-glass-8478030/
- License: Pexels License
- By: Los Muertos Crew · 1080×1920 (native portrait) · 13s
- Notes: milk poured next to a plate of cookies, clean neutral shot, no
  visible branding, native portrait (no crop needed).

**3. Pexels 6804280 (backup — drinking, not pouring)**
- Title: "Person Drinking Glass of Almond Milk"
- Source: https://www.pexels.com/video/person-drinking-glass-of-almond-milk-6804280/
- License: Pexels License · By: cottonbro studio · 2160×4096 · 14s
- Notes: actual drinking motion (not just pouring) if that's preferred
  for "Milk works best" — check for a carton in frame before picking
  (some cottonbro milk clips include a labeled carton, which would need
  cropping to stay logo-free).

---

## Slot D — PAYOFF: adult relieved/laughing after spicy food

**★ Recommended — reuse Pexels 5741338 (same clip as Slot A)**
![thumb](https://images.pexels.com/videos/5741338/pictures/preview-14.jpg)
- Same clip as the hook — frame-scanning found a genuine, sustained open
  laugh at **t≈19.5s–21.0s** (the very end of the clip), after the
  spice reaction subsides.
- Proposed trim: **source t=19.3s–21.0s** (1.7s, the full remaining
  tail), looped/held to cover the beat if it plays out short.
- Upside: reusing one clip for both hook and payoff makes the Short a
  clean bookend (same person: bites something spicy → flinches → laughs
  it off) instead of introducing a fourth stranger, and it's the ONLY
  clip in the whole search that shows a real spicy-food reaction arc at
  all.
- If you'd rather have a different person for the payoff (matching the
  tickle Short's convention), see the backup below — but note it's a
  weaker match than reusing 5741338's own resolution.

**2. Pexels 8448098 (backup — different person, dimmer lighting)**
![thumb](https://images.pexels.com/videos/8448098/pictures/preview-8.jpg)
- Title: "A Woman Smiling While Putting Salsa on Her Tacos"
- Source: https://www.pexels.com/video/a-woman-smiling-while-putting-salsa-on-her-tacos-8448098/
- License: Pexels License
- By: Los Muertos Crew · 1080×1920 (native portrait) · 19s
- Notes: genuine smile, salsa/spicy-adjacent context, but shot at a dim
  street-food stall — noticeably lower light/legibility than 5741338.

**3. Pexels 37712997 (backup — steak, not spicy-specific)**
- Title: "Man Enjoying Grilled Steak at Restaurant Table"
- Source: https://www.pexels.com/video/man-enjoying-grilled-steak-at-restaurant-table-37712997/
- License: Pexels License · By: Roken Manases · 2160×3840 · 19s
- Notes: happy eating reaction but not spicy food, and the cowboy hat
  reads as a slightly odd/distracting detail for this beat — weakest of
  the three payoff options.

---

## What I need from you

1. **Slot A** pick (5741338 trimmed to ~11.4–14.2s, or the noodle backup).
2. **Slot B** pick (6707262 vs. 7117441 vs. the no-person pour).
3. **Slot C** pick (8295300 pour vs. 8478030 pour vs. 6804280 drink).
4. **Slot D** pick — reuse 5741338's own ending (my recommendation), or
   one of the two different-person backups?
