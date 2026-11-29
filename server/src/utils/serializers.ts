import type { ReferralRequest, Student } from '@prisma/client';
import { WorkflowState } from '@prisma/client';
import { toFrontendStatus, studentDisplayStatus, alumniStatus } from '../services/workflowService.js';
import { workflowProgress } from '../services/studentService.js';

type ReferralWithStudent = ReferralRequest & { student?: Student | null };

function matchedSkills(details: unknown): string[] {
  if (details && typeof details === 'object' && Array.isArray((details as { matched?: unknown }).matched)) {
    return ((details as { matched: unknown[] }).matched).filter((x): x is string => typeof x === 'string').slice(0, 8);
  }
  return [];
}

/** Student-safe view — no alumni identifiers */
export function serializeReferralForStudent(req: ReferralWithStudent) {
  return {
    id: req.id,
    jobId: req.jobUrl,
    jobUrl: req.jobUrl,
    company: req.jobCompany,
    role: req.jobTitle,
    jobTitle: req.jobTitle,
    resume: req.resumeLink,
    msg: req.message,
    studentNote: req.studentNote ?? req.message,
    reviewComment: req.reviewComment ?? req.feedback ?? req.adminNote,
    status: studentDisplayStatus(req.currentState),
    displayStatus: studentDisplayStatus(req.currentState),
    legacyStatus: toFrontendStatus(req.currentState),
    state: req.currentState,
    canResubmit: req.currentState === WorkflowState.IMPROVEMENT_REQUIRED,
    progress: workflowProgress(req.currentState),
    outcome: req.outcome,
    outcomeNote: req.outcomeNote,
    createdAt: req.createdAt,
    matchScore: req.matchScore,
    matchedSkills: matchedSkills(req.matchDetails),
  };
}

/** Alumni view — student name, college and professional profile only; never email/phone/USN. */
export function serializeReferralForAlumni(req: ReferralWithStudent) {
  const st = req.student;
  return {
    id: req.id,
    jobId: req.jobUrl,
    jobUrl: req.jobUrl,
    company: req.jobCompany,
    role: req.jobTitle,
    resume: req.resumeLink,
    msg: req.message,
    studentNote: req.studentNote ?? req.message,
    reviewComment: req.reviewComment ?? req.feedback ?? req.adminNote,
    feedback: req.feedback,
    status: alumniStatus(req.currentState),
    state: req.currentState,
    outcome: req.outcome,
    outcomeNote: req.outcomeNote,
    createdAt: req.createdAt,
    date: req.createdAt.toISOString().split('T')[0],
    matchScore: req.matchScore,
    matchedSkills: matchedSkills(req.matchDetails),
    studentName: st?.name ?? 'Student',
    college: st?.college,
    collegeName: st?.college,
    studentBranch: st?.branch ?? null,
    studentBatch: st?.batchYear ?? null,
    studentSkills: st?.skills ?? null,
  };
}

export function serializeJob(job: {
  id: string;
  company: string;
  title: string;
  location: string | null;
  type: string | null;
  skills: string | null;
  experience: string | null;
  url: string | null;
  source: string;
  createdAt: Date;
}) {
  return {
    id: job.id,
    company: job.company,
    title: job.title,
    location: job.location,
    type: job.type,
    skills: job.skills,
    experience: job.experience,
    url: job.url,
    source: job.source,
    createdAt: job.createdAt,
  };
}

export function serializeStudentProfile(s: Student) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: 'student' as const,
    college: s.college,
    companyOrCollege: s.college,
    usn: s.usn,
    branch: s.branch,
    batchYear: s.batchYear,
    phone: s.phone,
    skills: s.skills,
    linkedinUrl: s.linkedinUrl,
    emailNotifications: s.emailNotifications,
  };
}
