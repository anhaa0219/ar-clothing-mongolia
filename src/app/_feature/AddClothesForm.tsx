'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { Garment } from '@/types/garment';
import { GarmentPreview } from '../_component';

type Status =
  | { kind: 'idle' }
  | { kind: 'preparing' }
  | { kind: 'ready'; garment: Garment }
  | { kind: 'error'; message: string };

const CATEGORY_OPTIONS = [
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Pants/shorts' },
  { value: 'dress', label: 'Dress/skirt' },
  { value: 'shoes', label: 'Shoes/boots' },
];

const inputClass = 'rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700';

function readError(body: unknown): string {
  if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') return body.error;
  return 'Something went wrong. Try again.';
}

function readGarment(body: unknown): Garment | null {
  if (body && typeof body === 'object' && 'garment' in body) return body.garment as Garment;
  return null;
}

export function AddClothesForm() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function prepareGarment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: 'preparing' });
    try {
      const response = await fetch('/api/garments', { method: 'POST', body: new FormData(event.currentTarget) });
      const body: unknown = await response.json().catch(() => null);
      const garment = readGarment(body);
      if (!response.ok || !garment) {
        setStatus({ kind: 'error', message: readError(body) });
        return;
      }
      setStatus({ kind: 'ready', garment });
      router.refresh();
    } catch {
      setStatus({ kind: 'error', message: 'Something went wrong. Try again.' });
    }
  }

  const isPreparing = status.kind === 'preparing';
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_auto]">
      <form onSubmit={prepareGarment} className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-sm font-medium">Photo (front view, plain background)</span>
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp" capture="environment" required className={inputClass} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Name</span>
          <input type="text" name="name" maxLength={60} required placeholder="Blue tee" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Type</span>
          <select name="category" defaultValue="top" className={inputClass}>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Passcode</span>
          <input type="password" name="passcode" required autoComplete="off" className={inputClass} />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={isPreparing} className="w-full rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50">
            {isPreparing ? 'Preparing…' : 'Prepare'}
          </button>
        </div>
        <p role="status" aria-live="polite" className="text-sm sm:col-span-2">
          {status.kind === 'preparing' && 'Preparing… this takes 5–20 seconds'}
          {status.kind === 'ready' && 'Ready! Scroll down to try it on.'}
          {status.kind === 'error' && <span className="text-red-600">{status.message}</span>}
        </p>
      </form>
      {status.kind === 'ready' && <GarmentPreview garment={status.garment} />}
    </div>
  );
}
