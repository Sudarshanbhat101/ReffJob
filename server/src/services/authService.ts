import bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { UserRole, OtpPurpose } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  type TokenPayload,
} from '../lib/jwt.js';
import { assertAllowedEmail, normalizeEmail, httpError } from '../lib/emailPolicy.js';
import { createAndSendOtp, createAndSendOtpSafe, verifyOtp } from './otpService.js';
import { verifyGoogleIdToken } from './googleAuthService.js';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'alumni' | 'admin';
  companyOrCollege?: string;
  /** alumni only: approved by the placement cell */
  verified?: boolean;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
  refreshToken: string;
}

const NOT_ON_LIST =
  'This email is not on the approved list for this college. Please contact your placement cell.';
const BAD_CREDENTIALS = 'Invalid email or password';

// ───────────────────────── sessions / tokens ─────────────────────────

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function refreshExpiryMs(): number {
  const m = /^(\d+)\s*([smhd])$/.exec(env.JWT_REFRESH_EXPIRES.trim());
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const unit = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[m[2] as 's' | 'm' | 'h' | 'd'];
  return n * unit;
}

async function issueTokens(payload: TokenPayload): Promise<{ token: string; refreshToken: string }> {
  const session = await prisma.authSession.create({
    data: {
      userId: payload.sub,
      role: payload.role,
      refreshTokenHash: 'pending',
      expiresAt: new Date(Date.now() + refreshExpiryMs()),
    },
  });
  const refreshToken = signRefreshToken(payload, session.id);
  await prisma.authSession.update({
    where: { id: session.id },
    data: { refreshTokenHash: hashToken(refreshToken) },
  });
  return { token: signAccessToken(payload), refreshToken };
}

async function loadPublicUser(role: UserRole, id: string): Promise<PublicUser | null> {
  if (role === UserRole.student) {
    const s = await prisma.student.findFirst({ where: { id, deletedAt: null } });
    return s ? { id: s.id, name: s.name, email: s.email, role: 'student', companyOrCollege: s.college } : null;
  }
  if (role === UserRole.alumni) {
    const a = await prisma.alumni.findFirst({ where: { id, deletedAt: null } });
    return a
      ? { id: a.id, name: a.name, email: a.email, role: 'alumni', companyOrCollege: a.company, verified: a.verifiedByAdmin }
      : null;
  }
  const ad = await prisma.admin.findFirst({ where: { id, deletedAt: null } });
  return ad ? { id: ad.id, name: ad.name, email: ad.email, role: 'admin' } : null;
}

