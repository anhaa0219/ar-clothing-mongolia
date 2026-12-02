import { OneEuroFilter } from './oneEuro';
import type { Landmark } from './posePoints';

/** One filter for x and one for y per landmark. Visibility passes through. */
export function createPoseSmoother() {
  const filters: { x: OneEuroFilter; y: OneEuroFilter }[] = [];

  function smooth(landmarks: Landmark[], tMs: number): Landmark[] {
    return landmarks.map((lm, i) => {
      filters[i] ??= { x: new OneEuroFilter(), y: new OneEuroFilter() };
      return { x: filters[i].x.filter(lm.x, tMs), y: filters[i].y.filter(lm.y, tMs), visibility: lm.visibility };
    });
  }

  function reset(): void {
    for (const filter of filters) {
      filter.x.reset();
      filter.y.reset();
    }
  }

  return { smooth, reset };
}
