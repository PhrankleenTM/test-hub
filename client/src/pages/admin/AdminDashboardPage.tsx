// admin home
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VerifyBanner } from '../../components/layout/VerifyBanner';
import { useAuth } from '../../context/AuthContext';
import { createTest, listTests } from '../../api/tests.api';
import type { Test } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

const statusTones = { draft: 'slate', published: 'green', closed: 'red' } as const;

export function AdminDashboardPage() {
  const { user, workspace } = useAuth();
  const navigate = useNavigate();
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('30');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const link = `${window.location.origin}/w/${workspace?.slug}`;
  const published = tests.filter((test) => test.status === 'published').length;
  const attempts = tests.reduce((sum, test) => sum + (test.attemptCount ?? 0), 0);

  async function loadTests() {
    setLoading(true);
    setError('');
    try {
      setTests(await listTests());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load tests');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTests();
  }, []);

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      const test = await createTest({ title, durationMinutes: Number(duration) });
      navigate(`/admin/tests/${test.id}`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create the test');
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/40 blur-3xl" />
          <p className="text-sm text-slate-300">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Welcome back, {user?.fullName.split(' ')[0]}
          </h1>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-white/10 px-3 py-1">{tests.length} tests</span>
            <span className="rounded-full bg-white/10 px-3 py-1">{published} published</span>
            <span className="rounded-full bg-white/10 px-3 py-1">{attempts} attempts</span>
          </div>
        </div>
        <VerifyBanner />

        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Your workspace link</h2>
              <p className="mt-1 text-sm text-slate-500">Share this with your test takers.</p>
            </div>
            <Badge tone="blue">{workspace?.name}</Badge>
          </div>
          <div className="mt-4 flex gap-2">
            <code className="flex-1 overflow-x-auto rounded-xl bg-slate-100 px-3 py-2.5 text-sm text-slate-700">
              {link}
            </code>
            <Button variant="secondary" onClick={copyLink}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </Card>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your tests</h2>
            <Button onClick={() => setShowCreate((value) => !value)}>
              {showCreate ? 'Cancel' : 'Create test'}
            </Button>
          </div>

          {showCreate && (
            <Card className="mt-4">
              <form className="space-y-3" onSubmit={handleCreate}>
                {createError && <ErrorMessage message={createError} />}
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Test title</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                  />
                </label>
                <label className="block max-w-xs">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">
                    Duration (minutes)
                  </span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    type="number"
                    min={1}
                    max={600}
                    value={duration}
                    onChange={(event) => setDuration(event.target.value)}
                    required
                  />
                </label>
                <Button type="submit" disabled={creating}>
                  {creating ? 'Creating...' : 'Create draft test'}
                </Button>
              </form>
            </Card>
          )}

          <div className="mt-4">
            {loading && <Spinner label="Loading tests..." />}
            {error && <ErrorMessage message={error} />}
            {!loading && !error && tests.length === 0 && (
              <EmptyState
                title="No tests yet"
                description="Create your first test to get started."
                action={<Button onClick={() => setShowCreate(true)}>Create test</Button>}
              />
            )}

            <ul className="space-y-3">
              {tests.map((test) => (
                <li key={test.id}>
                  <Link
                    className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-primary/60 hover:shadow"
                    to={`/admin/tests/${test.id}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">{test.title}</span>
                      <Badge tone={statusTones[test.status]}>{test.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {test.questionCount ?? 0} question
                      {(test.questionCount ?? 0) === 1 ? '' : 's'} . {test.durationMinutes} minutes .{' '}
                      {test.attemptCount ?? 0} attempt
                      {(test.attemptCount ?? 0) === 1 ? '' : 's'}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
