/**
 * The Day 5 narration script — one entry per scene, in the order the
 * final video will play them. `id` matches what will become the
 * scene id in Timeline.ts once this gets wired in (Day 6); it's also
 * used as the output filename stem: public/audio/{id}-narration.mp3
 */
export const NARRATION_SCRIPT = [
  {
    id: 'intro',
    visual: 'TitleCard',
    text: 'You flip a switch. A light turns on. But what actually happens in between?',
  },
  {
    id: 'electronsStill',
    visual: 'wire with electrons jiggling in place, not yet flowing (new visual, not built yet)',
    text: 'Every wire is packed with tiny charged particles called electrons. Normally, they just sit there, jiggling in place. But connect the wire to a power source, like a battery, and something changes.',
  },
  {
    id: 'currentFlow',
    visual: 'existing circuit scene — battery, wires, flowing electrons, arrow + "Current Flow" label',
    text: "The battery pushes electrons to move in one direction, all at once, through the wire. That flow of electrons is what we call electric current. It doesn't create anything new, it just gets billions of electrons already in the wire moving together.",
  },
  {
    id: 'resistance',
    visual:
      'existing bulb lighting up + "Bulb Lights: Resistance = Heat" label, zoomed in on the bulb/filament',
    text: 'When that moving current passes through the thin filament in a bulb, it meets resistance, the electrons literally jostle against the metal, and that friction makes the filament hot enough to glow.',
  },
  {
    id: 'circuitLoop',
    visual:
      'full circuit highlighted, then a gap/break appears in the wire and the bulb goes dark (new visual, not built yet)',
    text: "For any of this to work, the path has to be a complete loop, a circuit. Break the loop anywhere, and the flow stops instantly. That's exactly what a switch does.",
  },
  {
    id: 'outro',
    visual: 'Sciensmith wordmark on teal background',
    text: "Now go flip a switch — you'll never look at it the same way.",
  },
];
