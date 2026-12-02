import { z } from 'zod';

export const feedbackSchema = z.object({
  garmentId: z.uuid().nullable(),
  rating: z.number().int().min(1).max(5),
  lookedReal: z.enum(['yes', 'somewhat', 'no']),
  comment: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((comment) => (comment ? comment : undefined)),
  deviceType: z.enum(['mobile', 'desktop']),
  avgFps: z.number().int().min(0).max(240).nullable(),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
