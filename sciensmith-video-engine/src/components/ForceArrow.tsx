import React from 'react';
import { colors } from '../theme';
import { Arrow } from './Arrow';

export type ForceArrowProps = {
  /** Point on the first magnet's facing pole. */
  x1: number;
  y1: number;
  /** Point on the second magnet's facing pole. */
  x2: number;
  y2: number;
  /** 'repel': the pair points away from each other. 'attract': the pair points toward each other. */
  mode: 'repel' | 'attract';
  appearAt: number;
  color?: string;
  strokeWidth?: number;
  /** Distance from the gap's center to each arrow's near end. */
  gap?: number;
  /** Distance from the gap's center to each arrow's far end. */
  armLength?: number;
};

/**
 * A pair of force arrows in the gap between two magnet poles — pointing
 * apart ('repel') or together ('attract').
 *
 * Rather than re-deriving arrowhead geometry (or extracting it into a
 * shared helper), this just composes two <Arrow>s at computed endpoints.
 * That's a cleaner reuse than either alternative: no duplicated math, and
 * any future change to how Arrow draws itself applies here automatically.
 */
export const ForceArrow: React.FC<ForceArrowProps> = ({
  x1,
  y1,
  x2,
  y2,
  mode,
  appearAt,
  color = colors.orange,
  strokeWidth = 7,
  gap = 14,
  armLength = 70,
}) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  const near1 = { x: mx - ux * gap, y: my - uy * gap };
  const near2 = { x: mx + ux * gap, y: my + uy * gap };
  const far1 = { x: mx - ux * armLength, y: my - uy * armLength };
  const far2 = { x: mx + ux * armLength, y: my + uy * armLength };

  // repel: each arrow's tail sits near the gap's center, tip points outward.
  // attract: each arrow's tail sits out by the pole, tip points inward at the gap.
  const [tail1, tip1, tail2, tip2] =
    mode === 'repel' ? [near1, far1, near2, far2] : [far1, near1, far2, near2];

  return (
    <>
      <Arrow x1={tail1.x} y1={tail1.y} x2={tip1.x} y2={tip1.y} appearAt={appearAt} color={color} strokeWidth={strokeWidth} />
      <Arrow x1={tail2.x} y1={tail2.y} x2={tip2.x} y2={tip2.y} appearAt={appearAt} color={color} strokeWidth={strokeWidth} />
    </>
  );
};
