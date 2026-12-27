import { Router } from 'express';
import type { Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import type { AuthRequest } from '../middlewares/auth.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { audioUpload, pdfUpload } from '../middlewares/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { aiRequest } from '../lib/aiClient.js';
import { httpError } from '../lib/emailPolicy.js';
import { analyzeStudentCv, getLatestAnalysis } from '../services/cvAnalysisService.js';
import {
  answerInterview, finishInterview, getInterview, getQuota, listInterviews, startInterview,
} from '../services/interviewService.js';
import { paramId } from '../utils/params.js';

const router = Router();
router.use(requireAuth, requireRole(UserRole.student));

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 300,
  keyGenerator: (req) => (req as AuthRequest).auth?.sub ?? 'anon',
  message: { error: 'Too many AI requests. Please slow down.' },
});
router.use(aiLimiter);

const analyzeSchema = z.object({ force: z.boolean().optional() });
const answerSchema = z.object({
  answer: z.string().min(1).max(4000),
  answerSeconds: z.number().int().min(0).max(3600).optional(),
});

router.get('/status', asyncHandler(async (req: AuthRequest, res: Response) => {
  const quota = await getQuota(req.auth!.sub);
  let service: { llm?: string; whisper?: boolean } = {};
  try {
    service = await aiRequest('/health', { timeoutMs: 4000 });
  } catch {
    return res.json({ available: false, ...quota });
  }
  return res.json({ available: true, llm: service.llm ?? 'none', transcription: Boolean(service.whisper), ...quota });
}));

router.get('/cv/latest', asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json(await getLatestAnalysis(req.auth!.sub));
}));
router.post('/cv/analyze', validateBody(analyzeSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json(await analyzeStudentCv(req.auth!.sub, Boolean(req.body.force)));
}));

router.post('/cv/jd-match', pdfUpload.single('cv'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
  const jd = String(req.body.job_description ?? '').trim();
  if (!file || jd.length < 30) throw httpError(400, 'Attach a PDF and paste the job description.');
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(file.buffer)], { type: 'application/pdf' }), 'resume.pdf');
  form.append('job_description', jd);
  res.json(await aiRequest('/v1/resume/jd-match', { method: 'POST', form }));
}));

router.get('/interviews', asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({ items: await listInterviews(req.auth!.sub), ...(await getQuota(req.auth!.sub)) });
}));
router.post('/interviews', asyncHandler(async (req: AuthRequest, res: Response) => {
  res.status(201).json(await startInterview(req.auth!.sub));
}));
router.get('/interviews/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json(await getInterview(req.auth!.sub, paramId(req)));
}));
router.post('/interviews/:id/answer', validateBody(answerSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json(await answerInterview(req.auth!.sub, paramId(req), req.body.answer, req.body.answerSeconds));
}));
router.post('/interviews/:id/finish', asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json(await finishInterview(req.auth!.sub, paramId(req)));
}));

router.post('/transcribe', audioUpload.single('audio'), asyncHandler(async (req: AuthRequest, res: Response) => {
  const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
  if (!file) throw httpError(400, 'Audio file required');
  const form = new FormData();
  form.append('audio', new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }), file.originalname || 'answer.webm');
  res.json(await aiRequest('/v1/transcribe', { method: 'POST', form, timeoutMs: 90000 }));
}));

export default router;
