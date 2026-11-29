import { WorkflowState } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { studentDisplayStatus, toFrontendStatus } from './workflowService.js';

export function workflowProgress(state: WorkflowState): number {
  const map: Record<WorkflowState, number> = {
    REQUESTED: 10,
    ADMIN_REVIEW: 25,
    IMPROVEMENT_REQUIRED: 30,
    ADMIN_VERIFIED: 45,
    FORWARDED_TO_ALUMNI: 60,
    ALUMNI_REVIEW: 75,
    REFERRED: 100,
    REJECTED: 100,
    CLOSED: 100,
  };
  return map[state] ?? 20;
}

export function displayStatusFromWorkflow(state: WorkflowState): string {
  return studentDisplayStatus(state);
}

export async function getStudentStats(studentId: string) {
  const requests = await prisma.referralRequest.findMany({
    where: { studentId, deletedAt: null },
    select: { currentState: true },
  });
  const total = requests.length;
  let inReview = 0;
  let referred = 0;
  let rejected = 0;
  for (const r of requests) {
    const label = displayStatusFromWorkflow(r.currentState);
    if (label === 'Referred' || label === 'Closed') referred++;
    else if (label === 'Declined') rejected++;
    else inReview++;
  }
  return { total, inReview, referred, rejected };
}

export async function buildActivityFeed(studentId: string, limit = 15) {
  const requestIds = (
    await prisma.referralRequest.findMany({
      where: { studentId, deletedAt: null },
      select: { id: true },
    })
  ).map((r) => r.id);

  const [logs, notifications, cv] = await Promise.all([
    requestIds.length
      ? prisma.workflowStateLog.findMany({
          where: { requestId: { in: requestIds } },
          orderBy: { createdAt: 'desc' },
          take: limit,
          include: { request: { select: { jobCompany: true, jobTitle: true } } },
        })
      : [],
    prisma.notification.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    prisma.uploadedCv.findFirst({
      where: { studentId, isActive: true, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const items: Array<{ id: string; type: string; title: string; detail?: string; createdAt: Date }> = [];

  for (const log of logs) {
    items.push({
      id: `log-${log.id}`,
      type: 'status',
      title: activityTitleForState(log.toState),
      detail: log.request ? `${log.request.jobTitle} · ${log.request.jobCompany}` : undefined,
      createdAt: log.createdAt,
    });
  }

  for (const n of notifications) {
    items.push({
      id: `notif-${n.id}`,
      type: 'notification',
      title: n.title,
      detail: n.body,
      createdAt: n.createdAt,
    });
  }

  if (cv) {
    items.push({
      id: `cv-${cv.id}`,
      type: 'resume',
      title: 'Resume updated',
      detail: cv.originalName,
      createdAt: cv.createdAt,
    });
  }

  items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return items.slice(0, limit);
}

function activityTitleForState(state: WorkflowState): string {
  switch (state) {
    case WorkflowState.REQUESTED:
      return 'Referral request submitted';
    case WorkflowState.ADMIN_REVIEW:
      return 'Request is in admin review';
    case WorkflowState.ADMIN_VERIFIED:
      return 'Admin verified your request';
    case WorkflowState.FORWARDED_TO_ALUMNI:
      return 'Request forwarded to alumni';
    case WorkflowState.ALUMNI_REVIEW:
      return 'Alumni is reviewing your request';
    case WorkflowState.IMPROVEMENT_REQUIRED:
      return 'Improvements requested';
    case WorkflowState.REFERRED:
      return 'Request referred';
    case WorkflowState.REJECTED:
      return 'Request was rejected';
    case WorkflowState.CLOSED:
      return 'Request closed';
    default:
      return 'Request updated';
  }
}

export { toFrontendStatus };
