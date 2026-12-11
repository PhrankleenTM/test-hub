// team members and invitations
import { useEffect, useState, type FormEvent } from 'react';
import { AdminHeader } from '../../components/layout/AdminHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { getTeam, inviteMember, removeMember, revokeInvitation } from '../../api/team.api';
import type { TeamResponse } from '../../types';

export function TeamPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [data, setData] = useState<TeamResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await getTeam());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the team');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleInvite(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    setInviting(true);
    try {
      await inviteMember(email);
      setEmail('');
      setNotice('Invitation sent');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the invitation');
    } finally {
      setInviting(false);
    }
  }

  async function handleRevoke(invitationId: string) {
    setBusyId(invitationId);
    setError('');
    try {
      await revokeInvitation(invitationId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke the invitation');
    } finally {
      setBusyId('');
    }
  }

  async function handleRemove(userId: string) {
    if (!window.confirm('Remove this admin from the workspace?')) return;
    setBusyId(userId);
    setError('');
    try {
      await removeMember(userId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the member');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader />

      <main className="mx-auto max-w-4xl px-6 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="text-slate-500">Owners and admins who can manage this workspace.</p>

        {notice && <p className="mt-4 text-sm text-green-700">{notice}</p>}
        {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

        {isOwner && (
          <Card className="mt-6">
            <h2 className="font-semibold">Invite an admin</h2>
            <p className="mt-1 text-sm text-slate-500">
              They get an email link to join this workspace.
            </p>
            <form className="mt-3 flex flex-wrap gap-2" onSubmit={handleInvite}>
              <input
                className="w-full max-w-sm rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <Button type="submit" disabled={inviting}>
                {inviting ? 'Sending...' : 'Send invite'}
              </Button>
            </form>
          </Card>
        )}

        {loading ? (
          <Spinner label="Loading team..." />
        ) : (
          <>
            <Card className="mt-6">
              <h2 className="font-semibold">Members</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {data?.members.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium text-slate-900">{member.fullName}</p>
                      <p className="text-sm text-slate-500">{member.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={member.role === 'owner' ? 'blue' : 'slate'}>{member.role}</Badge>
                      {isOwner && member.role === 'admin' && (
                        <Button
                          variant="danger"
                          disabled={busyId === member.id}
                          onClick={() => handleRemove(member.id)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="mt-6">
              <h2 className="font-semibold">Pending invitations</h2>
              {data?.invitations.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No pending invitations.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {data?.invitations.map((invitation) => (
                    <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{invitation.email}</p>
                        <p className="text-sm text-slate-500">
                          Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                      {isOwner && (
                        <Button
                          variant="secondary"
                          disabled={busyId === invitation.id}
                          onClick={() => handleRevoke(invitation.id)}
                        >
                          Revoke
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
