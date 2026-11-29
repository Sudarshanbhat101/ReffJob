import type { InterviewSession, InterviewTurn, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { aiRequest } from '../lib/aiClient.js';
import { httpError } from '../lib/emailPolicy.js';

const ANSWER_GRACE_SEC = 60;
const MAX_ANSWER_CHARS = 4000;

interface AiQuestion {
  id?: string;
  topic: string;
  difficulty: string;
  text: string;
  expected_points?: string[];
}
interface NextResponse { done: boolean; reason?: string; question?: AiQuestion; engine?: string }
interface EvalResponse {
  score: number;
  feedback: { summary?: string; strengths?: string[]; improvements?: string[]; missed_points?: string[]; model_answer_hint?: string };
  engine?: string;
}
interface ReportResponse {
  overall_score: number;
  grade?: string;
  competencies: { topic: string; score: number; questions: number }[];
  strengths: string[];
  weaknesses: string[];
  study_plan: string[];
  summary: string;
  engine?: string;
}

type SessionWithTurns = InterviewSession & { turns: InterviewTurn[] };

// ───────────────────────── quota ─────────────────────────

export async function getQuota(studentId: string) {
  const [student, used] = await Promise.all([
    prisma.student.findUnique({ where: { id: studentId }, select: { extraInterviews: true } }),
    prisma.interviewSession.count({ where: { studentId } }),
  ]);
  const quota = env.INTERVIEW_QUOTA + (student?.extraInterviews ?? 0);
  return { quota, used, remaining: Math.max(0, quota - used), timeLimitSec: env.INTERVIEW_TIME_LIMIT_SEC };
}

export async function getAiSummary(studentId: string) {
  const [analysis, quota, last] = await Promise.all([
    prisma.cvAnalysis.findFirst({ where: { studentId }, orderBy: { createdAt: 'desc' }, select: { score: true, createdAt: true } }),
    getQuota(studentId),
    prisma.interviewSession.findFirst({
      where: { studentId, status: { not: 'ACTIVE' } },
      orderBy: { createdAt: 'desc' },
      select: { overallScore: true },
    }),
  ]);
  return {
    cvScore: analysis?.score ?? null,
    cvAnalyzedAt: analysis?.createdAt ?? null,
    interviews: { ...quota, lastScore: last?.overallScore ?? null },
  };
}

// ───────────────────────── views ─────────────────────────

function remainingSeconds(s: { startedAt: Date; timeLimitSec: number }): number {
  return Math.max(0, s.timeLimitSec - Math.floor((Date.now() - s.startedAt.getTime()) / 1000));
}

/** Never exposes expected answer points for an unanswered question. */
export function sessionView(s: SessionWithTurns) {
  const turns = [...s.turns].sort((a, b) => a.idx - b.idx);
  const current = s.status === 'ACTIVE' ? turns.find((t) => t.answer === null) : undefined;
  return {
    id: s.id,
    status: s.status,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    timeLimitSec: s.timeLimitSec,
    remainingSec: s.status === 'ACTIVE' ? remainingSeconds(s) : 0,
    engine: s.engine,
    overallScore: s.overallScore,
    report: s.report,
    answeredCount: turns.filter((t) => t.answer !== null).length,
    currentQuestion: current ? { idx: current.idx, topic: current.topic, difficulty: current.difficulty, text: current.question } : null,
    turns: turns
      .filter((t) => t.answer !== null)
      .map((t) => ({
        idx: t.idx, topic: t.topic, difficulty: t.difficulty, question: t.question,
        answer: t.answer, score: t.score, feedback: t.feedback, answerSeconds: t.answerSeconds,
      })),
  };
}

async function loadOwned(studentId: string, id: string): Promise<SessionWithTurns> {
  const s = await prisma.interviewSession.findFirst({ where: { id, studentId }, include: { turns: true } });
  if (!s) throw httpError(404, 'Interview not found');
  return s;
}

// ───────────────────────── AI calls ─────────────────────────

function profileOf(analysis: { profile: unknown; skills: unknown } | null) {
  if (!analysis) return { skills: [], projects: [] };
  const base = (analysis.profile && typeof analysis.profile === 'object' ? analysis.profile : {}) as Record<string, unknown>;
  return { ...base, skills: Array.isArray(analysis.skills) ? analysis.skills : [] };
}

function askedPayload(turns: InterviewTurn[]) {
  return [...turns]
    .sort((a, b) => a.idx - b.idx)
    .map((t) => ({ question_id: t.questionId, topic: t.topic, difficulty: t.difficulty, question: t.question, score: t.score }));
}

async function requestNext(s: SessionWithTurns, profile: unknown): Promise<NextResponse> {
  const elapsed = Math.floor((Date.now() - s.startedAt.getTime()) / 1000);
  return aiRequest<NextResponse>('/v1/interview/next', {
    method: 'POST',
    json: { profile, asked: askedPayload(s.turns), elapsed_seconds: elapsed, time_limit_seconds: s.timeLimitSec },
    timeoutMs: 45000,
  });
}

async function addTurn(sessionId: string, idx: number, q: AiQuestion) {
  return prisma.interviewTurn.create({
    data: {
      sessionId, idx,
      topic: q.topic, difficulty: q.difficulty, questionId: q.id ?? null, question: q.text,
      expectedPoints: (q.expected_points ?? []) as Prisma.InputJsonValue,
    },
  });
}

export function localReport(turns: InterviewTurn[]): ReportResponse {
  const answered = turns.filter((t) => t.answer !== null && t.score !== null);
  const byTopic = new Map<string, number[]>();
  for (const t of answered) byTopic.set(t.topic, [...(byTopic.get(t.topic) ?? []), t.score as number]);
  const competencies = [...byTopic.entries()].map(([topic, scores]) => ({
    topic,
    score: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10),
    questions: scores.length,
  }));
  const overall = answered.length
    ? Math.round((answered.reduce((a, t) => a + (t.score as number), 0) / answered.length) * 10)
    : 0;
  return {
    overall_score: overall,
    grade: overall >= 80 ? 'A' : overall >= 65 ? 'B' : overall >= 50 ? 'C' : 'D',
    competencies,
    strengths: competencies.filter((c) => c.score >= 70).map((c) => `Solid ${c.topic} fundamentals`),
    weaknesses: competencies.filter((c) => c.score < 50).map((c) => `${c.topic} needs more practice`),
    study_plan: competencies.filter((c) => c.score < 70).map((c) => `Revise core ${c.topic} concepts and practise explaining them aloud.`),
    summary: `You answered ${answered.length} question(s) with an overall score of ${overall}/100.`,
    engine: 'local',
  };
}

