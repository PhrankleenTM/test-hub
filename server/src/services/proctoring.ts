// proctoring helpers
import { query } from '../db';
import { finishAttempt } from './attemptService';

export type ViolationResult = {
  violationCount: number;
  maxViolations: number;
  autoSubmitted: boolean;
};

// records one violation and may auto-submit
export async function addViolation(
  attemptId: string,
  type: string,
  details?: string
): Promise<ViolationResult | null> {
  const attemptResult = await query(
    `SELECT a.id, a.status, t.max_violations
     FROM attempts a JOIN tests t ON t.id = a.test_id WHERE a.id = $1`,
    [attemptId]
  );
  const attempt = attemptResult.rows[0];
  if (!attempt || attempt.status !== 'in_progress') {
    return null;
  }

  await query('INSERT INTO proctor_events (attempt_id, event_type, details) VALUES ($1, $2, $3)', [
    attemptId,
    type,
    details || null,
  ]);

  const updated = await query(
    'UPDATE attempts SET violation_count = violation_count + 1 WHERE id = $1 RETURNING violation_count',
    [attemptId]
  );
  const violationCount = updated.rows[0].violation_count;
  const maxViolations = attempt.max_violations;

  let autoSubmitted = false;
  if (maxViolations > 0 && violationCount >= maxViolations) {
    await finishAttempt(attemptId);
    await query(
      "UPDATE attempts SET auto_submitted = true, proctor_status = 'flagged' WHERE id = $1",
      [attemptId]
    );
    await query(
      "INSERT INTO proctor_events (attempt_id, event_type, details) VALUES ($1, 'auto_submitted', $2)",
      [attemptId, `Reached ${maxViolations} violations`]
    );
    autoSubmitted = true;
  }

  return { violationCount, maxViolations, autoSubmitted };
}
