// time helpers for attempts

// whole seconds until the attempt expires
export function secondsLeft(expiresAt: Date): number {
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

// true when the deadline plus grace time has passed
export function isExpired(expiresAt: Date, graceSeconds = 0): boolean {
  return Date.now() > new Date(expiresAt).getTime() + graceSeconds * 1000;
}
