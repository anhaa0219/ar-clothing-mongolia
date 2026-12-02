import { describe, expect, it } from 'vitest';
import { bonesFor, distanceToBone } from './bones';
import { TEE, withoutArms } from './fixtures';

describe('bones', () => {
  it('uses only bones whose points exist', () => {
    expect(bonesFor('top', TEE.points).map((b) => b.name))
      .toEqual(['torso', 'leftUpperArm', 'leftForearm', 'rightUpperArm', 'rightForearm']);
    expect(bonesFor('top', withoutArms(TEE.points)).map((b) => b.name)).toEqual(['torso']); // Review Focus 2
  });

  it('measures distance to segments and quads', () => {
    const [torso, upperArm] = bonesFor('top', TEE.points);
    expect(distanceToBone([200, 150], torso, TEE.points)).toBe(0);
    expect(distanceToBone([100, 150], torso, TEE.points)).toBeGreaterThan(30);
    expect(distanceToBone([295, 90], upperArm, TEE.points)).toBeCloseTo(0, 5);
  });
});
