import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { prisma } from '../lib/prisma.js';

export async function getStats(_req: AuthRequest, res: Response) {
  const [students, alumni, requestCount, jobCount] = await Promise.all([
    prisma.student.count({ where: { deletedAt: null } }),
    prisma.alumni.count({ where: { deletedAt: null } }),
    prisma.referralRequest.count({ where: { deletedAt: null } }),
    prisma.jobLink.count({ where: { deletedAt: null } }),
  ]);
  const userCount = students + alumni + (await prisma.admin.count({ where: { deletedAt: null } }));

  return res.json({ userCount, requestCount, jobCount, leadCount: 0 });
}
