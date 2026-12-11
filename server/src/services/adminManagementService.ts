import { Prisma, WorkflowState } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

export async function listAlumniDirectory(q: string, status: string) {
  const where: Prisma.AlumniWhereInput = {
    deletedAt: null,
    ...(status === 'verified' ? { verifiedByAdmin: true } : {}),
    ...(status === 'pending' ? { verifiedByAdmin: false } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { company: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const rows = await prisma.alumni.findMany({
    where,
    orderBy: [{ verifiedByAdmin: 'asc' }, { name: 'asc' }],
    take: 300,
    include: { _count: { select: { assignedRequests: true } } },
  });
  return rows.map((a) => ({
    id: a.id, name: a.name, email: a.email, company: a.company, designation: a.designation,
    batchYear: a.batchYear, location: a.location, domain: a.domain, linkedinUrl: a.linkedinUrl,
    emailVerified: a.emailVerified, verifiedByAdmin: a.verifiedByAdmin, acceptingRefs: a.acceptingRefs,
    source: a.source, assignedRequests: a._count.assignedRequests, createdAt: a.createdAt,
  }));
}

export async function updateAlumniAdmin(
  adminId: string,
  id: string,
  patch: { verified?: boolean; acceptingRefs?: boolean; deactivate?: boolean }
) {
  const existing = await prisma.alumni.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw Object.assign(new Error('Alumni not found'), { status: 404 });

  const data: Prisma.AlumniUpdateInput = {};
  if (patch.verified !== undefined) {
    data.verifiedByAdmin = patch.verified;
    data.verifiedAt = patch.verified ? new Date() : null;
  }
  if (patch.acceptingRefs !== undefined) data.acceptingRefs = patch.acceptingRefs;
  if (patch.deactivate) {
    data.deletedAt = new Date();
    data.acceptingRefs = false;
  }
  const updated = await prisma.alumni.update({ where: { id }, data });
  await prisma.auditLog.create({
    data: { adminId, action: 'update_alumni', entityType: 'alumni', entityId: id, metadata: patch as Prisma.InputJsonValue },
  });
  return updated;
}

export async function clearAllAlumniAdmin(adminId: string) {
  const result = await prisma.$transaction(async (tx) => {
    await tx.referralRequest.updateMany({
      where: { assignedAlumniId: { not: null } },
      data: { assignedAlumniId: null },
    });
    await tx.jobLink.deleteMany({});
    const deleted = await tx.alumni.deleteMany({});
    await tx.auditLog.create({
      data: {
        adminId,
        action: 'clear_all_alumni',
        entityType: 'alumni',
        entityId: 'all',
        metadata: { deletedCount: deleted.count },
      },
    });
    return deleted;
  });
  return { deletedCount: result.count };
}

export async function listStudentsAdmin(q: string) {
  const rows = await prisma.student.findMany({
    where: {
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { usn: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 300,
    include: {
      _count: { select: { referralRequests: true, interviewSessions: true } },
      cvAnalyses: { orderBy: { createdAt: 'desc' }, take: 1, select: { score: true } },
    },
  });
  return rows.map((s) => ({
    id: s.id, name: s.name, email: s.email, usn: s.usn, branch: s.branch, batchYear: s.batchYear,
    emailVerified: s.emailVerified, source: s.source, requests: s._count.referralRequests,
    interviewsUsed: s._count.interviewSessions, extraInterviews: s.extraInterviews,
    cvScore: s.cvAnalyses[0]?.score ?? null, createdAt: s.createdAt,
  }));
}

export async function setExtraInterviews(adminId: string, studentId: string, extra: number) {
  const s = await prisma.student.findFirst({ where: { id: studentId, deletedAt: null } });
  if (!s) throw Object.assign(new Error('Student not found'), { status: 404 });
  const updated = await prisma.student.update({ where: { id: studentId }, data: { extraInterviews: extra } });
  await prisma.auditLog.create({
    data: { adminId, action: 'set_extra_interviews', entityType: 'student', entityId: studentId, metadata: { extra } },
  });
  return updated;
}

export async function getAnalytics() {
  const live = { deletedAt: null } as const;
  const [total, byState, outcomes, topCompanies, students, verifiedStudents, alumni, verifiedAlumni, cvAgg, sessions, avgRow, alumniActivity] =
    await Promise.all([
      prisma.referralRequest.count({ where: live }),
      prisma.referralRequest.groupBy({ by: ['currentState'], where: live, _count: { _all: true } }),
      prisma.referralRequest.groupBy({ by: ['outcome'], where: { ...live, outcome: { not: null } }, _count: { _all: true } }),
      prisma.referralRequest.groupBy({ by: ['jobCompany'], where: live, _count: { _all: true }, orderBy: { _count: { jobCompany: 'desc' } }, take: 8 }),
      prisma.student.count({ where: live }),
      prisma.student.count({ where: { ...live, emailVerified: true } }),
      prisma.alumni.count({ where: live }),
      prisma.alumni.count({ where: { ...live, verifiedByAdmin: true } }),
      prisma.cvAnalysis.aggregate({ _avg: { score: true }, _count: { _all: true } }),
      prisma.interviewSession.aggregate({ where: { status: { not: 'ACTIVE' } }, _avg: { overallScore: true }, _count: { _all: true } }),
      prisma.$queryRaw<{ h: number | null }[]>`SELECT AVG(EXTRACT(EPOCH FROM ("forwardedAt" - "createdAt")) / 3600.0)::float AS h FROM referral_requests WHERE "forwardedAt" IS NOT NULL AND "deletedAt" IS NULL`,
      prisma.referralRequest.groupBy({
        by: ['assignedAlumniId'],
        where: { ...live, assignedAlumniId: { not: null }, currentState: { in: [WorkflowState.REFERRED, WorkflowState.CLOSED] } },
        _count: { _all: true },
        orderBy: { _count: { assignedAlumniId: 'desc' } },
        take: 5,
      }),
    ]);

  const names = await prisma.alumni.findMany({
    where: { id: { in: alumniActivity.map((a) => a.assignedAlumniId as string) } },
    select: { id: true, name: true, company: true },
  });
  const state = Object.fromEntries(byState.map((s) => [s.currentState, s._count._all]));
  const referred = (state.REFERRED ?? 0) + (state.CLOSED ?? 0);
  const outcomeMap = Object.fromEntries(outcomes.map((o) => [o.outcome as string, o._count._all]));

  return {
    requests: { total, byState: state, referred, referralRate: total ? Math.round((referred / total) * 100) : 0 },
    outcomes: outcomeMap,
    hired: outcomeMap.HIRED ?? 0,
    topCompanies: topCompanies.map((c) => ({ company: c.jobCompany, count: c._count._all })),
    topAlumni: alumniActivity.map((a) => {
      const n = names.find((x) => x.id === a.assignedAlumniId);
      return { name: n?.name ?? 'Alumni', company: n?.company ?? '', referrals: a._count._all };
    }),
    avgHoursToForward: avgRow[0]?.h != null ? Math.round(Number(avgRow[0].h) * 10) / 10 : null,
    people: { students, verifiedStudents, alumni, verifiedAlumni },
    ai: {
      cvAnalyses: cvAgg._count._all,
      avgCvScore: cvAgg._avg.score != null ? Math.round(cvAgg._avg.score) : null,
      interviewsCompleted: sessions._count._all,
      avgInterviewScore: sessions._avg.overallScore != null ? Math.round(sessions._avg.overallScore) : null,
    },
  };
}
