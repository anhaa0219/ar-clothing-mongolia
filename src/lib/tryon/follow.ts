import type { GarmentPoints, PointName } from '@/types/garment';

/** Eases displayed points toward the target: each moves 1 − e^(−dt/τ) of the way. */
export function followPoints(displayed: GarmentPoints, target: GarmentPoints, dtMs: number, tauMs = 30): GarmentPoints {
  const k = 1 - Math.exp(-dtMs / tauMs);
  const next: GarmentPoints = { ...displayed };
  for (const name of Object.keys(target) as PointName[]) {
    const to = target[name];
    if (!to) continue;
    const from = displayed[name];
    next[name] = from ? [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k] : [to[0], to[1]];
  }
  return next;
}
