import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import {
  signupWithPassword,
  loginWithPassword,
  logout,
  refreshSession,
  requestOtpFor,
  verifySignupOtp,
  adminLogin,
  resetPasswordWithOtp,
  startChangePasswordOtp,
  completeChangePasswordWithOtp,
  loginWithGoogle,
} from '../services/authService.js';
import { httpError } from '../lib/emailPolicy.js';

function tokens(result: { user: unknown; token: string; refreshToken: string }) {
  return { user: result.user, token: result.token, refreshToken: result.refreshToken };
}

export async function signup(req: AuthRequest, res: Response) {
  const { name, email, password, role, companyOrCollege } = req.body;
  const result = await signupWithPassword(name, email, password, role, companyOrCollege);
  return res.status(202).json(result);
}

export async function login(req: AuthRequest, res: Response) {
  const { email, password, role } = req.body;
  return res.json(tokens(await loginWithPassword(email, password, role)));
}

export async function adminLoginHandler(req: AuthRequest, res: Response) {
  const { email, password } = req.body;
  return res.json(tokens(await adminLogin(email, password)));
}

export async function refreshHandler(req: AuthRequest, res: Response) {
  return res.json(tokens(await refreshSession(req.body.refreshToken)));
}

export async function logoutHandler(req: AuthRequest, res: Response) {
  const refreshToken = req.body?.refreshToken as string | undefined;
  if (refreshToken) await logout(refreshToken);
  return res.json({ ok: true });
}

export async function requestOtp(req: AuthRequest, res: Response) {
  const { email, role, purpose } = req.body;
  if (purpose === 'change_password') {
    throw httpError(400, 'Use /auth/password/change/start for change password');
  }
  await requestOtpFor(role, email, purpose);
  return res.json({ message: 'OTP sent' });
}

export async function verifyOtpHandler(req: AuthRequest, res: Response) {
  const { email, code, role } = req.body;
  return res.json(tokens(await verifySignupOtp(role, email, code)));
}

export async function resetPasswordHandler(req: AuthRequest, res: Response) {
  const { email, role, code, newPassword } = req.body;
  await resetPasswordWithOtp(email, role, code, newPassword);
  return res.json({ ok: true });
}

export async function startChangePassword(req: AuthRequest, res: Response) {
  await startChangePasswordOtp(req.auth!, req.body.role);
  return res.json({ message: 'OTP sent' });
}

export async function completeChangePassword(req: AuthRequest, res: Response) {
  const { role, code, newPassword } = req.body;
  await completeChangePasswordWithOtp(req.auth!, role, code, newPassword);
  return res.json({ ok: true });
}

export async function googleLoginHandler(req: AuthRequest, res: Response) {
  const { credential, role } = req.body as { credential: string; role: 'student' | 'alumni' };
  return res.json(tokens(await loginWithGoogle(credential, role)));
}
