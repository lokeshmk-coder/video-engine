# Asset credits — goosebumps-2d

## Footage — none used (full-vector fallback)

The brief called for a HYBRID format: a real macro/close-up clip of
goosebumps actually rising, for the hook and close only, with everything
between built in vector. That clip does not appear to exist on either
free library the brief allowed.

**Search performed:** Pexels Videos API and Pixabay Videos API, both
queried directly (not just the web search UI), across 20+ query
variations: "goosebumps", "goose bumps skin", "skin hair standing up",
"arm hair macro", "cold skin bumps macro", "piloerection", "frisson
skin", "hair standing on end", "chicken skin bumps", "gänsehaut" (German),
"goose flesh" (a literal tag match on Pixabay — turned out to mean an
actual goose, not skin), "ice bath/cold plunge skin", "shivering arm
cold", and more. No clip in either library shows visible dermal bumps
forming at hair bases or hair actively rising on camera — only generic
skin-texture or body-hair macro shots (closest: Pexels 7477915, "A
Close-up Video of a Person's Skin", Angela Roma — backlit shoulder with
fine resting vellus hair, confirmed via a full-clip frame sweep to be a
static 10s shot with no piloerection).

**Decision (user-approved):** fall back to full-vector for the whole
video, including the hook and close. No footage file, license, or credit
entry is needed as a result — the entire video is original SVG/CSS
illustration (see `js/world.js`, `js/scene.js`) built with the toolkit
copied from `../deep-blue-2d/js/effects.js`.

## Voice

- **ElevenLabs**, voice "**Tony**" (`voiceId: 1OaX9RPWpMIJElNXQlIp`),
  model `eleven_multilingual_v2`. Same voice as the chess Short
  (`the-day-a-computer-beat-the-world-chess-champion`) and
  `why-do-your-fingers-wrinkle-in-water-footage`.
- Script is the brief's frozen wording verbatim, chunked at existing
  sentence/comma boundaries for caption sync (see
  `config/your-goosebumps-are-ghost-fur.js` at the project root) — no
  word added, removed, or reordered. Inter-beat silence gaps were padded
  (not the wording) to bring the natural-pace take from 32.96s up to
  37.08s, inside the 36-40s target.

## Fonts (bundled locally, OFL)

- **Anton** by Vernon Adams — SIL Open Font License 1.1.
- **JetBrains Mono** by JetBrains — SIL Open Font License 1.1.
- (Both copied unchanged from `../deep-blue-2d/assets/fonts/`.)

## Sources cited on screen

- **DATA beat** — "Kamberov et al., J. Hum. Evol. 2018":
  Kamberov YG, et al. "Comparative evidence for the independent
  evolution of hair and sweat gland traits in primates." *Journal of
  Human Evolution*, 2018.
  https://pubmed.ncbi.nlm.nih.gov/30502901/
  https://www.sciencedirect.com/science/article/abs/pii/S0047248418301519
  — human hair-follicle density is chimp-like; humans mostly grow fine
  vellus hair rather than terminal hair at those follicles (the on-screen
  bars are relative/"≈ SAME", no invented numbers).

- **TWIST beat** — "Shwartz et al., Cell 2020":
  Shwartz Y, Gonzalez-Celeiro M, Chen CL, et al. (Hsu Lab, Harvard).
  "Cell Types Promoting Goosebumps Form a Niche to Regulate Hair
  Follicle Stem Cells." *Cell*, 182(3):578-593.e19, 2020.
  https://www.cell.com/cell/fulltext/S0092-8674(20)30808-4
  https://news.harvard.edu/gazette/story/2020/07/the-hair-raising-reason-for-goosebumps-is-revealed/
  — finding is in MICE; the "IN MICE" tag is pinned on screen for the
  entire beat per the brief's accuracy rule.
