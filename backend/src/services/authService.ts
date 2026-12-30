import jwt from 'jsonwebtoken';
import env from '../config/env';
import { Admin, Session, User } from '../models';
import { ApiError } from '../utils/errors';
import { randomToken, sha256 } from '../utils/hash';
import { normalizeIndianPhone } from '../utils/phone';

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function signAccessToken(payload: Record<string, unknown>) {
  return jwt.sign(payload, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpiresIn as jwt.SignOptions['expiresIn'] });
}



async function createSession(input: { userId?: any; adminId?: any; deviceToken?: string | null; ip?: string; userAgent?: string }) {
  const refreshToken = randomToken(64);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);
  await Session.create({
    userId: input.userId || null,
    adminId: input.adminId || null,
    refreshTokenHash: sha256(refreshToken),
    deviceToken: input.deviceToken || null,
    ip: input.ip || null,
    userAgent: input.userAgent || null,
    expiresAt,
  });
  return refreshToken;
}

export async function issueUserTokens(user: any, deviceToken?: string | null, ip?: string, userAgent?: string) {
  const accessToken = signAccessToken({ sub: String(user._id), type: 'user', lang: user.language || 'en' });
  const refreshToken = await createSession({ userId: user._id, deviceToken, ip, userAgent });
  return { accessToken, refreshToken };
}

export async function issueAdminToken(admin: any, ip?: string, userAgent?: string) {
  const accessToken = signAccessToken({ sub: String(admin._id), type: 'admin', role: admin.role });
  const refreshToken = await createSession({ adminId: admin._id, ip, userAgent });
  return { accessToken, refreshToken };
}

export async function rotateRefreshToken(refreshToken: string, ip?: string, userAgent?: string) {
  const session = await Session.findOneAndUpdate({ refreshTokenHash: sha256(refreshToken), revokedAt: null, expiresAt: { $gt: new Date() } }, { $set: { revokedAt: new Date() } }, { new: false });
  if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
    throw new ApiError(401, 'SESSION_EXPIRED', 'Session expired');
  }
  if (session.userId) {
    const user = await User.findById(session.userId);
    if (!user || user.status !== 'active') throw new ApiError(401, 'USER_BLOCKED', 'User is blocked');
    return issueUserTokens(user, session.deviceToken, ip, userAgent);
  }
  if (session.adminId) {
    const admin = await Admin.findById(session.adminId);
    if (!admin || !admin.active) throw new ApiError(401, 'ADMIN_INACTIVE', 'Admin is inactive');
    return issueAdminToken(admin, ip, userAgent);
  }
  throw new ApiError(401, 'SESSION_INVALID', 'Invalid session');
}

export async function revokeRefreshToken(refreshToken: string, deviceToken?: string) {
  const hash = sha256(refreshToken);
  const session = await Session.findOne({ refreshTokenHash: hash });
  if (!session) return;
  session.revokedAt = new Date();
  await session.save();
  if (deviceToken && session.userId) {
    await Session.updateMany({ userId: session.userId, deviceToken, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }
}

export async function findOrCreateUserByPhone(phoneInput: string, name?: string, whatsappOptIn?: boolean) {
  const phone = normalizeIndianPhone(phoneInput);
  let user = await User.findOne({ phone });
  if (user) {
    if (user.status !== 'active') throw new ApiError(403, 'USER_BLOCKED', 'User is blocked');
    if (name && (!user.name || user.name === 'Deleted User')) user.name = name;
    if (whatsappOptIn !== undefined) user.whatsappOptIn = whatsappOptIn;
    await user.save();
    return { user, isNewUser: false };
  }
  if (!name) throw new ApiError(400, 'NAME_REQUIRED', 'Name is required for new users');
  user = await User.create({ name, phone, whatsappOptIn: Boolean(whatsappOptIn) });
  return { user, isNewUser: true };
}
