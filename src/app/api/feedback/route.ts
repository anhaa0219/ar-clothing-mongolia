import { insertFeedback } from '@/lib/feedback/repo';
import { feedbackSchema } from '@/lib/feedback/validation';

/** Saves one visitor's feedback. No names, no images. */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Үнэлгээ сонгоно уу' }, { status: 400 });
  }
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Үнэлгээ сонгоно уу' }, { status: 400 });

  try {
    await insertFeedback(parsed.data);
  } catch (error) {
    console.error('Saving feedback failed', error);
    return Response.json({ error: 'Саналыг хадгалж чадсангүй. Дахин оролдоно уу.' }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}
