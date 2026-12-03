import type { Garment, GarmentCategory } from '@/types/garment';
import { CATEGORY_TEMPLATES } from './categories';
import type { PrepResult } from './prepClient';
import type { ReadyData } from './repo';
import type { UploadInput } from './validation';

export type CreateGarmentDeps = {
  requestPrep: (image: File, category: GarmentCategory) => Promise<PrepResult>;
  upload: (path: string, data: Blob | Uint8Array, contentType: string) => Promise<string>;
  insertProcessing: (row: { name: string; category: GarmentCategory; layer: number }) => Promise<string>;
  markReady: (id: string, data: ReadyData) => Promise<Garment>;
  markFailed: (id: string) => Promise<void>;
};

export type CreateGarmentResult = { ok: true; garment: Garment } | { ok: false; error: string };

export const PREP_FAILED_MESSAGE = 'Энгийн дэвсгэр дээр илүү тод зураг авна уу';

const EXTENSION: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Saves the photo, prepares it, stores the results and marks the garment ready (or failed). */
export async function createGarment(input: UploadInput, deps: CreateGarmentDeps): Promise<CreateGarmentResult> {
  let id: string | null = null;
  try {
    const layer = CATEGORY_TEMPLATES[input.category].layer;
    id = await deps.insertProcessing({ name: input.name, category: input.category, layer });
    const extension = EXTENSION[input.image.type] ?? 'jpg';
    const originalUrl = await deps.upload(`${id}/original.${extension}`, input.image, input.image.type);
    const prep = await deps.requestPrep(input.image, input.category);
    const imageUrl = await deps.upload(`${id}/garment.png`, prep.garmentPng, 'image/png');
    const partsUrl = await deps.upload(`${id}/parts.png`, prep.partsPng, 'image/png');
    const { width, height, points } = prep;
    const garment = await deps.markReady(id, { originalUrl, imageUrl, partsUrl, width, height, points });
    return { ok: true, garment };
  } catch (error) {
    if (id) {
      const failedId = id;
      await deps.markFailed(failedId).catch((markError) => console.error('Could not mark garment failed', failedId, markError));
    }
    console.error('Adding a garment failed', error);
    return { ok: false, error: PREP_FAILED_MESSAGE };
  }
}
