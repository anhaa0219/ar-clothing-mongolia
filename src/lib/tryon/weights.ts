import { REGION_BONES, type BoneDef, type RegionId } from '@/lib/garments/categories';
import type { GarmentPoints } from '@/types/garment';
import { distanceToBone } from './bones';

export const SLOTS = 3;
export const NO_BONE = 255;

/** Up to 3 bones per vertex; unused slots have boneIdx 255 and weight 0. */
export interface Influences {
  boneIdx: Uint8Array;
  weights: Float32Array;
}

/** Inverse-distance weights (power 4) to the bones the vertex's region allows. */
export function computeInfluences(
  positions: Float32Array,
  regionAt: (x: number, y: number) => RegionId,
  bones: BoneDef[],
  points: GarmentPoints,
  width: number,
): Influences {
  const count = positions.length / 3;
  const boneIdx = new Uint8Array(count * SLOTS).fill(NO_BONE);
  const weights = new Float32Array(count * SLOTS);
  const eps = 0.03 * width;
  const indexByName = new Map(bones.map((bone, i) => [bone.name, i]));
  const allBones = bones.map((_, i) => i);

  for (let v = 0; v < count; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    const allowed = REGION_BONES[regionAt(x, y)]
      .map((name) => indexByName.get(name))
      .filter((i): i is number => i !== undefined);
    const candidates = allowed.length > 0 ? allowed : allBones;
    const best = candidates
      .map((i) => ({ i, w: 1 / (distanceToBone([x, y], bones[i], points) + eps) ** 4 }))
      .sort((a, b) => b.w - a.w)
      .slice(0, SLOTS);
    const total = best.reduce((sum, b) => sum + b.w, 0);
    best.forEach((b, k) => {
      boneIdx[v * SLOTS + k] = b.i;
      weights[v * SLOTS + k] = b.w / total;
    });
  }
  return { boneIdx, weights };
}
