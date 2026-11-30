/**
 * Narration script for "How a Simple Electric Motor Works" — the third
 * video, built by reusing the electricity/magnets component vocabulary
 * (see scene-plans/how-a-simple-electric-motor-works/ for the approved
 * plan this was drafted from) plus one new component, Commutator.
 *
 * `id` becomes the scene id in this video's Timeline once that gets wired
 * in, and the output filename stem:
 * public/audio/motor/{id}-narration.mp3
 *
 * Text here is the source of truth for narration — treat
 * scene-plans/how-a-simple-electric-motor-works/script.md as a draft that
 * may have drifted from this, not the other way around.
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard',
    text: "You flip a switch, and a motor spins up instantly. But what's actually pushing that shaft around?",
  },
  {
    id: 'magneticField',
    visual: 'Two magnets facing each other across a gap, FieldLines arcing N to S between them',
    text: "Every simple motor starts with a fixed magnetic field: a pair of magnets, north facing south, with their field looping through the gap between them. On its own, that field doesn't do anything. It's waiting for current.",
  },
  {
    id: 'currentInCoil',
    visual: 'Battery driving Electron flow through a coiled Wire (coiledWireD pattern)',
    text: "Inside that gap sits a coil of wire, connected to a battery. The moment the circuit closes, current flows through every loop of the coil — the same current flow you've seen in a straight wire, just wound into a loop instead.",
  },
  {
    id: 'forceOnWire',
    visual: 'Coil redrawn, two Arrows showing the field pushing opposite sides of it in opposite directions',
    text: "Here's the part that's new: a current-carrying wire sitting inside a magnetic field feels a physical push — a real force, not just from the battery, but from the field itself. On one side of the coil, that push is upward. On the opposite side, wound the other way, it's downward.",
  },
  {
    id: 'keepsSpinning',
    visual: 'Commutator spinning continuously; coil current direction cross-fades orange/teal in sync with its rotation',
    text: "Push one side up and the other down, and the coil doesn't just twitch — it turns. To keep turning instead of settling at the halfway point, something has to flip which side gets which push every half-turn. That's what lets one push become continuous rotation.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: 'Same current, same field, same force — just arranged in a loop. Now go build one.',
  },
];
