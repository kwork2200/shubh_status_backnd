import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import { Admin, User } from '../models';
import { ApiError } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      user?: any;
      admin?: any;
      lang?: string;
    }
  }
}

export function languageMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers['accept-language'];
  req.lang = (Array.isArray(header) ? header[0] : header || 'en').split(',')[0].split('-')[0] || 'en';
  next();
}

export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new ApiError(401, 'UNAUTHORIZED', 'Missing access token');
    const payload = jwt.verify(token, env.jwt.accessSecret) as { sub?: string; type?: string };
    if (payload.type !== 'user' || !payload.sub) throw new ApiError(401, 'UNAUTHORIZED', 'Invalid token');
    const user = await User.findById(payload.sub);
    if (!user || user.status !== 'active') throw new ApiError(401, 'USER_BLOCKED', 'User is blocked');
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, 'UNAUTHORIZED', 'Invalid token'));
  }
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new ApiError(401, 'UNAUTHORIZED', 'Missing access token');
    const payload = jwt.verify(token, env.jwt.accessSecret) as { sub?: string; type?: string; role?: string };
    if (payload.type !== 'admin' || !payload.sub) throw new ApiError(401, 'UNAUTHORIZED', 'Invalid token');
    const admin = await Admin.findById(payload.sub);
    if (!admin || !admin.active) throw new ApiError(401, 'ADMIN_INACTIVE', 'Admin is inactive');
    req.admin = admin;
    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, 'UNAUTHORIZED', 'Invalid token'));
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'Insufficient permissions'));
    }
    next();
  };
}
