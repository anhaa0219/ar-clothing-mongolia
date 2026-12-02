import { getSupabase } from '@/lib/supabase';

const BUCKET = 'garments';

/** Uploads to the public `garments` bucket and returns the file's public URL. */
export async function uploadGarmentFile(path: string, data: Blob | Uint8Array, contentType: string): Promise<string> {
  const bucket = getSupabase().storage.from(BUCKET);
  const { error } = await bucket.upload(path, data, { contentType, upsert: true });
  if (error) throw new Error(`Storage upload failed for ${path}: ${error.message}`);
  return bucket.getPublicUrl(path).data.publicUrl;
}
