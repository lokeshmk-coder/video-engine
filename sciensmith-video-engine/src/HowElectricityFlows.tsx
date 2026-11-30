import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { Arrow } from './components/Arrow';
import { Battery } from './components/Battery';
import { Bulb } from './components/Bulb';
import { Electron } from './components/Electron';
import { Label } from './components/Label';
import { TitleCard } from './components/TitleCard';
import { Wire } from './components/Wire';
import { timeline } from './Timeline';
import { colors } from './theme';

// Rectangular circuit loop corners, in composition pixel coordinates.
// Geometry, not timing — this stays here, not in the Timeline. Shared by
// every scene that shows the circuit (electronsStill, currentFlow,
// circuitLoop) so the diagram reads as the same object across scenes.
const CIRCUIT = {
  left: 420,
  right: 1500,
  top: 300,
  bottom: 780,
};

const BATTERY_POS = { x: CIRCUIT.left, y: (CIRCUIT.top + CIRCUIT.bottom) / 2 };
const BULB_POS = { x: CIRCUIT.right, y: (CIRCUIT.top + CIRCUIT.bottom) / 2 };

// Electrons travel along the top wire, inset slightly from the corners.
const ELECTRON_PATH = {
  x1: CIRCUIT.left + 50,
  y1: CIRCUIT.top,
  x2: CIRCUIT.right - 50,
  y2: CIRCUIT.top,
};

// Fixed jiggle anchors, evenly spread across the same top-wire span the
// flowing electrons later travel along.
const JIGGLE_ANCHORS_X = [470, 666, 862, 1058, 1254, 1450];

const WIRE_PATHS = {
  left: `M ${CIRCUIT.left} ${CIRCUIT.top} L ${CIRCUIT.left} ${CIRCUIT.bottom}`,
  top: `M ${CIRCUIT.left} ${CIRCUIT.top} L ${CIRCUIT.right} ${CIRCUIT.top}`,
  right: `M ${CIRCUIT.right} ${CIRCUIT.top} L ${CIRCUIT.right} ${CIRCUIT.bottom}`,
  bottom: `M ${CIRCUIT.left} ${CIRCUIT.bottom} L ${CIRCUIT.right} ${CIRCUIT.bottom}`,
};

/**
 * "How Electricity Flows" — the full 6-scene explainer.
 *
 * All *when* decisions (scene start/length, each element's appearAt,
 * draw/travel/break durations) come from `Timeline`, itself built from
 * the real narration audio durations. This file only decides *where*
 * things are and *what* they are, and plays each scene's narration
 * synced to its start.
 */
