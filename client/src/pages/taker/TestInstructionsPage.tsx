// instructions before starting a test
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';
import { getTakerTest, startAttempt } from '../../api/attempts.api';
import type { TakerTestInfo } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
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
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200/60 bg-white/80 px-6 py-4 backdrop-blur">
          <Logo to="/taker" />
        </header>
        <Spinner label="Loading test..." />
      </div>
    );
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
  const needsPayment = paymentsEnabled && test.priceKobo > 0 && !test.hasPaidAttempt;
  const meta = [
    { label: 'Duration', value: `${test.durationMinutes} min` },
    { label: 'Questions', value: String(test.questionCount) },
    { label: 'Total marks', value: String(test.totalMarks) },
    { label: 'Pass mark', value: `${test.passMarkPercent}%` },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200/60 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-5xl px-6 py-4">
          <Logo to="/taker" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        <Link className="text-sm text-slate-500 hover:underline" to="/taker">
          Back to my tests
        </Link>

        <div className="mt-3 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 p-8 text-white">
            <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/20 blur-3xl" />
            <p className="relative text-sm text-blue-100">You are about to take</p>
            <h1 className="relative mt-1 text-3xl font-semibold tracking-tight">{test.title}</h1>
            {test.description && <p className="relative mt-2 text-blue-100">{test.description}</p>}
          </div>

          <div className="p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {meta.map((item) => (
                <div key={item.label} className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs text-slate-500">{item.label}</p>
                  <p className="mt-0.5 text-lg font-semibold text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="blue">
                {test.attemptsUsed} of {test.maxAttempts} attempts used
              </Badge>
              {paymentsEnabled && test.priceKobo > 0 && (
                <Badge tone="orange">{naira(test.priceKobo)}</Badge>
              )}
              {test.proctoringLevel !== 'off' && (
                <Badge tone="slate">{test.proctoringLevel} proctoring</Badge>
              )}
            </div>

            {test.instructions && (
              <div className="mt-6 rounded-2xl bg-slate-50 p-5">
                <h2 className="font-semibold text-slate-900">Instructions</h2>
                <p className="mt-2 whitespace-pre-wrap text-slate-700">{test.instructions}</p>
              </div>
            )}

            {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

            {test.hasAccessCode && (
              <label className="mt-6 block max-w-xs">
                <span className="mb-1 block text-sm font-medium text-slate-700">Access code</span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none hover:border-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10"
                  value={accessCode}
                  onChange={(event) => setAccessCode(event.target.value)}
                />
              </label>
            )}

            {needsPayment && (
              <Link
                className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white hover:bg-blue-800"
                to={`/taker/tests/${test.id}/pay`}
              >
                Pay {naira(test.priceKobo)} to take this test
              </Link>
            )}

            <button
              className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-6 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-50"
              onClick={handleStart}
              disabled={
                starting ||
                !attemptsLeft ||
                (test.hasAccessCode && !accessCode) ||
                needsPayment
              }
            >
              {!attemptsLeft ? 'No attempts left' : starting ? 'Starting...' : 'Start test'}
            </button>

            <p className="mt-3 text-xs text-slate-500">
              The timer starts when you click Start. Your answers are saved automatically.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
