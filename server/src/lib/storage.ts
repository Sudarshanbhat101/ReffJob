import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { env } from '../config/env.js';

export interface StoredFile {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

const PDF_MIME = 'application/pdf';

export async function ensureUploadDir(): Promise<void> {
  if (env.STORAGE_DRIVER === 'local') {
    await fs.mkdir(path.resolve(env.UPLOAD_DIR), { recursive: true });
  }
}

/** Validates declared type, size AND the real file signature (%PDF-). */
export function validatePdfUpload(mimeType: string, buffer: Buffer): void {
  if (mimeType !== PDF_MIME) {
    throw new Error('Only PDF files are allowed');
  }
  const maxBytes = env.MAX_CV_SIZE_MB * 1024 * 1024;
  if (buffer.length > maxBytes) {
    throw new Error(`File exceeds ${env.MAX_CV_SIZE_MB}MB limit`);
  }
  if (buffer.length < 8 || buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new Error('File is not a valid PDF');
  }
}

export function safeFileName(name: string): string {
  const cleaned = name.replace(/[^\w.\- ]+/g, '_').slice(0, 120);
  return cleaned || 'resume.pdf';
}

export async function storePdf(buffer: Buffer, originalName: string, mimeType: string): Promise<StoredFile> {
  validatePdfUpload(mimeType, buffer);
  const storageKey = `${randomUUID()}.pdf`;

  if (env.STORAGE_DRIVER === 'local') {
    const fullPath = path.resolve(env.UPLOAD_DIR, storageKey);
    await fs.writeFile(fullPath, buffer);
    return { storageKey, originalName: safeFileName(originalName), mimeType, sizeBytes: buffer.length };
  }

  throw new Error('S3 storage is not implemented. Use STORAGE_DRIVER=local with a persistent volume.');
}

export async function getLocalFilePath(storageKey: string): Promise<string> {
  const base = path.resolve(env.UPLOAD_DIR);
  const full = path.resolve(base, storageKey);
  if (!full.startsWith(base + path.sep)) throw new Error('Invalid storage key');
  return full;
}

export async function readStoredFile(storageKey: string): Promise<Buffer> {
  if (env.STORAGE_DRIVER !== 'local') throw new Error('S3 storage is not implemented');
  return fs.readFile(await getLocalFilePath(storageKey));
}
