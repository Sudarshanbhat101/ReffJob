import { z } from 'zod';

export const studentRequestSchema = z.object({
  company: z.string().min(1).max(200),
  jobTitle: z.string().min(1).max(200),
  jobId: z.string().min(1).max(120),
  jobUrl: z.union([z.string().url(), z.literal('')]).optional(),
  message: z.string().max(1000).optional(),
  studentNote: z.string().max(1000).optional(),
  resume: z.string().url().optional(),
});

const optionalText = (max: number) => z.string().max(max).optional();

export const profileUpdateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  college: z.string().min(1).max(200).optional(),
  usn: optionalText(30),
  branch: optionalText(80),
  batchYear: z.number().int().min(2000).max(2100).nullable().optional(),
  phone: z.string().regex(/^[+\d][\d\s-]{6,17}$/, 'Enter a valid phone number').or(z.literal('')).optional(),
  skills: optionalText(400),
  linkedinUrl: z.union([z.string().url().max(300), z.literal('')]).optional(),
});

export const settingsSchema = z.object({
  emailNotifications: z.boolean(),
});

export const resubmitSchema = z.object({
  studentNote: z.string().max(1000).optional(),
});
