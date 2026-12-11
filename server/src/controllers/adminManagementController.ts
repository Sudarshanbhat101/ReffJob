import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import {
  listAlumniDirectory, updateAlumniAdmin, clearAllAlumniAdmin, listStudentsAdmin, setExtraInterviews, getAnalytics,
} from '../services/adminManagementService.js';
import { paramId } from '../utils/params.js';

export async function getAlumniDirectory(req: AuthRequest, res: Response) {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  res.json(await listAlumniDirectory(q, status));
}

export async function patchAlumni(req: AuthRequest, res: Response) {
  const { verified, acceptingRefs, deactivate } = req.body as { verified?: boolean; acceptingRefs?: boolean; deactivate?: boolean };
  res.json(await updateAlumniAdmin(req.auth!.sub, paramId(req), { verified, acceptingRefs, deactivate }));
}

export async function deleteAllAlumni(req: AuthRequest, res: Response) {
  res.json(await clearAllAlumniAdmin(req.auth!.sub));
}

export async function getStudentsAdmin(req: AuthRequest, res: Response) {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  res.json(await listStudentsAdmin(q));
}

export async function patchStudentInterviews(req: AuthRequest, res: Response) {
  const extra = Number(req.body.extra);
  res.json(await setExtraInterviews(req.auth!.sub, paramId(req), Number.isFinite(extra) ? Math.max(0, Math.min(20, extra)) : 0));
}

export async function getAdminAnalytics(_req: AuthRequest, res: Response) {
  res.json(await getAnalytics());
}
