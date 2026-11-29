import type { CvAnalysis, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { readStoredFile } from '../lib/storage.js';
import { aiRequest } from '../lib/aiClient.js';
import { httpError } from '../lib/emailPolicy.js';

interface AnalyzeResponse {
  score: number;
  grade?: string;
  breakdown: unknown[];
  skills: string[];
  profile?: unknown;
  strengths: string[];
  issues: unknown[];
  suggestions: string[];
  ai_suggestions?: string[] | null;
  summary?: string;
  engine?: string;
}

export function serializeAnalysis(a: CvAnalysis) {
  return {
    id: a.id,
    score: a.score,
    breakdown: a.breakdown,
    skills: a.skills,
    profile: a.profile,
    strengths: a.strengths,
    issues: a.issues,
    suggestions: a.suggestions,
    aiSuggestions: a.aiSuggestions,
    summary: a.summary,
    engine: a.engine,
    uploadedCvId: a.uploadedCvId,
    createdAt: a.createdAt,
  };
}

export async function getLatestAnalysis(studentId: string) {
  const a = await prisma.cvAnalysis.findFirst({ where: { studentId }, orderBy: { createdAt: 'desc' } });
  const cv = await prisma.uploadedCv.findFirst({
    where: { studentId, isActive: true, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  return {
    analysis: a ? serializeAnalysis(a) : null,
    hasResume: Boolean(cv),
    /** true when the active resume has not been analysed yet */
    stale: Boolean(cv && a && a.uploadedCvId !== cv.id),
    resumeName: cv?.originalName ?? null,
  };
}

export async function analyzeStudentCv(studentId: string, force = false) {
  const cv = await prisma.uploadedCv.findFirst({
    where: { studentId, isActive: true, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!cv) throw httpError(400, 'Upload your resume (PDF) before running the AI scorer.');

  if (!force) {
    const existing = await prisma.cvAnalysis.findFirst({
      where: { studentId, uploadedCvId: cv.id },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return serializeAnalysis(existing);
  }

  let buffer: Buffer;
  try {
    buffer = await readStoredFile(cv.storageKey);
  } catch {
    throw httpError(404, 'Your resume file could not be read. Please upload it again.');
  }

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)], { type: 'application/pdf' }), cv.originalName || 'resume.pdf');

  const result = await aiRequest<AnalyzeResponse>('/v1/resume/analyze', { method: 'POST', form });

  const saved = await prisma.cvAnalysis.create({
    data: {
      studentId,
      uploadedCvId: cv.id,
      score: Math.max(0, Math.min(100, Math.round(result.score))),
      breakdown: result.breakdown as Prisma.InputJsonValue,
      skills: (result.skills ?? []) as Prisma.InputJsonValue,
      profile: (result.profile ?? undefined) as Prisma.InputJsonValue | undefined,
      strengths: (result.strengths ?? []) as Prisma.InputJsonValue,
      issues: (result.issues ?? []) as Prisma.InputJsonValue,
      suggestions: (result.suggestions ?? []) as Prisma.InputJsonValue,
      aiSuggestions: (result.ai_suggestions ?? undefined) as Prisma.InputJsonValue | undefined,
      summary: result.summary ?? null,
      engine: result.engine ?? 'rules',
    },
  });
  return serializeAnalysis(saved);
}
