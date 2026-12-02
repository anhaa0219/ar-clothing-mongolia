import Image from 'next/image';
import type { Garment } from '@/types/garment';

type GarmentStripProps = {
  garments: Garment[];
  selectedIds: string[];
  onToggle: (garment: Garment) => void;
};

export function GarmentStrip({ garments, selectedIds, onToggle }: GarmentStripProps) {
  if (garments.length === 0) {
    return <p className="text-sm text-zinc-500">No clothes yet. Add one above.</p>;
  }
  return (
    <ul className="flex gap-3 overflow-x-auto pb-1 md:max-h-[34rem] md:flex-col md:overflow-x-visible md:overflow-y-auto md:pb-0">
      {garments.map((garment, index) => {
        const isSelected = selectedIds.includes(garment.id);
        return (
          <li key={garment.id} className="shrink-0">
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(garment)}
              className={`flex w-24 flex-col items-center gap-1 rounded-xl border-2 p-2 text-xs ${
                isSelected ? 'border-foreground bg-zinc-100 dark:bg-zinc-900' : 'border-transparent'
              }`}
            >
              <Image
                src={garment.imageUrl}
                alt=""
                width={72}
                height={72}
                loading={index < 4 ? 'eager' : 'lazy'}
                className="size-18 object-contain"
              />
              <span className="line-clamp-1">{garment.name}</span>
              {garment.category === 'shoes' && (
                <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-medium text-amber-900">Experimental</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
