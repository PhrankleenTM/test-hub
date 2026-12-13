// auth api calls
import { api } from './client';
import type {
  ActivityItem,
  AuthSession,
  User,
  Workspace,
  WorkspaceLookup,
} from '../types';

export function signupAdmin(input: {
  fullName: string;
  email: string;
  password: string;
  workspaceName: string;
}) {
  return api<AuthSession>('/auth/admin/signup', {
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
  return api<AuthSession>('/auth/taker/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function login(input: { email: string; password: string; workspaceSlug?: string }) {
  return api<AuthSession>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function logout() {
  return api<{ ok: boolean }>('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return api<AuthSession>('/auth/me');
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

export function deleteWorkspace() {
  return api<{ deleted: boolean }>('/admin/workspace', { method: 'DELETE' });
}

export function switchWorkspace(workspaceId: string) {
  return api<{ workspace: Workspace; role: string }>('/auth/switch-workspace', {
    method: 'POST',
    body: JSON.stringify({ workspaceId }),
  });
}

export function createWorkspace(name: string) {
  return api<AuthSession>('/auth/workspace', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function getActivity() {
  return api<ActivityItem[]>('/auth/activity');
}

export function updateProfile(input: { fullName?: string; avatarUrl?: string | null }) {
  return api<User>('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function changePassword(input: { currentPassword: string; newPassword: string }) {
  return api<{ changed: boolean }>('/auth/password', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
