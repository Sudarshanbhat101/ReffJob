import multer from 'multer';
import { env } from '../config/env.js';
import { httpError } from '../lib/emailPolicy.js';

const memory = multer.memoryStorage();

export const pdfUpload = multer({
  storage: memory,
  limits: { fileSize: env.MAX_CV_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      cb(httpError(400, 'Only PDF files are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const csvUpload = multer({
  storage: memory,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /csv|excel|text\/plain|octet-stream/.test(file.mimetype) || /\.csv$/i.test(file.originalname);
    if (!ok) {
      cb(httpError(400, 'Please upload a .csv file'));
      return;
    }
    cb(null, true);
  },
});

export const audioUpload = multer({
  storage: memory,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('audio/') && !file.mimetype.startsWith('video/webm')) {
      cb(httpError(400, 'Only audio uploads are allowed'));
      return;
    }
    cb(null, true);
  },
});
