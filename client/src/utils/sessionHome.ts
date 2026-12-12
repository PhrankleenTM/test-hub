// where to go after login
import type { AuthSession } from '../types';

export function sessionHome(session: AuthSession): string {
  if (session.memberships.length > 1) {
    return '/account';
  }

  const active = session.memberships[0];
  if (!active) {
    return '/account';
  }

  return active.role === 'test_taker' ? '/taker' : '/admin';
}
