import { describe, expect, it } from 'vitest';
import { bonesFor } from './bones';
import { TEE, teeRegionAt } from './fixtures';
import { computeInfluences } from './weights';

const bones = bonesFor('top', TEE.points);
const at = (x: number, y: number) => computeInfluences(new Float32Array([x, y, 0]), teeRegionAt, bones, TEE.points, TEE.width);
const weightOf = (inf: ReturnType<typeof at>, name: string) => {
  const slot = [0, 1, 2].find((k) => inf.boneIdx[k] !== 255 && bones[inf.boneIdx[k]].name === name);
  return slot === undefined ? 0 : inf.weights[slot];
};

describe('computeInfluences', () => {
  it('gives a torso vertex only the torso', () => {
    const inf = at(200, 200);
    expect(weightOf(inf, 'torso')).toBeCloseTo(1, 5);
    expect([...inf.boneIdx].filter((b) => b !== 255)).toHaveLength(1);
  });

  it('shares an elbow vertex between upper arm and forearm', () => {
    const inf = at(330, 120);
    expect(weightOf(inf, 'leftUpperArm')).toBeGreaterThan(0.2);
    expect(weightOf(inf, 'leftForearm')).toBeGreaterThan(0.2);
  });

  it('normalises every vertex to 1', () => {
    for (const [x, y] of [[0, 0], [399, 299], [200, 10], [300, 250], [60, 100]]) {
      const sum = at(x, y).weights.reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 5);
    }
  });
});
