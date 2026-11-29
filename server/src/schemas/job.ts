import { z } from 'zod';

export const createJobSchema = z.object({
  company: z.string().min(1),
  title: z.string().min(1),
  location: z.string().optional(),
  type: z.string().optional(),
  skills: z.string().optional(),
  experience: z.string().optional(),
  url: z.string().url().optional(),
  description: z.string().optional(),
});
