import type { GarmentPoints, Point, PointName } from '@/types/garment';

/** Same names, x' = width − x (for drawing a left shoe as a right shoe). */
export function mirrorX(points: GarmentPoints, width: number): GarmentPoints {
  const mirrored: GarmentPoints = {};
  for (const [name, [x, y]] of Object.entries(points) as [PointName, Point][]) mirrored[name] = [width - x, y];
  return mirrored;
}

/** Renames left* ↔ right*, so a left-foot rig follows the right foot. */
export function swapSides(points: GarmentPoints): GarmentPoints {
  const swapped: GarmentPoints = {};
  for (const [name, point] of Object.entries(points) as [PointName, Point][]) {
    const other = (name.startsWith('left') ? name.replace('left', 'right') : name.replace('right', 'left')) as PointName;
    swapped[other] = point;
  }
  return swapped;
}
