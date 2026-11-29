import { Router } from 'express';
import { uploadCv, downloadCv } from '../controllers/cvController.js';
import { requireAuth } from '../middlewares/auth.js';
import { pdfUpload } from '../middlewares/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/upload', requireAuth, pdfUpload.single('cv'), asyncHandler(uploadCv));
router.get('/:id/download', requireAuth, asyncHandler(downloadCv));

export default router;
