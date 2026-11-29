import bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { OtpPurpose } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { sendEmail, sendEmailSafe, otpEmailTemplate } from '../lib/mailer.js';

export function generateCode(length = env.OTP_LENGTH): string {
  return randomInt(0, 10 ** length).toString().padStart(length, '0');
}

export async function createAndSendOtp(email: string, purpose: OtpPurpose): Promise<void> {
  const code = generateCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000);
  const lower = email.toLowerCase();

  await prisma.otpSession.deleteMany({ where: { email: lower, purpose, verifiedAt: null } });
  await prisma.otpSession.create({ data: { email: lower, purpose, codeHash, expiresAt } });

  await sendEmail(email, 'Your RefJobb verification code', otpEmailTemplate(code, purpose));
}

/**
 * Same as createAndSendOtp but never throws on email delivery failure.
 * The OTP record is still persisted so the user can request a resend.
 * Returns true if the email was delivered, false otherwise.
 */
export async function createAndSendOtpSafe(email: string, purpose: OtpPurpose): Promise<boolean> {
  const code = generateCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000);
  const lower = email.toLowerCase();

  await prisma.otpSession.deleteMany({ where: { email: lower, purpose, verifiedAt: null } });
  await prisma.otpSession.create({ data: { email: lower, purpose, codeHash, expiresAt } });

  return sendEmailSafe(email, 'Your RefJobb verification code', otpEmailTemplate(code, purpose));
}

export async function verifyOtp(email: string, purpose: OtpPurpose, code: string): Promise<boolean> {
  const session = await prisma.otpSession.findFirst({
    where: { email: email.toLowerCase(), purpose, verifiedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!session) return false;
  if (session.expiresAt < new Date()) return false;
  if (session.attempts >= env.OTP_MAX_ATTEMPTS) return false;

  const valid = await bcrypt.compare(code, session.codeHash);
  await prisma.otpSession.update({
    where: { id: session.id },
    data: { attempts: { increment: 1 }, verifiedAt: valid ? new Date() : undefined },
  });

  return valid;
}

export function isOtpCode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}
