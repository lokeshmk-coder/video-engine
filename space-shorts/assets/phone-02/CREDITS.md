# Inside Your Phone #2 (UPI) — asset credits & licences

Every third-party asset used by `config/phone-02-upi.js` / `rig-v2/` is listed here with
its source and licence. Anything not listed is built from primitives in code
(`rig-v2/world/*.js`) or drawn procedurally on a canvas at render time.

## Engine (vendored, loaded locally — no CDN at render time)

| Asset | Version | Source | Licence | Local path |
|---|---|---|---|---|
| three.js core + examples/jsm (GLTFLoader, RGBELoader, EffectComposer, RenderPass, ShaderPass, MaskPass, Pass, UnrealBloomPass, BokehPass, OutputPass, CopyShader, LuminosityHighPassShader, BokehShader, OutputShader, BufferGeometryUtils) | 0.160.0 (npm tarball) | https://www.npmjs.com/package/three/v/0.160.0 | MIT (`rig-v2/vendor/three/LICENSE`) | `rig-v2/vendor/three/` |

## Fonts (bundled)

| Font | Use | Source | Licence | Local path |
|---|---|---|---|---|
| Barlow Condensed Bold / SemiBold | captions, labels, readouts | https://github.com/google/fonts/tree/main/ofl/barlowcondensed | SIL OFL 1.1 | `rig-v2/fonts/BarlowCondensed-*.ttf` (+ `BarlowCondensed-OFL.txt`) |
| Bebas Neue Regular | hook title, signature card, coin face | https://github.com/google/fonts/tree/main/ofl/bebasneue | SIL OFL 1.1 | `rig-v2/fonts/BebasNeue-Regular.ttf` (+ `BebasNeue-OFL.txt`) |
| Fira Sans Condensed Bold | fallback for ₹ (U+20B9) and arrows only — Barlow Condensed has no ₹ glyph | https://github.com/google/fonts/tree/main/ofl/firasanscondensed | SIL OFL 1.1 | `rig-v2/fonts/FiraSansCondensed-Bold.ttf` (+ `FiraSansCondensed-OFL.txt`) |
| JetBrains Mono Bold | UPI IDs | already vendored for ep 1 (`assets/fonts/CREDITS.md`) | SIL OFL 1.1 | `assets/fonts/JetBrainsMono-Bold.woff2` |

## Textures / HDRIs (CC0)

| Asset | Use | Source | Author | Licence | Local path |
|---|---|---|---|---|---|
| Hansaplatz HDRI, 1k `.hdr` | environment reflections only (never shown as backdrop) | https://polyhaven.com/a/hansaplatz — file https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/hansaplatz_1k.hdr | Greg Zaal (Poly Haven) | CC0 | `assets/phone-02/hdri/hansaplatz_1k.hdr` |
| Asphalt 01, 1k (diffuse, roughness, normal-GL `.jpg`) | wet street under the chai stall | https://polyhaven.com/a/asphalt_01 — files https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_01/ | Charlotte Baglioni (photo), Dario Barresi (processing), Poly Haven | CC0 | `assets/phone-02/tex/asphalt_01_{diff,rough,nor_gl}_1k.jpg` |

## 3D models (CC0 only)

Downloaded from Poly Pizza (mirrors of Kenney / Quaternius / community uploads) by
`rig-v2/scripts/fetch-models.mjs`, which re-reads each model's licence from its own page
and refuses anything that is not CC0 (`assets/phone-02/models/manifest.json`). Kenney.nl
itself blocks scripted downloads, so the Kenney kits were taken from these CC0 mirrors.
Every model is restyled at load time (`rig-v2/world/models.js`): all original materials
are replaced by navy / gold series materials by material name (palms keep their texture,
tinted navy).

