import { describe, expect, it } from 'vitest';
import { REGION } from '@/lib/garments/categories';
import type { Garment } from '@/types/garment';
import { TEE, teeRegionAt } from './fixtures';
import { buildOutfitParts } from './outfitParts';

const BOOT: Garment = {
  id: 'boot', name: 'Boot', category: 'shoes', layer: 3, imageUrl: '', partsUrl: '', width: 200, height: 200,
  points: { leftAnkle: [60, 20], leftHeel: [40, 190], leftToe: [180, 190] },
};

describe('buildOutfitParts', () => {
  it('draws most garments once', () => {
    const parts = buildOutfitParts(TEE, teeRegionAt);
    expect(parts.map((p) => [p.meshId, p.mirrorU])).toEqual([['tee', false]]);
    expect(parts[0].poseFor(TEE.points)).toBe(TEE.points);
  });

  it('draws shoes twice, the second mirrored onto the right foot', () => {
    const parts = buildOutfitParts(BOOT, () => REGION.shoe);
    expect(parts.map((p) => [p.meshId, p.mirrorU])).toEqual([['boot', false], ['boot:right', true]]);
    expect(parts[1].rig.garment.points.leftToe).toEqual([20, 190]);
    expect(parts[1].poseFor({ rightAnkle: [1, 2], leftAnkle: [3, 4] })).toEqual({ leftAnkle: [1, 2], rightAnkle: [3, 4] });
  });
});
