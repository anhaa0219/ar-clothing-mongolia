import type { GarmentPoints, PointName } from '@/types/garment';

/**
 * MediaPipe's shoulder and hip points are joint centres, inside the body's outline.
 * Spreading each pair apart makes garments as wide as the body instead of the skeleton.
 */
export const BODY_SPREAD = 1.2;

const PAIRS: [PointName, PointName][] = [
  ['leftShoulder', 'rightShoulder'],
  ['leftHip', 'rightHip'],
];

export function fitToBody(points: GarmentPoints, spread = BODY_SPREAD): GarmentPoints {
  const fitted: GarmentPoints = { ...points };
  for (const [leftName, rightName] of PAIRS) {
    const left = points[leftName];
    const right = points[rightName];
    if (!left || !right) continue;
    const midX = (left[0] + right[0]) / 2;
    const midY = (left[1] + right[1]) / 2;
    fitted[leftName] = [midX + (left[0] - midX) * spread, midY + (left[1] - midY) * spread];
    fitted[rightName] = [midX + (right[0] - midX) * spread, midY + (right[1] - midY) * spread];
  }
  return fitted;
}
