// billing, plans, payouts and earnings
import { Router } from 'express';
import { query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { getWorkspacePlan, getWorkspaceUsage } from '../services/planLimits';
import { applySuccessfulPayment } from '../services/subscriptions';
import {
  createSubaccount,
  initializeTransaction,
  listBanks,
  verifyTransaction,
} from '../services/paystack';
import {
  billingCheckoutSchema,
  idSchema,
  payoutAccountSchema,
  validate,
} from '../utils/validators';

export const billingRouter = Router();
export const adminPaymentsRouter = Router();

billingRouter.use(requireAuth, requireRole('owner'));
adminPaymentsRouter.use(requireAuth, requireRole('owner'));

// makes a unique payment reference
function makeReference(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// current plan, usage, plans and payout info
billingRouter.get('/', async (req, res) => {
  const workspaceId = req.user!.workspaceId;
  const plan = await getWorkspacePlan(workspaceId);
  const usage = await getWorkspaceUsage(workspaceId);
  const plans = await query('SELECT * FROM plans ORDER BY price_monthly_kobo');
  const subscription = await query(
    `SELECT * FROM subscriptions WHERE workspace_id = $1 AND status = 'active'
     ORDER BY current_period_end DESC LIMIT 1`,
    [workspaceId]
  );
  const payout = await query(
    `SELECT paystack_subaccount_code, payout_bank_name, payout_account_last4
     FROM workspaces WHERE id = $1`,
    [workspaceId]
  );

  res.json({
    plan,
    usage,
    subscription: subscription.rows[0] ?? null,
    payout: {
      subaccountCode: payout.rows[0]?.paystack_subaccount_code ?? null,
      bankName: payout.rows[0]?.payout_bank_name ?? null,
      last4: payout.rows[0]?.payout_account_last4 ?? null,
    },
    plans: plans.rows.map((row) => ({
      code: row.code,
      name: row.name,
      priceMonthlyKobo: Number(row.price_monthly_kobo),
      yearlyDiscountPercent: row.yearly_discount_percent,
      maxPublishedTests: row.max_published_tests,
      maxAttemptsPerMonth: row.max_attempts_per_month,
      maxAdmins: row.max_admins,
      allowFullProctoring: row.allow_full_proctoring,
      allowAiMarking: row.allow_ai_marking,
      allowCertificates: row.allow_certificates,
      allowPaidTests: row.allow_paid_tests,
    })),
  });
});

// starts a plan checkout
billingRouter.post('/checkout', async (req, res) => {
  if (!config.paymentsEnabled) {
    throw new AppError(400, 'Payments are turned off right now');
  }

  const body = validate(billingCheckoutSchema, req.body);
  const planResult = await query('SELECT * FROM plans WHERE code = $1', [body.planCode]);
  const plan = planResult.rows[0];

  if (!plan || Number(plan.price_monthly_kobo) === 0) {
    throw new AppError(400, 'Choose a paid plan');
  }

  const amount =
    body.period === 'yearly'
      ? Math.round((Number(plan.price_monthly_kobo) * 12 * (100 - plan.yearly_discount_percent)) / 100)
      : Number(plan.price_monthly_kobo);
  const reference = makeReference('sub');

  await query(
    `INSERT INTO payments (workspace_id, user_id, kind, plan_code, reference, amount_kobo, billing_period)
     VALUES ($1, $2, 'subscription', $3, $4, $5, $6)`,
    [req.user!.workspaceId, req.user!.userId, plan.code, reference, amount, body.period]
  );

  const user = await query('SELECT email FROM users WHERE id = $1', [req.user!.userId]);
  const transaction = await initializeTransaction({
    email: user.rows[0].email,
    amountKobo: amount,
    reference,
    callbackUrl: `${config.clientUrl}/admin/billing/callback?reference=${reference}`,
    metadata: { kind: 'subscription', planCode: plan.code, period: body.period },
  });

  res.json({ authorizationUrl: transaction.authorization_url, reference });
});

// checks a plan payment after the redirect
billingRouter.get('/verify', async (req, res) => {
  const reference = String(req.query.reference || '');
  if (!reference) {
    throw new AppError(400, 'Missing payment reference');
  }

  const data = await verifyTransaction(reference);
  if (data.status !== 'success') {
    throw new AppError(400, 'The payment was not successful');
  }

  const applied = await applySuccessfulPayment(reference, data.amount);
  res.json({ verified: true, applied });
});

// banks for the payout form
billingRouter.get('/banks', async (_req, res) => {
  try {
    const banks = await listBanks();
    res.json(banks.map((bank) => ({ code: bank.code, name: bank.name })));
  } catch {
    res.json([]);
  }
});

// saves payout details as a paystack subaccount
billingRouter.post('/payout-account', async (req, res) => {
  if (!config.paymentsEnabled) {
    throw new AppError(400, 'Payments are turned off right now');
  }

  const body = validate(payoutAccountSchema, req.body);
  const workspace = await query('SELECT name FROM workspaces WHERE id = $1', [
    req.user!.workspaceId,
  ]);

  const subaccount = await createSubaccount({
    businessName: workspace.rows[0].name,
    bankCode: body.bankCode,
    accountNumber: body.accountNumber,
    percentageCharge: 100,
  });

  await query(
    `UPDATE workspaces SET paystack_subaccount_code = $1, payout_bank_name = $2,
       payout_account_last4 = $3 WHERE id = $4`,
    [subaccount.subaccount_code, body.bankName, body.accountNumber.slice(-4), req.user!.workspaceId]
  );

  res.json({
    subaccountCode: subaccount.subaccount_code,
    bankName: body.bankName,
    last4: body.accountNumber.slice(-4),
  });
});

// what the workspace earned from paid tests
billingRouter.get('/earnings', async (req, res) => {
  const summary = await query(
    `SELECT coalesce(sum(amount_kobo), 0) AS gross, coalesce(sum(platform_fee_kobo), 0) AS fees
     FROM payments WHERE workspace_id = $1 AND kind = 'test_fee' AND status = 'success'`,
    [req.user!.workspaceId]
  );
  const payments = await query(
    `SELECT p.id, p.amount_kobo, p.platform_fee_kobo, p.status, p.reference, p.paid_at, p.created_at,
       t.title, u.full_name, u.email
     FROM payments p
     LEFT JOIN tests t ON t.id = p.test_id
     JOIN users u ON u.id = p.user_id
     WHERE p.workspace_id = $1 AND p.kind = 'test_fee'
     ORDER BY p.created_at DESC`,
    [req.user!.workspaceId]
  );

  const gross = Number(summary.rows[0].gross);
  const fees = Number(summary.rows[0].fees);

  res.json({
    grossKobo: gross,
    feesKobo: fees,
    netKobo: gross - fees,
    payments: payments.rows.map((row) => ({
      id: row.id,
      amountKobo: Number(row.amount_kobo),
      platformFeeKobo: Number(row.platform_fee_kobo),
      status: row.status,
      reference: row.reference,
      paidAt: row.paid_at,
      createdAt: row.created_at,
      testTitle: row.title,
      takerName: row.full_name,
      takerEmail: row.email,
    })),
  });
});

// owner marks a payment refunded by hand
adminPaymentsRouter.post('/payments/:paymentId/mark-refunded', async (req, res) => {
  const paymentId = validate(idSchema, req.params.paymentId);
  const result = await query(
    `UPDATE payments SET status = 'refunded'
     WHERE id = $1 AND workspace_id = $2 AND status = 'success'
     RETURNING id, status`,
    [paymentId, req.user!.workspaceId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, 'Payment not found or not refundable');
  }
  res.json(result.rows[0]);
});
