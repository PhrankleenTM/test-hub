// admin home
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { createTest, listTests } from '../../api/tests.api';
import type { Test } from '../../types';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

const statusStyles: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  published: 'bg-green-100 text-green-700',
  closed: 'bg-red-100 text-red-700',
};

export function AdminDashboardPage() {
  const { user, workspace, logout } = useAuth();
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
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin dashboard</h1>
          <p className="text-slate-600">Welcome, {user?.fullName}</p>
        </div>
        <button className="text-sm text-slate-600 underline" onClick={logout}>
          Log out
        </button>
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold">Your workspace link</h2>
        <p className="mt-1 text-sm text-slate-600">Share this link with your test takers.</p>
        <div className="mt-3 flex gap-2">
          <code className="flex-1 overflow-x-auto rounded-lg bg-slate-100 px-3 py-2 text-sm">
            {link}
          </code>
          <button
            className="rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-blue-800"
            onClick={copyLink}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your tests</h2>
          <button
            className="rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-blue-800"
            onClick={() => setShowCreate((value) => !value)}
          >
            {showCreate ? 'Cancel' : 'Create test'}
          </button>
        </div>

        {showCreate && (
          <form className="mt-4 space-y-3 rounded-xl border border-slate-200 p-5" onSubmit={handleCreate}>
            {createError && <ErrorMessage message={createError} />}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Test title</span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </label>
            <label className="block max-w-xs">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                Duration (minutes)
              </span>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                type="number"
                min={1}
                max={600}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                required
              />
            </label>
            <button
              className="rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50"
              type="submit"
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create draft test'}
            </button>
          </form>
        )}

        <div className="mt-4">
          {loading && <p className="text-slate-500">Loading tests...</p>}
          {error && <ErrorMessage message={error} />}
          {!loading && !error && tests.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
              No tests yet. Create your first test.
            </p>
          )}
          <ul className="space-y-3">
            {tests.map((test) => (
              <li key={test.id}>
                <Link
                  className="block rounded-xl border border-slate-200 p-5 hover:border-primary"
                  to={`/admin/tests/${test.id}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{test.title}</span>
                    <span className={`rounded-full px-3 py-1 text-xs ${statusStyles[test.status]}`}>
                      {test.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {test.questionCount ?? 0} question{(test.questionCount ?? 0) === 1 ? '' : 's'} .{' '}
                    {test.durationMinutes} minutes . {test.attemptCount ?? 0} attempt
                    {(test.attemptCount ?? 0) === 1 ? '' : 's'}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
