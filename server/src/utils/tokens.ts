// token and code helpers
import crypto from 'node:crypto';

// random token for links
export function createToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// six digit code
export function createCode(): string {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

// sha256 hash, for storage
export function hashToken(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
