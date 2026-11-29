import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { csvUpload } from '../middlewares/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { importCsv } from '../controllers/importController.js';

const router = Router();
router.use(requireAuth, requireRole(UserRole.admin));
router.post('/:kind', csvUpload.single('file'), asyncHandler(importCsv));

export default router;
