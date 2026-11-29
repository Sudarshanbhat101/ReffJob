import { Router } from 'express';
import {
  signup,
  login,
  adminLoginHandler,
  logoutHandler,
  refreshHandler,
  requestOtp,
  verifyOtpHandler,
  resetPasswordHandler,
  startChangePassword,
  completeChangePassword,
  googleLoginHandler,
} from '../controllers/authController.js';
import { validateBody } from '../middlewares/validate.js';
import {
  signupSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  passwordResetSchema,
  changePasswordStartSchema,
  changePasswordCompleteSchema,
  googleLoginSchema,
  refreshSchema,
} from '../schemas/auth.js';
import { authLimiter, otpLimiter } from '../middlewares/rateLimiter.js';
import { requireAuth } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/signup', authLimiter, validateBody(signupSchema), asyncHandler(signup));
router.post('/login', authLimiter, validateBody(loginSchema), asyncHandler(login));
router.post('/admin/login', authLimiter, validateBody(loginSchema), asyncHandler(adminLoginHandler));
router.post('/refresh', authLimiter, validateBody(refreshSchema), asyncHandler(refreshHandler));
router.post('/logout', asyncHandler(logoutHandler));
router.post('/otp/request', otpLimiter, validateBody(otpRequestSchema), asyncHandler(requestOtp));
router.post('/otp/verify', authLimiter, validateBody(otpVerifySchema), asyncHandler(verifyOtpHandler));
router.post('/google', authLimiter, validateBody(googleLoginSchema), asyncHandler(googleLoginHandler));

router.post('/password/reset', authLimiter, validateBody(passwordResetSchema), asyncHandler(resetPasswordHandler));
router.post(
  '/password/change/start',
  authLimiter,
  requireAuth,
  validateBody(changePasswordStartSchema),
  asyncHandler(startChangePassword)
);
router.post(
  '/password/change/complete',
  authLimiter,
  requireAuth,
  validateBody(changePasswordCompleteSchema),
  asyncHandler(completeChangePassword)
);

export default router;
