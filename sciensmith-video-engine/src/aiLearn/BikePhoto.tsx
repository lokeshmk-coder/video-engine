import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';
import { Photo, type PhotoSpec } from './photoFrame';

/**
 * SCENE-LOCAL pattern for aiLearn's `humanAnalogy` beat (dur 289f, LOCAL
 * frames — real Josh narration, out/ailearn-phrases/WORDS.txt).
 *
 * One large real photo of a child learning to ride a bike, with a slow
 * Ken Burns push-in, and a single caption chip at the bottom that swaps
 * on the narration's own beats: "they try" → "they wobble" → "they fall"
 * → "…and find their balance". Each chip's `at` is a real spoken-word
 * frame:
 *   f126 "They try,"                (word "try," @135, chip a hair early)
 *   f154 "they wobble,"             (word "wobble," @154)
 *   f198 "they fall"                (word "fall," @200)
 *   f245 "…figures out how to balance"  (phrase starts ~@240)
 */

export type BikePhotoProps = {
  spec: PhotoSpec;
  photoInAt: number;
  captions: { at: number; text: string }[];
};

export const DEFAULT_BIKEPHOTO: Omit<BikePhotoProps, 'spec'> = {
  photoInAt: 0,
  captions: [
    { at: 126, text: 'they try' },
    { at: 154, text: 'they wobble' },
    { at: 198, text: 'they fall' },
    { at: 245, text: '…and find their balance' },
  ],
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;

const W = 1360;
const H = 760;

export const BikePhoto: React.FC<BikePhotoProps> = ({ spec, photoInAt, captions }) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [photoInAt, photoInAt + 18], [0, 1], STD);
  // Ken Burns: 1.0 → 1.09 across the whole scene
  const zoom = interpolate(frame, [photoInAt, 289], [1.0, 1.09], CLAMP);

  // which caption is current: the last one whose `at` has passed
  const active = captions.filter((c) => frame >= c.at).length - 1;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.paper,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: W,
          height: H,
          opacity: inP,
          transform: `scale(${interpolate(inP, [0, 1], [0.94, 1])})`,
        }}
      >
        <div style={{ width: '100%', height: '100%', transform: `scale(${zoom})`, transformOrigin: '50% 42%' }}>
          <Photo spec={spec} width="100%" height="100%" radius={22} />
        </div>

        {/* caption chips */}
        {captions.map((c, i) => {
          const local = frame - c.at;
          const appear = interpolate(local, [0, 12], [0, 1], STD);
          const leave = i < active ? interpolate(frame - captions[i + 1].at, [0, 12], [1, 0], STD) : 1;
          const op = Math.min(appear, leave);
          if (op <= 0) return null;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: '50%',
                bottom: 40,
                transform: `translate(-50%, ${interpolate(op, [0, 1], [16, 0])}px)`,
                opacity: op,
                backgroundColor: colors.ink,
                color: colors.white,
                fontFamily: fonts.display,
                fontSize: 44,
                fontWeight: 700,
                padding: '16px 40px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                boxShadow: '0 10px 30px rgba(30,41,59,0.28)',
              }}
            >
              {c.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};
