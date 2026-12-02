import { db } from '@/db';
import { feedback } from '@/db/schema';
import type { FeedbackInput } from './validation';

export async function insertFeedback(input: FeedbackInput): Promise<void> {
  await db.insert(feedback).values({ ...input, comment: input.comment ?? null });
}
