import type { GarmentCategory, GarmentPoints } from '@/types/garment';
import { prepResultSchema } from './validation';

export type PrepResult = {
  garmentPng: Uint8Array;
  partsPng: Uint8Array;
  width: number;
  height: number;
  points: GarmentPoints;
};

export class PrepError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'PrepError';
  }
}

type PrepOptions = { baseUrl: string; timeoutMs?: number; fetchImpl?: typeof fetch };

const fromBase64 = (value: string) => new Uint8Array(Buffer.from(value, 'base64'));

/** Sends a photo to the Python prep service. Throws PrepError on any failure. */
export async function requestPrep(
  image: File,
  category: GarmentCategory,
  { baseUrl, timeoutMs = 60_000, fetchImpl = fetch }: PrepOptions,
): Promise<PrepResult> {
  const body = new FormData();
  body.append('image', image);
  body.append('category', category);

  let response: Response;
  try {
    response = await fetchImpl(`${baseUrl.replace(/\/+$/, '')}/prep`, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new PrepError('Prep service unreachable or timed out', { cause: error });
  }
  if (!response.ok) throw new PrepError(`Prep service answered ${response.status}`);

  let json: unknown;
  try {
    json = await response.json();
  } catch (error) {
    throw new PrepError('Prep service sent invalid JSON', { cause: error });
  }
  const parsed = prepResultSchema(category).safeParse(json);
  if (!parsed.success) throw new PrepError('Prep service sent an unexpected shape');

  const { garmentPng, partsPng, ...rest } = parsed.data;
  return { ...rest, garmentPng: fromBase64(garmentPng), partsPng: fromBase64(partsPng) };
}
