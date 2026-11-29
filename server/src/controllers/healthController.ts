import type { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export async function health(_req: Request, res: Response) {
  let db = 'down';
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = 'up';
  } catch {
    db = 'down';
  }
  const status = db === 'up' ? 'ok' : 'degraded';
  res.status(db === 'up' ? 200 : 503).json({ status, db, timestamp: new Date().toISOString() });
}
