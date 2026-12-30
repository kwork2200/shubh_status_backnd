import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/errors';
import { logger } from '../config/logger';

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Route not found' });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ success: false, code: err.code, message: err.message });
  }
  if (err && typeof err === 'object' && 'name' in err && (err as { name?: string }).name === 'MulterError') {
    return res.status(400).json({ success: false, code: 'UPLOAD_ERROR', message: (err as Error).message });
  }
  if (err && typeof err === 'object' && 'code' in err && (err as { code?: number }).code === 11000) {
    return res.status(409).json({ success: false, code: 'DUPLICATE_KEY', message: 'Duplicate value' });
  }
  logger.error({ err }, 'Unhandled error');
  return res.status(500).json({ success: false, code: 'INTERNAL_ERROR', message: 'Internal server error' });
}
