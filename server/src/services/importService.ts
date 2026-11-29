import { parse } from 'csv-parse/sync';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { isAllowedEmail, normalizeEmail, allowedDomainsLabel } from '../lib/emailPolicy.js';
import { sendEmailSafe, inviteEmailTemplate } from '../lib/mailer.js';

export type ImportKind = 'students' | 'alumni';
export const MAX_IMPORT_ROWS = 2000;

const ALIASES: Record<string, string[]> = {
  name: ['name', 'fullname', 'studentname', 'alumniname', 'candidatename'],
  email: ['email', 'emailid', 'emailaddress', 'gmail', 'mail', 'personalemail', 'mailid'],
  usn: ['usn', 'rollno', 'rollnumber', 'regno', 'registrationnumber', 'registerno', 'universityseatnumber'],
  branch: ['branch', 'department', 'dept', 'stream', 'course'],
  batchYear: ['batch', 'batchyear', 'year', 'passout', 'passoutyear', 'passingyear', 'graduationyear', 'gradyear', 'yearofpassing'],
  phone: ['phone', 'mobile', 'contact', 'phonenumber', 'mobilenumber', 'contactnumber'],
  skills: ['skills', 'skillset', 'technologies'],
  linkedinUrl: ['linkedin', 'linkedinurl', 'linkedinprofile'],
  college: ['college', 'collegename', 'institute', 'university'],
  company: ['company', 'organization', 'organisation', 'employer', 'currentcompany', 'companyname'],
  designation: ['designation', 'role', 'position', 'jobtitle', 'currentrole'],
  location: ['location', 'city', 'place', 'currentlocation'],
  domain: ['domain', 'expertise', 'area', 'specialization', 'specialisation'],
};

const HEADER_LOOKUP = new Map<string, string>();
for (const [field, names] of Object.entries(ALIASES)) for (const n of names) HEADER_LOOKUP.set(n, field);

export function mapHeader(raw: string): string {
  const key = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  return HEADER_LOOKUP.get(key) ?? `_ignored_${key}`;
}

export function parseBatchYear(value: string | undefined): number | null {
  if (!value) return null;
  const m = /(19|20)\d{2}/.exec(value);
  if (!m) return null;
  const y = Number(m[0]);
  return y >= 1990 && y <= 2100 ? y : null;
}

export interface RowResult {
  row: number;
  email?: string;
  status: 'created' | 'updated' | 'unchanged' | 'error';
  message?: string;
}

export interface ImportSummary {
  kind: ImportKind;
  dryRun: boolean;
  total: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: number;
  invitesSent: number;
  rows: RowResult[];
}

type Raw = Record<string, string>;

export function parseCsv(text: string): Raw[] {
  const records = parse(text, {
    columns: (headers: string[]) => headers.map(mapHeader),
    skip_empty_lines: true,
    trim: true,
    bom: true,
    relax_column_count: true,
  }) as Raw[];
  return records;
}

function blank(v: string | null | undefined): boolean {
  return v === null || v === undefined || v === '';
}

