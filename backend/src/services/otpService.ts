import { OTP } from '../models';
import { ApiError } from '../utils/errors';
import { normalizeIndianPhone } from '../utils/phone';
import { otpHash } from '../utils/hash';
import { randomInt } from '../utils/otp';
import { smsProvider } from './smsService';

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_AFTER_SEC = 30;
const MAX_ATTEMPTS = 5;
const OTP_WINDOW_MS = 10 * 60 * 1000;
const OTP_WINDOW_LIMIT = 5;

function randomOtp(): string {
  return randomInt(100000, 999999).toString();
}

export async function sendOtp(phoneInput: string, purpose: 'login' | 'phone_change' = 'login', userId?: string, meta: Record<string, unknown> = {}) {
  const phone = normalizeIndianPhone(phoneInput);
  const now = new Date();
  const recent = await OTP.findOne({ phone, purpose }).sort({ createdAt: -1 }).lean();
  if (recent && now.getTime() - new Date(recent.createdAt).getTime() < RESEND_AFTER_SEC * 1000) {
    const wait = Math.ceil((RESEND_AFTER_SEC * 1000 - (now.getTime() - new Date(recent.createdAt).getTime())) / 1000);
    throw new ApiError(429, 'OTP_RESEND_TOO_SOON', `Please wait ${wait}s before resending OTP`);
  }
  const windowCount = await OTP.countDocuments({ phone, createdAt: { $gte: new Date(now.getTime() - OTP_WINDOW_MS) } });
  if (windowCount >= OTP_WINDOW_LIMIT) {
    throw new ApiError(429, 'OTP_RATE_LIMITED', 'Too many OTP requests. Try again later.');
  }
  const otp = randomOtp();
  await OTP.create({
    phone,
    codeHash: otpHash(otp, phone),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    purpose,
    userId: userId || null,
    meta,
  });
  await smsProvider.sendOtp(phone, otp);
  return { otpExpiresIn: Math.floor(OTP_TTL_MS / 1000), resendAfter: RESEND_AFTER_SEC };
}

export async function verifyOtp(phoneInput: string, otp: string, purpose: 'login' | 'phone_change' = 'login', userId?: string) {
  const phone = normalizeIndianPhone(phoneInput);
  const record = await OTP.findOne({ phone, purpose, userId: userId || null }).sort({ createdAt: -1 });
  if (!record || record.verified) throw new ApiError(400, 'OTP_NOT_FOUND', 'OTP not found. Please request a new OTP.');
  if (record.expiresAt.getTime() < Date.now()) throw new ApiError(400, 'OTP_EXPIRED', 'OTP expired. Please request a new OTP.');
  if (record.attempts >= MAX_ATTEMPTS) throw new ApiError(429, 'OTP_TOO_MANY_ATTEMPTS', 'Too many wrong attempts. Please request a new OTP.');
  if (record.codeHash !== otpHash(otp, phone)) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, 'OTP_INVALID', 'Invalid OTP');
  }
  const used = await OTP.updateOne({ _id: record._id, verified: false }, { $set: { verified: true } });
  if (!used.modifiedCount) throw new ApiError(400, 'OTP_INVALID', 'OTP already used');
  return { phone, otpRecord: record };
}
