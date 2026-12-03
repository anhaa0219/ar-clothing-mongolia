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
    .instanceof(File, { message: 'Зураг сонгоно уу' })
    .refine((file) => IMAGE_TYPES.includes(file.type), 'JPG, PNG эсвэл WebP зураг ашиглана уу')
    .refine((file) => file.size <= MAX_UPLOAD_BYTES, 'Зураг 10 MB-аас бага байх ёстой'),
  name: z.string().trim().min(1, 'Хувцсанд нэр өгнө үү').max(60, 'Нэр 60 тэмдэгтээс урт байж болохгүй'),
  category: z.enum(CATEGORIES, { message: 'Хувцасны төрлөө сонгоно уу' }),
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
    return { ok: false, status: 401, error: 'Нууц код буруу байна' };
  }
  const parsed = uploadSchema.safeParse({
    image: form.get('image'),
    name: form.get('name') ?? '',
    category: form.get('category'),
  });
  if (!parsed.success) {
    return { ok: false, status: 400, error: parsed.error.issues[0]?.message ?? 'Маягтаа шалгана уу' };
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
