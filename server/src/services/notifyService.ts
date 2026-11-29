import { prisma } from '../lib/prisma.js';
import { sendEmailSafe } from '../lib/mailer.js';

/** In-app notification for a student, plus an optional best-effort email that honours their preference. */
export async function notifyStudent(
  studentId: string,
  title: string,
  body: string,
  email?: { subject: string; html: string }
): Promise<void> {
  await prisma.notification.create({ data: { studentId, title, body } });
  if (!email) return;
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { email: true, emailNotifications: true },
  });
  if (student?.emailNotifications) {
    await sendEmailSafe(student.email, email.subject, email.html);
  }
}
