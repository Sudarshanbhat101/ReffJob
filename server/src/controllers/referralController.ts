import type { Response } from 'express';
import { UserRole, WorkflowState } from '@prisma/client';
import type { AuthRequest } from '../middlewares/auth.js';
import { prisma } from '../lib/prisma.js';
import {
  assertTransition,
  alumniCanAct,
  fromAlumniAction,
  toFrontendStatus,
  ALUMNI_VISIBLE_STATES,
  CLOSING_OUTCOMES,
  type Outcome,
} from '../services/workflowService.js';
import { serializeReferralForStudent, serializeReferralForAlumni } from '../utils/serializers.js';
import { stateChangeEmailTemplate } from '../lib/mailer.js';
import { paramId } from '../utils/params.js';
import { createStudentReferral } from '../services/studentReferralService.js';
import { notifyStudent } from '../services/notifyService.js';
import { httpError } from '../lib/emailPolicy.js';

export async function listReferrals(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  const where: {
    deletedAt: null;
    studentId?: string;
    assignedAlumniId?: string;
    currentState?: { in: WorkflowState[] };
  } = { deletedAt: null };

  if (auth.role === UserRole.student) where.studentId = auth.sub;
  if (auth.role === UserRole.alumni) {
    where.assignedAlumniId = auth.sub;
    // Queue AND history: acted-on requests must stay visible to the alumnus.
    where.currentState = { in: ALUMNI_VISIBLE_STATES };
  }

  const requests = await prisma.referralRequest.findMany({
    where,
    include: { student: true },
    orderBy: { createdAt: 'desc' },
  });

  if (auth.role === UserRole.student) return res.json(requests.map(serializeReferralForStudent));
  if (auth.role === UserRole.alumni) return res.json(requests.map(serializeReferralForAlumni));

  return res.json(
    requests.map((r) => ({
      ...serializeReferralForAlumni(r),
      currentState: r.currentState,
      studentId: r.studentId,
      assignedAlumniId: r.assignedAlumniId,
    }))
  );
}

/** Legacy student endpoint — delegates to the same service as /api/student/request. */
export async function createReferral(req: AuthRequest, res: Response) {
  const { jobId, company, role, resume, msg } = req.body;
  const created = await createStudentReferral({
    studentId: req.auth!.sub,
    company,
    jobTitle: role,
    jobId,
    message: msg,
    resume: /^https?:\/\//.test(resume) ? resume : undefined,
  });
  return res.status(201).json(created);
}

const ALUMNI_NOTICE: Record<string, { title: string; text: (job: string) => string }> = {
  REFERRED: { title: 'You have been referred', text: (j) => `An alumnus referred you for ${j}.` },
  REJECTED: { title: 'Referral request declined', text: (j) => `Your request for ${j} was declined by the alumni reviewer.` },
  IMPROVEMENT_REQUIRED: { title: 'Improvements requested', text: (j) => `The alumni reviewer asked for improvements on your request for ${j}.` },
};

export async function updateReferral(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  const id = paramId(req);
  const { status, feedback } = req.body as { status: string; feedback?: string };

  const existing = await prisma.referralRequest.findFirst({
    where: { id, deletedAt: null },
    include: { student: true },
  });
  if (!existing) throw httpError(404, 'Referral not found');
  if (existing.assignedAlumniId !== auth.sub) throw httpError(403, 'Forbidden');
  if (!alumniCanAct(existing.currentState)) throw httpError(400, 'Request is not in a reviewable state');

  const nextState = fromAlumniAction(status);
  assertTransition(existing.currentState, nextState);
  const note = feedback?.trim() || undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.referralRequest.update({
      where: { id },
      data: {
        currentState: nextState,
        feedback: note ?? existing.feedback,
        reviewComment: note ?? existing.reviewComment,
      },
      include: { student: true },
    });
    await tx.workflowStateLog.create({
      data: {
        requestId: id,
        fromState: existing.currentState,
        toState: nextState,
        actorType: 'alumni',
        actorId: auth.sub,
        note,
      },
    });
    return row;
  });

  const notice = ALUMNI_NOTICE[nextState];
  const job = `${updated.jobTitle} at ${updated.jobCompany}`;
  await notifyStudent(
    updated.studentId,
    notice.title,
    note ? `${notice.text(job)} Feedback: ${note}` : notice.text(job),
    {
      subject: 'Referral status updated',
      html: stateChangeEmailTemplate(
        nextState === WorkflowState.IMPROVEMENT_REQUIRED ? 'Improvements Requested' : toFrontendStatus(nextState),
        updated.jobCompany
      ),
    }
  );

  return res.json(serializeReferralForAlumni(updated));
}

/** Alumni (assigned) or admin records what happened after the referral. */
export async function setOutcome(req: AuthRequest, res: Response) {
  const auth = req.auth!;
  const id = paramId(req);
  const { outcome, note } = req.body as { outcome: Outcome; note?: string };

  const existing = await prisma.referralRequest.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw httpError(404, 'Referral not found');
  if (auth.role === UserRole.alumni && existing.assignedAlumniId !== auth.sub) throw httpError(403, 'Forbidden');
  if (existing.currentState !== WorkflowState.REFERRED) {
    throw httpError(400, 'An outcome can only be recorded for a referred request');
  }

  const closing = CLOSING_OUTCOMES.includes(outcome);
  if (closing) assertTransition(existing.currentState, WorkflowState.CLOSED);

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.referralRequest.update({
      where: { id },
      data: {
        outcome,
        outcomeNote: note?.trim() || null,
        outcomeAt: new Date(),
        ...(closing ? { currentState: WorkflowState.CLOSED } : {}),
      },
      include: { student: true },
    });
    if (closing) {
      await tx.workflowStateLog.create({
        data: {
          requestId: id,
          fromState: WorkflowState.REFERRED,
          toState: WorkflowState.CLOSED,
          actorType: auth.role === UserRole.admin ? 'admin' : 'alumni',
          actorId: auth.sub,
          note: `Outcome: ${outcome}`,
        },
      });
    }
    return row;
  });

  const labels: Record<Outcome, string> = {
    INTERVIEWING: 'Interview stage',
    OFFER: 'Offer received',
    HIRED: 'Congratulations — hired!',
    NOT_SELECTED: 'Not selected this time',
  };
  await notifyStudent(
    updated.studentId,
    'Referral outcome updated',
    `${updated.jobTitle} at ${updated.jobCompany}: ${labels[outcome]}`,
    { subject: 'Referral outcome updated', html: stateChangeEmailTemplate(labels[outcome], updated.jobCompany) }
  );

  return res.json(serializeReferralForAlumni(updated));
}
