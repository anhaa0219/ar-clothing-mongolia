import { createGarment } from '@/lib/garments/createGarment';
import { requestPrep } from '@/lib/garments/prepClient';
import { insertProcessingGarment, markGarmentFailed, markGarmentReady } from '@/lib/garments/repo';
import { uploadGarmentFile } from '@/lib/garments/storage';
import { parseUploadForm } from '@/lib/garments/validation';

/** Adds a garment: only works where PREP_SERVICE_URL is set (the booth laptop). */
export async function POST(request: Request): Promise<Response> {
  const baseUrl = process.env.PREP_SERVICE_URL;
  if (!baseUrl) {
    return Response.json({ error: 'Хувцас нэмэх нь зөвхөн стендийн компьютер дээр ажиллана' }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: 'Зургаа маягтаар илгээнэ үү' }, { status: 400 });
  }

  const parsed = parseUploadForm(form, process.env.UPLOAD_PASSCODE ?? '');
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: parsed.status });

  const result = await createGarment(parsed.data, {
    requestPrep: (image, category) => requestPrep(image, category, { baseUrl }),
    upload: uploadGarmentFile,
    insertProcessing: insertProcessingGarment,
    markReady: markGarmentReady,
    markFailed: markGarmentFailed,
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: 422 });
  return Response.json({ garment: result.garment }, { status: 201 });
}
