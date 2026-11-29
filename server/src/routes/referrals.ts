import { Router } from 'express';
import { listReferrals, createReferral, updateReferral, setOutcome } from '../controllers/referralController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { createReferralSchema, updateReferralSchema, outcomeSchema } from '../schemas/referral.js';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(listReferrals));
router.post('/', requireRole(UserRole.student), validateBody(createReferralSchema), asyncHandler(createReferral));
router.put('/:id', requireRole(UserRole.alumni), validateBody(updateReferralSchema), asyncHandler(updateReferral));
router.post('/:id/outcome', requireRole(UserRole.alumni, UserRole.admin), validateBody(outcomeSchema), asyncHandler(setOutcome));

export default router;
