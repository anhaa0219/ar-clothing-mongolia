import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { GarmentCategory, PointName } from '@/types/garment';
import { CATEGORY_TEMPLATES, LANDMARK_INDEX } from './categories';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const CATEGORIES = ['top', 'bottom', 'dress', 'shoes'] as const satisfies readonly GarmentCategory[];
const POINT_NAMES = Object.keys(LANDMARK_INDEX) as [PointName, ...PointName[]];

export type UploadInput = { image: File; name: string; category: GarmentCategory };
export type UploadParse = { ok: true; data: UploadInput } | { ok: false; status: 400 | 401; error: string };

const uploadSchema = z.object({
  image: z
    .instanceof(File, { message: 'Choose a photo' })
    .refine((file) => IMAGE_TYPES.includes(file.type), 'Use a JPG, PNG or WebP photo')
    .refine((file) => file.size <= MAX_UPLOAD_BYTES, 'Photo must be under 10 MB'),
  name: z.string().trim().min(1, 'Give the garment a name').max(60, 'Keep the name under 60 characters'),
  category: z.enum(CATEGORIES, { message: 'Pick a garment type' }),
});

function passcodeMatches(given: string, expected: string): boolean {
  if (!expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parseUploadForm(form: FormData, expectedPasscode: string): UploadParse {
  const passcode = form.get('passcode');
  if (typeof passcode !== 'string' || !passcodeMatches(passcode, expectedPasscode)) {
    return { ok: false, status: 401, error: 'Wrong passcode' };
  }
  const parsed = uploadSchema.safeParse({
    image: form.get('image'),
    name: form.get('name') ?? '',
    category: form.get('category'),
  });
  if (!parsed.success) {
    return { ok: false, status: 400, error: parsed.error.issues[0]?.message ?? 'Check the form' };
  }
  return { ok: true, data: parsed.data };
}

const pointSchema = z.tuple([z.number(), z.number()]);

/** Shape of the prep service's answer for one category. */
export function prepResultSchema(category: GarmentCategory) {
  const { required } = CATEGORY_TEMPLATES[category];
  return z.object({
    garmentPng: z.base64(),
    partsPng: z.base64(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    points: z
      .partialRecord(z.enum(POINT_NAMES), pointSchema)
      .refine((points) => required.every((name) => points[name]), 'Missing bend points'),
  });
}
