# Tasks 7–8: Try-On Core (pure TypeScript, no browser APIs)

Read `00-overview.md` first. Needs Task 1 only. All files live in `src/lib/tryon/`, with tests next to them.

### Task 7: Pose smoothing, points, follow and FPS

**Files:**
- Create: `oneEuro.ts`, `poseSmoother.ts`, `posePoints.ts`, `follow.ts`, `fps.ts`
- Test: `oneEuro.test.ts`, `poseSmoother.test.ts`, `posePoints.test.ts`, `follow.test.ts`, `fps.test.ts`

**Interfaces:**
- Consumes: `LANDMARK_INDEX`, `CATEGORY_TEMPLATES` (Task 1).
- Produces:
  - `interface Landmark { x: number; y: number; visibility: number }`: pixel units
  - `class OneEuroFilter`:
    - `constructor(opts?: { minCutoff?: number; beta?: number; dCutoff?: number })`, defaults 1.0, 0.02, 1.0
    - `filter(value: number, tMs: number): number`
    - `reset(): void`
  - `createPoseSmoother(): { smooth(lms: Landmark[], tMs: number): Landmark[]; reset(): void }`: one filter each for x and y per landmark. Visibility passes through unchanged.
  - `toPixelLandmarks(raw: { x: number; y: number; visibility?: number }[], w: number, h: number): Landmark[]`: a missing visibility becomes 0
  - `toPosePoints(lms: Landmark[]): GarmentPoints`: every `PointName`, taken through `LANDMARK_INDEX`
  - `hasVisiblePoints(lms: Landmark[], category: GarmentCategory): boolean`: every `visible` point has visibility ≥ 0.5
  - `followPoints(displayed: GarmentPoints, target: GarmentPoints, dtMs: number, tauMs = 30): GarmentPoints`
    - each point moves `1 − exp(−dt/τ)` of the way toward the target
    - a point missing from `displayed` snaps to the target; a point missing from `target` keeps its displayed value
  - `createFpsMeter(): { tick(tMs: number): void; fps(): number }`: counts ticks in the last 1000 ms

- [ ] **Step 1: Write the failing tests**

```ts
// oneEuro.test.ts
const f = new OneEuroFilter();
for (let t = 0; t <= 1000; t += 16.7) expect(f.filter(50, t)).toBeCloseTo(50);
// jitter of ±2 around 50 at 60 Hz stays within ±1 once settled (i > 10)
// a jump from 0 to 100: after 1 s of 60 Hz samples the output is > 99

// posePoints.test.ts
const px = toPixelLandmarks(raw({ 11: { x: 0.5, y: 0.25, visibility: 0.9 } }), 1280, 720);
expect(px[11]).toEqual({ x: 640, y: 180, visibility: 0.9 });
expect(toPosePoints(px).leftShoulder).toEqual([640, 180]);
// Review Focus 1: wrists off-frame keep the top visible
const l = allVisible(); l[15].visibility = 0.1; l[16].visibility = 0.1;
expect(hasVisiblePoints(l, 'top')).toBe(true);
l[24].visibility = 0.3;
expect(hasVisiblePoints(l, 'top')).toBe(false);

// follow.test.ts
expect(followPoints({ leftHip: [0, 0] }, { leftHip: [100, 0] }, 30, 30).leftHip![0]).toBeCloseTo(63.21, 1);
expect(followPoints({}, { leftHip: [5, 5] }, 16, 30).leftHip).toEqual([5, 5]);

// fps.test.ts
const m = createFpsMeter(); for (let i = 0; i < 60; i++) m.tick(i * 16.7); expect(m.fps()).toBe(60);

// poseSmoother.test.ts
// 33 constant landmarks stay constant; visibility is unchanged
```

- [ ] **Step 2: Run them to verify they fail**: `npm test -- tryon`. Expected: FAIL, because the modules are missing.

- [ ] **Step 3: Implement** the files. `OneEuroFilter` is the standard One Euro filter (Casiez et al. 2012): `alpha = 1 / (1 + τ/Te)` with `τ = 1 / (2π·cutoff)`, and `cutoff = minCutoff + beta·|dx̂|`.

- [ ] **Step 4: Verify**: `npm test && npm run lint`. Expected: all PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: add pose smoothing and point helpers"`

### Task 8: Garment grid and skinning

**Files:**
- Create: `bilinear.ts`, `grid.ts`, `bones.ts`, `weights.ts`, `rig.ts`, `skin.ts`
- Test: `bilinear.test.ts`, `grid.test.ts`, `bones.test.ts`, `weights.test.ts`, `skin.test.ts`, and `fixtures.ts` (the tee and pants rigs below)

