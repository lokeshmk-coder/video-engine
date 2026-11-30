/**
 * Narration script for "How a Simple Generator Works" — the fourth video,
 * a direct companion to the motor video: same parts (coil, magnets,
 * commutator), run in reverse. Voiced by Daniel (see
 * scripts/generate-narration.mjs's VOICES.daniel) rather than Alice —
 * the first video in this project to use a per-video voice instead of
 * the original default.
 *
 * `id` becomes the scene id in this video's Timeline once that gets wired
 * in, and the output filename stem:
 * public/audio/generators/{id}-narration.mp3
 *
 * `outro` uses the new standard outro line ("That's the secret:
 * understand it first, and it stops being boring.") — see
 * ARCHITECTURE.md's per-video conventions section. This is the first
 * video built after that line became the default; electricity/magnets/
 * motor keep their own original outro lines unchanged.
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard',
    text: "You already know a motor uses electricity to make something spin. But what if we flipped that around? Can spinning something make electricity?",
  },
  {
    id: 'bridge',
    visual: 'Callback to the motor video\'s coil/magnets/commutator setup',
    text: 'Inside a motor, current flowing through a coil made it spin. A generator uses the exact same parts, just in the opposite order. Spin the coil first, and something new happens.',
  },
  {
    id: 'spinningInField',
    visual: 'The coil sitting between two magnets, now driven by an external spin source (crank/wheel/wind/water)',
    text: 'Picture that same coil, sitting between two magnets. Now something else spins it: a hand crank, a bike wheel, even wind or falling water.',
  },
  {
    id: 'currentAppears',
    visual: 'Electrons appearing/flowing in the coil with no Battery on screen',
    text: "As the coil spins through the magnet's field, it pushes electrons through the wire all by itself. No battery needed. That's electricity, made just from motion.",
  },
  {
    id: 'commutatorRole',
    visual: 'Commutator spinning, current direction reading as steady/smoothed rather than cross-fading raggedly',
    text: 'A spinning switch called a commutator flips which way the current goes every half-turn, so the electricity keeps flowing steady instead of stopping and starting.',
  },
  {
    id: 'realWorld',
    visual: 'Bike light, hand-crank flashlight, power plant turbine (new visuals, not built yet)',
    text: "This is exactly how a bike light turns on when you pedal. It's how a hand-crank flashlight works with no batteries. And it's how huge power plants make the electricity in your home, using steam or water to spin something enormous.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: "That's the secret: understand it first, and it stops being boring.",
  },
];
