import Image from 'next/image';
import type { Garment } from '@/types/garment';

type GarmentPreviewProps = { garment: Garment };

/** The prepared garment with a dot on each bend point (points may sit outside the image). */
export function GarmentPreview({ garment }: GarmentPreviewProps) {
  const points = Object.entries(garment.points);
  return (
    <figure className="flex flex-col items-center gap-2">
      <div className="relative w-full max-w-xs overflow-visible rounded-lg bg-zinc-100 p-0 dark:bg-zinc-900">
        <Image
          src={garment.imageUrl}
          alt={garment.name}
          width={garment.width}
          height={garment.height}
          className="h-auto w-full"
        />
        {points.map(([name, point]) => (
          <span
            key={name}
            title={name}
            className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 ring-2 ring-white"
            style={{ left: `${(point[0] / garment.width) * 100}%`, top: `${(point[1] / garment.height) * 100}%` }}
          />
        ))}
      </div>
      <figcaption className="text-sm text-zinc-500">
        {garment.name} · {points.length} нугалах цэг
      </figcaption>
    </figure>
  );
}
