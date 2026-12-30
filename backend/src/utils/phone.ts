import { ApiError } from './errors';

export function normalizeIndianPhone(input: string): string {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length === 13 && digits.startsWith('091')) return `+${digits.slice(1)}`;
  throw new ApiError(400, 'INVALID_PHONE', 'Invalid Indian mobile number');
}

export function isValidIndianPhone(phone: string): boolean {
  try {
    const normalized = normalizeIndianPhone(phone);
    return /^\+91[6-9]\d{9}$/.test(normalized);
  } catch {
    return false;
  }
}
