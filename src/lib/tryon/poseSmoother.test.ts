import { describe, expect, it } from 'vitest';
import type { Landmark } from './posePoints';
import { createPoseSmoother } from './poseSmoother';

const pose = (): Landmark[] => Array.from({ length: 33 }, (_, i) => ({ x: i * 10, y: i * 5, visibility: i / 33 }));

describe('createPoseSmoother', () => {
  it('keeps constant landmarks constant and visibility unchanged', () => {
    const smoother = createPoseSmoother();
    let out: Landmark[] = [];
    for (let t = 0; t < 500; t += 16.7) out = smoother.smooth(pose(), t);
    out.forEach((lm, i) => {
      expect(lm.x).toBeCloseTo(i * 10);
      expect(lm.y).toBeCloseTo(i * 5);
      expect(lm.visibility).toBe(i / 33);
    });
  });
});
