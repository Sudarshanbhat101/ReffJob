import { z } from 'zod';

export const b2bSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  college: z.string().min(2),
});
