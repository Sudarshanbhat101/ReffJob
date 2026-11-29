import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { prisma } from '../lib/prisma.js';
import { sendEmail } from '../lib/mailer.js';

export async function submitB2b(req: AuthRequest, res: Response) {
  const { name, email, phone, college } = req.body;
  const lead = await prisma.b2bLead.create({
    data: { name, email, phone, college },
  });

  await sendEmail(
    email,
    'RefJobb partnership request received',
    `<p>Thank you ${name}. We received your partnership request for ${college}.</p>`
  );

  return res.status(201).json(lead);
}
