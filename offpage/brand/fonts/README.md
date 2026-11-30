# OFFPAGE brand fonts

Downloaded 2026-11-15 from the official Google Fonts repository, `github.com/google/fonts`, at commit `cc39c4c2c304bc368c9b7c311ea2bcc6013299fe` (`ofl/<family>/`). All five families are under the SIL Open Font License 1.1; each folder keeps its `OFL.txt`.

Files are stored under their upstream names, unmodified. Fonts are loaded from disk by the render page (`paper/styleframes/index.html`). No CDN.

| File | Family | Version | Bytes | SHA-256 |
|---|---|---|---|---|
| `SpaceGrotesk/SpaceGrotesk[wght].ttf` | Space Grotesk (variable, weight 300–700) | 2.000 | 136,676 | `acad6de1fc93436f5c0f1f4137751ef04f1aea3063e7036535970ffcfbd79f72` |
| `PlayfairDisplay/PlayfairDisplay[wght].ttf` | Playfair Display (variable, weight 400–900) | 1.203 | 300,724 | `c40f2293766a503bc70cce9e512ef844a4ccb7cbcde792fe2ea31d191917d8d6` |
| `PlayfairDisplay/PlayfairDisplay-Italic[wght].ttf` | Playfair Display Italic (variable, weight 400–900) | 1.203 | 278,688 | `a5e26dc5e2e77fb2803a0bf02fd4f81ee136ec8dea863ccdb0c59a263b21378b` |
| `Inter/Inter[opsz,wght].ttf` | Inter (variable, weight 100–900, optical size) | 4.001 | 876,576 | `29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031` |
| `IBMPlexMono/IBMPlexMono-Regular.ttf` | IBM Plex Mono Regular 400 | 2.3 | 135,580 | `6a3412f058c7d8dfd9170c41e85ade48e5156ecb89356110ca57a0a27734af46` |
| `IBMPlexMono/IBMPlexMono-Medium.ttf` | IBM Plex Mono Medium 500 | 2.3 | 136,704 | `a9b4c49bb299e05b5f6c481e7fb5e78943d2793249a0c8874ab574a2d1ea6755` |
| `BarlowCondensed/BarlowCondensed-ExtraBold.ttf` | Barlow Condensed ExtraBold 800 | 1.408 | 110,296 | `724c9c25952d5f4a2d87185d9767aa006144c5f0d944dc05bf7d5d603551c260` |
| `IBMPlexMono/IBMPlexMono-SemiBold.ttf` | IBM Plex Mono SemiBold 600 | 2.3 | 140,216 | `d3c38e55c78f5b0f28009fddba4834ec503278936a5986032424c9bd2d23aa46` |

Licence files: `BarlowCondensed/OFL.txt`, `SpaceGrotesk/OFL.txt`, `PlayfairDisplay/OFL.txt`, `Inter/OFL.txt`, `IBMPlexMono/OFL.txt`.

Not downloaded, because no role uses them: Inter Italic, and the other eleven IBM Plex Mono styles. No font file is duplicated; the unrelated `Inter-Var.ttf` under `music-videos/` belongs to that project and is not used here.

Roles: Space Grotesk is the primary brand typeface; Barlow Condensed ExtraBold is for major OFFPAGE NOW headlines only (approved 2026-11-15); Playfair Display is for DISCOVER and FILES headlines; Inter is for supporting text; IBM Plex Mono is for metadata. The `OFFPAGE.` wordmark is traced artwork in `../logo/` and is not set in any font.

Type roles are defined in `../brand.mjs` (`TYPE`).
