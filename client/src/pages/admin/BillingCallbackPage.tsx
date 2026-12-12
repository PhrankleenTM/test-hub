// after the paystack redirect for a plan
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { verifyBilling } from '../../api/billing.api';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

export function BillingCallbackPage() {
  const [params] = useSearchParams();
  const reference = params.get('reference') ?? '';
  const [state, setState] = useState<'checking' | 'ok' | 'error'>('checking');
  const [message, setMessage] = useState('');
  const ran = useRef(false);

  useEffect(() => {
    if (!reference) {
      setState('error');
      setMessage('Missing payment reference');
      return;
    }
    if (ran.current) return;
    ran.current = true;

    verifyBilling(reference)
      .then((data) => {
        setState('ok');
        setMessage(
          data.applied.applied
            ? 'Your plan is active.'
            : data.applied.reason || 'This payment was already handled.'
        );
      })
      .catch((err) => {
        setState('error');
        setMessage(err instanceof Error ? err.message : 'Verification failed');
      });
  }, [reference]);

  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      {state === 'checking' && <Spinner label="Confirming payment..." />}
      {state === 'ok' && (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">Payment confirmed</h1>
          <p className="mt-2 text-slate-600">{message}</p>
        </>
      )}
      {state === 'error' && (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">Payment not confirmed</h1>
          <div className="mt-3"><ErrorMessage message={message} /></div>
        </>
      )}
      <Link className="mt-6 inline-block text-primary" to="/admin/billing">
        Back to billing
      </Link>
    </div>
  );
}