| Model | Creator | Used for | Source | Licence | File |
|---|---|---|---|---|---|
| Transmission Tower | iPoly3D | S4 cell tower | https://poly.pizza/m/U2UQoR0jlR | CC0 1.0 | `assets/phone-02/models/U2UQoR0jlR.glb` |
| Roof Antenna | Quaternius | S9 the soundbox's small tower (short mast beside the speaker) | https://poly.pizza/m/Fbdg52kqJ6 | CC0 1.0 | `assets/phone-02/models/Fbdg52kqJ6.glb` |
| Skyscraper | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/XST1j6kYsL | CC0 1.0 | `assets/phone-02/models/XST1j6kYsL.glb` |
| Skyscraper | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/obYD8hWLTZ | CC0 1.0 | `assets/phone-02/models/obYD8hWLTZ.glb` |
| Skyscraper | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/PsPe0MzK0E | CC0 1.0 | `assets/phone-02/models/PsPe0MzK0E.glb` |
| Skyscraper | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/JTsKOSB23Y | CC0 1.0 | `assets/phone-02/models/JTsKOSB23Y.glb` |
| Skyscraper | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/BwEXdOoUSO | CC0 1.0 | `assets/phone-02/models/BwEXdOoUSO.glb` |
| Skyscraper | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/jIRx0AhYOR | CC0 1.0 | `assets/phone-02/models/jIRx0AhYOR.glb` |
| Large Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/ppwtREejXg | CC0 1.0 | `assets/phone-02/models/ppwtREejXg.glb` |
| Large Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/sxXonOmtct | CC0 1.0 | `assets/phone-02/models/sxXonOmtct.glb` |
| Large Building | Kenney | S5 app-bank facade + city | https://poly.pizza/m/h7Jaq7bqMq | CC0 1.0 | `assets/phone-02/models/h7Jaq7bqMq.glb` |
| Large Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/3IhrYZp6tP | CC0 1.0 | `assets/phone-02/models/3IhrYZp6tP.glb` |
| Large Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/1bt4yYKmuK | CC0 1.0 | `assets/phone-02/models/1bt4yYKmuK.glb` |
| Low Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/tuieC1Pj0a | CC0 1.0 | `assets/phone-02/models/tuieC1Pj0a.glb` |
| Low Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/BscTSjaMQ0 | CC0 1.0 | `assets/phone-02/models/BscTSjaMQ0.glb` |
| Low Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/XsFOzw8E5N | CC0 1.0 | `assets/phone-02/models/XsFOzw8E5N.glb` |
| Low Building | Kenney | city blocks (S1/S4/S9/S11) | https://poly.pizza/m/4RoPd9BkSx | CC0 1.0 | `assets/phone-02/models/4RoPd9BkSx.glb` |
| Scifi Computer | Quaternius | S5 server racks | https://poly.pizza/m/U0xmt6tUlL | CC0 1.0 | `assets/phone-02/models/U0xmt6tUlL.glb` |
| Computer Large | Quaternius | S5 server racks | https://poly.pizza/m/or4LLmesjq | CC0 1.0 | `assets/phone-02/models/or4LLmesjq.glb` |
| Scifi Container | Quaternius | S6 hub machine blocks | https://poly.pizza/m/22FBVK7m9c | CC0 1.0 | `assets/phone-02/models/22FBVK7m9c.glb` |
| Scifi Pod | Quaternius | S6 hub pillars | https://poly.pizza/m/hedSWVZx9E | CC0 1.0 | `assets/phone-02/models/hedSWVZx9E.glb` |
| Radio | Kenney | S1/S10 soundbox body | https://poly.pizza/m/ShNRjTDU3i | CC0 1.0 | `assets/phone-02/models/ShNRjTDU3i.glb` |
| Phone | Quaternius | customer phone body (S2/S3/S9) | https://poly.pizza/m/k2kgBepoMU | CC0 1.0 | `assets/phone-02/models/k2kgBepoMU.glb` |
| Street Light | Quaternius | street lights | https://poly.pizza/m/nFwrlcLvM5 | CC0 1.0 | `assets/phone-02/models/nFwrlcLvM5.glb` |
| Palm Tree | Quaternius | palms | https://poly.pizza/m/A6cKJYFsIb | CC0 1.0 | `assets/phone-02/models/A6cKJYFsIb.glb` |
| Car | Quaternius | parked cars | https://poly.pizza/m/Cz6yDaUcM9 | CC0 1.0 | `assets/phone-02/models/Cz6yDaUcM9.glb` |
| Satellite Dish | Kenney | S4 tower dish | https://poly.pizza/m/IDRrztoAMB | CC0 1.0 | `assets/phone-02/models/IDRrztoAMB.glb` |

Still built from primitives (by design): the chai-stall set dressing, the gold ₹20 token,
the QR standee, the vault door / deposit boxes, the PIN lock module, the hub core / rings /
streams / directory, the cut-away fibre-optic cable (jacket, armour, glass strands, pulse),
the radio rings, the return streams, the sound rings, the gate arch, the scale-shot land,
sparks and streaks, and the silhouette hands.

## Content rules followed (no brands, no maps)

- No payment-app, bank, UPI or NPCI logos; "UPI" and "NPCI" appear only as plain text.
- Fictional payee: **murugan.tea@bank** / "Murugan Tea Stall". Every other UPI ID in the
  directory is a generated fictional `<name>@bank`; bank labels are generic ("BANK 24",
  "SHOP'S BANK", "YOUR BANK"). Balances (₹1,240 → ₹1,220, ₹3,560 → ₹3,580) are fictional.
- The QR standee pattern is decorative (seeded random modules + finder squares) and does
  not decode.
- Phone UI is generic (no iOS / Android-identifiable elements).
- No map outlines of India or any country (scale shot = sparks on a borderless dark ground).

## Voice (ElevenLabs, generated for this project)

Auditions (Checkpoint A, NOT frozen) — `out/phone-02/audition/audition.json` holds the
exact TTS text and settings. Model `eleven_multilingual_v2`, stability 0.45, similarity
0.8, style 0.25, speaker boost on, speed 1.0. Shared Voice Library voices:

