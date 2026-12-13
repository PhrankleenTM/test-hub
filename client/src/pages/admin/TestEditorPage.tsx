// admin test editor
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { closeTest, deleteTest, getTest, publishTest } from '../../api/tests.api';
import type { TestDetail } from '../../types';
import { TestSettingsForm } from '../../components/admin/TestSettingsForm';
import { AdminQuestionList } from '../../components/admin/AdminQuestionList';
import { AddFromBank } from '../../components/admin/AddFromBank';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

const statusTones = { draft: 'slate', published: 'green', closed: 'red' } as const;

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
    return (
      <div className="min-h-screen bg-slate-50">
        <Spinner label="Loading test..." />
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-md px-6 py-16 text-center">
          <ErrorMessage message={error || 'Test not found'} />
          <Link className="mt-6 inline-block text-primary" to="/admin">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Link className="text-sm text-slate-500 hover:underline" to="/admin">
          Back to dashboard
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{test.title}</h1>
          <Badge tone={statusTones[test.status]}>{test.status}</Badge>
        </div>

        {actionError && <div className="mt-4"><ErrorMessage message={actionError} /></div>}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate(`/admin/tests/${test.id}/results`)}>
            Results
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/admin/tests/${test.id}/preview`)}>
            Preview
          </Button>
          {test.status === 'draft' && (
            <Button variant="secondary" onClick={() => navigate(`/admin/tests/${test.id}/import`)}>
              Import questions
            </Button>
          )}
          {test.status === 'draft' && (
            <Button variant="success" disabled={busy} onClick={() => runAction(() => publishTest(test.id))}>
              Publish test
            </Button>
          )}
          {test.status === 'published' && (
            <Button variant="secondary" disabled={busy} onClick={() => runAction(() => closeTest(test.id))}>
              Close test
            </Button>
          )}
          {test.status === 'draft' && (
            <Button variant="danger" disabled={busy} onClick={handleDelete}>
              Delete test
            </Button>
          )}
        </div>

        <Card className="mt-8">
          <h2 className="mb-4 text-lg font-semibold">Settings</h2>
          <TestSettingsForm key={test.updatedAt} test={test} onSaved={loadTest} />
        </Card>

        <Card className="mt-6">
          <AdminQuestionList test={test} onChanged={loadTest} />
          {test.status === 'draft' && <AddFromBank testId={test.id} onAdded={loadTest} />}
        </Card>
      </main>
    </div>
  );
}
