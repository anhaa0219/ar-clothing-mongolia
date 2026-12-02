import { describe, expect, it } from 'vitest';
import { mirrorX, swapSides } from './mirror';

describe('mirror helpers', () => {
  it('mirrors x and keeps names', () => {
    expect(mirrorX({ leftHeel: [10, 5] }, 100)).toEqual({ leftHeel: [90, 5] });
  });

  it('swaps left and right names', () => {
    expect(swapSides({ rightHeel: [1, 2], leftToe: [3, 4] })).toEqual({ leftHeel: [1, 2], rightToe: [3, 4] });
  });
});
