// taker payments api calls
import { api } from './client';

export function payForTest(testId: string) {
  return api<{ authorizationUrl: string; reference: string }>(
    `/taker/tests/${testId}/pay`,
    { method: 'POST' }
  );
}

export function verifyTestPayment(reference: string) {
  return api<{
    verified: boolean;
    applied: { applied: boolean; reason?: string };
    testId: string;
  }>(`/taker/payments/verify?reference=${encodeURIComponent(reference)}`);
}
