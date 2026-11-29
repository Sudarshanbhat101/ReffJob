import { z } from 'zod';

const passwordRules = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/\d/, 'Password must contain at least 1 number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least 1 special character');

export const signupSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: passwordRules,
  role: z.enum(['student', 'alumni']),
  companyOrCollege: z.string().min(1).max(200),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['student', 'alumni']).optional(),
});

export const otpRequestSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  companyOrCollege: z.string().optional(),
  role: z.enum(['student', 'alumni']),
  purpose: z.enum(['signup', 'password_reset', 'change_password']),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20),
});

export const otpVerifySchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  role: z.enum(['student', 'alumni']),
});

export const passwordResetSchema = z.object({
  email: z.string().email(),
  role: z.enum(['student', 'alumni']),
  code: z.string().length(6),
  newPassword: passwordRules,
});

export const changePasswordStartSchema = z.object({
  role: z.enum(['student', 'alumni']),
});

export const changePasswordCompleteSchema = z.object({
  role: z.enum(['student', 'alumni']),
  code: z.string().length(6),
  newPassword: passwordRules,
});

export const googleLoginSchema = z.object({
  credential: z.string().min(10),
  role: z.enum(['student', 'alumni']),
});
