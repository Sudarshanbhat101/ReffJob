import { allowedEmailDomains } from '../config/env.js';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Exact-domain match (e.g. "user@gmail.com"). Rejects look-alikes such as "gmail.com.evil.io". */
export function isAllowedEmail(email: string, domains: string[] = allowedEmailDomains): boolean {
  const lower = normalizeEmail(email);
  const parts = lower.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  return domains.includes(parts[1]);
}

export function allowedDomainsLabel(domains: string[] = allowedEmailDomains): string {
  return domains.map((d) => `@${d}`).join(', ');
}

export function assertAllowedEmail(email: string): void {
  if (!isAllowedEmail(email)) {
    throw httpError(400, `Please use a valid ${allowedDomainsLabel()} email address.`);
  }
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function httpError(status: number, message: string): HttpError {
  return new HttpError(status, message);
}
