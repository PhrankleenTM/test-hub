// paystack api calls
import { config } from '../config';
import { AppError } from '../middleware/errorHandler';

type PaystackBody<T> = {
  status: boolean;
  message: string;
  data: T;
};

// true when a secret key exists
export function isPaystackConfigured() {
  return Boolean(config.paystackSecretKey);
}

// one api call
async function paystack<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!isPaystackConfigured()) {
    throw new AppError(400, 'Payments are not configured yet');
  }

  const response = await fetch(`https://api.paystack.co${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${config.paystackSecretKey}`,
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    },
  });
  const body = (await response.json()) as PaystackBody<T>;

  if (!response.ok || !body.status) {
    throw new AppError(400, body.message || 'Paystack request failed');
  }
  return body.data;
}

export type PaystackTransaction = {
  authorization_url: string;
  access_code: string;
  reference: string;
};

// starts a checkout
export function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  subaccount?: string;
  transactionCharge?: number;
  metadata?: Record<string, unknown>;
}) {
  const body: Record<string, unknown> = {
    email: input.email,
    amount: input.amountKobo,
    reference: input.reference,
    callback_url: input.callbackUrl,
    metadata: input.metadata,
  };
  if (input.subaccount) body.subaccount = input.subaccount;
  if (input.transactionCharge !== undefined) body.transaction_charge = input.transactionCharge;

  return paystack<PaystackTransaction>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export type PaystackVerification = {
  status: string;
  amount: number;
  reference: string;
  customer: { email: string };
  metadata?: Record<string, unknown>;
};

// checks a payment with paystack
export function verifyTransaction(reference: string) {
  return paystack<PaystackVerification>(`/transaction/verify/${reference}`);
}

export type PaystackSubaccount = {
  subaccount_code: string;
  account_number: string;
  bank: number;
};

// creates a payout subaccount
export function createSubaccount(input: {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  percentageCharge: number;
}) {
  return paystack<PaystackSubaccount>('/subaccount', {
    method: 'POST',
    body: JSON.stringify({
      business_name: input.businessName,
      settlement_bank: input.bankCode,
      account_number: input.accountNumber,
      percentage_charge: input.percentageCharge,
    }),
  });
}

export type PaystackBank = {
  id: number;
  name: string;
  code: string;
};

// banks for the payout form
export function listBanks() {
  return paystack<PaystackBank[]>('/bank?country=nigeria&currency=NGN');
}
