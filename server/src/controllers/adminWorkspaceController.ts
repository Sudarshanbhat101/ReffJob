import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { paramId } from '../utils/params.js';
import {
  getAdminDashboardStats,
  listAdminRequests,
  getAdminRequestDetail,
  listAlumniForAssignment,
  verifyRequest,
  forwardRequest,
  requestImprovements,
  rejectRequest,
  getAdminActivity,
} from '../services/adminWorkflowService.js';

function handleServiceError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Request failed';
  if (message.includes('not found')) return res.status(404).json({ error: message });
  if (message.includes('required') || message.includes('cannot') || message.includes('must')) {
    return res.status(400).json({ error: message });
  }
  return res.status(400).json({ error: message });
}

export async function getDashboard(req: AuthRequest, res: Response) {
  const stats = await getAdminDashboardStats();
  return res.json(stats);
}

export async function getRequests(req: AuthRequest, res: Response) {
  const filter = String(req.query.filter || 'all');
  const items = await listAdminRequests(filter);
  return res.json({ items, filter });
}

export async function getRequestById(req: AuthRequest, res: Response) {
  const detail = await getAdminRequestDetail(paramId(req));
  if (!detail) return res.status(404).json({ error: 'Request not found' });
  return res.json(detail);
}

export async function getAlumniList(req: AuthRequest, res: Response) {
  const company = String(req.query.company || '');
  const items = await listAlumniForAssignment(company);
  return res.json(
    items.map((a) => ({
      id: a.id,
      name: a.name,
      company: a.company,
      label: `${a.name} · ${a.company}${a.verifiedByAdmin ? '' : ' (Unverified)'}${a.acceptingRefs ? '' : ' (Paused)'}`,
    }))
  );
}

export async function postVerify(req: AuthRequest, res: Response) {
  try {
    const { note } = req.body as { note?: string };
    await verifyRequest(paramId(req), req.auth!.sub, note);
    const detail = await getAdminRequestDetail(paramId(req));
    return res.json(detail);
  } catch (err) {
    return handleServiceError(res, err);
  }
}

export async function postForward(req: AuthRequest, res: Response) {
  try {
    const { alumniId, note } = req.body as { alumniId: string; note?: string };
    await forwardRequest(paramId(req), req.auth!.sub, alumniId, note);
    const detail = await getAdminRequestDetail(paramId(req));
    return res.json(detail);
  } catch (err) {
    return handleServiceError(res, err);
  }
}

export async function postImprovement(req: AuthRequest, res: Response) {
  try {
    const { note } = req.body as { note: string };
    await requestImprovements(paramId(req), req.auth!.sub, note);
    const detail = await getAdminRequestDetail(paramId(req));
    return res.json(detail);
  } catch (err) {
    return handleServiceError(res, err);
  }
}

export async function postReject(req: AuthRequest, res: Response) {
  try {
    const { note } = req.body as { note: string };
    await rejectRequest(paramId(req), req.auth!.sub, note);
    const detail = await getAdminRequestDetail(paramId(req));
    return res.json(detail);
  } catch (err) {
    return handleServiceError(res, err);
  }
}

export async function getActivity(req: AuthRequest, res: Response) {
  const limit = Math.min(50, parseInt(String(req.query.limit || '30'), 10));
  const items = await getAdminActivity(limit);
  return res.json({ items });
}
