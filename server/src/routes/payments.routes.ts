// taker payments for paid tests
import { Router } from 'express';
import { query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { getWorkspacePlan } from '../services/planLimits';
import { applySuccessfulPayment } from '../services/subscriptions';
import { initializeTransaction, verifyTransaction } from '../services/paystack';
import { idSchema, validate } from '../utils/validators';

export const takerPaymentsRouter = Router();

takerPaymentsRouter.use(requireAuth, requireRole('test_taker'));

// starts a checkout for a paid test
takerPaymentsRouter.post('/tests/:testId/pay', async (req, res) => {
  if (!config.paymentsEnabled) {
    throw new AppError(400, 'Payments are turned off right now');
  }

  const testId = validate(idSchema, req.params.testId);
  const testResult = await query(
    `SELECT * FROM tests WHERE id = $1 AND workspace_id = $2 AND status = 'published'`,
    [testId, req.user!.workspaceId]
  );
  const test = testResult.rows[0];
  if (!test) {
    throw new AppError(404, 'Test not found');
  }
  if (Number(test.price_kobo) <= 0) {
    throw new AppError(400, 'This test is free');
  }

  const plan = await getWorkspacePlan(req.user!.workspaceId);
  if (!plan.allowPaidTests) {
    throw new AppError(402, 'This workspace plan does not allow paid tests');
  }

  const paid = await query(
    `SELECT 1 FROM payments WHERE user_id = $1 AND test_id = $2 AND kind = 'test_fee'
       AND status = 'success' AND attempts_used < $3 LIMIT 1`,
    [req.user!.userId, testId, test.max_attempts]
  );
  if (paid.rows[0]) {
    throw new AppError(409, 'You already paid for this test');
  }

  const workspace = await query(
    'SELECT paystack_subaccount_code FROM workspaces WHERE id = $1',
    [req.user!.workspaceId]
  );
  const subaccount = workspace.rows[0]?.paystack_subaccount_code;
  if (!subaccount) {
    throw new AppError(400, 'The test setter has not set up payouts yet');
  }

  const amount = Number(test.price_kobo);
  const platformFee = Math.round((amount * config.platformCommissionPercent) / 100);
  const reference = `fee-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  await query(
    `INSERT INTO payments (workspace_id, user_id, kind, test_id, reference, amount_kobo, platform_fee_kobo)
     VALUES ($1, $2, 'test_fee', $3, $4, $5, $6)`,
    [req.user!.workspaceId, req.user!.userId, testId, reference, amount, platformFee]
  );

  const user = await query('SELECT email FROM users WHERE id = $1', [req.user!.userId]);
  const transaction = await initializeTransaction({
    email: user.rows[0].email,
    amountKobo: amount,
    reference,
    callbackUrl: `${config.clientUrl}/taker/payments/callback?reference=${reference}`,
    subaccount,
    transactionCharge: platformFee,
    metadata: { kind: 'test_fee', testId },
  });

  res.json({ authorizationUrl: transaction.authorization_url, reference });
});

// checks a test payment after the redirect
takerPaymentsRouter.get('/payments/verify', async (req, res) => {
  const reference = String(req.query.reference || '');
  if (!reference) {
    throw new AppError(400, 'Missing payment reference');
  }

  const payment = await query(
    `SELECT test_id FROM payments WHERE reference = $1 AND user_id = $2`,
    [reference, req.user!.userId]
  );
  if (!payment.rows[0]) {
    throw new AppError(404, 'Payment not found');
  }

  const data = await verifyTransaction(reference);
  if (data.status !== 'success') {
    throw new AppError(400, 'The payment was not successful');
  }

  const applied = await applySuccessfulPayment(reference, data.amount);
  res.json({ verified: true, applied, testId: payment.rows[0].test_id });
});
