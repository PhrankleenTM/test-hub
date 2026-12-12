// billing and earnings api calls
import { api } from './client';
import type { Bank, BillingInfo, EarningsInfo } from '../types';

export function getBilling() {
  return api<BillingInfo>('/billing');
}

export function checkout(planCode: string, period: 'monthly' | 'yearly') {
  return api<{ authorizationUrl: string; reference: string }>('/billing/checkout', {
    method: 'POST',
    body: JSON.stringify({ planCode, period }),
  });
}

export function verifyBilling(reference: string) {
  return api<{ verified: boolean; applied: { applied: boolean; reason?: string } }>(
    `/billing/verify?reference=${encodeURIComponent(reference)}`
  );
}

export function listBanks() {
  return api<Bank[]>('/billing/banks');
}

export function savePayoutAccount(input: {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  return api<{ subaccountCode: string; bankName: string; last4: string }>(
    '/billing/payout-account',
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function getEarnings() {
  return api<EarningsInfo>('/billing/earnings');
}

export function markRefunded(paymentId: string) {
  return api<{ id: string; status: string }>(
    `/admin/payments/${paymentId}/mark-refunded`,
    { method: 'POST' }
  );
}