/** Rotates the refresh token: the presented token is revoked and a new pair is issued. */
export async function refreshSession(refreshToken: string): Promise<AuthResult> {
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw httpError(401, 'Session expired. Please sign in again.');
  }

  const session = await prisma.authSession.findUnique({ where: { id: decoded.sid } });
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt < new Date() ||
    session.refreshTokenHash !== hashToken(refreshToken)
  ) {
    // Reuse of a revoked token ⇒ revoke the whole family for that user.
    if (session?.revokedAt) {
      await prisma.authSession.updateMany({
        where: { userId: session.userId, role: session.role, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    throw httpError(401, 'Session expired. Please sign in again.');
  }

  const user = await loadPublicUser(session.role, session.userId);
  if (!user) throw httpError(401, 'Account no longer available.');

  await prisma.authSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
  const payload: TokenPayload = { sub: user.id, role: session.role, email: user.email };
  const { token, refreshToken: next } = await issueTokens(payload);
  return { user, token, refreshToken: next };
}

export async function logout(refreshToken: string): Promise<void> {
  try {
    const decoded = verifyRefreshToken(refreshToken);
    await prisma.authSession.updateMany({
      where: { id: decoded.sid, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  } catch {
    /* already invalid — nothing to revoke */
  }
}

async function buildResult(user: PublicUser): Promise<AuthResult> {
  const payload: TokenPayload = { sub: user.id, role: UserRole[user.role], email: user.email };
  const { token, refreshToken } = await issueTokens(payload);
  return { user, token, refreshToken };
}

// ───────────────────────── helpers ─────────────────────────

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

function assertSignupAllowed(existing: { isPreapproved: boolean } | null): void {
  if (env.SIGNUP_MODE === 'allowlist' && !existing?.isPreapproved) {
    throw httpError(403, NOT_ON_LIST);
  }
}

// ───────────────────────── admin ─────────────────────────

export async function adminLogin(email: string, password: string): Promise<AuthResult> {
  const admin = await prisma.admin.findFirst({
    where: { email: normalizeEmail(email), deletedAt: null },
  });
  if (!admin) throw httpError(401, BAD_CREDENTIALS);
  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) throw httpError(401, BAD_CREDENTIALS);
  return buildResult({ id: admin.id, name: admin.name, email: admin.email, role: 'admin' });
}

// ───────────────────────── signup ─────────────────────────

export async function signupWithPassword(
  name: string,
  email: string,
  password: string,
  role: string,
  companyOrCollege: string
): Promise<{ requiresOtp: true; message: string }> {
  if (role === 'admin') throw httpError(403, 'Admin accounts cannot be registered publicly');
  assertAllowedEmail(email);
  const lower = normalizeEmail(email);
  const passwordHash = await hashPassword(password);

  if (role === 'student') {
    const existing = await prisma.student.findFirst({ where: { email: lower, deletedAt: null } });
    if (existing?.emailVerified) throw httpError(409, 'An account with this email already exists');
    assertSignupAllowed(existing);
    if (!existing) {
      await prisma.student.create({
        data: { name, email: lower, college: companyOrCollege, emailVerified: false, passwordHash, passwordUpdatedAt: new Date() },
      });
    } else {
      // Imported rows keep the college-provided name/college; only the password is set by the user.
      await prisma.student.update({
        where: { id: existing.id },
        data: {
          ...(existing.source === 'import' ? {} : { name, college: companyOrCollege }),
          passwordHash,
          passwordUpdatedAt: new Date(),
        },
      });
    }
    await createAndSendOtpSafe(lower, OtpPurpose.student_signup);
  } else if (role === 'alumni') {
    const existing = await prisma.alumni.findFirst({ where: { email: lower, deletedAt: null } });
    if (existing?.emailVerified) throw httpError(409, 'An account with this email already exists');
    assertSignupAllowed(existing);
    if (!existing) {
      await prisma.alumni.create({
        data: { name, email: lower, company: companyOrCollege, emailVerified: false, passwordHash, passwordUpdatedAt: new Date() },
      });
    } else {
      await prisma.alumni.update({
        where: { id: existing.id },
        data: {
          ...(existing.source === 'import' ? {} : { name, company: companyOrCollege }),
          passwordHash,
          passwordUpdatedAt: new Date(),
        },
      });
    }
    await createAndSendOtpSafe(lower, OtpPurpose.alumni_signup);
  } else {
    throw httpError(400, 'Invalid role');
  }

  return { requiresOtp: true, message: `OTP sent to ${lower}. Verify your email to activate your account.` };
}

/** Resend a signup OTP / send a password-reset OTP. */
export async function requestOtpFor(
  role: 'student' | 'alumni',
  email: string,
  purpose: 'signup' | 'password_reset'
): Promise<void> {
  const lower = normalizeEmail(email);
  const record =
    role === 'student'
      ? await prisma.student.findFirst({ where: { email: lower, deletedAt: null } })
      : await prisma.alumni.findFirst({ where: { email: lower, deletedAt: null } });

  if (purpose === 'signup') {
    assertAllowedEmail(lower);
    if (!record) throw httpError(404, 'Please sign up first.');
    if (record.emailVerified) throw httpError(409, 'An account with this email already exists');
    await createAndSendOtp(lower, role === 'student' ? OtpPurpose.student_signup : OtpPurpose.alumni_signup);
    return;
  }

  if (!record) throw httpError(404, `No ${role} account found for this email`);
  await createAndSendOtp(lower, role === 'student' ? OtpPurpose.student_password_reset : OtpPurpose.alumni_password_reset);
}

export async function verifySignupOtp(role: 'student' | 'alumni', email: string, code: string): Promise<AuthResult> {
  const lower = normalizeEmail(email);

  if (role === 'student') {
    const student = await prisma.student.findFirst({ where: { email: lower, deletedAt: null } });
    if (!student) throw httpError(404, 'Student not found');
    if (!student.passwordHash) throw httpError(400, 'Password not set for this account. Please sign up again.');
    if (!(await verifyOtp(lower, OtpPurpose.student_signup, code))) throw httpError(400, 'Invalid or expired OTP');
    const updated = await prisma.student.update({ where: { id: student.id }, data: { emailVerified: true } });
    return buildResult({ id: updated.id, name: updated.name, email: updated.email, role: 'student', companyOrCollege: updated.college });
  }

  const alumni = await prisma.alumni.findFirst({ where: { email: lower, deletedAt: null } });
  if (!alumni) throw httpError(404, 'Alumni not found');
  if (!alumni.passwordHash) throw httpError(400, 'Password not set for this account. Please sign up again.');
  if (!(await verifyOtp(lower, OtpPurpose.alumni_signup, code))) throw httpError(400, 'Invalid or expired OTP');
  const updated = await prisma.alumni.update({ where: { id: alumni.id }, data: { emailVerified: true } });
  return buildResult({
    id: updated.id, name: updated.name, email: updated.email, role: 'alumni',
    companyOrCollege: updated.company, verified: updated.verifiedByAdmin,
  });
}

// ───────────────────────── login ─────────────────────────

export async function loginWithPassword(email: string, password: string, roleHint?: string): Promise<AuthResult> {
  const lower = normalizeEmail(email);
  const role = roleHint === 'student' || roleHint === 'alumni' ? roleHint : undefined;

  if (role === 'student' || !role) {
    const student = await prisma.student.findFirst({ where: { email: lower, deletedAt: null } });
    if (student) {
      if (!student.emailVerified) throw httpError(403, 'Please verify your email with OTP before signing in.');
      if (!student.passwordHash) throw httpError(400, 'Password not set. Use forgot password.');
      if (!(await bcrypt.compare(password, student.passwordHash))) throw httpError(401, BAD_CREDENTIALS);
      return buildResult({ id: student.id, name: student.name, email: student.email, role: 'student', companyOrCollege: student.college });
    }
  }

  if (role === 'alumni' || !role) {
    const alumni = await prisma.alumni.findFirst({ where: { email: lower, deletedAt: null } });
    if (alumni) {
      if (!alumni.emailVerified) throw httpError(403, 'Please verify your email with OTP before signing in.');
      if (!alumni.passwordHash) throw httpError(400, 'Password not set. Use forgot password.');
      if (!(await bcrypt.compare(password, alumni.passwordHash))) throw httpError(401, BAD_CREDENTIALS);
      return buildResult({
        id: alumni.id, name: alumni.name, email: alumni.email, role: 'alumni',
        companyOrCollege: alumni.company, verified: alumni.verifiedByAdmin,
      });
    }
  }

  throw httpError(401, BAD_CREDENTIALS);
}

// ───────────────────────── password reset / change ─────────────────────────

export async function resetPasswordWithOtp(
  email: string,
  role: 'student' | 'alumni',
  code: string,
  newPassword: string
): Promise<void> {
  const lower = normalizeEmail(email);
  const purpose = role === 'student' ? OtpPurpose.student_password_reset : OtpPurpose.alumni_password_reset;
  if (!(await verifyOtp(lower, purpose, code))) throw httpError(400, 'Invalid or expired OTP');
  const passwordHash = await hashPassword(newPassword);
  const now = new Date();

  if (role === 'student') {
    const s = await prisma.student.findFirst({ where: { email: lower, deletedAt: null } });
    if (!s) throw httpError(404, 'No student account found for this email');
    await prisma.student.update({ where: { id: s.id }, data: { passwordHash, passwordUpdatedAt: now } });
    await prisma.authSession.updateMany({ where: { userId: s.id, role: UserRole.student, revokedAt: null }, data: { revokedAt: now } });
  } else {
    const a = await prisma.alumni.findFirst({ where: { email: lower, deletedAt: null } });
    if (!a) throw httpError(404, 'No alumni account found for this email');
    await prisma.alumni.update({ where: { id: a.id }, data: { passwordHash, passwordUpdatedAt: now } });
    await prisma.authSession.updateMany({ where: { userId: a.id, role: UserRole.alumni, revokedAt: null }, data: { revokedAt: now } });
  }
}

function assertSelfRole(auth: TokenPayload, role: 'student' | 'alumni'): void {
  if ((auth.role === UserRole.student && role !== 'student') || (auth.role === UserRole.alumni && role !== 'alumni')) {
    throw httpError(403, 'Forbidden');
  }
}

export async function startChangePasswordOtp(auth: TokenPayload, role: 'student' | 'alumni'): Promise<void> {
  assertSelfRole(auth, role);
  if (role === 'student') {
    const s = await prisma.student.findFirst({ where: { id: auth.sub, deletedAt: null } });
    if (!s) throw httpError(404, 'Student not found');
    await createAndSendOtp(s.email, OtpPurpose.student_change_password);
    return;
  }
  const a = await prisma.alumni.findFirst({ where: { id: auth.sub, deletedAt: null } });
  if (!a) throw httpError(404, 'Alumni not found');
  await createAndSendOtp(a.email, OtpPurpose.alumni_change_password);
}

export async function completeChangePasswordWithOtp(
  auth: TokenPayload,
  role: 'student' | 'alumni',
  code: string,
  newPassword: string
): Promise<void> {
  assertSelfRole(auth, role);
  const passwordHash = await hashPassword(newPassword);
  const now = new Date();

  if (role === 'student') {
    const s = await prisma.student.findFirst({ where: { id: auth.sub, deletedAt: null } });
    if (!s) throw httpError(404, 'Student not found');
    if (!(await verifyOtp(s.email, OtpPurpose.student_change_password, code))) throw httpError(400, 'Invalid or expired OTP');
    await prisma.student.update({ where: { id: s.id }, data: { passwordHash, passwordUpdatedAt: now } });
    return;
  }
  const a = await prisma.alumni.findFirst({ where: { id: auth.sub, deletedAt: null } });
  if (!a) throw httpError(404, 'Alumni not found');
  if (!(await verifyOtp(a.email, OtpPurpose.alumni_change_password, code))) throw httpError(400, 'Invalid or expired OTP');
  await prisma.alumni.update({ where: { id: a.id }, data: { passwordHash, passwordUpdatedAt: now } });
}

// ───────────────────────── Google sign-in ─────────────────────────

export async function loginWithGoogle(credential: string, role: 'student' | 'alumni'): Promise<AuthResult> {
  const profile = await verifyGoogleIdToken(credential);
  if (!profile.emailVerified) throw httpError(400, 'Google account email is not verified');
  assertAllowedEmail(profile.email);
  const email = normalizeEmail(profile.email);

  if (role === 'student') {
    const student = await prisma.student.findFirst({ where: { email, deletedAt: null } });
    assertSignupAllowed(student);
    const record = student
      ? await prisma.student.update({ where: { id: student.id }, data: { emailVerified: true } })
      : await prisma.student.create({
          data: { email, name: profile.name || 'Student', college: env.COLLEGE_NAME || '—', emailVerified: true },
        });
    return buildResult({ id: record.id, name: record.name, email: record.email, role: 'student', companyOrCollege: record.college });
  }

  const alumni = await prisma.alumni.findFirst({ where: { email, deletedAt: null } });
  assertSignupAllowed(alumni);
  const record = alumni
    ? await prisma.alumni.update({ where: { id: alumni.id }, data: { emailVerified: true } })
    : await prisma.alumni.create({
        data: { email, name: profile.name || 'Alumni', company: '—', emailVerified: true },
      });
  return buildResult({
    id: record.id, name: record.name, email: record.email, role: 'alumni',
    companyOrCollege: record.company, verified: record.verifiedByAdmin,
  });
}
