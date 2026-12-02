import { describe, expect, it } from 'vitest';
import { DRESS, dressRegionAt, maxAbsDiff, PANTS, pantsRegionAt, rotateAround, rotateForearm90, shift, TEE, teeRegionAt } from './fixtures';
import { buildRig } from './rig';
import { skinVertices } from './skin';

const tee = buildRig(TEE, teeRegionAt);
const out = new Float32Array(tee.grid.positions.length);

describe('skinVertices', () => {
  it('reproduces the rest positions for the rest pose', () => {
    skinVertices(tee, TEE.points, out);
    expect(maxAbsDiff(out, tee.grid.positions)).toBeLessThan(1e-3);
    const pants = buildRig(PANTS, pantsRegionAt);
    const pantsOut = new Float32Array(pants.grid.positions.length);
    skinVertices(pants, PANTS.points, pantsOut);
    expect(maxAbsDiff(pantsOut, pants.grid.positions)).toBeLessThan(1e-3);
    const dress = buildRig(DRESS, dressRegionAt);
    expect(dress.bones.map((b) => b.name)).toContain('skirt');
    const dressOut = new Float32Array(dress.grid.positions.length);
    skinVertices(dress, DRESS.points, dressOut);
    expect(maxAbsDiff(dressOut, dress.grid.positions)).toBeLessThan(1e-3);
  });

  it('moves every vertex with a shifted pose', () => {
    skinVertices(tee, shift(TEE.points, 100, 50), out);
    for (let i = 0; i < out.length; i += 3) {
      expect(out[i] - tee.grid.positions[i]).toBeCloseTo(100, 3);
      expect(out[i + 1] - tee.grid.positions[i + 1]).toBeCloseTo(50, 3);
    }
  });

  it('bends the sleeve with the forearm', () => {
    const p = tee.grid.positions;
    const [wx, wy] = TEE.points.leftWrist!;
    let nearest = 0;
    for (let i = 0; i < p.length; i += 3) {
      if (Math.hypot(p[i] - wx, p[i + 1] - wy) < Math.hypot(p[nearest] - wx, p[nearest + 1] - wy)) nearest = i;
    }
    skinVertices(tee, rotateForearm90(TEE.points), out);
    const [ex, ey] = rotateAround([p[nearest], p[nearest + 1]], TEE.points.leftElbow!, Math.PI / 2);
    expect(Math.hypot(out[nearest] - ex, out[nearest + 1] - ey)).toBeLessThan(3);
  });

  it('stays finite for collapsed limbs and overlapping shoulders', () => { // Review Focus 4
    skinVertices(tee, { ...TEE.points, leftElbow: TEE.points.leftShoulder }, out);
    expect(out.every(Number.isFinite)).toBe(true);
    skinVertices(tee, { ...TEE.points, rightShoulder: TEE.points.leftShoulder, rightHip: TEE.points.leftHip }, out);
    expect(out.every(Number.isFinite)).toBe(true);
  });
});
