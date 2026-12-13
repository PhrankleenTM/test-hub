// instructions before starting a test
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';
import { getTakerTest, startAttempt } from '../../api/attempts.api';
import type { TakerTestInfo } from '../../types';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { naira } from '../../utils/money';
import { useAuth } from '../../context/AuthContext';

export function TestInstructionsPage() {
  const { testId = '' } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState<TakerTestInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const { paymentsEnabled } = useAuth();

  useEffect(() => {
    getTakerTest(testId)
      .then(setTest)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the test'))
      .finally(() => setLoading(false));
  }, [testId]);

  async function handleStart() {
    if (test?.proctoringLevel === 'full') {
      navigate(`/taker/tests/${testId}/camera-check`, { state: { accessCode } });
      return;
    }

    setError('');
    setStarting(true);
    try {
      const data = await startAttempt(testId, accessCode || undefined);
      navigate(`/taker/attempts/${data.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the test');
      setStarting(false);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-slate-600">Loading...</p>;
  }

  if (!test) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Test not found'} />
        <Link className="mt-6 inline-block text-primary" to="/taker">
          Back to my tests
        </Link>
      </div>
    );
  }

  const attemptsLeft = test.attemptsUsed < test.maxAttempts;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-4">
          <Logo to="/taker" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-10">
        <Link className="text-sm text-slate-500 hover:underline" to="/taker">
          Back to my tests
        </Link>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{test.title}</h1>
        {test.description && <p className="mt-2 text-slate-600">{test.description}</p>}

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">Duration</dt>
            <dd className="font-medium">{test.durationMinutes} minutes</dd>
          </div>
          <div>
            <dt className="text-slate-500">Questions</dt>
            <dd className="font-medium">{test.questionCount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Total marks</dt>
            <dd className="font-medium">{test.totalMarks}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Pass mark</dt>
            <dd className="font-medium">{test.passMarkPercent}%</dd>
          </div>
          <div>
            <dt className="text-slate-500">Attempts</dt>
            <dd className="font-medium">
              {test.attemptsUsed} of {test.maxAttempts}
            </dd>
          </div>
        </dl>

        {test.instructions && (
          <div className="mt-6">
            <h2 className="font-semibold">Instructions</h2>
            <p className="mt-2 whitespace-pre-wrap text-slate-700">{test.instructions}</p>
          </div>
        )}

        {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

        {paymentsEnabled && test.priceKobo > 0 && !test.hasPaidAttempt && (
          <Link
            className="mt-6 inline-block rounded-xl bg-primary px-5 py-2 font-medium text-white hover:bg-blue-800"
            to={`/taker/tests/${test.id}/pay`}
          >
            Pay {naira(test.priceKobo)} to take this test
          </Link>
        )}

        {test.hasAccessCode && (
          <label className="mt-6 block max-w-xs">
            <span className="mb-1 block text-sm font-medium text-slate-700">Access code</span>
            <input
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              value={accessCode}
              onChange={(event) => setAccessCode(event.target.value)}
            />
          </label>
        )}

        <button
          className="mt-6 rounded-lg bg-primary px-5 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          onClick={handleStart}
          disabled={
            starting ||
            !attemptsLeft ||
            (test.hasAccessCode && !accessCode) ||
            (paymentsEnabled && test.priceKobo > 0 && !test.hasPaidAttempt)
          }
        >
          {!attemptsLeft ? 'No attempts left' : starting ? 'Starting...' : 'Start test'}
        </button>

        <p className="mt-3 text-xs text-slate-500">
          The timer starts when you click Start. Your answers are saved automatically.
        </p>
        </div>
      </main>
    </div>
  );
}
