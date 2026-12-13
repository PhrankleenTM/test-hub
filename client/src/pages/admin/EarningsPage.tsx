// payouts and earnings from paid tests
import { useEffect, useState, type FormEvent } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import {
  getBilling,
  getEarnings,
  listBanks,
  markRefunded,
  savePayoutAccount,
} from '../../api/billing.api';
import type { Bank, BillingInfo, EarningsInfo } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { naira } from '../../utils/money';
import { useAuth } from '../../context/AuthContext';

export function EarningsPage() {
  const { paymentsEnabled } = useAuth();
  const [earnings, setEarnings] = useState<EarningsInfo | null>(null);
  const [billing, setBilling] = useState<BillingInfo | null>(null);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  async function load() {
    const [earningsData, billingData] = await Promise.all([getEarnings(), getBilling()]);
    setEarnings(earningsData);
    setBilling(billingData);
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load earnings'))
      .finally(() => setLoading(false));
    listBanks()
      .then(setBanks)
      .catch(() => {});
  }, []);

  async function handlePayout(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);

    try {
      const bank = banks.find((item) => item.code === bankCode);
      await savePayoutAccount({
        bankCode,
        bankName: bank?.name ?? '',
        accountNumber,
        accountName,
      });
      setNotice('Payout account saved');
      setAccountNumber('');
      setAccountName('');
      setBilling(await getBilling());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the account');
    } finally {
      setSaving(false);
    }
  }

  async function handleRefund(paymentId: string) {
    if (!window.confirm('Mark this payment as refunded? The taker loses access.')) return;
    setBusyId(paymentId);
    setError('');
    try {
      await markRefunded(paymentId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark it refunded');
    } finally {
      setBusyId('');
    }
  }

  function exportCsv() {
    if (!earnings) return;
    const rows: (string | number | null)[][] = [
      ['Taker', 'Email', 'Test', 'Amount', 'Platform fee', 'Status', 'Reference', 'Date'],
      ...earnings.payments.map((payment) => [
        payment.takerName,
        payment.takerEmail,
        payment.testTitle,
        payment.amountKobo / 100,
        payment.platformFeeKobo / 100,
        payment.status,
        payment.reference,
        payment.paidAt ? new Date(payment.paidAt).toLocaleString() : '',
      ]),
    ];
    downloadCsv('earnings.csv', rows);
  }

  if (loading) {
    return <Spinner label="Loading earnings..." />;
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Earnings</h1>
      <p className="text-slate-500">Money from paid tests, settled through Paystack.</p>

      {!paymentsEnabled && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Payments are turned off. Payouts and paid tests are hidden until they are turned back
          on.
        </div>
      )}

      {error && <div className="mt-4"><ErrorMessage message={error} /></div>}
      {notice && <p className="mt-4 text-sm text-green-700">{notice}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Gross</p>
          <p className="mt-1 text-2xl font-semibold">{naira(earnings?.grossKobo ?? 0)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Platform fees</p>
          <p className="mt-1 text-2xl font-semibold">{naira(earnings?.feesKobo ?? 0)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Net</p>
          <p className="mt-1 text-2xl font-semibold">{naira(earnings?.netKobo ?? 0)}</p>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-semibold">Payout account</h2>
        {!paymentsEnabled ? (
          <p className="mt-2 text-sm text-slate-500">Payouts are off while payments are disabled.</p>
        ) : billing?.payout.subaccountCode ? (
          <p className="mt-2 text-sm text-slate-600">
            {billing.payout.bankName} ending {billing.payout.last4}. Payouts are active.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-500">
              Add the bank account that should receive money from paid tests.
            </p>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={handlePayout}>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Bank</span>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={bankCode}
                  onChange={(event) => setBankCode(event.target.value)}
                  required
                >
                  <option value="">Choose a bank</option>
                  {banks.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">
                  Account number
                </span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={accountNumber}
                  onChange={(event) => setAccountNumber(event.target.value)}
                  maxLength={10}
                  required
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-slate-700">Account name</span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  value={accountName}
                  onChange={(event) => setAccountName(event.target.value)}
                  required
                />
              </label>
              <div>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save payout account'}
                </Button>
              </div>
            </form>
          </>
        )}
      </Card>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Payments</h2>
        <Button variant="secondary" onClick={exportCsv} disabled={!earnings?.payments.length}>
          Export CSV
        </Button>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {!earnings || earnings.payments.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No payments yet"
              description="Set a price on a test and share it with takers."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Taker</th>
                  <th className="px-5 py-3">Test</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Fee</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {earnings.payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{payment.takerName}</p>
                      <p className="text-xs text-slate-500">{payment.takerEmail}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{payment.testTitle || '-'}</td>
                    <td className="px-5 py-3">{naira(payment.amountKobo)}</td>
                    <td className="px-5 py-3">{naira(payment.platformFeeKobo)}</td>
                    <td className="px-5 py-3">
                      <Badge
                        tone={
                          payment.status === 'success'
                            ? 'green'
                            : payment.status === 'refunded'
                              ? 'red'
                              : 'slate'
                        }
                      >
                        {payment.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {new Date(payment.paidAt ?? payment.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {payment.status === 'success' && (
                        <Button
                          variant="danger"
                          disabled={busyId === payment.id}
                          onClick={() => handleRefund(payment.id)}
                        >
                          Refund
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
