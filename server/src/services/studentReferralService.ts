import { WorkflowState } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { extractJobMetadata, isValidJobUrl } from './jobMetadataService.js';
import { stateChangeEmailTemplate } from '../lib/mailer.js';
import { serializeReferralForStudent } from '../utils/serializers.js';
import { computeMatchForRequest } from './matchService.js';
import { notifyStudent } from './notifyService.js';
import { httpError } from '../lib/emailPolicy.js';

export interface CreateStudentReferralInput {
  studentId: string;
  company: string;
  jobTitle: string;
  jobId: string;
  jobUrl?: string;
  message?: string;
  studentNote?: string;
  resume?: string;
}

export async function createStudentReferral(input: CreateStudentReferralInput) {
  const { studentId, company, jobTitle, jobId, jobUrl, message, studentNote, resume } = input;

  let jobUrlFinal = jobUrl?.trim() || jobId.trim();
  let normalizedJobUrl = jobUrlFinal;
  let jobTitleFinal = jobTitle.trim();
  let jobCompany = company.trim();
  let jobSource = 'manual';

  const urlToParse = jobUrl?.trim() || (isValidJobUrl(jobId) ? jobId : '');
  if (urlToParse && isValidJobUrl(urlToParse)) {
    const meta = await extractJobMetadata(urlToParse);
    normalizedJobUrl = meta.normalizedUrl;
    jobUrlFinal = meta.normalizedUrl;
    jobSource = meta.source;
    jobTitleFinal = meta.title || jobTitleFinal;
    // A user-entered company always wins over the placeholder derived from a URL.
    jobCompany = jobCompany || meta.company || '';
  }

  // One active request per student per job.
  const duplicate = await prisma.referralRequest.findFirst({
    where: {
      studentId,
      deletedAt: null,
      currentState: { notIn: [WorkflowState.REJECTED, WorkflowState.CLOSED] },
      OR: [
        { normalizedJobUrl },
        {
          jobCompany: { equals: jobCompany, mode: 'insensitive' },
          jobTitle: { equals: jobTitleFinal, mode: 'insensitive' },
        },
      ],
    },
    select: { id: true },
  });
  if (duplicate) {
    throw httpError(409, 'You already have an active referral request for this job.');
  }

  const activeCv = await prisma.uploadedCv.findFirst({
    where: { studentId, isActive: true, deletedAt: null },
  });
  const match = await computeMatchForRequest(studentId, jobTitleFinal);

  const record = await prisma.$transaction(async (tx) => {
    const created = await tx.referralRequest.create({
      data: {
        studentId,
        jobUrl: jobUrlFinal,
        normalizedJobUrl,
        jobSource,
        jobCompany,
        jobTitle: jobTitleFinal,
        resumeLink: resume || (activeCv ? `/api/v1/cv/${activeCv.id}/download` : null),
        uploadedCvId: activeCv?.id,
        message: message || `Referral request for ${jobTitleFinal} at ${jobCompany}`,
        studentNote: studentNote || message || null,
        matchScore: match.score,
        matchDetails: match.details ?? undefined,
        currentState: WorkflowState.ADMIN_REVIEW,
      },
      include: { student: true },
    });
    await tx.workflowStateLog.create({
      data: {
        requestId: created.id,
        fromState: WorkflowState.REQUESTED,
        toState: WorkflowState.ADMIN_REVIEW,
        actorType: 'student',
        actorId: studentId,
      },
    });
    return created;
  });

  await notifyStudent(
    studentId,
    'Referral request submitted',
    `${jobTitleFinal} at ${jobCompany} is now in admin review.`,
    { subject: 'Referral request submitted', html: stateChangeEmailTemplate('Admin Review', jobCompany) }
  );

  return serializeReferralForStudent(record);
}
