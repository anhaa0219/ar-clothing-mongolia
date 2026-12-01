# Task 9: Live Try-On Section (end of P0)

Read `00-overview.md` first. Needs Tasks 1, 5 (`listReadyGarments`), 7 and 8. The final check needs a
ready garment, which comes from Tasks 4–6.

### Task 9: Camera, tracker, renderer and engine wired into the page

**Files:**
- Create:
  - `src/lib/tryon/mediapipe.ts`, `poseTracker.ts`, `partsImage.ts`, `renderer.ts`, `engine.ts`
  - `src/app/_feature/LiveTryOn.tsx`, `TryOnStage.tsx`
  - `src/app/_component/GarmentStrip.tsx`, `FpsBadge.tsx`, `TrackingHint.tsx`
- Modify: both `index.ts` barrels, and `src/app/page.tsx` (add the try-on section under Add Clothes)
- Test: `src/lib/tryon/mediapipe.test.ts`

**Interfaces:**
- Consumes:
  - Task 7: `toPixelLandmarks`, `createPoseSmoother`, `toPosePoints`, `hasVisiblePoints`, `followPoints`, `createFpsMeter`
  - Task 8: `buildRig`, `skinVertices`, `Grid`
  - Task 5: `listReadyGarments`
  - Task 1: `CATEGORY_TEMPLATES`
- Produces:
  - `mediapipe.ts`:
    - `MEDIAPIPE_VERSION`: the exact installed version
    - `MEDIAPIPE_WASM_URL` = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`
    - `POSE_MODEL_URL` = `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`
  - `createPoseTracker(video, onPose: (raw: { x: number; y: number; visibility?: number }[] | null, tMs: number) => void): Promise<{ stop(): void }>`
    - Uses `PoseLandmarker`: VIDEO mode, `numPoses: 1`, `delegate: 'GPU'`, retrying once with `'CPU'` if creation throws.
    - Calls `detectForVideo` once per new frame through `video.requestVideoFrameCallback`. The fallback is `requestAnimationFrame` plus a `currentTime` change check.
  - `loadRegionSampler(url: string): Promise<(x: number, y: number) => RegionId>`
    - fetch → `createImageBitmap` → `OffscreenCanvas` (falls back to a DOM canvas) → `getImageData`
    - returns `round(value / 36)`, with x and y clamped to the image
  - `createRenderer(canvas): Renderer`
    - `resize(w: number, h: number): void`
    - `addGarment(id: string, grid: Grid, imageUrl: string, layer: number, mirrorU?: boolean): Promise<void>`
    - `updateGarment(id: string, positions: Float32Array, opacity: number): void`
    - `removeGarment(id: string): void` · `render(): void` · `dispose(): void`
  - `createTryOnEngine({ video, canvas, onStats }): Promise<TryOnEngine>`
    - `TryOnEngine = { setOutfit(garments: Garment[]): Promise<void>; stop(): void }`
    - `EngineStats = { renderFps: number; trackFps: number; tracking: 'ok' | 'lost'; framing: 'upper' | 'full' }`
  - `LiveTryOn()`: a server component. It awaits `connection()` and `listReadyGarments()`, then renders `<TryOnStage garments={…} />`.
  - `TryOnStage({ garments }: { garments: Garment[] })`: a client component
  - `GarmentStrip({ garments, selectedIds, onToggle })` · `FpsBadge({ renderFps, trackFps })` · `TrackingHint({ tracking, framing })`

**Renderer (Three.js):**
- `WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })`, with `setPixelRatio(Math.min(devicePixelRatio, 2))` and `setSize(w, h, false)`.
- `OrthographicCamera(0, w, 0, h, -10, 10)`: 1 unit is 1 video pixel, y down.
- Each garment is a `Mesh(BufferGeometry, MeshBasicMaterial({ map, transparent: true, side: DoubleSide, depthTest: false }))` with `renderOrder = layer`.
  - The position attribute uses `DynamicDrawUsage`.
  - The texture loads with `crossOrigin = 'anonymous'` and `colorSpace = SRGBColorSpace`.

**Engine loop:**
- **Tracker callback:**
  1. `toPixelLandmarks(raw, video.videoWidth, video.videoHeight)` → `smoother.smooth`
  2. Store the result in a closure variable `latest` (`null` when there's no pose) and tick `trackFps`.
- **rAF loop**, for each outfit garment in layer order:
  1. `visible = latest && hasVisiblePoints(latest, category)`
  2. Opacity eases toward 1 or 0 over about 200 ms.
  3. `displayed = followPoints(displayed, toPosePoints(latest), dt)`
  4. `skinVertices(rig, displayed, buffer)`
  5. `renderer.updateGarment`
  6. After all garments: `renderer.render()` and tick `renderFps`.
- Call `onStats` every 500 ms.
- `framing` is `'full'` if any outfit garment's template framing is `'full'`.
- `setOutfit` builds rigs with `loadRegionSampler(partsUrl)` and `buildRig`, adds new meshes, and removes deselected ones.

**Stage markup:**
- The outer box is `relative`.
- Inside it, a div with `-scale-x-100` holds `<video playsInline muted>` and `<canvas>`, both `absolute inset-0 h-full w-full object-cover`.
- Hints and the FPS badge sit outside the mirrored div.
- The camera opens with `getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })`. On `NotAllowedError`, show the camera-blocked copy.
- Selection is one garment per category: clicking toggles it, and a new item replaces the old one of the same category.
- On unmount: stop the tracks and call `engine.stop()`.

- [ ] **Step 1: Write the failing test** (`mediapipe.test.ts`)

```ts
const installed = JSON.parse(readFileSync('node_modules/@mediapipe/tasks-vision/package.json', 'utf8')).version;
const declared = JSON.parse(readFileSync('package.json', 'utf8')).dependencies['@mediapipe/tasks-vision'];
expect(MEDIAPIPE_VERSION).toBe(installed);
expect(declared).toBe(installed); // pinned exactly, so the WASM URL always matches the JS package
expect(MEDIAPIPE_WASM_URL).toContain(`@${installed}/wasm`);
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm test -- mediapipe`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Implement** the lib files, then the components. Add `<Suspense fallback={<p>Loading clothes…</p>}><LiveTryOn /></Suspense>` to `page.tsx`.

- [ ] **Step 4: Verify the build**

Run: `npm test && npm run lint && npm run typecheck && npm run build`
Expected: all PASS, and no blocking-route warning.

- [ ] **Step 5: Manual check on the laptop in Chrome** (`npm run dev`, with at least one ready top)

1. Select the top. Expected: the garment sits on your body, and the badge shows render ≥ 55 fps and tracking ≥ 25 fps.
2. Bend your left arm 90°. Expected: the sleeve bends at the elbow with no visible seam. Raise both arms: the sleeves follow.
3. Turn sideways. Expected: nothing flies off-screen or flickers.
4. Walk out of frame. Expected: the garment fades out and "Step back so your shoulders are visible" appears.
5. In the React DevTools Profiler, idle in frame for 10 s. Expected: `TryOnStage` commits at most twice per second.
6. Block the camera in site settings and reload. Expected: the camera-blocked copy appears.

- [ ] **Step 6: Commit**: `git add -A && git commit -m "feat: add live AR try-on section"`
