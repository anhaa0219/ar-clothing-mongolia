import type { Point } from '@/types/garment';

/** Corners in order P0, P1, P2, P3; u runs P0→P1, v runs P0→P3. */
export type Quad = [Point, Point, Point, Point];

export function bilinear(q: Quad, u: number, v: number): Point {
  const a = (1 - u) * (1 - v);
  const b = u * (1 - v);
  const c = u * v;
  const d = (1 - u) * v;
  return [
    a * q[0][0] + b * q[1][0] + c * q[2][0] + d * q[3][0],
    a * q[0][1] + b * q[1][1] + c * q[2][1] + d * q[3][1],
  ];
}

const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;
const outsideBy = (u: number, v: number) => Math.max(0, -u, u - 1) + Math.max(0, -v, v - 1);

/** Closed-form inverse of `bilinear`, also for points outside the quad (picks the root nearest the quad). */
export function invBilinear(q: Quad, p: Point): [number, number] {
  const [p0, p1, p2, p3] = q;
  const ex = p1[0] - p0[0], ey = p1[1] - p0[1];
  const fx = p3[0] - p0[0], fy = p3[1] - p0[1];
  const gx = p0[0] - p1[0] + p2[0] - p3[0], gy = p0[1] - p1[1] + p2[1] - p3[1];
  const hx = p[0] - p0[0], hy = p[1] - p0[1];

  const k2 = cross(gx, gy, fx, fy);
  const k1 = cross(ex, ey, fx, fy) + cross(hx, hy, gx, gy);
  const k0 = cross(hx, hy, ex, ey);

  const solveU = (v: number) => {
    const dx = ex + gx * v;
    const dy = ey + gy * v;
    return Math.abs(dx) >= Math.abs(dy) ? (hx - fx * v) / dx : (hy - fy * v) / dy;
  };

  // Numerically stable roots of k2·v² + k1·v + k0 = 0 (k2 = 0 when opposite edges are parallel).
  const w = Math.sqrt(Math.max(0, k1 * k1 - 4 * k0 * k2));
  const qRoot = -0.5 * (k1 + (k1 >= 0 ? w : -w));
  let best: [number, number] = [0, 0];
  let bestOutside = Infinity;
  for (const v of [k2 !== 0 ? qRoot / k2 : NaN, qRoot !== 0 ? k0 / qRoot : NaN]) {
    if (!Number.isFinite(v)) continue;
    const u = solveU(v);
    if (!Number.isFinite(u)) continue;
    const outside = outsideBy(u, v);
    if (outside < bestOutside) {
      best = [u, v];
      bestOutside = outside;
    }
  }
  return best;
}
