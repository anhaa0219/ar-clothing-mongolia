import { connection } from 'next/server';
import { listReadyGarments } from '@/lib/garments/repo';
import type { Garment } from '@/types/garment';
import { SectionHeading } from '../_component';
import { TryOnStage } from './TryOnStage';

async function loadGarments(): Promise<{ garments: Garment[]; loadFailed: boolean }> {
  try {
    return { garments: await listReadyGarments(), loadFailed: false };
  } catch (error) {
    console.error('Could not load ready garments', error);
    return { garments: [], loadFailed: true };
  }
}

export async function LiveTryOn() {
  await connection();
  const { garments, loadFailed } = await loadGarments();
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading step={2} title="Try it on (live)" />
      {loadFailed && <p className="text-sm text-red-600">Clothes could not load right now. Refresh to try again.</p>}
      <TryOnStage garments={garments} />
    </section>
  );
}
