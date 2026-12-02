import { CATEGORY_TEMPLATES, type BoneDef } from '@/lib/garments/categories';
import type { GarmentCategory, GarmentPoints, Point } from '@/types/garment';
import { invBilinear, type Quad } from './bilinear';

/** The category's bones whose points all exist, in template order. */
export function bonesFor(category: GarmentCategory, points: GarmentPoints): BoneDef[] {
  return CATEGORY_TEMPLATES[category].bones.filter((bone) => bone.points.every((name) => points[name]));
}

function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Distance to a segment bone; 0 inside a quad bone, else distance to its edges. */
export function distanceToBone(p: Point, bone: BoneDef, points: GarmentPoints): number {
  const corners = bone.points.map((name) => points[name]!);
  if (bone.kind === 'segment') return segmentDistance(p, corners[0], corners[1]);
  const [u, v] = invBilinear(corners as Quad, p);
  if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return 0;
  return Math.min(...corners.map((corner, i) => segmentDistance(p, corner, corners[(i + 1) % corners.length])));
}
