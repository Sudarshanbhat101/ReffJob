import type { Response } from 'express';
import { UserRole } from '@prisma/client';
import type { AuthRequest } from '../middlewares/auth.js';
import { prisma } from '../lib/prisma.js';
import { extractJobMetadata, isValidJobUrl } from '../services/jobMetadataService.js';
import { serializeJob } from '../utils/serializers.js';

export async function getJobs(_req: AuthRequest, res: Response) {
  const jobs = await prisma.jobLink.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(jobs.map(serializeJob));
}

export async function createJob(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  if (auth.role !== UserRole.alumni) {
    return res.status(403).json({ error: 'Authenticated alumni required' });
  }

  const { company, title, location, type, skills, experience, url, description } = req.body;
  let normalizedUrl = '';
  let source = 'custom';
  let metaTitle = title;
  let metaCompany = company;

  if (url && isValidJobUrl(url)) {
    const extracted = await extractJobMetadata(url);
    normalizedUrl = extracted.normalizedUrl;
    source = extracted.source;
    metaTitle = extracted.title || title;
    metaCompany = extracted.company || company;
  }

  const job = await prisma.jobLink.create({
    data: {
      alumniId: auth.sub,
      url: url || '',
      normalizedUrl: normalizedUrl || url || '',
      source,
      company: metaCompany,
      title: metaTitle,
      location,
      type,
      skills,
      experience,
      description,
    },
  });

  return res.status(201).json(serializeJob(job));
}
