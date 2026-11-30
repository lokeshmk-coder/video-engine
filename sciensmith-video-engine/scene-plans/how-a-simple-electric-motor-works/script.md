# Scene Plan Draft: How a Simple Electric Motor Works

- **Topic prompt:** How a Simple Electric Motor Works
- **Suggested composition id:** `HowASimpleElectricMotorWorks`
- **Generated:** 2026-08-25T16:36:31.524Z
- **Source:** loaded from `scene-plans/how-a-simple-electric-motor-works/scene-plan.json` (--from-json, no API call made)

> **This is a draft for human review.** No composition (.tsx) code was generated, Timeline.ts and
> Root.tsx were not touched, and no ElevenLabs narration audio was synthesized. See the review
> checklist at the bottom before this plan is turned into anything real.

## Summary

This plan leans almost entirely on the existing electricity and magnets vocabulary: Magnet + FieldLines establish the fixed field (reused from How Magnets Work's "field" scene), Battery + Wire + Electron establish current in a coil (reused from How Electricity Flows), and the coiledWireD pattern gives the coil its wound shape. The one genuinely new idea is the motor effect itself — a current-carrying wire in a field feeling a force — which is approximated with two plain Arrows rather than ForceArrow, because ForceArrow's repel/attract framing is specifically about two magnet poles pushing/pulling each other, not about a force on a wire; stretching it here would misrepresent the physics. The commutator (the part that keeps the coil spinning continuously instead of just twitching once) has no real equivalent in the current library and is flagged below rather than faked.

## New components needed

- **Commutator** — A simple motor keeps spinning because a rotating split-ring contact reverses which way current flows through the coil every half-turn, which keeps the force pushing the same rotational direction instead of the coil just oscillating back and forth once. Nothing in the current library represents a rotating electrical contact or a current direction that flips on a repeating cycle — Wire's breakAt only opens a static gap once, and Electron has no notion of reversing its own direction mid-flow. This needs a dedicated small component (or a variant of Wire/Electron) before a motor video can show continuous rotation accurately instead of just implying it in narration.

## Scenes

### 1. intro _(intro)_

*Full-screen title card opening the topic.*

**Narration:**

> You flip a switch, and a motor spins up instantly. But what's actually pushing that shaft around?

_(97 characters)_

**Components used:**

| kind | name | purpose | timing | props |
|---|---|---|---|---|
| component | TitleCard | Opening hook question, full-screen title naming the topic. | immediate | `{"title":"How a Simple Electric Motor Works"}` |

### 2. magneticField _(content)_

*Two magnets facing each other across a gap, with field lines arcing between them, same layout technique as How Magnets Work's "field" scene but with two magnets instead of one.*

**Narration:**

> Every simple motor starts with a fixed magnetic field: a pair of magnets, north facing south, with their field looping through the gap between them. On its own, that field doesn't do anything. It's waiting for current.

_(218 characters)_

**Components used:**

| kind | name | purpose | timing | props |
|---|---|---|---|---|
| component | Magnet | Left magnet, its N pole facing right into the gap where the coil will sit. | immediate | `{"x":620,"y":540,"rotation":180}` |
| component | Magnet | Right magnet, its S pole facing left into the same gap. | immediate | `{"x":1300,"y":540,"rotation":180}` |
| component | FieldLines | Arcs looping from the left magnet's N pole across the gap to the right magnet's S pole, establishing the field the coil will later sit inside. | early | — |
| component | Label | Names the field once the arcs have drawn in. | late | `{"text":"Magnetic Field","variant":"teal"}` |

### 3. currentInCoil _(content)_

*A battery drives current through a wound coil of wire sitting in the gap between the two magnets; glowing dots flow around the coil's loops.*

**Narration:**

> Inside that gap sits a coil of wire, connected to a battery. The moment the circuit closes, current flows through every loop of the coil — the same current flow you've seen in a straight wire, just wound into a loop instead.

_(224 characters)_

**Components used:**

| kind | name | purpose | timing | props |
|---|---|---|---|---|
| component | Battery | Power source driving current into the coil. | immediate | `{"x":300,"y":540}` |
| component | Wire | Draws the coil's wound path sitting between the two magnets. | immediate | `{"note":"d string generated via the coiledWireD pattern below, not a straight path"}` |
| pattern | coiledWireD | Generates the coil's spring-like SVG path d string for Wire to draw — same technique as How Magnets Work's realWorld electromagnet coil, just shaped to sit in the gap between the two field magnets instead of running along a straight top wire. | immediate | — |
| component | Electron | Shows current actually flowing around the coil's wound path once the circuit closes. | mid | `{"mode":"flow"}` |
| component | Label | Names the coil. | late | `{"text":"Coil","variant":"orange"}` |

### 4. forceOnWire _(content)_

*Two arrows appear on opposite sides of the coil, one pointing up and one pointing down, showing the force the field exerts on the current.*

**Narration:**

> Here's the part that's new: a current-carrying wire sitting inside a magnetic field feels a physical push — a real force, not just from the battery, but from the field itself. On one side of the coil, that push is upward. On the opposite side, wound the other way, it's downward.

_(279 characters)_

**Components used:**

| kind | name | purpose | timing | props |
|---|---|---|---|---|
| component | Arrow | Force on the near side of the coil, pointing up — deliberately a plain Arrow rather than ForceArrow, since this is a force on a current-carrying wire from a field, not two magnet poles pushing on each other, which is specifically what ForceArrow depicts. | early | `{"color":"orange"}` |
| component | Arrow | Force on the far side of the coil, pointing down — same reasoning as the arrow above. | early | `{"color":"orange"}` |
| component | Label | Names the effect. | late | `{"text":"Force From the Field","variant":"orange"}` |

### 5. keepsSpinning _(content)_

*Same magnet-and-coil setup, now with a rotation cue on the coil; narration flags the current-reversing mechanism this draft can't fully depict yet.*

**Narration:**

> Push one side up and the other down, and the coil doesn't just twitch — it turns. To keep turning instead of settling at the halfway point, something has to flip which side gets which push every half-turn. That's what lets one push become continuous rotation.

_(259 characters)_

**Components used:**

| kind | name | purpose | timing | props |
|---|---|---|---|---|
| component | Magnet | Left field magnet, reused unchanged from the magneticField scene. | immediate | `{"x":620,"y":540,"rotation":180}` |
| component | Magnet | Right field magnet, reused unchanged from the magneticField scene. | immediate | `{"x":1300,"y":540,"rotation":180}` |
| pattern | coiledWireD | Same coil shape as currentInCoil, kept on screen as the thing that's turning. | immediate | — |
| component | Wire | Draws the coil, reused from currentInCoil. | immediate | — |
| new | Commutator | Would show the rotating contact flipping current direction every half-turn, which is the actual mechanism that turns one push into continuous spin. This draft approximates the idea with narration + a label only, and flags it as a real gap rather than faking a visual for it — see newComponentsNeeded. | mid | — |
| component | Label | Names the (unshown) mechanism in words, since the visual for it doesn't exist yet. | late | `{"text":"Keeps Spinning","variant":"green"}` |

### 6. outro _(outro)_

*Sciensmith wordmark on teal background, closing the video.*

**Narration:**

> Same current, same field, same force — just arranged in a loop. Now go build one.

_(81 characters)_

**Components used:**

| kind | name | purpose | timing | props |
|---|---|---|---|---|
| component | TitleCard | Closing brand card. | immediate | `{"title":"Sciensmith","subtitle":"Learn it. Build it. Prove it.","variant":"dark"}` |

## Rough length estimate

Total narration: 1158 characters. Existing videos land at roughly 14-17 characters/second spoken, so this is a very rough 68-83s estimate — the real number only exists once ElevenLabs actually synthesizes it (this script never calls ElevenLabs). Target range for this engine's videos so far has been 60-90s.

## Review checklist

- [ ] Narration reads naturally aloud (read each scene's text out loud, not just silently)
- [ ] Every "component" row above is genuinely the right fit for what it's depicting, not just technically valid
- [ ] Every "new" / pattern row is something you actually want to build, and is worth the scope
- [ ] Scene order and pacing tell the story you want, before any code gets written
- [ ] Component names were programmatically checked against src/components/ (see scene-plan.json / this run's console output) — no hallucinated components slipped through
- [ ] Once approved: write scripts/narration/{id}.mjs from these scenes, register it in generate-narration.mjs's VIDEO_REGISTRY, then follow ARCHITECTURE.md's "How to add a third video" for Timeline.ts + the composition file
