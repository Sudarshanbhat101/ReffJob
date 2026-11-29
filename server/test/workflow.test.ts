import { describe, it, expect } from 'vitest';
import { WorkflowState } from '@prisma/client';
import {
  canTransition,
  assertTransition,
  toFrontendStatus,
  studentDisplayStatus,
} from '../src/services/workflowService.js';

describe('workflowService', () => {
  it('allows ADMIN_REVIEW -> ADMIN_VERIFIED', () => {
    expect(canTransition(WorkflowState.ADMIN_REVIEW, WorkflowState.ADMIN_VERIFIED)).toBe(true);
  });

  it('blocks REFERRED -> ADMIN_REVIEW', () => {
    expect(canTransition(WorkflowState.REFERRED, WorkflowState.ADMIN_REVIEW)).toBe(false);
  });

  it('throws on invalid transition', () => {
    expect(() => assertTransition(WorkflowState.REFERRED, WorkflowState.ADMIN_REVIEW)).toThrow();
  });

  it('maps referred for alumni legacy status', () => {
    expect(toFrontendStatus(WorkflowState.REFERRED)).toBe('Referred');
  });

  it('maps rejected for alumni legacy status', () => {
    expect(toFrontendStatus(WorkflowState.REJECTED)).toBe('Declined');
  });

  it('maps student display for verified', () => {
    expect(studentDisplayStatus(WorkflowState.ADMIN_VERIFIED)).toBe('Approved');
  });
});
