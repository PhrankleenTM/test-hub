// account home: profile, workspaces, activity and password
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { changePassword, createWorkspace, getActivity, updateProfile } from '../api/auth.api';
import type { ActivityItem, UserRole } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { ImageUpload } from '../components/ui/ImageUpload';
import { Input } from '../components/ui/Input';
import { Logo } from '../components/layout/Logo';

const roleTones: Record<UserRole, 'blue' | 'slate' | 'green'> = {
  owner: 'blue',
  admin: 'slate',
  test_taker: 'green',
};

const statusLabels: Record<string, string> = {
  in_progress: 'In progress',
  submitted: 'Submitted',
  graded: 'Graded',
};

export function AccountDashboardPage() {
  const { user, memberships, workspace, setSession, switchWorkspace, refresh, logout, paymentsEnabled } =
    useAuth();
  const navigate = useNavigate();
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [newWorkspace, setNewWorkspace] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    getActivity()
      .then(setActivity)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setFullName(user?.fullName ?? '');
    setAvatarUrl(user?.avatarUrl ?? null);
  }, [user]);

  async function openWorkspace(workspaceId: string) {
    setBusy(workspaceId);
    setError('');
    try {
      const membership = memberships.find((item) => item.workspace.id === workspaceId);
      await switchWorkspace(workspaceId);
      navigate(membership?.role === 'test_taker' ? '/taker' : '/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the workspace');
    } finally {
      setBusy('');
    }
  }

  async function handleCreateWorkspace(event: FormEvent) {
    event.preventDefault();
    if (!newWorkspace.trim()) return;

    setBusy('create');
    setError('');
    setNotice('');
    try {
      const session = await createWorkspace(newWorkspace.trim());
      setSession(session);
      setNewWorkspace('');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the workspace');
    } finally {
      setBusy('');
    }
  }

  async function handleProfile(event: FormEvent) {
    event.preventDefault();
    setBusy('profile');
    setError('');
    setNotice('');
    try {
      await updateProfile({ fullName, avatarUrl });
      await refresh();
      setNotice('Profile saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the profile');
    } finally {
      setBusy('');
    }
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    setBusy('password');
    setError('');
    setNotice('');
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Password changed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password');
    } finally {
      setBusy('');
    }
  }

  const initials = (user?.fullName ?? '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Logo to="/account" />
          <div className="flex items-center gap-2 text-sm">
            <Link className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100" to="/">
              Home
            </Link>
            <button className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/40 blur-3xl" />
          <div className="relative flex flex-wrap items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                className="h-14 w-14 rounded-full object-cover ring-2 ring-white/20"
              />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-lg font-semibold">
                {initials}
              </span>
            )}
            <div>
              <p className="text-sm text-slate-300">Your account</p>
              <h1 className="text-2xl font-semibold tracking-tight">{user?.fullName}</h1>
              <p className="text-sm text-slate-300">
                {memberships.length} workspace{memberships.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </div>

        {error && <div className="mt-4"><ErrorMessage message={error} /></div>}
        {notice && <p className="mt-4 text-sm text-green-700">{notice}</p>}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <Card>
              <div className="flex flex-wrap items-center gap-4">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-lg font-semibold text-white">
                    {initials}
                  </span>
                )}
                <div>
                  <p className="text-lg font-semibold">{user?.fullName}</p>
                  <p className="text-sm text-slate-500">{user?.email}</p>
                </div>
                <Badge tone={user?.emailVerified ? 'green' : 'orange'}>
                  {user?.emailVerified ? 'Email verified' : 'Email not verified'}
                </Badge>
              </div>

              <form className="mt-6 space-y-4" onSubmit={handleProfile}>
                <ImageUpload label="Profile photo" value={avatarUrl} onChange={setAvatarUrl} />
                <Input label="Full name" value={fullName} onChange={setFullName} required />
                <Button type="submit" disabled={busy === 'profile'}>
                  {busy === 'profile' ? 'Saving...' : 'Save profile'}
                </Button>
              </form>
            </Card>

            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Your workspaces</h2>
                <span className="text-sm text-slate-500">{memberships.length} total</span>
              </div>

              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {memberships.map((membership) => (
                  <div
                    key={membership.workspace.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {membership.workspace.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          /w/{membership.workspace.slug}
                        </p>
                      </div>
                      <Badge tone={roleTones[membership.role]}>{membership.role}</Badge>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      {paymentsEnabled ? (
                        <Badge tone="slate">{membership.workspace.plan ?? 'free'} plan</Badge>
                      ) : (
                        <span />
                      )}
                      <Button
                        variant="secondary"
                        disabled={busy === membership.workspace.id}
                        onClick={() => openWorkspace(membership.workspace.id)}
                      >
                        {membership.workspace.id === workspace?.id ? 'Open' : 'Switch'}
                      </Button>
                    </div>
                  </div>
                ))}

                <form
                  className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5"
                  onSubmit={handleCreateWorkspace}
                >
                  <p className="font-medium text-slate-800">Create a workspace</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Use one per institution or class.
                  </p>
                  <input
                    className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    placeholder="Workspace name"
                    value={newWorkspace}
                    onChange={(event) => setNewWorkspace(event.target.value)}
                  />
                  <Button className="mt-3" type="submit" disabled={busy === 'create'}>
                    {busy === 'create' ? 'Creating...' : 'Create workspace'}
                  </Button>
                </form>
              </div>
            </section>

            <Card>
              <h2 className="text-lg font-semibold">Recent activity</h2>
              {activity.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No test attempts yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {activity.map((item) => (
                    <li
                      key={item.attemptId}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <p className="font-medium text-slate-800">{item.testTitle}</p>
                        <p className="text-xs text-slate-500">
                          {item.workspaceName} . {new Date(item.startedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <Badge tone={item.status === 'graded' ? 'green' : 'blue'}>
                          {statusLabels[item.status] ?? item.status}
                        </Badge>
                        <p className="mt-1 text-slate-500">
                          {item.totalScore} / {item.totalMarks}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            {paymentsEnabled && (
              <Card>
                <h2 className="text-lg font-semibold">Plans</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Each workspace has its own plan and limits.
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  {memberships.map((membership) => (
                    <li key={membership.workspace.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-700">{membership.workspace.name}</span>
                      <Badge tone="slate">{membership.workspace.plan ?? 'free'}</Badge>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Card>
              <h2 className="text-lg font-semibold">Change password</h2>
              <form className="mt-3 space-y-4" onSubmit={handlePassword}>
                <Input
                  label="Current password"
                  type="password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  required
                />
                <Input
                  label="New password"
                  type="password"
                  value={newPassword}
                  onChange={setNewPassword}
                  hint="At least 8 characters"
                  required
                />
                <Button type="submit" disabled={busy === 'password'}>
                  {busy === 'password' ? 'Saving...' : 'Change password'}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
