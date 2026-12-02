// Test-only garments and pose helpers for the skinning tests.
import { REGION, type RegionId } from '@/lib/garments/categories';
import type { Garment, GarmentPoints, Point, PointName } from '@/types/garment';

export const TEE: Garment = {
  id: 'tee', name: 'Tee', category: 'top', layer: 2, imageUrl: '', partsUrl: '', width: 400, height: 300,
  points: {
    leftShoulder: [260, 60], rightShoulder: [140, 60], leftElbow: [330, 120], rightElbow: [70, 120],
    leftWrist: [390, 180], rightWrist: [10, 180], leftHip: [250, 290], rightHip: [150, 290],
  },
};

export function teeRegionAt(x: number, y: number): RegionId {
  if (x >= 140 && x <= 260) return REGION.torso;
  if (x > 260 && y < 150) return REGION.leftSleeve;
  if (x < 140 && y < 150) return REGION.rightSleeve;
  return REGION.none;
}

export const PANTS: Garment = {
  id: 'pants', name: 'Pants', category: 'bottom', layer: 1, imageUrl: '', partsUrl: '', width: 300, height: 500,
  points: {
    leftHip: [200, 20], rightHip: [100, 20], leftKnee: [210, 250], rightKnee: [90, 250],
    leftAnkle: [215, 480], rightAnkle: [85, 480],
  },
};

export const pantsRegionAt = (x: number): RegionId => (x >= 150 ? REGION.leftLeg : REGION.rightLeg);

export const DRESS: Garment = {
  id: 'dress', name: 'Dress', category: 'dress', layer: 2, imageUrl: '', partsUrl: '', width: 300, height: 600,
  points: {
    leftShoulder: [220, 20], rightShoulder: [80, 20], leftHip: [205, 220], rightHip: [95, 220],
    leftKnee: [215, 420], rightKnee: [85, 420],
  },
};

export const dressRegionAt = (_x: number, y: number): RegionId => (y <= 220 ? REGION.torso : REGION.skirt);

function mapPoints(points: GarmentPoints, fn: (p: Point) => Point): GarmentPoints {
  const out: GarmentPoints = {};
  for (const [name, p] of Object.entries(points) as [PointName, Point][]) out[name] = fn(p);
  return out;
}

export const shift = (points: GarmentPoints, dx: number, dy: number) => mapPoints(points, ([x, y]) => [x + dx, y + dy]);

export function rotateAround([x, y]: Point, [cx, cy]: Point, radians: number): Point {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}

export const rotateForearm90 = (points: GarmentPoints): GarmentPoints => ({
  ...points,
  leftWrist: rotateAround(points.leftWrist!, points.leftElbow!, Math.PI / 2),
});

export function withoutArms(points: GarmentPoints): GarmentPoints {
  const { leftElbow, rightElbow, leftWrist, rightWrist, ...rest } = points;
  void [leftElbow, rightElbow, leftWrist, rightWrist];
  return rest;
}

export function maxAbsDiff(a: Float32Array, b: Float32Array): number {
  let max = 0;
  for (let i = 0; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - b[i]));
  return max;
}
