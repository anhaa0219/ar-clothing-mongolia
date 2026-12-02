import type { BoneDef, RegionId } from '@/lib/garments/categories';
import type { Garment, Point } from '@/types/garment';
import { invBilinear, type Quad } from './bilinear';
import { bonesFor } from './bones';
import { buildGrid, type Grid } from './grid';
import { computeInfluences, NO_BONE, SLOTS, type Influences } from './weights';

/** `local` holds 2 floats per vertex per slot: (t, s) for a segment bone, (u, v) for a quad bone. */
export interface SkinRig {
  garment: Garment;
  grid: Grid;
  bones: BoneDef[];
  influences: Influences;
  local: Float32Array;
}

function segmentLocal(p: Point, a: Point, b: Point): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  const [ux, uy] = length < 1e-6 ? [1, 0] : [dx / length, dy / length];
  const along = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy;
  const across = (p[0] - a[0]) * -uy + (p[1] - a[1]) * ux;
  return [length < 1e-6 ? 0 : along / length, across];
}

export function buildRig(garment: Garment, regionAt: (x: number, y: number) => RegionId, cols?: number, rows?: number): SkinRig {
  const grid = buildGrid(garment.width, garment.height, cols, rows);
  const bones = bonesFor(garment.category, garment.points);
  const influences = computeInfluences(grid.positions, regionAt, bones, garment.points, garment.width);
  const count = grid.positions.length / 3;
  const local = new Float32Array(count * SLOTS * 2);

  for (let v = 0; v < count; v++) {
    const p: Point = [grid.positions[v * 3], grid.positions[v * 3 + 1]];
    for (let k = 0; k < SLOTS; k++) {
      const slot = v * SLOTS + k;
      const boneIndex = influences.boneIdx[slot];
      if (boneIndex === NO_BONE) continue;
      const bone = bones[boneIndex];
      const corners = bone.points.map((name) => garment.points[name]!);
      const coords = bone.kind === 'quad' ? invBilinear(corners as Quad, p) : segmentLocal(p, corners[0], corners[1]);
      local.set(coords, slot * 2);
    }
  }
  return { garment, grid, bones, influences, local };
}
