import { Router } from 'express';
import { submitB2b } from '../controllers/b2bController.js';
import { validateBody } from '../middlewares/validate.js';
import { b2bSchema } from '../schemas/b2b.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/', validateBody(b2bSchema), asyncHandler(submitB2b));

export default router;
