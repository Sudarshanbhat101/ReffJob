import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  API_VERSION: z.string().default('v1'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),
  SMTP_HOST: z.string(),
  SMTP_PORT: z.coerce.number(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string(),
  RESEND_API_KEY: z.string().optional(),
  GMAIL_WEBHOOK_URL: z.string().optional(),
  GMAIL_WEBHOOK_SECRET: z.string().optional(),
  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(8),
  /** Comma-separated email domains allowed to sign up (students AND alumni). */
  ALLOWED_EMAIL_DOMAINS: z.string().default('gmail.com'),
  /** open = anyone with an allowed email; allowlist = only admin-imported/pre-approved emails. */
  SIGNUP_MODE: z.enum(['open', 'allowlist']).default('open'),
  COLLEGE_NAME: z.string().default(''),
  APP_URL: z.string().default(''),
  OTP_LENGTH: z.coerce.number().default(6),
  OTP_EXPIRES_MINUTES: z.coerce.number().default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().default(5),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_CV_SIZE_MB: z.coerce.number().default(5),
  GOOGLE_CLIENT_ID: z.string().min(10).optional(),
  /** Module B – AI service (FastAPI) */
  AI_SERVICE_URL: z.string().default('http://localhost:8000'),
  AI_SERVICE_KEY: z.string().default('dev-internal-key'),
  AI_TIMEOUT_MS: z.coerce.number().default(90000),
  INTERVIEW_QUOTA: z.coerce.number().default(3),
  INTERVIEW_TIME_LIMIT_SEC: z.coerce.number().default(1200),
});

export const env = envSchema.parse(process.env);

export const allowedEmailDomains = env.ALLOWED_EMAIL_DOMAINS.split(',')
  .map((s) => s.trim().toLowerCase().replace(/^@/, ''))
  .filter(Boolean);

export const appUrl = (env.APP_URL || env.CORS_ORIGIN.split(',')[0]).trim().replace(/\/$/, '');
