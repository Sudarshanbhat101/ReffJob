import { prisma } from '../lib/prisma.js';
import { aiRequest, AiUnavailableError } from '../lib/aiClient.js';

export interface MatchResult {
  score: number | null;
  details: { matched: string[]; missing: string[]; roleFamily?: string; source: 'ai' | 'local' | 'none' } | null;
}

const STOP = new Set(['and', 'the', 'for', 'with', 'developer', 'engineer', 'software', 'intern', 'trainee', 'associate', 'junior', 'senior', 'sde', 'role']);

function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z+#.]{1,}/g) ?? []).filter((t) => !STOP.has(t));
}

/** Used only when the AI service is unreachable. */
export function localMatch(skills: string[], jobTitle: string, jobDescription: string | undefined, cvScore: number): MatchResult {
  const jobTokens = new Set(tokens(`${jobTitle} ${jobDescription ?? ''}`));
  const matched = skills.filter((s) => jobTokens.has(s.toLowerCase()));
  const overlap = jobTokens.size ? matched.length / Math.min(jobTokens.size, 8) : 0;
  const score = Math.max(10, Math.min(100, Math.round(cvScore * 0.6 + Math.min(1, overlap) * 40)));
  return { score, details: { matched, missing: [], source: 'local' } };
}

export async function computeMatchForRequest(
  studentId: string,
  jobTitle: string,
  jobDescription?: string
): Promise<MatchResult> {
  const analysis = await prisma.cvAnalysis.findFirst({
    where: { studentId },
    orderBy: { createdAt: 'desc' },
  });
  if (!analysis) return { score: null, details: null };

  const skills = Array.isArray(analysis.skills)
    ? (analysis.skills as unknown[]).filter((s): s is string => typeof s === 'string')
    : [];

  try {
    const res = await aiRequest<{ score: number; matched: string[]; missing: string[]; role_family?: string }>('/v1/match', {
      method: 'POST',
      json: { skills, job_title: jobTitle, job_description: jobDescription ?? '', cv_score: analysis.score },
      timeoutMs: 8000,
    });
    return {
      score: Math.round(res.score),
      details: { matched: res.matched ?? [], missing: res.missing ?? [], roleFamily: res.role_family, source: 'ai' },
    };
  } catch (err) {
    if (!(err instanceof AiUnavailableError)) console.error('[match] unexpected error', err);
    return localMatch(skills, jobTitle, jobDescription, analysis.score);
  }
}
