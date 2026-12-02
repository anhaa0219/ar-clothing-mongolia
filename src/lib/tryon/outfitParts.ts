import type { RegionId } from '@/lib/garments/categories';
import type { Garment, GarmentPoints } from '@/types/garment';
import { mirrorX, swapSides } from './mirror';
import { buildRig, type SkinRig } from './rig';

/** One drawn mesh of a garment. Shoes have two: the photo's (left) shoe and a mirrored right shoe. */
export type OutfitPart = {
  meshId: string;
  rig: SkinRig;
  buffer: Float32Array;
  mirrorU: boolean;
  poseFor: (pose: GarmentPoints) => GarmentPoints;
};

type RegionAt = (x: number, y: number) => RegionId;

function makePart(meshId: string, garment: Garment, regionAt: RegionAt, mirrorU: boolean, poseFor: OutfitPart['poseFor']): OutfitPart {
  const rig = buildRig(garment, regionAt);
  return { meshId, rig, buffer: new Float32Array(rig.grid.positions), mirrorU, poseFor };
}

export function buildOutfitParts(garment: Garment, regionAt: RegionAt): OutfitPart[] {
  const parts = [makePart(garment.id, garment, regionAt, false, (pose) => pose)];
  if (garment.category === 'shoes') {
    const mirrored = { ...garment, points: mirrorX(garment.points, garment.width) };
    parts.push(makePart(`${garment.id}:right`, mirrored, (x, y) => regionAt(garment.width - x, y), true, swapSides));
  }
  return parts;
}