**Interfaces:**
- Consumes: `CATEGORY_TEMPLATES`, `REGION_BONES`, `RegionId`, `BoneDef`, `Garment` (Task 1).
- Produces:
  - `type Quad = [Point, Point, Point, Point]`
  - `bilinear(q: Quad, u: number, v: number): Point` with `q(u,v) = (1−u)(1−v)P0 + u(1−v)P1 + uvP2 + (1−u)vP3`
  - `invBilinear(q: Quad, p: Point): [number, number]`: closed form. It must also work for points outside the quad.
  - `interface Grid { positions: Float32Array; uvs: Float32Array; indices: Uint32Array }`
  - `buildGrid(width, height, cols = 30, rows = 40): Grid`
    - positions are xyz with z = 0, in image pixels; `uv = (x/width, 1 − y/height)`
    - row-major order, 2 triangles per cell
  - `bonesFor(category, points: GarmentPoints): BoneDef[]`: the template's bones whose points all exist, in template order
  - `distanceToBone(p: Point, bone: BoneDef, points: GarmentPoints): number`: distance to the segment, or 0 inside a quad and the distance to its edges outside
  - `interface Influences { boneIdx: Uint8Array; weights: Float32Array }`: 3 slots per vertex; unused slots have `boneIdx` 255 and weight 0
  - `computeInfluences(positions, regionAt: (x: number, y: number) => RegionId, bones, points, width): Influences`
  - `interface SkinRig { garment: Garment; grid: Grid; bones: BoneDef[]; influences: Influences; local: Float32Array }`
    - `local` holds 2 floats per vertex per slot
  - `buildRig(garment: Garment, regionAt, cols?: number, rows?: number): SkinRig`
  - `skinVertices(rig: SkinRig, pose: GarmentPoints, out: Float32Array): void`
    - writes xyz into `out`, which has the same length as `grid.positions`

**Weights** (`computeInfluences`):
1. The candidate bones are `REGION_BONES[regionAt(vertex)]` ∩ `bones`. If the intersection is empty, use all bones.
2. `w = 1 / (distanceToBone + eps)^4` with `eps = 0.03 × width`.
3. Keep the 3 largest weights and normalise them to sum to 1.

**Local coordinates** (`buildRig`):
- Segment bone A→B: `û = (B−A)/|B−A|`, `n̂ = (−û.y, û.x)`, `t = ((v−A)·û)/|B−A|`, `s = (v−A)·n̂`.
- Quad bone: `(u, v) = invBilinear(restQuad, v)`.

**Skinning** (`skinVertices`), per frame:
1. `scale = |pose[wp0] − pose[wp1]| / |rest[wp0] − rest[wp1]|` for the category's `widthPair`. With no widthPair, use each segment's `|B'−A'| / |B−A|`.
2. Segment: `p = A' + t·(B'−A') + s·scale·n̂'`. If `|B'−A'| < 1e-6`, use the rest `û` for `n̂'`.
3. Quad: `p = bilinear(poseQuad, u, v)`.
4. Output `Σ wₖ·pₖ`.

- [ ] **Step 1: Write the failing tests**

`fixtures.ts`:
- `TEE`, 400 × 300 px: LS [260,60], RS [140,60], LE [330,120], RE [70,120], LW [390,180], RW [10,180], LH [250,290], RH [150,290]. `teeRegionAt`: x 140–260 → torso; x > 260 and y < 150 → leftSleeve; x < 140 and y < 150 → rightSleeve; otherwise none.
- `PANTS`, 300 × 500 px: LH [200,20], RH [100,20], LK [210,250], RK [90,250], LA [215,480], RA [85,480]. `pantsRegionAt`: x ≥ 150 → leftLeg, otherwise rightLeg.

```ts
const skew: Quad = [[0, 0], [10, 2], [12, 12], [1, 9]];
for (const [u, v] of [[0.3, 0.7], [1.2, -0.1]]) {
  const [iu, iv] = invBilinear(skew, bilinear(skew, u, v));
  expect(iu).toBeCloseTo(u, 5); expect(iv).toBeCloseTo(v, 5);
}
const g = buildGrid(100, 200, 2, 4);
expect(g.positions.length / 3).toBe(15); expect(g.indices.length).toBe(48);
expect([...g.uvs.slice(0, 2)]).toEqual([0, 1]);
expect(bonesFor('top', TEE.points).map((b) => b.name))
  .toEqual(['torso', 'leftUpperArm', 'leftForearm', 'rightUpperArm', 'rightForearm']);
expect(bonesFor('top', withoutArms(TEE.points)).map((b) => b.name)).toEqual(['torso']);   // Review Focus 2
// weights: a torso-region vertex has only torso (weight 1); a vertex at LE has upper arm and forearm both > 0.2;
// every vertex's weights sum to 1 (±1e-5)

// skin.test.ts
const rig = buildRig(TEE, teeRegionAt); const out = new Float32Array(rig.grid.positions.length);
skinVertices(rig, TEE.points, out);
expect(maxAbsDiff(out, rig.grid.positions)).toBeLessThan(1e-3);       // identity pose
skinVertices(rig, shift(TEE.points, 100, 50), out);                    // every vertex moves by (100, 50)
skinVertices(rig, rotateForearm90(TEE.points), out);                   // the vertex nearest rest LW ends within 3 px of posed LW
skinVertices(rig, { ...TEE.points, leftElbow: TEE.points.leftShoulder }, out);
expect(out.every(Number.isFinite)).toBe(true);                         // Review Focus 4
// PANTS: the identity pose reproduces the rest positions
```

- [ ] **Step 2: Run them to verify they fail**: `npm test -- tryon`. Expected: FAIL, because the modules are missing.

- [ ] **Step 3: Implement** the files above. Every function stays allocation-free inside `skinVertices`.

- [ ] **Step 4: Verify**: `npm test && npm run lint && npm run typecheck`. Expected: all PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: add garment grid and skinning"`
