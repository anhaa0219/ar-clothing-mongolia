import { describe, expect, it } from 'vitest';
import { hasVisiblePoints, toPixelLandmarks, toPosePoints, type Landmark } from './posePoints';

type Raw = { x: number; y: number; visibility?: number };
const raw = (overrides: Record<number, Raw>): Raw[] =>
  Array.from({ length: 33 }, (_, i) => overrides[i] ?? { x: 0, y: 0 });
const allVisible = (): Landmark[] => Array.from({ length: 33 }, () => ({ x: 1, y: 1, visibility: 1 }));

describe('pose points', () => {
  it('converts to pixels and points', () => {
    const px = toPixelLandmarks(raw({ 11: { x: 0.5, y: 0.25, visibility: 0.9 } }), 1280, 720);
    expect(px[11]).toEqual({ x: 640, y: 180, visibility: 0.9 });
    expect(px[0].visibility).toBe(0);
    expect(toPosePoints(px).leftShoulder).toEqual([640, 180]);
  });

  it('keeps a top visible with wrists off-frame', () => { // Review Focus 1
    const l = allVisible();
    l[15].visibility = 0.1;
    l[16].visibility = 0.1;
    expect(hasVisiblePoints(l, 'top')).toBe(true);
    l[24].visibility = 0.3;
    expect(hasVisiblePoints(l, 'top')).toBe(false);
  });
});
