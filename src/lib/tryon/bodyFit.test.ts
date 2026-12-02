import { describe, expect, it } from 'vitest';
import { fitToBody } from './bodyFit';

describe('fitToBody', () => {
  it('spreads shoulders and hips about their midpoints', () => {
    const fitted = fitToBody({ leftShoulder: [200, 100], rightShoulder: [100, 100], leftHip: [190, 300], rightHip: [110, 300] }, 1.2);
    expect(fitted.leftShoulder).toEqual([210, 100]);
    expect(fitted.rightShoulder).toEqual([90, 100]);
    expect(fitted.leftHip![0]).toBeCloseTo(198);
    expect(fitted.rightHip![0]).toBeCloseTo(102);
  });

  it('leaves other points and incomplete pairs alone', () => {
    const fitted = fitToBody({ leftShoulder: [200, 100], leftElbow: [250, 150] }, 1.2);
    expect(fitted).toEqual({ leftShoulder: [200, 100], leftElbow: [250, 150] });
  });
});
