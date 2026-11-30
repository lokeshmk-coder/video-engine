/**
 * Narration script for "How Magnets Work" — the second video, proving
 * the engine generalizes beyond "How Electricity Flows."
 *
 * `id` becomes the scene id in this video's Timeline once that gets
 * built, and the output filename stem:
 * public/audio/magnets/{id}-narration.mp3
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard',
    text: 'Why do two magnets snap together — or push each other away, no matter how hard you push?',
  },
  {
    id: 'domains',
    visual: 'iron atoms as tiny arrows, disordered then aligning (new visual, not built yet)',
    text: 'Inside a magnet, iron atoms act like tiny compasses. In most metal, they point every which way and cancel out. But in a magnet, they line up, all facing the same direction, and that alignment is what makes the whole thing magnetic.',
  },
  {
    id: 'field',
    visual: 'Magnet with FieldLines looping from N pole to S pole',
    text: "That alignment creates something invisible: a magnetic field, looping out from one end of the magnet and back into the other. We call those two ends poles, north and south. You can't see the field directly, but you can see exactly what it does.",
  },
  {
    id: 'poles',
    visual: 'two magnets with ForceArrow in repel mode, then attract mode',
    text: 'Bring two north poles together, and the fields push against each other, they repel. But bring a north pole close to a south pole, and the fields link up smoothly, they attract. Same force, opposite outcome, just depending on which ends face each other.',
  },
  {
    id: 'realWorld',
    visual: 'compass, fridge magnet, coiled wire electromagnet (new visuals, not built yet)',
    text: 'This exact same principle is how a compass finds north, how a fridge magnet holds on, and, combine it with electricity flowing through a coiled wire, how you get an electromagnet, strong enough to lift steel on command.',
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: 'Understand it. Now go build one.',
  },
];