| Voice | voiceId | Library link |
|---|---|---|
| Viraj – Energetic and Confident (male) | `bajNon13EdhNMndG3z05` | https://elevenlabs.io/app/voice-library?voiceId=bajNon13EdhNMndG3z05 |
| Ranbir – Warm and Friendly (male) | `9PvnT6XRzlljoaDG6Knu` | https://elevenlabs.io/app/voice-library?voiceId=9PvnT6XRzlljoaDG6Knu |
| Vanishree – Energetic Indian English (female) | `TmPeb2hSxdVrThJLywkg` | https://elevenlabs.io/app/voice-library?voiceId=TmPeb2hSxdVrThJLywkg |
| Varsha – Warm and Clear (female) | `kL06KYMvPY56NluIQ72m` | https://elevenlabs.io/app/voice-library?voiceId=kL06KYMvPY56NluIQ72m |
| Soundbox (L11): Tripti – Calm and Experienced | `MwUMLXurEzSN7bIfIdXF` | https://elevenlabs.io/app/voice-library?voiceId=MwUMLXurEzSN7bIfIdXF |

**Voices in the final:** Varsha (L1–L10, L12–L15) and Tripti (L11, the soundbox).

**Narrator picked at Checkpoint A (2026-10-28): Varsha – Warm and Clear** (`kL06KYMvPY56NluIQ72m`),
same settings. L11 uses the Tripti take above. Freeze: `rig-v2/scripts/freeze-vo.mjs` (per-line
TTS with character timestamps + STT check, sha256 guard). FROZEN 2026-10-28: 108.67 s,
sha256 b1125a7a3654642d9208b740994c0ad264a1432a85158d7370eeee3ddaa36eb1 (`audio/phone-02-upi/vo.wav`).

Soundbox treatment (ffmpeg): `highpass 300 Hz ×2, lowpass 4 kHz ×2, +4 dB @ 1.2 kHz,
+6 dB drive -> asoftclip tanh -> -5 dB` (stability 0.9 / style 0 for a flat, slightly
synthetic read).

## Sound effects (ElevenLabs sound-effects API)

No third-party libraries, no Pixabay / stock music. Prompts are kept in
`rig-v2/scripts/sfx-gen.mjs` (single source) and listed here verbatim; generation also
writes `audio/phone-02-upi/sfx/prompts.json` (prompt, duration, prompt_influence 0.5).
Cue times are word-anchored in `config/phone-02-upi.js` (`sfx`).

**Generated 2026-10-28** (after the account was reactivated): 15 effects in
`audio/phone-02-upi/sfx/`, 18 cues in the mix.

| Cue | Prompt | Length |
|---|---|---|
| qr-beep | "short clean digital scanner beep, single soft high tone, modern phone UI" | 0.6 s |
| pin-tap | "single soft glassy touchscreen tap, close, dry, very short" | 0.5 s |
| lock-click | "small precise metal lock clicking shut, satisfying, close-up" | 0.8 s |
| radio-whoosh | "fast airy whoosh rising into a faint radio crackle" | 2.0 s |
| fibre-zip | "bright light-speed zip, thin laser sweep travelling away, very short" | 1.2 s |
| hub-hum | "deep warm electronic hum of a huge data hub, slow pulsing, low end, seamless" | 8.0 s |
| directory-ticks | "rapid soft digital ticking that slows down and stops with a confirm blip" | 3.0 s |
| vault-clunk | "heavy vault bolt release clunk with short reverb" | 1.5 s |
| debit-tone | "short low descending two-note alert, soft, not harsh" | 0.8 s |
| credit-tone | "short bright ascending two-note chime, positive" | 0.8 s |
| return-whoosh | "two quick overlapping whooshes travelling away" | 2.0 s |
| soundbox-chime | "small plastic speaker notification chime, two notes, slightly lo-fi" | 1.0 s |
| scale-shimmer | "wide sparkling shimmer of thousands of tiny lights, airy, continuous" | 8.0 s |
| gate-scan | "short electronic scanner sweep with a soft confirm tone" | 1.2 s |
| freeze-hit | "cinematic time-freeze hit, soft impact with a quick reversed swell, airy" | 1.5 s |

Music bed — ElevenLabs Music IS available on this account (Starter): generated
2026-10-28, 150 s, `audio/phone-02-upi/music_bed.mp3`, prompt: "subtle ambient electronic pulse bed, warm low synth pad, slow steady heartbeat-like pulse at 90 bpm, no melody, no drums, no vocals, unobtrusive under narration". Ducked >= 12 dB under the VO (static -15 dB + sidechain).
Final mix target: -14 LUFS integrated, true peak <= -1 dBFS (`rig-v2/scripts/mix.mjs`); the VO stem
`audio/phone-02-upi/vo.wav` is never modified.
