import { z } from 'zod';

export const createReferralSchema = z.object({
  jobId: z.string().min(1),
  company: z.string().min(1),
  role: z.string().min(1),
  resume: z.string().min(1),
  msg: z.string().optional(),
});

export const updateReferralSchema = z
  .object({
    status: z.enum(['Referred', 'Declined', 'Improvement']),
    feedback: z.string().max(2000).optional(),
  })
  .refine((v) => v.status === 'Referred' || (v.feedback && v.feedback.trim().length > 0), {
    message: 'Feedback is required when declining or requesting improvements.',
    path: ['feedback'],
  });

export const outcomeSchema = z.object({
  outcome: z.enum(['INTERVIEWING', 'OFFER', 'HIRED', 'NOT_SELECTED']),
  note: z.string().max(1000).optional(),
});
