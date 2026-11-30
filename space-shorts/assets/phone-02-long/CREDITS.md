# How UPI Works (phone-02-long, 16:9) — asset credits & licences

Every third-party asset used by `config/phone-02-long.js` (and the thumbnail scenes in
`config/phone-02-long-thumbs.js`) on `rig-v2/`. The long-form reuses the phone-02 world, so
the engine, fonts, textures and models are the same files as `assets/phone-02/CREDITS.md`
(repeated here so this file stands alone). Anything not listed is built from primitives in code
(`rig-v2/world/*.js`) or drawn procedurally (canvas / DOM) at render time — including the
long-form additions: chapter cards, callouts, the address card, debit→credit diagram, calendar
flip, request card + stamp, journey strip, the pending / scam phone screens and the red flicker.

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

- No payment-app, bank, UPI or NPCI logos; "UPI", "NPCI" and "RBI" appear only as plain text.
- Fictional payee **murugan.tea@bank** / "Murugan Tea Stall"; every other UPI ID is a generated
  fictional `<name>@bank`; banks are generic ("YOUR BANK", "SHOP'S BANK", "BANK 24").
- Fictional figures: balances ₹1,240 → ₹1,220 (→ ₹1,240 reversed), ₹3,560 → ₹3,580; the
  blurred account "●●●● ●●●● 4821"; the scam prompt "Enter UPI PIN to RECEIVE ₹5,000" and the
  '"Cashback desk" requests ₹5,000' card are generic illustrations, not any real app's UI.
- The QR standee pattern is decorative and does not decode. Phone UI is generic.
- No map outlines (the scale shot is sparks on a borderless dark ground).
- On-screen sources: "Source: NPCI, Sept 2026 avg · 80.2 crore payments / day"; "Source: NPCI data"
  (2016–17: 1.78 crore payments); "Source: RBI TAT framework" (failed UPI payments: auto-reversal
  by T+1, ₹100/day compensation after that); "Timings illustrative"; "Balances illustrative".

## Voices (ElevenLabs, generated for this project)

Model `eleven_multilingual_v2`. Pronunciation respellings only ("N P C I", "U P I"); wording
is the brief's. Freeze: `rig-v2/scripts/freeze-vo.mjs` (per-paragraph TTS with character
timestamps, STT word-for-word check with re-takes, sha256 guard).

| Role | Voice | voiceId | Settings | Library link |
|---|---|---|---|---|
| Narrator (p1–p31) | Varsha – Warm and Clear | `kL06KYMvPY56NluIQ72m` | stability 0.45, similarity 0.8, style 0.25, speaker boost on, speed 1.0 | https://elevenlabs.io/app/voice-library?voiceId=kL06KYMvPY56NluIQ72m |
| Soundbox (p18b "Twenty rupees received.") | Tripti – Calm and Experienced | `MwUMLXurEzSN7bIfIdXF` | stability 0.9, similarity 0.6, style 0, speaker boost off; the existing phone-02 take, small-speaker processed | https://elevenlabs.io/app/voice-library?voiceId=MwUMLXurEzSN7bIfIdXF |

Soundbox treatment (ffmpeg): highpass 300 Hz ×2, lowpass 4 kHz ×2, +4 dB @ 1.2 kHz, +6 dB drive → asoftclip tanh → −5 dB.

FROZEN 2026-11-02, re-frozen 2026-11-03 with the reworded p1 only: **381.98 s**,
sha256 `39632d11209cecdba8c72a7584ca35856b781fafd7e741fccd483819bd22380b` (`audio/phone-02-long/vo.wav`, never modified by the mix). STT 32/32 word for word.

## Sound effects (ElevenLabs sound-effects API)

No third-party libraries, no stock audio. prompt_influence 0.5. Cue times are word-anchored in
`config/phone-02-long.js` (`sfx`): 44 cues in the mix.

