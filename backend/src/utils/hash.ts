import crypto from 'crypto';

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function randomToken(bytes = 48): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function otpHash(otp: string, phone: string): string {
  return sha256(`${phone}:${otp}:${process.env.JWT_TEMP_SECRET || 'dev-temp-secret'}`);
}