async function finalize(s: SessionWithTurns, status: 'COMPLETED' | 'EXPIRED') {
  const answered = s.turns.filter((t) => t.answer !== null);
  const profile = s.cvAnalysisId
    ? profileOf(await prisma.cvAnalysis.findUnique({ where: { id: s.cvAnalysisId }, select: { profile: true, skills: true } }))
    : { skills: [] };

  let report: ReportResponse;
  try {
    report = await aiRequest<ReportResponse>('/v1/interview/report', {
      method: 'POST',
      json: {
        profile,
        duration_seconds: Math.min(s.timeLimitSec, Math.floor((Date.now() - s.startedAt.getTime()) / 1000)),
        turns: answered.map((t) => ({ topic: t.topic, difficulty: t.difficulty, question: t.question, answer: t.answer, score: t.score, feedback: t.feedback })),
      },
      timeoutMs: 45000,
    });
  } catch {
    report = localReport(s.turns); // never leave a finished interview without a result
  }

  const updated = await prisma.interviewSession.update({
    where: { id: s.id },
    data: {
      status,
      endedAt: new Date(),
      overallScore: Math.max(0, Math.min(100, Math.round(report.overall_score))),
      report: report as unknown as Prisma.InputJsonValue,
      engine: report.engine ?? s.engine,
    },
    include: { turns: true },
  });
  return updated;
}

// ───────────────────────── public API ─────────────────────────

export async function startInterview(studentId: string) {
  const active = await prisma.interviewSession.findFirst({
    where: { studentId, status: 'ACTIVE' },
    include: { turns: true },
  });
  if (active) {
    if (remainingSeconds(active) > 0) return sessionView(active); // resume, does not use a new attempt
    await finalize(active, 'EXPIRED');
  }

  const q = await getQuota(studentId);
  if (q.remaining <= 0) {
    throw httpError(403, `You have used all ${q.quota} AI interview attempts. Ask your placement cell for more.`);
  }

  const analysis = await prisma.cvAnalysis.findFirst({ where: { studentId }, orderBy: { createdAt: 'desc' } });
  const session = await prisma.interviewSession.create({
    data: { studentId, cvAnalysisId: analysis?.id ?? null, timeLimitSec: env.INTERVIEW_TIME_LIMIT_SEC },
    include: { turns: true },
  });

  try {
    const next = await requestNext(session, profileOf(analysis));
    if (next.done || !next.question) throw httpError(503, 'Could not prepare the first question.');
    await addTurn(session.id, 0, next.question);
    if (next.engine) await prisma.interviewSession.update({ where: { id: session.id }, data: { engine: next.engine } });
  } catch (err) {
    // A failed start must not burn one of the student's attempts.
    await prisma.interviewSession.delete({ where: { id: session.id } }).catch(() => undefined);
    throw err;
  }
  return sessionView(await loadOwned(studentId, session.id));
}

