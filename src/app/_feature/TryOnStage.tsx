'use client';

import { useEffect, useRef, useState } from 'react';
import type { TryOnEngine } from '@/lib/tryon/engine';
import { startTryOnSession } from '@/lib/tryon/startSession';
import type { Garment } from '@/types/garment';
import type { EngineStats } from '@/types/tryon';
import { FpsBadge, GarmentStrip, TrackingHint } from '../_component';
import { FeedbackSheet } from './FeedbackSheet';

const CAMERA_BLOCKED = 'Camera is blocked. Allow camera access in your browser settings.';
const START_FAILED = 'The camera could not start. Reload the page to try again.';

type TryOnStageProps = { garments: Garment[] };

export function TryOnStage({ garments }: TryOnStageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<TryOnEngine | null>(null);
  const outfitRef = useRef<Garment[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => garments.slice(0, 1).map((garment) => garment.id));
  const [stats, setStats] = useState<EngineStats | null>(null);
  const [fpsTotals, setFpsTotals] = useState({ sum: 0, count: 0 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const outfit = garments.filter((garment) => selectedIds.includes(garment.id));
    outfitRef.current = outfit;
    void engineRef.current?.setOutfit(outfit);
  }, [garments, selectedIds]);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    // Runs twice a second; both updates land in one render.
    const handleStats = (next: EngineStats) => {
      setStats(next);
      if (next.trackFps > 0) setFpsTotals((totals) => ({ sum: totals.sum + next.trackFps, count: totals.count + 1 }));
    };
    const cancel = startTryOnSession({
      openCamera: () =>
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        }),
      attachCamera: async (stream) => {
        video.srcObject = stream;
        await video.play();
      },
      startEngine: async () => {
        const { createTryOnEngine } = await import('@/lib/tryon/engine');
        return createTryOnEngine({ video, canvas, onStats: handleStats });
      },
      onReady: (engine) => {
        engineRef.current = engine;
        void engine.setOutfit(outfitRef.current);
      },
      onError: (startError) => {
        console.error('Live try-on could not start', startError);
        const blocked = startError instanceof DOMException && startError.name === 'NotAllowedError';
        setError(blocked ? CAMERA_BLOCKED : START_FAILED);
      },
    });
    return () => {
      cancel();
      engineRef.current = null;
    };
  }, []);

  function toggleGarment(garment: Garment) {
    setSelectedIds((ids) => {
      if (ids.includes(garment.id)) return ids.filter((id) => id !== garment.id);
      const sameCategory = new Set(garments.filter((g) => g.category === garment.category).map((g) => g.id));
      return [...ids.filter((id) => !sameCategory.has(id)), garment.id];
    });
  }

  const avgFps = fpsTotals.count > 0 ? Math.round(fpsTotals.sum / fpsTotals.count) : null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-zinc-900 md:aspect-video md:flex-1">
          <div className="absolute inset-0 -scale-x-100">
            <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="absolute left-3 top-3">
            {stats && <FpsBadge renderFps={stats.renderFps} trackFps={stats.trackFps} />}
          </div>
          <div className="absolute inset-x-3 bottom-3 flex justify-center">
            {error ? (
              <p role="alert" className="rounded-xl bg-red-700/90 px-4 py-2 text-center text-sm font-medium text-white">
                {error}
              </p>
            ) : (
              stats && <TrackingHint tracking={stats.tracking} framing={stats.framing} />
            )}
          </div>
        </div>
        <div className="md:w-28">
          <GarmentStrip garments={garments} selectedIds={selectedIds} onToggle={toggleGarment} />
        </div>
      </div>
      <FeedbackSheet garmentId={selectedIds.at(-1) ?? null} avgFps={avgFps} />
    </div>
  );
}
