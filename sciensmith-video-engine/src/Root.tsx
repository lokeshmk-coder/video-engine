import React from 'react';
import { Composition } from 'remotion';
import './loadFonts';
import { AIOrigin } from './AIOrigin';
import { AIvsMLvsDL } from './AIvsMLvsDL';
import { AILearn } from './AILearn';
import { HowASimpleElectricMotorWorks } from './HowASimpleElectricMotorWorks';
import { HowElectricityFlows } from './HowElectricityFlows';
import { HowGeneratorsWork } from './HowGeneratorsWork';
import { HowMagnetsWork } from './HowMagnetsWork';
import { timeline } from './Timeline';
import { video } from './theme';

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="HowElectricityFlows"
        component={HowElectricityFlows}
        // Derived from the same Timeline the scenes read from, so the two
        // can never drift out of sync with each other.
        durationInFrames={timeline.electricity.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
      <Composition
        id="HowMagnetsWork"
        component={HowMagnetsWork}
        durationInFrames={timeline.magnets.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
      <Composition
        id="HowASimpleElectricMotorWorks"
        component={HowASimpleElectricMotorWorks}
        // Derived from the same Timeline the scenes read from, so the two
        // can never drift out of sync with each other.
        durationInFrames={timeline.motor.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
      <Composition
        id="HowGeneratorsWork"
        component={HowGeneratorsWork}
        durationInFrames={timeline.generators.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
      <Composition
        id="AIOrigin"
        component={AIOrigin}
        durationInFrames={timeline.aiOrigin.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
      <Composition
        id="AIvsMLvsDL"
        component={AIvsMLvsDL}
        durationInFrames={timeline.aiMlDl.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
      <Composition
        id="AILearn"
        component={AILearn}
        durationInFrames={timeline.aiLearn.totalDurationInFrames}
        fps={video.fps}
        width={video.width}
        height={video.height}
      />
    </>
  );
};
