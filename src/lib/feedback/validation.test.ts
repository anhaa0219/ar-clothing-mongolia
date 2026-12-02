import { describe, expect, it } from 'vitest';
import { feedbackSchema } from './validation';

const valid = {
  garmentId: '6f1c2d4e-8a5b-4c3d-9e2f-1a2b3c4d5e6f',
  rating: 4,
  lookedReal: 'somewhat',
  comment: 'Sleeves lagged a bit',
  deviceType: 'mobile',
  avgFps: 28,
};

describe('feedbackSchema', () => {
  it('accepts a valid answer', () => {
    expect(feedbackSchema.safeParse(valid).success).toBe(true);
    expect(feedbackSchema.safeParse({ ...valid, garmentId: null, avgFps: null }).success).toBe(true);
  });

  it('rejects ratings outside 1–5', () => {
    expect(feedbackSchema.safeParse({ ...valid, rating: 0 }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...valid, rating: 6 }).success).toBe(false);
  });

  it('rejects comments over 500 characters', () => {
    expect(feedbackSchema.safeParse({ ...valid, comment: 'a'.repeat(501) }).success).toBe(false);
  });

  it('turns a blank comment into undefined', () => {
    expect(feedbackSchema.parse({ ...valid, comment: '  ' }).comment).toBeUndefined();
  });
});
