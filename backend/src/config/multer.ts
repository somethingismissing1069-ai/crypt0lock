import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { env } from './env';
import { BadRequestError } from '../middleware/errorHandler';

const ALLOWED_TYPES = env.ALLOWED_FILE_TYPES.split(',');

// Use disk storage for temp uploads (before encryption)
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const tempDir = path.resolve(env.UPLOAD_DIR, 'temp');
    cb(null, tempDir);
  },
  filename: (_req, _file, cb) => {
    // Generate a random filename to prevent path traversal
    const uniqueName = `${crypto.randomBytes(16).toString('hex')}${Date.now()}`;
    cb(null, uniqueName);
  },
});

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new BadRequestError(`File type '${file.mimetype}' is not allowed`) as any);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.MAX_FILE_SIZE,
    files: 10, // Max 10 files at once
  },
});
