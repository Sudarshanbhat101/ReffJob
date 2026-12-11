import type { Response } from 'express';
import { UserRole } from '@prisma/client';
import type { AuthRequest } from '../middlewares/auth.js';
import { prisma } from '../lib/prisma.js';
import { serializeReferralForStudent, serializeStudentProfile } from '../utils/serializers.js';
import { getAiSummary } from '../services/interviewService.js';
import { getStudentStats, buildActivityFeed } from '../services/studentService.js';
import { createStudentReferral } from '../services/studentReferralService.js';
import { resubmitAfterImprovement } from '../services/adminWorkflowService.js';
import { paramId } from '../utils/params.js';
import { storePdf, ensureUploadDir } from '../lib/storage.js';

export async function getDashboard(req: AuthRequest, res: Response) {
  const studentId = req.auth!.sub;
  const student = await prisma.student.findFirst({ where: { id: studentId, deletedAt: null } });
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const stats = await getStudentStats(studentId);
  const recentRequests = await prisma.referralRequest.findMany({
    where: { studentId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 4,
    include: { student: true },
  });

  return res.json({
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      college: student.college,
    },
    stats,
    ai: await getAiSummary(studentId),
    recentRequests: recentRequests.map(serializeReferralForStudent),
  });
}

export async function getRequests(req: AuthRequest, res: Response) {
  const studentId = req.auth!.sub;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10)));
  const q = String(req.query.q || '').trim().toLowerCase();
  const skip = (page - 1) * limit;

  const where: {
    studentId: string;
    deletedAt: null;
    OR?: Array<{ jobCompany?: { contains: string; mode: 'insensitive' }; jobTitle?: { contains: string; mode: 'insensitive' } }>;
  } = { studentId, deletedAt: null };

  if (q) {
    where.OR = [
      { jobCompany: { contains: q, mode: 'insensitive' } },
      { jobTitle: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.referralRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { student: true },
    }),
    prisma.referralRequest.count({ where }),
  ]);

  return res.json({
    items: items.map(serializeReferralForStudent),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function postRequest(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  const { company, jobTitle, jobId, jobUrl, message, resume, studentNote } = req.body;

  const activeCv = await prisma.uploadedCv.findFirst({
    where: { studentId: auth.sub, isActive: true, deletedAt: null },
  });

  if (!resume && !activeCv) {
    return res.status(400).json({ error: 'Please upload your resume before requesting referral.' });
  }

  const created = await createStudentReferral({
    studentId: auth.sub,
    company,
    jobTitle,
    jobId,
    jobUrl: jobUrl || undefined,
    message,
    studentNote,
    resume,
  });

  return res.status(201).json(created);
}

export async function resubmitRequest(req: AuthRequest, res: Response) {
  try {
    const updated = await resubmitAfterImprovement(paramId(req), req.auth!.sub, req.body?.studentNote);
    return res.json(serializeReferralForStudent(updated));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Resubmit failed';
    return res.status(400).json({ error: message });
  }
}

export async function getActivity(req: AuthRequest, res: Response) {
  const limit = Math.min(30, parseInt(String(req.query.limit || '15'), 10));
  const items = await buildActivityFeed(req.auth!.sub, limit);
  return res.json({
    items: items.map((i) => ({
      ...i,
      createdAt: i.createdAt.toISOString(),
    })),
  });
}

export async function getResume(req: AuthRequest, res: Response) {
  const cv = await prisma.uploadedCv.findFirst({
    where: { studentId: req.auth!.sub, isActive: true, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!cv) {
    return res.json({ hasResume: false, resume: null });
  }

  return res.json({
    hasResume: true,
    resume: {
      id: cv.id,
      originalName: cv.originalName,
      sizeBytes: cv.sizeBytes,
      uploadedAt: cv.createdAt,
      downloadUrl: `/api/v1/cv/${cv.id}/download`,
    },
  });
}

export async function postResume(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  if (auth.role !== UserRole.student) {
    return res.status(403).json({ error: 'Students only' });
  }

  const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
  if (!file) return res.status(400).json({ error: 'PDF file required' });

  await ensureUploadDir();
  const stored = await storePdf(file.buffer, file.originalname, file.mimetype);

  await prisma.uploadedCv.updateMany({
    where: { studentId: auth.sub, isActive: true },
    data: { isActive: false },
  });

  const cv = await prisma.uploadedCv.create({
    data: {
      studentId: auth.sub,
      storageKey: stored.storageKey,
      originalName: stored.originalName,
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
      fileData: file.buffer,
      isActive: true,
    },
  });

  await prisma.notification.create({
    data: {
      studentId: auth.sub,
      title: 'Resume updated',
      body: `Your resume "${cv.originalName}" is now active.`,
    },
  });

  return res.status(201).json({
    hasResume: true,
    resume: {
      id: cv.id,
      originalName: cv.originalName,
      sizeBytes: cv.sizeBytes,
      uploadedAt: cv.createdAt,
      downloadUrl: `/api/v1/cv/${cv.id}/download`,
    },
  });
}

export async function getNotifications(req: AuthRequest, res: Response) {
  const items = await prisma.notification.findMany({
    where: { studentId: req.auth!.sub },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return res.json({ items });
}

function nullable(v: string | undefined): string | null | undefined {
  if (v === undefined) return undefined;
  const t = v.trim();
  return t === '' ? null : t;
}

export async function getProfile(req: AuthRequest, res: Response) {
  const s = await prisma.student.findFirst({ where: { id: req.auth!.sub, deletedAt: null } });
  if (!s) return res.status(404).json({ error: 'Student not found' });
  return res.json(serializeStudentProfile(s));
}

export async function patchProfile(req: AuthRequest, res: Response) {
  const b = req.body as {
    name?: string; college?: string; usn?: string; branch?: string; batchYear?: number | null;
    phone?: string; skills?: string; linkedinUrl?: string;
  };
  const updated = await prisma.student.update({
    where: { id: req.auth!.sub },
    data: {
      ...(b.name ? { name: b.name.trim() } : {}),
      ...(b.college ? { college: b.college.trim() } : {}),
      usn: nullable(b.usn)?.toUpperCase(),
      branch: nullable(b.branch),
      batchYear: b.batchYear,
      phone: nullable(b.phone),
      skills: nullable(b.skills),
      linkedinUrl: nullable(b.linkedinUrl),
    },
  });
  return res.json(serializeStudentProfile(updated));
}

export async function patchSettings(req: AuthRequest, res: Response) {
  const updated = await prisma.student.update({
    where: { id: req.auth!.sub },
    data: { emailNotifications: req.body.emailNotifications },
  });
  return res.json({ emailNotifications: updated.emailNotifications });
}

export async function patchNotificationsRead(req: AuthRequest, res: Response) {
  await prisma.notification.updateMany({
    where: { studentId: req.auth!.sub, read: false },
    data: { read: true },
  });
  return res.json({ ok: true });
}