export const HowElectricityFlows: React.FC = () => {
  const { scenes, intro, electronsStill, currentFlow, resistance, circuitLoop, outro } = timeline.electricity;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.paper }}>
      {/* Scene 1: intro */}
      <Sequence from={scenes.intro.from} durationInFrames={scenes.intro.durationInFrames}>
        <Audio src={staticFile(scenes.intro.audioSrc)} />
        <TitleCard
          title="How Electricity Flows"
          appearAt={intro.titleCard.appearAt}
        />
      </Sequence>

      {/* Scene 2: electrons sitting still, then the loop connects */}
      <Sequence from={scenes.electronsStill.from} durationInFrames={scenes.electronsStill.durationInFrames}>
        <Audio src={staticFile(scenes.electronsStill.audioSrc)} />
        <AbsoluteFill>
          <Wire d={WIRE_PATHS.top} {...electronsStill.wireTop} />
          <Wire d={WIRE_PATHS.left} {...electronsStill.wireLeft} />
          <Wire d={WIRE_PATHS.right} {...electronsStill.wireRight} />
          <Wire d={WIRE_PATHS.bottom} {...electronsStill.wireBottom} />

          <Battery x={BATTERY_POS.x} y={BATTERY_POS.y} rotation={90} appearAt={electronsStill.battery.appearAt} />
          <Bulb x={BULB_POS.x} y={BULB_POS.y} appearAt={electronsStill.bulb.appearAt} />

          {electronsStill.jigglingElectrons.map((electron, i) => (
            <Electron
              key={i}
              mode="jiggle"
              x={JIGGLE_ANCHORS_X[i]}
              y={CIRCUIT.top}
              appearAt={electron.appearAt}
              seed={electron.seed}
            />
          ))}

          <Label
            text="Battery"
            x={CIRCUIT.left}
            y={BATTERY_POS.y - 110}
            variant="teal"
            appearAt={electronsStill.labelBattery.appearAt}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 3: current flowing */}
      <Sequence from={scenes.currentFlow.from} durationInFrames={scenes.currentFlow.durationInFrames}>
        <Audio src={staticFile(scenes.currentFlow.audioSrc)} />
        <AbsoluteFill>
          <Wire d={WIRE_PATHS.left} {...currentFlow.wireLeft} />
          <Wire d={WIRE_PATHS.top} {...currentFlow.wireTop} />
          <Wire d={WIRE_PATHS.right} {...currentFlow.wireRight} />
          <Wire d={WIRE_PATHS.bottom} {...currentFlow.wireBottom} />

          <Battery x={BATTERY_POS.x} y={BATTERY_POS.y} rotation={90} appearAt={currentFlow.battery.appearAt} />
          <Bulb x={BULB_POS.x} y={BULB_POS.y} appearAt={currentFlow.bulb.appearAt} />

          {currentFlow.flowingElectrons.map((electron, i) => (
            <Electron
              key={i}
              x1={ELECTRON_PATH.x1}
              y1={ELECTRON_PATH.y1}
              x2={ELECTRON_PATH.x2}
              y2={ELECTRON_PATH.y2}
              appearAt={electron.appearAt}
              travelDuration={electron.travelDuration}
              loop={electron.loop}
            />
          ))}

          <Arrow x1={860} y1={220} x2={1060} y2={220} appearAt={currentFlow.arrow.appearAt} />
          <Label
            text="Current Flow"
            x={960}
            y={155}
            variant="orange"
            appearAt={currentFlow.labelCurrentFlow.appearAt}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 4: resistance — zoomed in on just the bulb */}
      <Sequence from={scenes.resistance.from} durationInFrames={scenes.resistance.durationInFrames}>
        <Audio src={staticFile(scenes.resistance.audioSrc)} />
        <AbsoluteFill>
          <Bulb
            x={960}
            y={540}
            size={480}
            appearAt={resistance.bulb.appearAt}
            litAt={resistance.bulb.litAt}
          />
          <Label
            text="Bulb Lights: Resistance = Heat"
            x={960}
            y={950}
            variant="green"
            appearAt={resistance.labelBulbLights.appearAt}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 5: the loop breaks */}
      <Sequence from={scenes.circuitLoop.from} durationInFrames={scenes.circuitLoop.durationInFrames}>
        <Audio src={staticFile(scenes.circuitLoop.audioSrc)} />
        <AbsoluteFill>
          <Wire d={WIRE_PATHS.left} {...circuitLoop.wireLeft} />
          <Wire d={WIRE_PATHS.top} {...circuitLoop.wireTop} />
          <Wire d={WIRE_PATHS.right} {...circuitLoop.wireRight} />
          <Wire d={WIRE_PATHS.bottom} {...circuitLoop.wireBottom} />

          <Battery x={BATTERY_POS.x} y={BATTERY_POS.y} rotation={90} appearAt={circuitLoop.battery.appearAt} />
          <Bulb
            x={BULB_POS.x}
            y={BULB_POS.y}
            appearAt={circuitLoop.bulb.appearAt}
            litAt={circuitLoop.bulb.litAt}
            darkAt={circuitLoop.bulb.darkAt}
          />

          {circuitLoop.flowingElectrons.map((electron, i) => (
            <Electron
              key={i}
              x1={ELECTRON_PATH.x1}
              y1={ELECTRON_PATH.y1}
              x2={ELECTRON_PATH.x2}
              y2={ELECTRON_PATH.y2}
              appearAt={electron.appearAt}
              travelDuration={electron.travelDuration}
              loop={electron.loop}
              stopAt={electron.stopAt}
            />
          ))}

          <Label
            text="Circuit Broken: Flow Stops"
            x={960}
            y={950}
            variant="green"
            appearAt={circuitLoop.labelBroken.appearAt}
          />
        </AbsoluteFill>
      </Sequence>

      {/* Scene 6: outro */}
      <Sequence from={scenes.outro.from} durationInFrames={scenes.outro.durationInFrames}>
        <Audio src={staticFile(scenes.outro.audioSrc)} />
        <TitleCard
          title="Sciensmith"
          subtitle="Learn it. Build it. Prove it."
          variant="dark"
          appearAt={outro.titleCard.appearAt}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
