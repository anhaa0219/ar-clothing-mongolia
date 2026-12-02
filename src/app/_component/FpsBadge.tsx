type FpsBadgeProps = { renderFps: number; trackFps: number };

export function FpsBadge({ renderFps, trackFps }: FpsBadgeProps) {
  return (
    <span className="rounded-full bg-black/60 px-2.5 py-1 font-mono text-xs text-white">
      fps {renderFps} · tracking {trackFps}
    </span>
  );
}
