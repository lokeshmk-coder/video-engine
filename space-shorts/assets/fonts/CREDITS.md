# Font credits

## DejaVuSans-Bold.ttf

**DejaVu Sans, Bold** — used by `scripts/thumbnail.mjs` for the headline
typography (house style: bold 2-line headline + orange/cyan accent
underline).

- Upstream: <https://dejavu-fonts.github.io/>
- Vendored copy fetched from
  `https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf`
- License: **DejaVu Fonts License** (a permissive Bitstream Vera / Arev
  derivative — free to use, embed, modify and redistribute, including in
  rendered images). Full text: <https://dejavu-fonts.github.io/License.html>

Embedded as a base64 `@font-face` in the thumbnail page so the composite
is byte-reproducible regardless of the host's installed fonts.

## JetBrainsMono-Bold.woff2

**JetBrains Mono, Bold (700), latin subset** — the monospace face for the
"Inside Your Phone" series' live number readouts (`rig/number-readout.js`)
and the hero-scene message tag (`rig/orbit-shell.js`). Loaded via
`@font-face` (family `"JetBrains Mono"`) in `index.html`; components wait for
it to load before the first frame is drawn.

- Upstream: <https://github.com/JetBrains/JetBrainsMono> (Copyright 2020 The
  JetBrains Mono Project Authors)
- Vendored copy fetched 2026-10-22 from
  `https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@5.0.20/files/jetbrains-mono-latin-700-normal.woff2`
  (the Fontsource repackaging of the upstream release; latin subset covers
  µ × − · used on screen)
- License: **SIL Open Font License 1.1** — free to use, embed and
  redistribute, including in rendered video. Full text vendored next to it:
  `JetBrainsMono-OFL.txt` (fetched from the upstream repo's `OFL.txt`).
