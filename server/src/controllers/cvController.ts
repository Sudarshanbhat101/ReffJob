import type { Response } from 'express';
import { UserRole } from '@prisma/client';
import type { AuthRequest } from '../middlewares/auth.js';
import { prisma } from '../lib/prisma.js';
import { storePdf, readStoredFile, ensureUploadDir, safeFileName } from '../lib/storage.js';
import { paramId } from '../utils/params.js';

export async function uploadCv(req: AuthRequest, res: Response) {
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

  return res.status(201).json({
    id: cv.id,
    originalName: cv.originalName,
    downloadUrl: `/api/v1/cv/${cv.id}/download`,
  });
}

export async function downloadCv(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  const id = paramId(req);

  const cv = await prisma.uploadedCv.findFirst({
    where: { id, deletedAt: null },
  });
  if (!cv) return res.status(404).json({ error: 'CV not found' });

  if (auth.role === UserRole.student && cv.studentId !== auth.sub) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  if (auth.role === UserRole.alumni) {
    const assigned = await prisma.referralRequest.findFirst({
      where: { uploadedCvId: id, assignedAlumniId: auth.sub, deletedAt: null },
    });
    if (!assigned) return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    let data: Buffer | null = cv.fileData ? Buffer.from(cv.fileData) : null;
    if (!data) {
      try {
        data = await readStoredFile(cv.storageKey);
      } catch {
        const latest = await prisma.uploadedCv.findFirst({
          where: { studentId: cv.studentId, deletedAt: null, fileData: { not: null } },
          orderBy: { createdAt: 'desc' },
        });
        if (latest?.fileData) data = Buffer.from(latest.fileData);
      }
    }
    if (!data) return res.status(404).json({ error: 'CV file is no longer available. Ask the student to re-upload their resume.' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${safeFileName(cv.originalName)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(data);
  } catch {
    return res.status(404).json({ error: 'CV file is no longer available' });
  }
}
