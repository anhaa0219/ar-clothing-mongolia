import { insertFeedback } from '@/lib/feedback/repo';
import { feedbackSchema } from '@/lib/feedback/validation';

/** Saves one visitor's feedback. No names, no images. */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Please pick a rating' }, { status: 400 });
  }
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Please pick a rating' }, { status: 400 });

  try {
    await insertFeedback(parsed.data);
  } catch (error) {
    console.error('Saving feedback failed', error);
    return Response.json({ error: 'Could not save your feedback. Try again.' }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}
