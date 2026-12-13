// billing and plans
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import { checkout, getBilling } from '../../api/billing.api';
import { useAuth } from '../../context/AuthContext';
import type { BillingInfo } from '../../types';
import { naira } from '../../utils/money';

export function BillingPage() {
  const { paymentsEnabled } = useAuth();
  const [billing, setBilling] = useState<BillingInfo | null>(null);
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    getBilling()
      .then(setBilling)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load billing'))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpgrade(planCode: string) {
    setBusy(planCode);
    setError('');
    try {
      const data = await checkout(planCode, period);
      window.location.href = data.authorizationUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start checkout');
      setBusy('');
    }
  }

  if (loading) {
    return <Spinner label="Loading billing..." />;
  }

  if (!billing) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Billing not available'} />
      </div>
    );
  }

  const { plan, usage, subscription } = billing;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
      <p className="text-slate-500">Your plan and usage for this workspace.</p>

      {!paymentsEnabled && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Payments are turned off. Every workspace has unlimited demo features. Set
          `PAYMENTS_ENABLED=true` on the server to turn them back on.
        </div>
      )}

      {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Current plan</p>
          <p className="mt-1 text-2xl font-semibold">{plan.name}</p>
          {subscription && (
            <p className="mt-1 text-xs text-slate-500">
              Renews {new Date(subscription.current_period_end).toLocaleDateString()}
            </p>
          )}
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Published tests</p>
          <p className="mt-1 text-2xl font-semibold">
            {usage.publishedTests}
            <span className="text-base font-normal text-slate-400">
              {' '}
              / {plan.maxPublishedTests ?? 'unlimited'}
            </span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Attempts this month</p>
          <p className="mt-1 text-2xl font-semibold">
            {usage.attemptsThisMonth}
            <span className="text-base font-normal text-slate-400">
              {' '}
              / {plan.maxAttemptsPerMonth ?? 'unlimited'}
            </span>
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Plans</h2>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-sm">
          <button
            className={`rounded-lg px-3 py-1.5 ${period === 'monthly' ? 'bg-primary text-white' : 'text-slate-600'}`}
            onClick={() => setPeriod('monthly')}
          >
            Monthly
          </button>
          <button
            className={`rounded-lg px-3 py-1.5 ${period === 'yearly' ? 'bg-primary text-white' : 'text-slate-600'}`}
            onClick={() => setPeriod('yearly')}
          >
            Yearly
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {billing.plans.map((item) => {
          const price =
            period === 'yearly'
              ? Math.round((item.priceMonthlyKobo * 12 * (100 - item.yearlyDiscountPercent)) / 100)
              : item.priceMonthlyKobo;
          const current = item.code === plan.code;

          return (
            <Card
              key={item.code}
              className={current ? 'border-primary ring-1 ring-primary' : ''}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{item.name}</h3>
                {current && <Badge tone="blue">Current</Badge>}
              </div>
              <p className="mt-2 text-2xl font-semibold">
                {item.priceMonthlyKobo === 0 ? 'Free' : naira(price)}
                {item.priceMonthlyKobo > 0 && (
                  <span className="text-sm font-normal text-slate-500">
                    {period === 'yearly' ? ' / year' : ' / month'}
                  </span>
                )}
              </p>
              <ul className="mt-4 space-y-1 text-sm text-slate-600">
                <li>{item.maxPublishedTests ?? 'Unlimited'} published tests</li>
                <li>{item.maxAttemptsPerMonth ?? 'Unlimited'} attempts / month</li>
                <li>{item.maxAdmins ?? 'Unlimited'} admins</li>
                {item.allowFullProctoring && <li>Full proctoring</li>}
                {item.allowAiMarking && <li>AI marking</li>}
                {item.allowCertificates && <li>Certificates</li>}
                {item.allowPaidTests && <li>Paid tests</li>}
              </ul>
              {item.priceMonthlyKobo > 0 && !current && paymentsEnabled && (
                <Button
                  className="mt-4 w-full"
                  disabled={busy === item.code}
                  onClick={() => handleUpgrade(item.code)}
                >
                  {busy === item.code ? 'Opening...' : 'Upgrade'}
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
