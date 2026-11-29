import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { importRecords } from '../services/importService.js';
import { httpError } from '../lib/emailPolicy.js';

export async function importCsv(req: AuthRequest, res: Response) {
  const file = (req as AuthRequest & { file?: Express.Multer.File }).file;
  if (!file) throw httpError(400, 'Attach a .csv file as "file"');
  const kind = req.params.kind === 'alumni' ? 'alumni' : req.params.kind === 'students' ? 'students' : null;
  if (!kind) throw httpError(400, 'kind must be "students" or "alumni"');
  const dryRun = req.query.dryRun !== 'false';
  const sendInvites = req.query.sendInvites === 'true';
  const summary = await importRecords(kind, file.buffer.toString('utf-8'), { dryRun, sendInvites });
  return res.json(summary);
}