export async function answerInterview(studentId: string, sessionId: string, rawAnswer: string, answerSeconds?: number) {
  const s = await loadOwned(studentId, sessionId);
  if (s.status !== 'ACTIVE') throw httpError(409, 'This interview has already ended.');

  const elapsed = Math.floor((Date.now() - s.startedAt.getTime()) / 1000);
  if (elapsed > s.timeLimitSec + ANSWER_GRACE_SEC) {
    const done = await finalize(s, 'EXPIRED');
    return { done: true, expired: true, evaluation: null, session: sessionView(done) };
  }

  const answer = rawAnswer.trim();
  if (!answer) throw httpError(400, 'Please type or speak an answer first.');
  if (answer.length > MAX_ANSWER_CHARS) throw httpError(400, `Answers are limited to ${MAX_ANSWER_CHARS} characters.`);

  const turn = [...s.turns].sort((a, b) => a.idx - b.idx).find((t) => t.answer === null);
  if (!turn) throw httpError(409, 'There is no open question.');

  const analysis = s.cvAnalysisId
    ? await prisma.cvAnalysis.findUnique({ where: { id: s.cvAnalysisId }, select: { profile: true, skills: true } })
    : null;
  const profile = profileOf(analysis);

  const evaluation = await aiRequest<EvalResponse>('/v1/interview/evaluate', {
    method: 'POST',
    json: {
      question: turn.question, topic: turn.topic, difficulty: turn.difficulty,
      expected_points: Array.isArray(turn.expectedPoints) ? turn.expectedPoints : [],
      answer, profile,
    },
    timeoutMs: 60000,
  });

  const score = Math.max(0, Math.min(10, Number(evaluation.score)));
  await prisma.interviewTurn.update({
    where: { id: turn.id },
    data: {
      answer, score,
      feedback: evaluation.feedback as unknown as Prisma.InputJsonValue,
      answerSeconds: answerSeconds && answerSeconds > 0 ? Math.min(answerSeconds, 3600) : null,
      answeredAt: new Date(),
    },
  });

  const fresh = await loadOwned(studentId, sessionId);
  const outOfTime = remainingSeconds(fresh) <= 0;
  let next: NextResponse = { done: true, reason: 'time' };
  if (!outOfTime) {
    try {
      next = await requestNext(fresh, profile);
    } catch {
      next = { done: true, reason: 'ai_unavailable' };
    }
  }

  if (next.done || !next.question) {
    const done = await finalize(fresh, outOfTime ? 'EXPIRED' : 'COMPLETED');
    return { done: true, expired: outOfTime, evaluation: { score, ...evaluation.feedback }, session: sessionView(done) };
  }

  await addTurn(sessionId, turn.idx + 1, next.question).catch(() => undefined); // unique(sessionId, idx) guards double submits
  return { done: false, expired: false, evaluation: { score, ...evaluation.feedback }, session: sessionView(await loadOwned(studentId, sessionId)) };
}

export async function finishInterview(studentId: string, sessionId: string) {
  const s = await loadOwned(studentId, sessionId);
  if (s.status !== 'ACTIVE') return sessionView(s);
  if (!s.turns.some((t) => t.answer !== null)) {
    // Nothing answered: cancel and give the attempt back.
    await prisma.interviewSession.delete({ where: { id: s.id } });
    return { cancelled: true };
  }
  return sessionView(await finalize(s, 'COMPLETED'));
}

export async function getInterview(studentId: string, sessionId: string) {
  const s = await loadOwned(studentId, sessionId);
  if (s.status === 'ACTIVE' && remainingSeconds(s) <= 0) {
    return sessionView(await finalize(s, 'EXPIRED'));
  }
  return sessionView(s);
}

export async function listInterviews(studentId: string) {
  const rows = await prisma.interviewSession.findMany({
    where: { studentId },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: { _count: { select: { turns: true } } },
  });
  return rows.map((r) => ({
    id: r.id, status: r.status, startedAt: r.startedAt, endedAt: r.endedAt,
    overallScore: r.overallScore, questions: r._count.turns, engine: r.engine,
  }));
}
