// pay before taking a paid test
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTakerTest } from '../../api/attempts.api';
import { payForTest } from '../../api/payments.api';
import { useAuth } from '../../context/AuthContext';
import type { TakerTestInfo } from '../../types';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import { naira } from '../../utils/money';

export function PayForTestPage() {
  const { paymentsEnabled } = useAuth();
  const { testId = '' } = useParams();
  const [test, setTest] = useState<TakerTestInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getTakerTest(testId)
      .then(setTest)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the test'))
      .finally(() => setLoading(false));
  }, [testId]);

  async function handlePay() {
    setError('');
    setBusy(true);
    try {
      const data = await payForTest(testId);
      window.location.href = data.authorizationUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the payment');
      setBusy(false);
    }
  }

  if (loading) {
    return <Spinner label="Loading payment..." />;
  }

  if (!test) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Test not found'} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <Link className="text-sm text-slate-500 hover:underline" to={`/taker/tests/${testId}`}>
        Back to instructions
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Pay for this test</h1>
      <p className="mt-2 text-slate-500">{test.title}</p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Amount</p>
        <p className="mt-1 text-3xl font-semibold">{naira(test.priceKobo)}</p>
        <p className="mt-2 text-sm text-slate-500">
          This gives you {test.maxAttempts} attempt{test.maxAttempts === 1 ? '' : 's'} at the test.
        </p>

        {test.hasPaidAttempt || !paymentsEnabled ? (
          <p className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
            {paymentsEnabled
              ? 'You already paid for this test.'
              : 'Payments are off, so this test is free.'}{' '}
            <Link className="font-medium underline" to={`/taker/tests/${testId}`}>
              Continue
            </Link>
          </p>
        ) : (
          <>
            {error && <div className="mt-4"><ErrorMessage message={error} /></div>}
            <button
              className="mt-5 w-full rounded-xl bg-primary px-4 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              onClick={handlePay}
              disabled={busy}
            >
              {busy ? 'Opening Paystack...' : 'Pay with Paystack'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
