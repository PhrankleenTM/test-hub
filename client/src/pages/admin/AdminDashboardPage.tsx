// admin home
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VerifyBanner } from '../../components/layout/VerifyBanner';
import { useAuth } from '../../context/AuthContext';
import { createTest, listTests } from '../../api/tests.api';
import type { Test } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import {
  ArrowRightIcon,
  BuildingIcon,
  ChartIcon,
  CheckIcon,
  UsersIcon,
} from '../../components/ui/icons';

const statusTones = { draft: 'slate', published: 'green', closed: 'red' } as const;

const quickLinks = [
  { to: '/admin/bank', label: 'Question bank', text: 'Reuse and import questions', Icon: CheckIcon },
  { to: '/admin/takers', label: 'Test takers', text: 'Everyone in this workspace', Icon: UsersIcon },
  { to: '/admin/team', label: 'Team', text: 'Admins and invitations', Icon: BuildingIcon },
  { to: '/admin/analytics', label: 'Analytics', text: 'Scores and question stats', Icon: ChartIcon },
];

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
  const stats = [
    { label: 'Tests', value: tests.length },
    { label: 'Published', value: published },
    { label: 'Attempts', value: attempts },
  ];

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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <main className="mx-auto max-w-6xl px-6 py-8">
        <VerifyBanner />

        <section className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-900 p-8 text-white shadow-xl shadow-blue-900/20">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-orange-400/30 blur-3xl" />

          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-lg">
              <p className="text-sm text-blue-100">
                {new Date().toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                Welcome back, {user?.fullName.split(' ')[0]}
              </h1>
              <p className="mt-2 text-blue-100">
                Create a test, invite your team, or check how your takers are doing.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button variant="accent" onClick={() => setShowCreate(true)}>
                  Create a test
                </Button>
                <Link
                  className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium backdrop-blur transition hover:bg-white/20"
                  to="/admin/analytics"
                >
                  View analytics
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-center backdrop-blur"
                >
                  <p className="text-2xl font-semibold">{stat.value}</p>
                  <p className="text-xs text-blue-100">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Your workspace link</h2>
              <p className="mt-1 text-sm text-slate-500">Share this with your test takers.</p>
            </div>
            <Badge tone="blue">{workspace?.name}</Badge>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <code className="flex-1 truncate rounded-xl bg-slate-100 px-3 py-2.5 text-sm text-slate-700">
              {link}
            </code>
            <button
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
              onClick={copyLink}
            >
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
        </section>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map(({ to, label, text, Icon }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-primary transition group-hover:bg-primary group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-900">{label}</p>
              <p className="text-xs text-slate-500">{text}</p>
            </Link>
          ))}
        </div>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your tests</h2>
            <Button onClick={() => setShowCreate((value) => !value)}>
              {showCreate ? 'Cancel' : 'Create test'}
            </Button>
          </div>

          {showCreate && (
            <form
              className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              onSubmit={handleCreate}
            >
              {createError && <ErrorMessage message={createError} />}
              <Input label="Test title" value={title} onChange={setTitle} required />
              <div className="max-w-xs">
                <Input
                  label="Duration (minutes)"
                  type="number"
                  value={duration}
                  onChange={setDuration}
                  required
                />
              </div>
              <Button type="submit" disabled={creating}>
                {creating ? 'Creating...' : 'Create draft test'}
              </Button>
            </form>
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

            <ul className="grid gap-3 md:grid-cols-2">
              {tests.map((test) => (
                <li key={test.id}>
                  <Link
                    className="group block h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                    to={`/admin/tests/${test.id}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{test.title}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {test.questionCount ?? 0} question
                          {(test.questionCount ?? 0) === 1 ? '' : 's'} . {test.durationMinutes}{' '}
                          minutes
                        </p>
                      </div>
                      <Badge tone={statusTones[test.status]}>{test.status}</Badge>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {test.attemptCount ?? 0} attempt
                        {(test.attemptCount ?? 0) === 1 ? '' : 's'}
                      </span>
                      <span className="flex items-center gap-1 font-medium text-primary opacity-0 transition group-hover:opacity-100">
                        Open <ArrowRightIcon />
                      </span>
                    </div>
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
