import { connection } from 'next/server';
import { SectionHeading } from '../_component';
import { AddClothesForm } from './AddClothesForm';

/** Shown only where the prep service runs (the booth laptop). */
export async function AddClothes() {
  await connection();
  if (!process.env.PREP_SERVICE_URL) return null;
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <SectionHeading step={1} title="Хувцас нэмэх" />
      <AddClothesForm />
    </section>
  );
}
