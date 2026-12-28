import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { pdfUpload } from '../middlewares/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { aiRequest } from '../lib/aiClient.js';

const router = Router();
router.use(requireAuth, requireRole(UserRole.student));

router.post('/start', pdfUpload.single('cv'), asyncHandler(async (req, res) => {
  const form = new FormData();
  form.append('role', String(req.body.role ?? ''));
  if (req.file) form.append('file', new Blob([new Uint8Array(req.file.buffer)], { type: 'application/pdf' }), 'cv.pdf');
  res.json(await aiRequest('/v1/pro/start', { method: 'POST', form }));
}));

router.post('/answer', asyncHandler(async (req, res) => {
  res.json(await aiRequest('/v1/pro/answer', { method: 'POST', json: req.body }));
}));

export default router;