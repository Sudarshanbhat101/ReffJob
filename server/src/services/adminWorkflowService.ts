import { Prisma, WorkflowState } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import {
  assertTransition,
  adminStatusLabel,
  AWAITING_ADMIN_STATES,
  CLOSED_STATES,
  FORWARDED_STATES,
  statesForAdminFilter,
} from './workflowService.js';
import { sendEmailSafe, stateChangeEmailTemplate, alumniAssignedEmailTemplate } from '../lib/mailer.js';
import { computeMatchForRequest } from './matchService.js';
import { notifyStudent } from './notifyService.js';

function jobIdFromUrl(url: string): string {
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`);
    const parts = u.pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || url.slice(0, 40);
  } catch {
    return url.slice(0, 40);
  }
}

export async function getAdminDashboardStats() {
  const base = { deletedAt: null };
  const [awaitingReview, forwardedToAlumni, closed, total] = await Promise.all([
    prisma.referralRequest.count({
      where: { ...base, currentState: { in: AWAITING_ADMIN_STATES } },
    }),
    prisma.referralRequest.count({
      where: { ...base, currentState: { in: FORWARDED_STATES } },
    }),
    prisma.referralRequest.count({
      where: { ...base, currentState: { in: CLOSED_STATES } },
    }),
    prisma.referralRequest.count({ where: base }),
  ]);
  return { awaitingReview, forwardedToAlumni, closed, total };
}

export async function listAdminRequests(filter: string) {
  const states = statesForAdminFilter(filter);
  const where = {
    deletedAt: null,
    ...(states ? { currentState: { in: states } } : {}),
  };

  const rows = await prisma.referralRequest.findMany({
    where,
    include: { student: true },
    orderBy: { createdAt: 'desc' },
  });

  return rows.map((r) => ({
    id: r.id,
    jobTitle: r.jobTitle,
    company: r.jobCompany,
    studentName: r.student.name,
    jobId: jobIdFromUrl(r.jobUrl),
    jobUrl: r.jobUrl,
    status: r.currentState,
    statusLabel: adminStatusLabel(r.currentState),
    createdAt: r.createdAt,
  }));
}

export async function getAdminRequestDetail(id: string) {
  const r = await prisma.referralRequest.findFirst({
    where: { id, deletedAt: null },
    include: {
      student: true,
      assignedAlumni: true,
      uploadedCv: true,
    },
  });
  if (!r) return null;

  const resumeDownload =
    r.uploadedCvId != null
      ? `/api/v1/cv/${r.uploadedCvId}/download`
      : r.resumeLink?.startsWith('/api')
        ? r.resumeLink
        : null;

  return {
    id: r.id,
    status: r.currentState,
    statusLabel: adminStatusLabel(r.currentState),
    createdAt: r.createdAt,
    adminNote: r.adminNote,
    feedback: r.feedback,
    verifiedAt: r.verifiedAt,
    forwardedAt: r.forwardedAt,
    rejectedAt: r.rejectedAt,
    student: {
      id: r.student.id,
      name: r.student.name,
      email: r.student.email,
      college: r.student.college,
      profilePath: `/student/profile`,
    },
    job: {
      title: r.jobTitle,
      company: r.jobCompany,
      jobId: jobIdFromUrl(r.jobUrl),
      jobUrl: r.jobUrl,
    },
    resume: {
      hasResume: Boolean(resumeDownload),
      previewUrl: resumeDownload,
      downloadUrl: resumeDownload,
      fileName: r.uploadedCv?.originalName ?? null,
    },
    assignedAlumni: r.assignedAlumni
      ? { id: r.assignedAlumni.id, name: r.assignedAlumni.name, company: r.assignedAlumni.company }
      : null,
    canVerify:
      r.currentState === WorkflowState.REQUESTED ||
      r.currentState === WorkflowState.ADMIN_REVIEW,
    canForward: r.currentState === WorkflowState.ADMIN_VERIFIED,
    canImprovement:
      r.currentState === WorkflowState.ADMIN_REVIEW ||
      r.currentState === WorkflowState.ADMIN_VERIFIED,
    canReject: !CLOSED_STATES.includes(r.currentState),
  };
}

export async function listAlumniForAssignment(company?: string) {
  const alumni = await prisma.alumni.findMany({
    where: { deletedAt: null, acceptingRefs: true },
    orderBy: [{ verifiedByAdmin: 'desc' }, { name: 'asc' }],
  });
  if (!company?.trim()) return alumni;
  const c = company.trim().toLowerCase();
  const isMatch = (aCompany: string) => {
    const ac = aCompany.trim().toLowerCase();
    return Boolean(ac) && (ac.includes(c) || c.includes(ac));
  };
  const matched = alumni.filter((a) => isMatch(a.company));
  const rest = alumni.filter((a) => !isMatch(a.company));
  return matched.length ? [...matched, ...rest] : alumni;
}

async function writeAudit(
  adminId: string,
  action: string,
  entityId: string,
  metadata?: Record<string, unknown>
) {
  await prisma.auditLog.create({
    data: {
      adminId,
      action,
      entityType: 'referral_request',
      entityId,
      metadata: (metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

async function transitionRequest(
  requestId: string,
  adminId: string,
  from: WorkflowState,
  to: WorkflowState,
  data: Prisma.ReferralRequestUpdateInput,
  note?: string
) {
  assertTransition(from, to);
  return prisma.$transaction(async (tx) => {
    const updated = await tx.referralRequest.update({
      where: { id: requestId },
      data,
      include: { student: true, assignedAlumni: true },
    });
    await tx.workflowStateLog.create({
      data: {
        requestId,
        fromState: from,
        toState: to,
        actorType: 'admin',
        actorId: adminId,
        note,
      },
    });
    return updated;
  });
}

export async function verifyRequest(requestId: string, adminId: string, note?: string) {
  const existing = await prisma.referralRequest.findFirst({
    where: { id: requestId, deletedAt: null },
    include: { student: true },
  });
  if (!existing) throw new Error('Request not found');

  const from = existing.currentState;
  if (from !== WorkflowState.REQUESTED && from !== WorkflowState.ADMIN_REVIEW) {
    throw new Error('Request cannot be verified in its current state');
  }

  const updated = await transitionRequest(
    requestId,
    adminId,
    from,
    WorkflowState.ADMIN_VERIFIED,
    {
      currentState: WorkflowState.ADMIN_VERIFIED,
      verifiedByAdminId: adminId,
      verifiedAt: new Date(),
      adminNote: note ?? existing.adminNote,
      reviewComment: note ?? existing.reviewComment ?? null,
    },
    note
  );

  await writeAudit(adminId, 'verify_request', requestId, { note });
  await notifyStudent(
    updated.studentId, 'Admin reviewed your request', `${updated.jobTitle} at ${updated.jobCompany} has been verified by admin.`,
    { subject: 'Referral request verified', html: stateChangeEmailTemplate('Approved', updated.jobCompany) }
  );
  return updated;
}

export async function forwardRequest(
  requestId: string,
  adminId: string,
  alumniId: string,
  note?: string
) {
  if (!alumniId) throw new Error('Alumni assignment is required');

  const existing = await prisma.referralRequest.findFirst({
    where: { id: requestId, deletedAt: null },
    include: { student: true },
  });
  if (!existing) throw new Error('Request not found');
  if (existing.currentState !== WorkflowState.ADMIN_VERIFIED) {
    throw new Error('Request must be verified before forwarding');
  }

  const alumni = await prisma.alumni.findFirst({
    where: { id: alumniId, deletedAt: null, acceptingRefs: true },
  });
  if (!alumni) throw new Error('Alumni not found or not accepting referrals');

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    if (!alumni.verifiedByAdmin) {
      await tx.alumni.update({
        where: { id: alumniId },
        data: { verifiedByAdmin: true, verifiedAt: now },
      });
    }
    await tx.referralRequest.update({
      where: { id: requestId },
      data: {
        assignedAlumniId: alumniId,
        currentState: WorkflowState.FORWARDED_TO_ALUMNI,
        forwardedAt: now,
        adminNote: note ?? existing.adminNote,
      },
    });
    await tx.workflowStateLog.create({
      data: {
        requestId,
        fromState: WorkflowState.ADMIN_VERIFIED,
        toState: WorkflowState.FORWARDED_TO_ALUMNI,
        actorType: 'admin',
        actorId: adminId,
        note,
      },
    });
    const final = await tx.referralRequest.update({
      where: { id: requestId },
      data: { currentState: WorkflowState.ALUMNI_REVIEW },
      include: { student: true, assignedAlumni: true },
    });
    await tx.workflowStateLog.create({
      data: {
        requestId,
        fromState: WorkflowState.FORWARDED_TO_ALUMNI,
        toState: WorkflowState.ALUMNI_REVIEW,
        actorType: 'system',
        note: 'Alumni queue',
      },
    });
    return final;
  });

  await writeAudit(adminId, 'forward_request', requestId, { alumniId, note });
  await notifyStudent(
    updated.studentId, 'Forwarded to alumni', `Your request for ${updated.jobTitle} at ${updated.jobCompany} was forwarded to an alumni reviewer.`,
    { subject: 'Referral forwarded to alumni', html: stateChangeEmailTemplate('Forwarded To Alumni', updated.jobCompany) }
  );
  void sendEmailSafe(
    alumni.email,
    'New referral request assigned',
    alumniAssignedEmailTemplate(updated.jobTitle, updated.jobCompany)
  );

  return updated;
}

export async function requestImprovements(
  requestId: string,
  adminId: string,
  note: string
) {
  if (!note?.trim()) throw new Error('Message is required when requesting improvement');

  const existing = await prisma.referralRequest.findFirst({
    where: { id: requestId, deletedAt: null },
    include: { student: true },
  });
  if (!existing) throw new Error('Request not found');

  const from = existing.currentState;
  if (from !== WorkflowState.ADMIN_REVIEW && from !== WorkflowState.ADMIN_VERIFIED) {
    throw new Error('Improvements cannot be requested in the current state');
  }

  const updated = await transitionRequest(
    requestId,
    adminId,
    from,
    WorkflowState.IMPROVEMENT_REQUIRED,
    {
      currentState: WorkflowState.IMPROVEMENT_REQUIRED,
      feedback: note,
      adminNote: note,
      reviewComment: note,
    },
    note
  );

  await writeAudit(adminId, 'request_improvement', requestId, { note });
  await notifyStudent(
    updated.studentId, 'Improvements requested', note,
    { subject: 'Improvements requested on your referral', html: stateChangeEmailTemplate('Improvements Requested', updated.jobCompany) }
  );
  return updated;
}

export async function rejectRequest(requestId: string, adminId: string, note: string) {
  if (!note?.trim()) throw new Error('Decline reason is required');

  const existing = await prisma.referralRequest.findFirst({
    where: { id: requestId, deletedAt: null },
    include: { student: true },
  });
  if (!existing) throw new Error('Request not found');
  if (CLOSED_STATES.includes(existing.currentState)) {
    throw new Error('Request is already closed');
  }

  const from = existing.currentState;
  const updated = await transitionRequest(
    requestId,
    adminId,
    from,
    WorkflowState.REJECTED,
    {
      currentState: WorkflowState.REJECTED,
      feedback: note,
      adminNote: note,
      reviewComment: note,
      rejectedByAdminId: adminId,
      rejectedAt: new Date(),
    },
    note
  );

  await writeAudit(adminId, 'reject_request', requestId, { note });
  await notifyStudent(
    updated.studentId, 'Referral request rejected', note,
    { subject: 'Referral request rejected', html: stateChangeEmailTemplate('Rejected', updated.jobCompany) }
  );
  return updated;
}

export async function getAdminActivity(limit = 30) {
  const logs = await prisma.workflowStateLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      request: {
        select: { jobTitle: true, jobCompany: true, id: true },
      },
    },
  });

  const audits = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { admin: { select: { name: true } } },
  });

  const items = [
    ...logs.map((l) => ({
      id: `wf-${l.id}`,
      type: 'workflow' as const,
      title: `${l.toState.replace(/_/g, ' ')}`,
      detail: l.request
        ? `${l.request.jobTitle} · ${l.request.jobCompany}`
        : undefined,
      actorType: l.actorType,
      createdAt: l.createdAt,
    })),
    ...audits.map((a) => ({
      id: `audit-${a.id}`,
      type: 'audit' as const,
      title: a.action,
      detail: a.admin?.name,
      actorType: 'admin',
      createdAt: a.createdAt,
    })),
  ];

  items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return items.slice(0, limit);
}

export async function resubmitAfterImprovement(requestId: string, studentId: string, studentNote?: string) {
  const existing = await prisma.referralRequest.findFirst({
    where: { id: requestId, studentId, deletedAt: null },
  });
  if (!existing) throw new Error('Request not found');
  if (existing.currentState !== WorkflowState.IMPROVEMENT_REQUIRED) {
    throw new Error('Only improvement requests can be resubmitted');
  }

  // Pick up a resume the student re-uploaded after the feedback, and re-score against it.
  const activeCv = await prisma.uploadedCv.findFirst({
    where: { studentId, isActive: true, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  const match = await computeMatchForRequest(studentId, existing.jobTitle);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.referralRequest.update({
      where: { id: requestId },
      data: {
        currentState: WorkflowState.ADMIN_REVIEW,
        feedback: null,
        ...(studentNote?.trim() ? { studentNote: studentNote.trim() } : {}),
        ...(activeCv ? { uploadedCvId: activeCv.id, resumeLink: `/api/v1/cv/${activeCv.id}/download` } : {}),
        ...(match.score !== null ? { matchScore: match.score, matchDetails: match.details ?? undefined } : {}),
      },
      include: { student: true },
    });
    await tx.workflowStateLog.create({
      data: {
        requestId,
        fromState: WorkflowState.IMPROVEMENT_REQUIRED,
        toState: WorkflowState.ADMIN_REVIEW,
        actorType: 'student',
        actorId: studentId,
        note: 'Resubmitted after improvements',
      },
    });
    return updated;
  });
}
