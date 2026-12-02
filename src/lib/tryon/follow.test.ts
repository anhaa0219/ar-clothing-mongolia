import { describe, expect, it } from 'vitest';
import { followPoints } from './follow';

describe('followPoints', () => {
  it('moves 1 - e^(-dt/tau) of the way', () => {
    expect(followPoints({ leftHip: [0, 0] }, { leftHip: [100, 0] }, 30, 30).leftHip![0]).toBeCloseTo(63.21, 1);
  });

  it('snaps new points and keeps points the target lost', () => {
    expect(followPoints({}, { leftHip: [5, 5] }, 16, 30).leftHip).toEqual([5, 5]);
    expect(followPoints({ leftKnee: [1, 2] }, {}, 16, 30).leftKnee).toEqual([1, 2]);
  });
});
