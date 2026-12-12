// daily background jobs
import cron from 'node-cron';
import { query } from '../db';
import { sendEmail } from '../services/email';

// expires old plans and sends reminders
export async function runSubscriptionJobs() {
  // move expired plans back to free after a 3 day grace
  const expired = await query(
    `UPDATE subscriptions SET status = 'expired'
     WHERE status = 'active' AND current_period_end + interval '3 days' < now()
     RETURNING workspace_id`
  );
  for (const row of expired.rows) {
    await query(`UPDATE workspaces SET plan = 'free' WHERE id = $1`, [row.workspace_id]);
  }

  // remind owners 5 days before the end
  const ending = await query(
    `SELECT DISTINCT s.workspace_id, w.name, p.name AS plan_name, s.current_period_end
     FROM subscriptions s
     JOIN workspaces w ON w.id = s.workspace_id
     JOIN plans p ON p.code = s.plan_code
     WHERE s.status = 'active'
       AND s.current_period_end BETWEEN now() + interval '5 days' AND now() + interval '6 days'`
  );

  for (const row of ending.rows) {
    const owners = await query(
      `SELECT u.email FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = $1 AND m.role = 'owner'`,
      [row.workspace_id]
    );
    for (const owner of owners.rows) {
      await sendEmail(
        owner.email,
        'Your TestHub plan ends soon',
        `<p>Your ${row.plan_name} plan for ${row.name} ends on ${new Date(row.current_period_end).toDateString()}.</p>`
      );
    }
  }

  return { expired: expired.rowCount ?? 0, reminders: ending.rows.length };
}

// starts the daily jobs
export function startScheduler() {
  cron.schedule('0 3 * * *', () => {
    runSubscriptionJobs().catch((error) => console.error('Scheduler failed:', error));
  });
}
