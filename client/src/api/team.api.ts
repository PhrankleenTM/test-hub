// team and invitation api calls
import { api } from './client';
import type { Invitation, TeamResponse, User, UserRole, Workspace } from '../types';

export function getTeam() {
  return api<TeamResponse>('/admin/team');
}

export function inviteMember(email: string) {
  return api<Invitation>('/admin/team/invite', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function revokeInvitation(invitationId: string) {
  return api<{ revoked: boolean }>(`/admin/team/invitations/${invitationId}`, { method: 'DELETE' });
}

export function removeMember(userId: string) {
  return api<{ removed: boolean }>(`/admin/team/members/${userId}`, { method: 'DELETE' });
}

export function acceptInvite(input: { token: string; fullName: string; password: string }) {
  return api<{
    user: User;
    workspace: Workspace;
    role: UserRole;
    paymentsEnabled: boolean;
  }>('/auth/accept-invite', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
