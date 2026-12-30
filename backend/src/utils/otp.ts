import crypto from 'crypto';

export function randomInt(min: number, max: number): number {
  return crypto.randomInt(min, max + 1);
}
