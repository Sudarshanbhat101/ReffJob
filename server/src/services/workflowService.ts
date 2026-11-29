import { WorkflowState } from '@prisma/client';
import { httpError } from '../lib/emailPolicy.js';

const transitions: Record<WorkflowState, WorkflowState[]> = {
  REQUESTED: [WorkflowState.ADMIN_REVIEW, WorkflowState.REJECTED],
  ADMIN_REVIEW: [
    WorkflowState.ADMIN_VERIFIED,
    WorkflowState.IMPROVEMENT_REQUIRED,
    WorkflowState.REJECTED,
  ],
  ADMIN_VERIFIED: [
    WorkflowState.FORWARDED_TO_ALUMNI,
    WorkflowState.IMPROVEMENT_REQUIRED,
    WorkflowState.REJECTED,
  ],
  FORWARDED_TO_ALUMNI: [WorkflowState.ALUMNI_REVIEW, WorkflowState.REJECTED],
  ALUMNI_REVIEW: [
    WorkflowState.REFERRED,
    WorkflowState.REJECTED,
    WorkflowState.IMPROVEMENT_REQUIRED,
  ],
  REFERRED: [WorkflowState.CLOSED],
  IMPROVEMENT_REQUIRED: [WorkflowState.ADMIN_REVIEW, WorkflowState.REJECTED],
  REJECTED: [],
  CLOSED: [],
};

export function canTransition(from: WorkflowState, to: WorkflowState): boolean {
  return transitions[from]?.includes(to) ?? false;
}

export function assertTransition(from: WorkflowState, to: WorkflowState): void {
  if (!canTransition(from, to)) {
    throw httpError(409, `Invalid workflow transition: ${from} -> ${to}`);
  }
}

/** Legacy alumni action labels */
export function toFrontendStatus(state: WorkflowState): string {
  switch (state) {
    case WorkflowState.REFERRED:
    case WorkflowState.CLOSED:
      return 'Referred';
    case WorkflowState.REJECTED:
      return 'Declined';
    default:
      return 'Pending';
  }
}

export function studentDisplayStatus(state: WorkflowState): string {
  switch (state) {
    case WorkflowState.REQUESTED:
    case WorkflowState.ADMIN_REVIEW:
      return 'Admin Review';
    case WorkflowState.ADMIN_VERIFIED:
      return 'Approved';
    case WorkflowState.FORWARDED_TO_ALUMNI:
      return 'Forwarded To Alumni';
    case WorkflowState.ALUMNI_REVIEW:
      return 'Alumni Review';
    case WorkflowState.IMPROVEMENT_REQUIRED:
      return 'Improvements Requested';
    case WorkflowState.REFERRED:
      return 'Referred';
    case WorkflowState.REJECTED:
      return 'Declined';
    case WorkflowState.CLOSED:
      return 'Closed';
    default:
      return 'Admin Review';
  }
}

export function adminStatusLabel(state: WorkflowState): string {
  return studentDisplayStatus(state);
}

export function fromAlumniAction(status: string): WorkflowState {
  if (status === 'Referred') return WorkflowState.REFERRED;
  if (status === 'Declined') return WorkflowState.REJECTED;
  if (status === 'Improvement') return WorkflowState.IMPROVEMENT_REQUIRED;
  throw httpError(400, 'Invalid status');
}

/** What the alumni dashboard shows for a request. */
export function alumniStatus(state: WorkflowState): 'Pending' | 'Referred' | 'Declined' | 'Improvement' {
  switch (state) {
    case WorkflowState.REFERRED:
    case WorkflowState.CLOSED:
      return 'Referred';
    case WorkflowState.REJECTED:
      return 'Declined';
    case WorkflowState.IMPROVEMENT_REQUIRED:
      return 'Improvement';
    default:
      return 'Pending';
  }
}

/** States in which a request belongs on an alumnus's dashboard (queue + history). */
export const ALUMNI_VISIBLE_STATES: WorkflowState[] = [
  WorkflowState.FORWARDED_TO_ALUMNI,
  WorkflowState.ALUMNI_REVIEW,
  WorkflowState.REFERRED,
  WorkflowState.IMPROVEMENT_REQUIRED,
  WorkflowState.REJECTED,
  WorkflowState.CLOSED,
];

export const OUTCOMES = ['INTERVIEWING', 'OFFER', 'HIRED', 'NOT_SELECTED'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const CLOSING_OUTCOMES: Outcome[] = ['HIRED', 'NOT_SELECTED'];

export function alumniCanAct(state: WorkflowState): boolean {
  return state === WorkflowState.ALUMNI_REVIEW || state === WorkflowState.FORWARDED_TO_ALUMNI;
}

export const AWAITING_ADMIN_STATES: WorkflowState[] = [
  WorkflowState.REQUESTED,
  WorkflowState.ADMIN_REVIEW,
  WorkflowState.IMPROVEMENT_REQUIRED,
  WorkflowState.ADMIN_VERIFIED,
];

export const FORWARDED_STATES: WorkflowState[] = [
  WorkflowState.FORWARDED_TO_ALUMNI,
  WorkflowState.ALUMNI_REVIEW,
];

export const CLOSED_STATES: WorkflowState[] = [
  WorkflowState.REFERRED,
  WorkflowState.REJECTED,
  WorkflowState.CLOSED,
];

export type AdminFilterKey =
  | 'all'
  | 'admin_review'
  | 'improvement'
  | 'verified'
  | 'alumni_review'
  | 'accepted'
  | 'rejected'
  | 'referred'
  | 'closed';

export function statesForAdminFilter(filter: string): WorkflowState[] | undefined {
  const map: Record<string, WorkflowState[] | undefined> = {
    all: undefined,
    admin_review: [WorkflowState.REQUESTED, WorkflowState.ADMIN_REVIEW],
    improvement: [WorkflowState.IMPROVEMENT_REQUIRED],
    verified: [WorkflowState.ADMIN_VERIFIED],
    accepted: [WorkflowState.ADMIN_VERIFIED],
    alumni_review: [WorkflowState.FORWARDED_TO_ALUMNI, WorkflowState.ALUMNI_REVIEW],
    rejected: [WorkflowState.REJECTED],
    referred: [WorkflowState.REFERRED],
    closed: CLOSED_STATES,
  };
  return map[filter];
}
