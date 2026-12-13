// applies successful payments to plans
import { pool } from '../db';
import { sendEmail } from './email';
import { paymentReceiptTemplate } from '../emails/paymentReceipt';

type ApplyResult = {
  applied: boolean;
  reason?: string;
  kind?: string;
  planCode?: string | null;
};

// marks a payment success and activates its plan once
export async function applySuccessfulPayment(
  reference: string,
  paidAmountKobo: number
): Promise<ApplyResult> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const paymentResult = await client.query('SELECT * FROM payments WHERE reference = $1 FOR UPDATE', [
      reference,
    ]);
    const payment = paymentResult.rows[0];

    if (!payment) {
      await client.query('ROLLBACK');
      return { applied: false, reason: 'unknown reference' };
    }
    if (payment.status === 'success') {
      await client.query('ROLLBACK');
      return { applied: false, reason: 'already processed' };
    }
    if (payment.status !== 'pending') {
      await client.query('ROLLBACK');
      return { applied: false, reason: 'payment is not pending' };
    }
    if (Number(payment.amount_kobo) !== Number(paidAmountKobo)) {
      await client.query('ROLLBACK');
      return { applied: false, reason: 'amount mismatch' };
    }

    await client.query("UPDATE payments SET status = 'success', paid_at = now() WHERE id = $1", [
      payment.id,
    ]);

    if (payment.kind === 'subscription') {
      const days = payment.billing_period === 'yearly' ? 365 : 30;
      const current = await client.query(
        `SELECT current_period_end FROM subscriptions
         WHERE workspace_id = $1 AND status = 'active'
         ORDER BY current_period_end DESC LIMIT 1`,
        [payment.workspace_id]
      );

      const now = new Date();
      const currentEnd = current.rows[0] ? new Date(current.rows[0].current_period_end) : null;
      const start = currentEnd && currentEnd > now ? currentEnd : now;
      const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);

      await client.query(
        `INSERT INTO subscriptions (workspace_id, plan_code, billing_period, status, current_period_start, current_period_end)
         VALUES ($1, $2, $3, 'active', $4, $5)`,
        [
          payment.workspace_id,
          payment.plan_code,
          payment.billing_period || 'monthly',
          start,
          end,
        ]
      );
      await client.query('UPDATE workspaces SET plan = $1 WHERE id = $2', [
        payment.plan_code,
        payment.workspace_id,
      ]);
    }

    await client.query('COMMIT');

    sendReceipt(payment).catch((error) => console.error('Receipt email failed:', error));

    return { applied: true, kind: payment.kind, planCode: payment.plan_code };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// emails a receipt for a successful payment
async function sendReceipt(payment: Record<string, unknown>) {
  const user = await pool.query('SELECT full_name, email FROM users WHERE id = $1', [
    payment.user_id,
  ]);
  const row = user.rows[0];
  if (!row) return;

  const description =
    payment.kind === 'subscription' ? `Subscription (${payment.plan_code})` : 'Test payment';
  const email = paymentReceiptTemplate(
    row.full_name,
    description,
    Number(payment.amount_kobo),
    String(payment.reference)
  );
  await sendEmail(row.email, email.subject, email.html);
}
