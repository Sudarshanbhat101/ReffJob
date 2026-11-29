import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { pdfUpload } from '../middlewares/upload.js';
import { UserRole } from '@prisma/client';
import { studentRequestSchema, profileUpdateSchema, settingsSchema, resubmitSchema } from '../schemas/student.js';
import {
  getDashboard,
  getRequests,
  postRequest,
  getActivity,
  getResume,
  postResume,
  getNotifications,
  getProfile,
  patchProfile,
  patchSettings,
  patchNotificationsRead,
  resubmitRequest,
} from '../controllers/studentController.js';

const router = Router();

router.use(requireAuth, requireRole(UserRole.student));

router.get('/dashboard', asyncHandler(getDashboard));
router.get('/requests', asyncHandler(getRequests));
router.post('/request', validateBody(studentRequestSchema), asyncHandler(postRequest));
router.post('/request/:id/resubmit', validateBody(resubmitSchema), asyncHandler(resubmitRequest));
router.get('/activity', asyncHandler(getActivity));
router.get('/resume', asyncHandler(getResume));
router.post('/resume', pdfUpload.single('cv'), asyncHandler(postResume));
router.get('/notifications', asyncHandler(getNotifications));
router.patch('/notifications/read', asyncHandler(patchNotificationsRead));
router.get('/profile', asyncHandler(getProfile));
router.patch('/profile', validateBody(profileUpdateSchema), asyncHandler(patchProfile));
router.patch('/settings', validateBody(settingsSchema), asyncHandler(patchSettings));

export default router;
