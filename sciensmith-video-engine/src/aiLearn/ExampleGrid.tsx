import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { colors, easing, fonts } from '../theme';
import { Photo, type PhotoSpec } from './photoFrame';

/**
 * SCENE-LOCAL pattern for aiLearn's `dataAsExamples` beat (dur 351f, LOCAL
 * frames — real Josh narration, out/ailearn-phrases/WORDS.txt).
 *
 * A grid of real photos, each stamped with a hand-given label: green
 * "cat" or grey "not cat". This is "you show it examples instead of
 * writing rules" made literal. Tiles fade in staggered; the labels stamp
 * on a beat later; then on "learn what a cat looks like" the "cat" tiles
 * get a highlight ring — the thing it's being taught to pick out.
 *
 *   f150  tiles start fading in  ("Show it a thousand photos", "Show" @168)
 *   f183  "a thousand"          — the "1,000 photos" counter firms up
 *   f210  labels start stamping ("tell it which ones are cats")
 *   f300  "learn what a cat looks like" — cat tiles ring-highlight
 */

export type GridTile = { spec: PhotoSpec; kind: 'cat' | 'notcat' };

export type ExampleGridProps = {
  x: number;
  y: number;
  tiles: GridTile[];
  gridInAt: number;
  tileStagger: number;
  labelAt: number;
  labelStagger: number;
  highlightAt: number;
  countFirmAt: number;
};

export const DEFAULT_EXAMPLEGRID: Omit<ExampleGridProps, 'x' | 'y' | 'tiles'> = {
  gridInAt: 150,
  tileStagger: 7,
  labelAt: 210,
  labelStagger: 5,
  highlightAt: 300,
  countFirmAt: 183,
};

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const STD = { ...CLAMP, easing: Easing.bezier(...easing.standard) } as const;
const POP = { ...CLAMP, easing: Easing.bezier(0.34, 1.56, 0.64, 1) } as const;

const COLS = 4;
const TILE = 300;
const GAP = 34;

export const ExampleGrid: React.FC<ExampleGridProps> = ({
  x,
  y,
  tiles,
  gridInAt,
  tileStagger,
  labelAt,
  labelStagger,
  highlightAt,
  countFirmAt,
}) => {
  const frame = useCurrentFrame();
  const rows = Math.ceil(tiles.length / COLS);
  const gridW = COLS * TILE + (COLS - 1) * GAP;
  const gridH = rows * TILE + (rows - 1) * GAP;

  const headOp = interpolate(frame, [gridInAt - 24, gridInAt], [0, 1], STD);
  const countFirm = interpolate(frame, [countFirmAt, countFirmAt + 16], [0.35, 1], STD);
  const hi = interpolate(frame, [highlightAt, highlightAt + 16], [0, 1], STD);

  return (
    <div
      style={{
        position: 'absolute',
        left: x - gridW / 2,
        top: y - gridH / 2,
        width: gridW,
        height: gridH,
      }}
    >
      {/* header */}
      <div
        style={{
          position: 'absolute',
          top: -104,
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          opacity: headOp,
        }}
      >
        <span style={{ fontFamily: fonts.mono, fontSize: 26, fontWeight: 700, letterSpacing: 6, color: colors.inkFaint }}>
          TRAINING EXAMPLES
        </span>
        <span style={{ fontFamily: fonts.mono, fontSize: 40, fontWeight: 700, color: colors.ink, opacity: countFirm }}>
          1,000 photos
        </span>
      </div>

      {tiles.map((t, i) => {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const tileP = interpolate(frame, [gridInAt + i * tileStagger, gridInAt + i * tileStagger + 16], [0, 1], STD);
        const labP = interpolate(
          frame,
          [labelAt + i * labelStagger, labelAt + i * labelStagger + 12],
          [0, 1],
          POP,
        );
        const isCat = t.kind === 'cat';
        const ringOn = isCat ? hi : 0;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: col * (TILE + GAP),
              top: row * (TILE + GAP),
              width: TILE,
              height: TILE,
              opacity: tileP,
              transform: `scale(${interpolate(tileP, [0, 1], [0.85, 1])})`,
            }}
          >
            <Photo
              spec={t.spec}
              width="100%"
              height="100%"
              radius={16}
              border={`${4 + ringOn * 4}px solid ${ringOn > 0.02 ? colors.green : colors.paperLine}`}
            />
            {/* label badge */}
            <div
              style={{
                position: 'absolute',
                left: 12,
                bottom: 12,
                opacity: labP,
                transform: `scale(${labP})`,
                transformOrigin: 'left bottom',
                backgroundColor: isCat ? colors.green : colors.inkSoft,
                color: colors.white,
                fontFamily: fonts.mono,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: 2,
                padding: '6px 16px',
                borderRadius: 8,
              }}
            >
              {isCat ? 'cat' : 'not cat'}
            </div>
          </div>
        );
      })}
    </div>
  );
};
