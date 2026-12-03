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
      <SectionHeading step={2} title="Өмсөж үзэх (шууд)" />
      {loadFailed && <p className="text-sm text-red-600">Хувцаснуудыг одоогоор ачаалж чадсангүй. Хуудсаа дахин ачаална уу.</p>}
      <TryOnStage garments={garments} />
    </section>
  );
}