| Cue | Prompt | Length | Origin |
|---|---|---|---|
| qr-beep | "short clean digital scanner beep, single soft high tone, modern phone UI" | 0.6 s | phone-02 (reused file) |
| pin-tap | "single soft glassy touchscreen tap, close, dry, very short" | 0.5 s | phone-02 (reused file) |
| lock-click | "small precise metal lock clicking shut, satisfying, close-up" | 0.8 s | phone-02 (reused file) |
| radio-whoosh | "fast airy whoosh rising into a faint radio crackle" | 2 s | phone-02 (reused file) |
| fibre-zip | "bright light-speed zip, thin laser sweep travelling away, very short" | 1.2 s | phone-02 (reused file) |
| hub-hum | "deep warm electronic hum of a huge data hub, slow pulsing, low end, seamless" | 8 s | phone-02 (reused file) |
| directory-ticks | "rapid soft digital ticking that slows down and stops with a confirm blip" | 3 s | phone-02 (reused file) |
| vault-clunk | "heavy vault bolt release clunk with short reverb" | 1.5 s | phone-02 (reused file) |
| debit-tone | "short low descending two-note alert, soft, not harsh" | 0.8 s | phone-02 (reused file) |
| credit-tone | "short bright ascending two-note chime, positive" | 0.8 s | phone-02 (reused file) |
| return-whoosh | "two quick overlapping whooshes travelling away" | 2 s | phone-02 (reused file) |
| soundbox-chime | "small plastic speaker notification chime, two notes, slightly lo-fi" | 1 s | phone-02 (reused file) |
| scale-shimmer | "wide sparkling shimmer of thousands of tiny lights, airy, continuous" | 8 s | phone-02 (reused file) |
| gate-scan | "short electronic scanner sweep with a soft confirm tone" | 1.2 s | phone-02 (reused file) |
| freeze-hit | "cinematic time-freeze hit, soft impact with a quick reversed swell, airy" | 1.5 s | phone-02 (reused file) |
| timeout-glitch | "short digital glitch stutter, signal dropping out, crackle then silence, subtle" | 1 s | generated 2026-11-03 for this episode |
| calendar-flip | "single paper calendar page flipping over, crisp, close" | 0.8 s | generated 2026-11-03 for this episode |
| reversal-whoosh | "smooth reverse whoosh swooping back home, soft and reassuring, ends with a gentle settle" | 1.6 s | generated 2026-11-03 for this episode |
| warning-buzz | "short low electronic warning buzz, two pulses, not harsh" | 0.9 s | generated 2026-11-03 for this episode |
| stamp | "heavy rubber stamp slammed onto paper on a desk, single thud" | 0.7 s | generated 2026-11-03 for this episode |

## Music (ElevenLabs Music, generated 2026-11-03)

One composition (`audio/phone-02-long/music_bed.mp3`, 382.0 s), `composition_plan`:
- global styles: "ambient electronic underscore", "background music for narration", "instrumental"; avoided: "vocals", "drums", "melody lead", "loud", "sudden changes"

| Section | Length | Styles |
|---|---|---|
| cold open | 30.9 s | soft night ambience, warm low synth pad, gentle anticipation, very sparse |
| qr pin trip | 99.6 s | steady soft pulse 90 bpm, warm pad, light curious arpeggio far in the background, calm |
| switch debit credit good news | 104.3 s | steady pulse 90 bpm, slightly fuller pad, subtle digital shimmer, confident, flowing |
| fails one rule | 90.5 s | minor-key pad, slow tense low pulse, slight unease, restrained, quiet |
| scale | 28.2 s | broad swelling pad, wider stereo, uplifting sense of scale, still unobtrusive |
| outro | 28.4 s | warm resolving pad, pulse fades away, gentle, settled ending |

Mix (`rig-v2/scripts/mix.mjs`): bed static −15 dB re the VO + sidechain duck keyed by the VO →
measured ~20 dB under the VO (integrated); SFX + VO + bed, two-pass loudnorm to −14 LUFS
integrated, true peak ≤ −1 dBFS. The VO stem is checked against its sha256 before every mix.
