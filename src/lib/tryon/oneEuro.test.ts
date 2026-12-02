import { describe, expect, it } from 'vitest';
import { OneEuroFilter } from './oneEuro';

const FRAME_MS = 1000 / 60;

describe('OneEuroFilter', () => {
  it('passes a constant through', () => {
    const f = new OneEuroFilter();
    for (let t = 0; t <= 1000; t += 16.7) expect(f.filter(50, t)).toBeCloseTo(50);
  });

  it('removes ±2 px jitter once settled', () => {
    const f = new OneEuroFilter();
    for (let i = 0; i < 120; i++) {
      const out = f.filter(50 + (i % 2 === 0 ? 2 : -2), i * FRAME_MS);
      if (i > 10) expect(Math.abs(out - 50)).toBeLessThanOrEqual(1);
    }
  });

  it('catches up with a jump within a second', () => {
    const f = new OneEuroFilter();
    for (let i = 0; i < 10; i++) f.filter(0, i * FRAME_MS);
    let out = 0;
    for (let i = 10; i < 70; i++) out = f.filter(100, i * FRAME_MS);
    expect(out).toBeGreaterThan(99);
  });

  it('starts over after reset', () => {
    const f = new OneEuroFilter();
    f.filter(0, 0);
    f.reset();
    expect(f.filter(80, 16)).toBe(80);
  });
});