export async function importRecords(
  kind: ImportKind,
  csvText: string,
  opts: { dryRun: boolean; sendInvites: boolean }
): Promise<ImportSummary> {
  let records: Raw[];
  try {
    records = parseCsv(csvText);
  } catch {
    throw Object.assign(new Error('Could not read the CSV file. Check that it is a valid comma-separated file with a header row.'), { status: 400 });
  }
  if (records.length === 0) throw Object.assign(new Error('The file has no data rows.'), { status: 400 });
  if (records.length > MAX_IMPORT_ROWS) {
    throw Object.assign(new Error(`Too many rows (max ${MAX_IMPORT_ROWS} per import).`), { status: 400 });
  }
  if (!records.some((r) => 'email' in r) || !records.some((r) => 'name' in r)) {
    throw Object.assign(new Error('The CSV must have "name" and "email" columns.'), { status: 400 });
  }

  const summary: ImportSummary = {
    kind, dryRun: opts.dryRun, total: records.length, created: 0, updated: 0, unchanged: 0, errors: 0, invitesSent: 0, rows: [],
  };
  const seen = new Set<string>();
  const toInvite: { email: string; name: string }[] = [];

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const rowNo = i + 2; // header is row 1
    const fail = (message: string, email?: string) => {
      summary.errors++;
      summary.rows.push({ row: rowNo, email, status: 'error', message });
    };

    const name = (r.name ?? '').trim();
    const rawEmail = (r.email ?? '').trim();
    if (name.length < 2) { fail('Missing or too-short name'); continue; }
    if (!rawEmail) { fail('Missing email'); continue; }
    const email = normalizeEmail(rawEmail);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fail('Invalid email address', email); continue; }
    if (!isAllowedEmail(email)) { fail(`Email domain not allowed — sign-in requires ${allowedDomainsLabel()}`, email); continue; }
    if (seen.has(email)) { fail('Duplicate email in this file', email); continue; }
    seen.add(email);

    const batchYear = parseBatchYear(r.batchYear);
    if (r.batchYear && batchYear === null) { fail('Unreadable batch/year value', email); continue; }

    try {
      if (kind === 'students') {
        const usn = r.usn ? r.usn.toUpperCase() : null;
        const data = {
          usn, branch: r.branch || null, batchYear, phone: r.phone || null,
          skills: r.skills || null, linkedinUrl: r.linkedinUrl || null,
        };
        const existing = await prisma.student.findFirst({ where: { email, deletedAt: null } });
        if (usn) {
          const clash = await prisma.student.findFirst({ where: { usn, NOT: existing ? { id: existing.id } : undefined } });
          if (clash) { fail(`USN ${usn} already belongs to another student`, email); continue; }
        }
        if (existing) {
          // Non-destructive: only fill fields that are still empty.
          const patch: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(data)) {
            if (!blank(v as string | null) && blank((existing as unknown as Record<string, string | null>)[k])) patch[k] = v;
          }
          if (!existing.isPreapproved) patch.isPreapproved = true;
          if (Object.keys(patch).length === 0) { summary.unchanged++; summary.rows.push({ row: rowNo, email, status: 'unchanged' }); continue; }
          if (!opts.dryRun) await prisma.student.update({ where: { id: existing.id }, data: patch });
          summary.updated++;
          summary.rows.push({ row: rowNo, email, status: 'updated', message: `Filled: ${Object.keys(patch).join(', ')}` });
          if (!existing.emailVerified) toInvite.push({ email, name: existing.name });
        } else {
          if (!opts.dryRun) {
            await prisma.student.create({
              data: {
                name, email, college: r.college || env.COLLEGE_NAME || 'Not specified',
                ...data, source: 'import', isPreapproved: true, emailVerified: false,
              },
            });
          }
          summary.created++;
          summary.rows.push({ row: rowNo, email, status: 'created' });
          toInvite.push({ email, name });
        }
      } else {
        const company = (r.company ?? '').trim();
        if (!company) { fail('Missing company', email); continue; }
        const data = {
          designation: r.designation || null, batchYear, linkedinUrl: r.linkedinUrl || null,
          location: r.location || null, domain: r.domain || null,
        };
        const existing = await prisma.alumni.findFirst({ where: { email, deletedAt: null } });
        if (existing) {
          const patch: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(data)) {
            if (!blank(v as string | null) && blank((existing as unknown as Record<string, string | null>)[k])) patch[k] = v;
          }
          if (!existing.isPreapproved) patch.isPreapproved = true;
          if (!existing.verifiedByAdmin) { patch.verifiedByAdmin = true; patch.verifiedAt = new Date(); }
          if (Object.keys(patch).length === 0) { summary.unchanged++; summary.rows.push({ row: rowNo, email, status: 'unchanged' }); continue; }
          if (!opts.dryRun) await prisma.alumni.update({ where: { id: existing.id }, data: patch });
          summary.updated++;
          summary.rows.push({ row: rowNo, email, status: 'updated', message: `Filled: ${Object.keys(patch).join(', ')}` });
          if (!existing.emailVerified) toInvite.push({ email, name: existing.name });
        } else {
          if (!opts.dryRun) {
            await prisma.alumni.create({
              data: {
                name, email, company, ...data, source: 'import', isPreapproved: true,
                verifiedByAdmin: true, verifiedAt: new Date(), emailVerified: false,
              },
            });
          }
          summary.created++;
          summary.rows.push({ row: rowNo, email, status: 'created' });
          toInvite.push({ email, name });
        }
      }
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not save this row', email);
    }
  }

  if (!opts.dryRun && opts.sendInvites) {
    for (const p of toInvite) {
      const ok = await sendEmailSafe(p.email, 'You have been invited to RefJobb', inviteEmailTemplate(p.name, kind === 'students' ? 'student' : 'alumni'));
      if (ok) summary.invitesSent++;
    }
  }

  // Keep the response small for very large files: all errors + first 200 others.
  const errorsOnly = summary.rows.filter((x) => x.status === 'error');
  const others = summary.rows.filter((x) => x.status !== 'error').slice(0, 200);
  summary.rows = [...errorsOnly, ...others];
  return summary;
}
