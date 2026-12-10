// admin test editor
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { closeTest, deleteTest, getTest, publishTest } from '../../api/tests.api';
import type { TestDetail } from '../../types';
import { TestSettingsForm } from '../../components/admin/TestSettingsForm';
import { AdminQuestionList } from '../../components/admin/AdminQuestionList';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

const statusStyles: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  published: 'bg-green-100 text-green-700',
  closed: 'bg-red-100 text-red-700',
};

export function TestEditorPage() {
  const { testId = '' } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState<TestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadTest() {
    setLoading(true);
    setError('');
    try {
      setTest(await getTest(testId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the test');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId]);

  async function runAction(action: () => Promise<unknown>) {
    setActionError('');
    setBusy(true);
    try {
      await action();
      await loadTest();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this test? This cannot be undone.')) return;
    setActionError('');
    setBusy(true);
    try {
      await deleteTest(testId);
      navigate('/admin');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed');
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-slate-600">Loading...</p>;
  }

  if (error || !test) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Test not found'} />
        <Link className="mt-6 inline-block text-primary" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link className="text-sm text-slate-500 hover:underline" to="/admin">
            Back to dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{test.title}</h1>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm ${statusStyles[test.status]}`}>
          {test.status}
        </span>
      </div>

      {actionError && <div className="mt-4"><ErrorMessage message={actionError} /></div>}

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          to={`/admin/tests/${test.id}/results`}
        >
          Results
        </Link>
        {test.status === 'draft' && (
          <button
            className="rounded-lg bg-green-700 px-4 py-2 text-sm text-white disabled:opacity-50"
            disabled={busy}
            onClick={() => runAction(() => publishTest(test.id))}
          >
            Publish test
          </button>
        )}
        {test.status === 'published' && (
          <button
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50"
            disabled={busy}
            onClick={() => runAction(() => closeTest(test.id))}
          >
            Close test
          </button>
        )}
        {test.status === 'draft' && (
          <button
            className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600 disabled:opacity-50"
            disabled={busy}
            onClick={handleDelete}
          >
            Delete test
          </button>
        )}
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 p-6">
        <h2 className="mb-4 text-lg font-semibold">Settings</h2>
        <TestSettingsForm key={test.updatedAt} test={test} onSaved={loadTest} />
      </section>

      <div className="mt-8 rounded-xl border border-slate-200 p-6">
        <AdminQuestionList test={test} onChanged={loadTest} />
      </div>
    </div>
  );
}
