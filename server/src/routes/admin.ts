import { Router } from 'express';
import { getStats } from '../controllers/adminController.js';
import {
  getDashboard,
  getRequests,
  getRequestById,
  getAlumniList,
  postVerify,
  postForward,
  postImprovement,
  postReject,
  getActivity,
} from '../controllers/adminWorkspaceController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAlumniDirectory,
  patchAlumni,
  deleteAllAlumni,
  getStudentsAdmin,
  patchStudentInterviews,
  getAdminAnalytics,
} from '../controllers/adminManagementController.js';

const router = Router();

router.use(requireAuth, requireRole(UserRole.admin));

router.get('/stats', asyncHandler(getStats));

router.get('/dashboard', asyncHandler(getDashboard));
router.get('/requests', asyncHandler(getRequests));
router.get('/request/:id', asyncHandler(getRequestById));
router.get('/alumni', asyncHandler(getAlumniList));
router.post('/request/:id/verify', asyncHandler(postVerify));
router.post('/request/:id/forward', asyncHandler(postForward));
router.post('/request/:id/improvement', asyncHandler(postImprovement));
router.post('/request/:id/reject', asyncHandler(postReject));
router.get('/activity', asyncHandler(getActivity));

router.get('/analytics', asyncHandler(getAdminAnalytics));

router.get('/alumni-directory', asyncHandler(getAlumniDirectory));
router.patch('/alumni-directory/:id', asyncHandler(patchAlumni));
router.delete('/alumni-directory', asyncHandler(deleteAllAlumni));

router.get('/students', asyncHandler(getStudentsAdmin));
router.patch('/students/:id/interviews', asyncHandler(patchStudentInterviews));

export default router;
