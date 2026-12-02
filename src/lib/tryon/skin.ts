import { CATEGORY_TEMPLATES } from '@/lib/garments/categories';
import type { GarmentPoints, Point, PointName } from '@/types/garment';
import type { SkinRig } from './rig';
import { NO_BONE, SLOTS } from './weights';

const STRIDE = 8; // per bone: segment [ax, ay, dx, dy, nx, ny, scale, -] · quad [x0, y0, … x3, y3]
const boneState = new WeakMap<SkinRig, Float64Array>();

function widthPairScale(rig: SkinRig, pose: GarmentPoints): number | null {
  const pair = CATEGORY_TEMPLATES[rig.garment.category].widthPair;
  if (!pair) return null;
  const [r0, r1, p0, p1] = [rig.garment.points[pair[0]], rig.garment.points[pair[1]], pose[pair[0]], pose[pair[1]]];
  if (!r0 || !r1 || !p0 || !p1) return null;
  const restLength = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]);
  return restLength < 1e-6 ? null : Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / restLength;
}

function posed(rig: SkinRig, pose: GarmentPoints, name: PointName): Point {
  return pose[name] ?? rig.garment.points[name]!;
}

function updateBoneState(rig: SkinRig, pose: GarmentPoints, state: Float64Array): void {
  const widthScale = widthPairScale(rig, pose);
  rig.bones.forEach((bone, b) => {
    const o = b * STRIDE;
    if (bone.kind === 'quad') {
      bone.points.forEach((name, k) => state.set(posed(rig, pose, name), o + k * 2));
      return;
    }
    const [a, end] = [posed(rig, pose, bone.points[0]), posed(rig, pose, bone.points[1])];
    const [restA, restB] = [rig.garment.points[bone.points[0]]!, rig.garment.points[bone.points[1]]!];
    const dx = end[0] - a[0];
    const dy = end[1] - a[1];
    const length = Math.hypot(dx, dy);
    const restLength = Math.hypot(restB[0] - restA[0], restB[1] - restA[1]);
    // A collapsed limb keeps its rest direction for the sideways offset.
    const [ux, uy] = length >= 1e-6 ? [dx / length, dy / length]
      : restLength >= 1e-6 ? [(restB[0] - restA[0]) / restLength, (restB[1] - restA[1]) / restLength] : [1, 0];
    const scale = widthScale ?? (restLength >= 1e-6 ? length / restLength : 1);
    state[o] = a[0]; state[o + 1] = a[1]; state[o + 2] = dx; state[o + 3] = dy;
    state[o + 4] = -uy; state[o + 5] = ux; state[o + 6] = scale;
  });
}

/** Writes the posed vertex positions (xyz) into `out`. No allocation per vertex. */
export function skinVertices(rig: SkinRig, pose: GarmentPoints, out: Float32Array): void {
  let state = boneState.get(rig);
  if (!state) {
    state = new Float64Array(rig.bones.length * STRIDE);
    boneState.set(rig, state);
  }
  updateBoneState(rig, pose, state);
  const { boneIdx, weights } = rig.influences;
  const { local, bones } = rig;
  const count = out.length / 3;
  for (let v = 0; v < count; v++) {
    let x = 0;
    let y = 0;
    for (let k = 0; k < SLOTS; k++) {
      const slot = v * SLOTS + k;
      const b = boneIdx[slot];
      if (b === NO_BONE) continue;
      const w = weights[slot];
      const l0 = local[slot * 2];
      const l1 = local[slot * 2 + 1];
      const o = b * STRIDE;
      if (bones[b].kind === 'quad') {
        const c0 = (1 - l0) * (1 - l1), c1 = l0 * (1 - l1), c2 = l0 * l1, c3 = (1 - l0) * l1;
        x += w * (c0 * state[o] + c1 * state[o + 2] + c2 * state[o + 4] + c3 * state[o + 6]);
        y += w * (c0 * state[o + 1] + c1 * state[o + 3] + c2 * state[o + 5] + c3 * state[o + 7]);
      } else {
        const s = l1 * state[o + 6];
        x += w * (state[o] + l0 * state[o + 2] + s * state[o + 4]);
        y += w * (state[o + 1] + l0 * state[o + 3] + s * state[o + 5]);
      }
    }
    out[v * 3] = x;
    out[v * 3 + 1] = y;
    out[v * 3 + 2] = 0;
  }
}
