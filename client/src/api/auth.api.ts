// auth api calls
import { api } from './client';
import type { User, Workspace, WorkspaceLookup } from '../types';

type AuthResponse = {
  user: User;
  workspace: Workspace;
};

export function signupAdmin(input: {
  fullName: string;
  email: string;
  password: string;
  workspaceName: string;
}) {
  return api<AuthResponse>('/auth/admin/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function signupTaker(input: {
  workspaceSlug: string;
  fullName: string;
  email: string;
  password: string;
  candidateId?: string;
}) {
  return api<AuthResponse>('/auth/taker/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function login(input: { email: string; password: string; workspaceSlug?: string }) {
  return api<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function logout() {
  return api<{ ok: boolean }>('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return api<AuthResponse>('/auth/me');
}

export function getWorkspace(slug: string) {
  return api<WorkspaceLookup>(`/workspaces/${slug}`);
}

export function verifyEmail(input: { token?: string; code?: string }) {
  return api<{ verified: boolean }>('/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function resendVerification() {
  return api<{ sent: boolean }>('/auth/resend-verification', { method: 'POST' });
}

export function forgotPassword(input: { email: string; workspaceSlug?: string }) {
  return api<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function resetPassword(input: { token: string; password: string }) {
  return api<{ reset: boolean }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateBranding(input: {
  logoUrl?: string | null;
  primaryColor?: string;
  welcomeMessage?: string | null;
  contactEmail?: string | null;
}) {
  return api<WorkspaceLookup>('/admin/workspace/branding', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
