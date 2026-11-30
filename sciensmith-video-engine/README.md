# Sciensmith Video Engine

A programmatic video engine for [Sciensmith](https://sciensmith.example)'s
science explainer videos — built with React, [Remotion](https://remotion.dev),
and TypeScript.

## Core principle

**An LLM writes the narration script. ElevenLabs turns it into audio. Code
owns everything else** — every frame of animation, every color, every
timing decision, and the sync between what's on screen and what's being
said. Nothing about *when* something appears or *how long* a scene lasts is
hand-picked and hoped to match the voiceover: scene durations are measured
directly from the generated audio (see [ARCHITECTURE.md](./ARCHITECTURE.md)
for exactly how), so video length always matches narration length exactly,
automatically, even after the narration script changes and audio gets
regenerated.

The video-generation pipeline is: **write narration text → synthesize it
with ElevenLabs → measure the real audio duration → feed that duration into
a typed Timeline → animate scenes against that Timeline.** Nothing renders
until real audio durations exist for every scene.

## Videos in this repo

| Composition ID | Topic | Scenes | Length |
|---|---|---|---|
| `HowElectricityFlows` | How electric current works — batteries, wires, resistance, a circuit that breaks | intro, electronsStill, currentFlow, resistance, circuitLoop, outro | ~59.6s |
| `HowMagnetsWork` | How magnets work — domain alignment, field lines, poles, electromagnets | intro, domains, field, poles, realWorld, outro | ~73.8s |

Both are registered as Remotion `<Composition>`s in `src/Root.tsx`. Their
exact frame counts are derived from measured narration audio, not hardcoded
— see `Timeline.ts` in [ARCHITECTURE.md](./ARCHITECTURE.md).

## Quick start

```bash
npm install
```

Narration audio is already generated and checked into `public/audio/` for
both existing videos, so you can preview/render immediately without an
ElevenLabs key. You only need `ELEVENLABS_API_KEY` if you're regenerating
narration or adding a new video — see the narration pipeline section of
[ARCHITECTURE.md](./ARCHITECTURE.md).

```bash
npm start          # Remotion Studio — live preview, scrub any composition
npm run render      # renders HowElectricityFlows -> out/electricity-demo.mp4
npm run lint         # tsc -noEmit, type-check everything
```

To render the magnets video (there's no dedicated npm script for it yet):

```bash
npx remotion render HowMagnetsWork out/magnets-demo.mp4
```

To render a single still frame for a quick visual check:

```bash
npx remotion still HowElectricityFlows out/frame.png --frame=100
```

## Narration / TTS

```bash
npm run narrate                                    # (re)generate electricity's narration, all scenes
npm run narrate -- outro                            # regenerate just one scene
npm run narrate -- --video=magnets                   # a different video, all scenes
npm run narrate -- --video=magnets outro             # a different video, one scene
```

Requires `ELEVENLABS_API_KEY`, read from a git-ignored `.env` file (copy
`.env.example` to `.env` and fill in your key) or an environment variable.
Never hardcoded anywhere in this repo.

## Project layout

```
src/
  theme.ts              design system: colors, fonts, easing curves, video config
  loadFonts.ts           registers the 4 Google Fonts theme.ts references
  Timeline.ts             per-video, per-scene timing — see ARCHITECTURE.md
  Root.tsx                registers both <Composition>s
  HowElectricityFlows.tsx  video 1: scene layout + geometry
  HowMagnetsWork.tsx       video 2: scene layout + geometry
  components/              the reusable component library — see ARCHITECTURE.md
scripts/
  generate-narration.mjs   shared TTS generation script (all videos)
  narrationScript.mjs       electricity's narration text
  narration/magnets.mjs     magnets' narration text
public/audio/               generated .mp3s + narration-manifest.json per video
```

For how the pieces actually fit together — the component library in
detail, how `Timeline.ts` works and how to add a third video, the
narration pipeline's `--video=` namespacing, and gotchas worth knowing
before you touch this code — read **[ARCHITECTURE.md](./ARCHITECTURE.md)**.
For how much new component work each video actually required, and the
readiness checklist for going past the current 60-90s format, see
**[GROWTH.md](./GROWTH.md)**.
