import { describe, expect, it } from 'vitest';
import { bilinear, invBilinear, type Quad } from './bilinear';

describe('bilinear', () => {
  it('round-trips inside and outside a skewed quad', () => {
    const skew: Quad = [[0, 0], [10, 2], [12, 12], [1, 9]];
    for (const [u, v] of [[0.3, 0.7], [1.2, -0.1], [-0.4, 0.5]]) {
      const [iu, iv] = invBilinear(skew, bilinear(skew, u, v));
      expect(iu).toBeCloseTo(u, 5);
      expect(iv).toBeCloseTo(v, 5);
    }
  });

  it('handles a rectangle (parallel edges)', () => {
    const rect: Quad = [[0, 0], [10, 0], [10, 20], [0, 20]];
    expect(invBilinear(rect, [5, 5])).toEqual([0.5, 0.25]);
  });
});
