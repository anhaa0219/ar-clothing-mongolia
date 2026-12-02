import type { Framing, TrackingState } from '@/types/tryon';

type TrackingHintProps = { tracking: TrackingState; framing: Framing };

const HINTS: Record<Framing, string> = {
  upper: 'Step back so your shoulders are visible',
  full: 'Step back so your whole body is visible',
};

export function TrackingHint({ tracking, framing }: TrackingHintProps) {
  if (tracking === 'ok') return null;
  return (
    <p role="status" className="rounded-xl bg-black/70 px-4 py-2 text-center text-sm font-medium text-white">
      {HINTS[framing]}
    </p>
  );
}
