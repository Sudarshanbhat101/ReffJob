import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../lib/emailPolicy.js';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  const prismaCode = (err as Error & { code?: string }).code;
  if (prismaCode === 'P2002') {
    res.status(409).json({ error: 'That value is already in use.' });
    return;
  }
  if (prismaCode === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'File is too large.' });
    return;
  }
  const status = err instanceof HttpError ? err.status : ((err as Error & { status?: number }).status ?? 500);
  const code = status >= 400 && status < 600 ? status : 500;
  if (code >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[error]', err);
  }
  // Never leak internals on unexpected failures in production.
  const message =
    code >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error';
  res.status(code).json({ error: message });
}
