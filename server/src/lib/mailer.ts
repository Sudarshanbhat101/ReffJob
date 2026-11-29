import nodemailer from 'nodemailer';
import { env, appUrl } from '../config/env.js';

const transporter = nodemailer.createTransport({
  pool: true,
  maxConnections: 3,
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS || '' } : undefined,
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
});

function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Throws on failure — use only where the user must know delivery failed (OTP). */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const text = htmlToText(html);
  if (env.GMAIL_WEBHOOK_URL) {
    const res = await fetch(env.GMAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        subject,
        html,
        text,
        secret: env.GMAIL_WEBHOOK_SECRET || '',
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Gmail webhook ${res.status}: ${detail}`);
    }
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (data && data.ok === false) {
      throw new Error(`Gmail webhook error: ${data.error || 'unknown error'}`);
    }
    return;
  }

  if (env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Resend API ${res.status}: ${detail}`);
    }
    return;
  }

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });
}

/** Best-effort: never throws, so a mail outage cannot break a workflow action. */
export async function sendEmailSafe(to: string, subject: string, html: string): Promise<boolean> {
  try {
    await sendEmail(to, subject, html);
    return true;
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[mail] delivery failed:', err instanceof Error ? err.message : err);
    }
    return false;
  }
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

export function otpEmailTemplate(code: string, purpose: string): string {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>RefJobb verification</h2>
      <p>Your one-time code for <strong>${esc(purpose.replace(/_/g, ' '))}</strong>:</p>
      <p style="font-size: 28px; letter-spacing: 6px; font-weight: bold;">${esc(code)}</p>
      <p>This code expires in ${env.OTP_EXPIRES_MINUTES} minutes. Do not share it.</p>
    </div>
  `;
}

export function stateChangeEmailTemplate(status: string, company: string): string {
  return `
    <div style="font-family: sans-serif;">
      <h2>Referral update</h2>
      <p>Your referral request for <strong>${esc(company)}</strong> is now: <strong>${esc(status)}</strong>.</p>
      <p>Log in to your student dashboard for details.</p>
    </div>
  `;
}

export function inviteEmailTemplate(name: string, role: 'student' | 'alumni'): string {
  const link = `${appUrl}/login`;
  return `
    <div style="font-family: sans-serif; max-width: 520px;">
      <h2>Welcome to RefJobb, ${esc(name)}!</h2>
      <p>Your college placement cell has added you to RefJobb as ${role === 'student' ? 'a student' : 'an alumnus'}.</p>
      <p>Create your account with this same email address to get started:</p>
      <p><a href="${link}" style="background:#4f46e5;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Create your account</a></p>
      <p style="color:#64748b;font-size:13px;">If the button does not work, open ${esc(link)}</p>
    </div>
  `;
}

export function alumniAssignedEmailTemplate(jobTitle: string, company: string): string {
  return `<p>You have a new referral request for <strong>${esc(jobTitle)}</strong> at ${esc(company)}.</p><p><a href="${appUrl}/alumni">Open alumni dashboard</a></p>`;
}
