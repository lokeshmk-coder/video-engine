# THE WORLD IN FIVE 001: credits and licences

Status, 21 Nov 2026: **the episode uses no third-party visual assets.** There are no photographs, footage, maps, logos or agency material. Every visual is OFFPAGE's own paper-kit drawing (scene set `offpage/reel/src/now/n3.ts`): typeset figure cards, a count of 15 squares for the 9–6 vote, a drawn down-arrow (direction only, not data), and drawn rain and tent shapes (illustrative). Each story sheet carries an on-screen source line. Nothing needs licensing. The sections below still apply if photos or maps are added later.

## Reporting and research sources

The full list, with URLs and dates, is in `research.md`. The on-screen source line and the caption credit the following:

- **Ukraine:** Ukrainian Air Force (as reported by Kyiv Post and Ukrinform); Prime Minister Serhii Koretskyi; Kyiv Mayor Vitali Klitschko; Kyiv Independent; Interfax-Ukraine.
- **Markets:** Reuters (global market value since August's peak; Taiwan weekly move); Bloomberg, as cited by 24/7 Wall St.
- **Anthropic:** Anthropic's closing announcement (company source), with independent reporting from CNBC, Quartz and Al Jazeera.
- **Myanmar:** International Court of Justice, judgment and press release of 19 Nov 2026 (*The Gambia v. Myanmar*); Human Rights Watch; NPR / AP.
- **Gaza:** IOM and WFP joint statement, 17 Nov 2026; OCHA oPt situation report, 13 Nov 2026; UN News.

## Official documents and institutional sources

Anything shown on screen from these sources must be quoted verbatim from the primary document and checked against it before the render, as was done for NOW 002. If a document is drawn on screen as an illustration, it is labelled as an illustration and not presented as a facsimile.

| Document | Publisher | Date | Use |
|---|---|---|---|
| Judgment on the merits, *The Gambia v. Myanmar* (case 178), and press release | ICJ | 19 Nov 2026 | Ruling, 9–6 vote |
| IPO closing announcement | Anthropic | Nov 2026 | $93.5B IPO, $26.0B placement, $119.5B combined |
| Joint statement on winter in Gaza | IOM and WFP | 17 Nov 2026 | 1.7 million displaced; funding and access |
| Humanitarian Situation Report | OCHA oPt | 13 Nov 2026 | Rain damage since 6 Nov |
| Air Force attack summary | Ukrainian Air Force | 20 Nov 2026 | 404 drones; missile types |

## Image and footage requirements (for the visuals phase)

- **Brand default:** OFFPAGE paper-kit graphics (maps, charts, typeset cards, the traced wordmark), with no photographs. These are original works and need no third-party credit.
- **News photos and footage:** do not use agency material (AP, Reuters, AFP, Getty, Xinhua) or broadcaster footage. These are not licensed for OFFPAGE. Only public-domain or CC BY / CC BY-SA material may be used. For each item, record the file path, author, licence, source URL and SHA-256 in `offpage/assets/imagery/CREDITS.md`, as for NOW 002. It must be credited on screen and in the caption, marked "Modified" if cropped or toned, and used for editorial purposes only.
- **Maps:** base geography from public-domain or ODbL data (for example Natural Earth, public domain; OpenStreetMap, ODbL, credited "© OpenStreetMap contributors"), redrawn in house. Check the source of each map before use.
- **Company logos and marks (Anthropic, exchanges, the ICJ emblem, UN agency logos):** do not reproduce them as decoration. A typeset name is used instead. If a mark is ever shown, it is editorial use only and implies no endorsement.
- **People:** no identifiable victims or casualties. No images of the dead or injured. No images of Rohingya or Gaza civilians unless consent and licence status can be documented. Prefer maps, figures and typography.

## Archival and illustrative labels (on screen)

- **FILE PHOTO / FILE FOOTAGE**, with the year, on any real image not taken at the event described (for example "FILE PHOTO (2025) · NOT FROM THIS WEEK"), as in NOW 002.
- **ILLUSTRATION** on any drawn reconstruction (an attack map, a bridge graphic, a court diagram, a document illustration).
- **SOURCE:** line on every figure card (for example "SOURCE: IOM / WFP, 17 NOV 2026").
- Synthetic or AI-generated imagery must not be used to depict real events, people or places.

## Music and sound

Follow the existing OFFPAGE audio workflow, as used in DISCOVER 001 rev 2 and NOW 002:
- **No music under the narration.** Music only under the OFFPAGE outro, unless the editor decides otherwise.
- Music must be original, from the `musical` engine (sample-free, built-in synths), with the snapshot and palette recorded in the build record. For this episode: the Pulse palette was fitted with `fit-music.mjs --final --palettes pulse --build-at ukraine` (engine snapshot 02b5535), and only its outro segment is used, after the logo hit.
- Any SFX must be original or ElevenLabs-generated on the account's own plan, and logged. None are planned.

## Other

- **Narration:** ElevenLabs, voice Alistair (`l30f87tf05uxyknGdDw6`), model `eleven_multilingual_v2`, on the account's own plan. The caption says "Narration: synthetic voice (ElevenLabs)".
- **Fonts:** SIL Open Font License (`offpage/brand/fonts/*/OFL.txt`).
- **Wordmark and outro:** OFFPAGE brand assets, unchanged.
- **Rendering:** Remotion Free License.
