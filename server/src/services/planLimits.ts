// plan limits and usage
import { query } from '../db';
import { config } from '../config';

export type WorkspacePlan = {
  code: string;
  name: string;
  priceMonthlyKobo: number;
  yearlyDiscountPercent: number;
  maxPublishedTests: number | null;
  maxAttemptsPerMonth: number | null;
  maxAdmins: number | null;
  allowFullProctoring: boolean;
  allowAiMarking: boolean;
  allowCertificates: boolean;
  allowPaidTests: boolean;
};

type Row = Record<string, unknown>;

// maps a plan row
function toPlan(row: Row): WorkspacePlan {
  return {
    code: row.code as string,
    name: row.name as string,
    priceMonthlyKobo: Number(row.price_monthly_kobo),
    yearlyDiscountPercent: Number(row.yearly_discount_percent),
    maxPublishedTests: row.max_published_tests === null ? null : Number(row.max_published_tests),
    maxAttemptsPerMonth:
      row.max_attempts_per_month === null ? null : Number(row.max_attempts_per_month),
    maxAdmins: row.max_admins === null ? null : Number(row.max_admins),
    allowFullProctoring: Boolean(row.allow_full_proctoring),
    allowAiMarking: Boolean(row.allow_ai_marking),
    allowCertificates: Boolean(row.allow_certificates),
    allowPaidTests: Boolean(row.allow_paid_tests),
  };
}

// demo plan used while payments are off
const demoPlan: WorkspacePlan = {
  code: 'demo',
  name: 'Demo',
  priceMonthlyKobo: 0,
  yearlyDiscountPercent: 0,
  maxPublishedTests: null,
  maxAttemptsPerMonth: null,
  maxAdmins: null,
  allowFullProctoring: true,
  allowAiMarking: true,
  allowCertificates: true,
  allowPaidTests: true,
};

// current plan from the active subscription
export async function getWorkspacePlan(workspaceId: string): Promise<WorkspacePlan> {
  if (!config.paymentsEnabled) {
    return demoPlan;
  }

  const result = await query(
    `SELECT p.* FROM subscriptions s JOIN plans p ON p.code = s.plan_code
     WHERE s.workspace_id = $1 AND s.status = 'active' AND s.current_period_end > now()
     ORDER BY s.current_period_end DESC LIMIT 1`,
    [workspaceId]
  );

  if (result.rows[0]) {
    return toPlan(result.rows[0]);
  }

  const free = await query("SELECT * FROM plans WHERE code = 'free'");
  return toPlan(free.rows[0]);
}

// usage numbers for the month
export async function getWorkspaceUsage(workspaceId: string) {
  const result = await query(
    `SELECT
       (SELECT count(*)::int FROM tests WHERE workspace_id = $1 AND status = 'published') AS published_tests,
       (SELECT count(*)::int FROM attempts a JOIN tests t ON t.id = a.test_id
         WHERE t.workspace_id = $1 AND a.started_at >= date_trunc('month', now())) AS attempts_this_month,
       (SELECT count(*)::int FROM memberships WHERE workspace_id = $1 AND role IN ('owner','admin')) AS admins`,
    [workspaceId]
  );

  return {
    publishedTests: result.rows[0].published_tests,
    attemptsThisMonth: result.rows[0].attempts_this_month,
    admins: result.rows[0].admins,
  };
}
