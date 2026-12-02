import { describe, expect, it } from 'vitest';
import { createFpsMeter } from './fps';

describe('createFpsMeter', () => {
  it('counts ticks in the last second', () => {
    const m = createFpsMeter();
    for (let i = 0; i < 60; i++) m.tick(i * 16.7);
    expect(m.fps()).toBe(60);
    m.tick(2500);
    expect(m.fps()).toBe(1);
  });
});
