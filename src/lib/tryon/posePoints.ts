import { CATEGORY_TEMPLATES, LANDMARK_INDEX } from '@/lib/garments/categories';
import type { GarmentCategory, GarmentPoints, PointName } from '@/types/garment';

/** A pose landmark in video pixels. */
export interface Landmark {
  x: number;
  y: number;
  visibility: number;
}

type RawLandmark = { x: number; y: number; visibility?: number };

const POINT_NAMES = Object.keys(LANDMARK_INDEX) as PointName[];
const MIN_VISIBILITY = 0.5;

export function toPixelLandmarks(raw: RawLandmark[], width: number, height: number): Landmark[] {
  return raw.map((lm) => ({ x: lm.x * width, y: lm.y * height, visibility: lm.visibility ?? 0 }));
}

export function toPosePoints(landmarks: Landmark[]): GarmentPoints {
  const points: GarmentPoints = {};
  for (const name of POINT_NAMES) {
    const lm = landmarks[LANDMARK_INDEX[name]];
    if (lm) points[name] = [lm.x, lm.y];
  }
  return points;
}

/** True when every point the category needs to look right is visible. */
export function hasVisiblePoints(landmarks: Landmark[], category: GarmentCategory): boolean {
  return CATEGORY_TEMPLATES[category].visible.every(
    (name) => (landmarks[LANDMARK_INDEX[name]]?.visibility ?? 0) >= MIN_VISIBILITY,
  );
}
