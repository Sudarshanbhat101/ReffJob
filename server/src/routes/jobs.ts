import { Router } from 'express';
import { getJobs, createJob } from '../controllers/jobController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { createJobSchema } from '../schemas/job.js';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(getJobs));
router.post('/', requireAuth, requireRole(UserRole.alumni), validateBody(createJobSchema), asyncHandler(createJob));

export default router;
