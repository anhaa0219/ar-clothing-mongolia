import { CATEGORY_TEMPLATES } from '@/lib/garments/categories';
import type { Garment, GarmentPoints } from '@/types/garment';
import type { EngineStats, Framing } from '@/types/tryon';
import { fitToBody } from './bodyFit';
import { followPoints } from './follow';
import { createFpsMeter } from './fps';
import { loadRegionSampler } from './partsImage';
import { hasVisiblePoints, toPixelLandmarks, toPosePoints, type Landmark } from './posePoints';
import { createPoseSmoother } from './poseSmoother';
import { createPoseTracker } from './poseTracker';
import { buildOutfitParts, type OutfitPart } from './outfitParts';
import { createRenderer } from './renderer';
import { skinVertices } from './skin';

export type TryOnEngine = { setOutfit(garments: Garment[]): Promise<void>; stop(): void };

type EngineOptions = { video: HTMLVideoElement; canvas: HTMLCanvasElement; onStats: (stats: EngineStats) => void };

type OutfitItem = { garment: Garment; parts: OutfitPart[]; displayed: GarmentPoints; opacity: number };

const FADE_MS = 200;
const STATS_EVERY_MS = 500;

/** Camera → pose → smoothing → skinning → WebGL. Runs outside React; reports stats twice a second. */
export async function createTryOnEngine({ video, canvas, onStats }: EngineOptions): Promise<TryOnEngine> {
  const renderer = createRenderer(canvas);
  const smoother = createPoseSmoother();
  const trackFps = createFpsMeter();
  const renderFps = createFpsMeter();
  const outfit = new Map<string, OutfitItem>();
  const loading = new Set<string>();
  let wantedIds = new Set<string>();
  let latest: Landmark[] | null = null;

  const tracker = await createPoseTracker(video, (raw, tMs) => {
    trackFps.tick(tMs);
    if (!raw) {
      latest = null;
      smoother.reset();
      return;
    }
    latest = smoother.smooth(toPixelLandmarks(raw, video.videoWidth, video.videoHeight), tMs);
  });

  let frame = 0;
  let stopped = false;
  let lastMs = performance.now();
  let lastStatsMs = 0;
  let size = { width: 0, height: 0 };

  function framing(): Framing {
    const items = [...outfit.values()];
    return items.some((item) => CATEGORY_TEMPLATES[item.garment.category].framing === 'full') ? 'full' : 'upper';
  }

  function drawFrame(now: number): void {
    if (stopped) return;
    if (video.videoWidth && (video.videoWidth !== size.width || video.videoHeight !== size.height)) {
      size = { width: video.videoWidth, height: video.videoHeight };
      renderer.resize(size.width, size.height);
    }
    const dt = Math.min(100, now - lastMs);
    lastMs = now;
    const pose = latest;
    const target = pose ? fitToBody(toPosePoints(pose)) : null;
    let allVisible = pose !== null;
    const items = [...outfit.values()].sort((a, b) => a.garment.layer - b.garment.layer);
    for (const item of items) {
      const visible = pose !== null && hasVisiblePoints(pose, item.garment.category);
      allVisible &&= visible;
      const step = dt / FADE_MS;
      item.opacity = Math.min(1, Math.max(0, item.opacity + (visible ? step : -step)));
      if (visible && target) item.displayed = followPoints(item.displayed, target, dt);
      const canDraw = item.opacity > 0 && Object.keys(item.displayed).length > 0;
      for (const part of item.parts) {
        if (canDraw) skinVertices(part.rig, part.poseFor(item.displayed), part.buffer);
        renderer.updateGarment(part.meshId, part.buffer, item.opacity);
      }
    }
    renderer.render();
    renderFps.tick(now);
    if (now - lastStatsMs >= STATS_EVERY_MS) {
      lastStatsMs = now;
      onStats({ renderFps: renderFps.fps(), trackFps: trackFps.fps(), tracking: allVisible ? 'ok' : 'lost', framing: framing() });
    }
    frame = requestAnimationFrame(drawFrame);
  }
  frame = requestAnimationFrame(drawFrame);

  async function addItem(garment: Garment): Promise<void> {
    loading.add(garment.id);
    try {
      const regionAt = await loadRegionSampler(garment.partsUrl);
      const parts = buildOutfitParts(garment, regionAt);
      await Promise.all(
        parts.map((part) => renderer.addGarment(part.meshId, part.rig.grid, garment.imageUrl, garment.layer, part.mirrorU)),
      );
      if (stopped || !wantedIds.has(garment.id)) {
        parts.forEach((part) => renderer.removeGarment(part.meshId));
        return;
      }
      outfit.set(garment.id, { garment, parts, displayed: {}, opacity: 0 });
    } catch (error) {
      console.error(`Could not load garment ${garment.id}`, error);
    } finally {
      loading.delete(garment.id);
    }
  }

  return {
    async setOutfit(garments) {
      wantedIds = new Set(garments.map((garment) => garment.id));
      for (const [id, item] of [...outfit.entries()]) {
        if (wantedIds.has(id)) continue;
        outfit.delete(id);
        item.parts.forEach((part) => renderer.removeGarment(part.meshId));
      }
      await Promise.all(garments.filter(({ id }) => !outfit.has(id) && !loading.has(id)).map(addItem));
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      tracker.stop();
      renderer.dispose();
    },
  };
}
