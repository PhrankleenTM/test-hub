// analytics routes
import { Router } from 'express';
import { query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { idSchema, validate } from '../utils/validators';

export const adminAnalyticsRouter = Router();
export const takerAnalyticsRouter = Router();

adminAnalyticsRouter.use(requireAuth, requireRole('owner', 'admin'));
takerAnalyticsRouter.use(requireAuth, requireRole('test_taker'));

// percent from a score and total
function percent(score: number, total: number): number {
  return total > 0 ? Math.round((score / total) * 10000) / 100 : 0;
}

// workspace overview
adminAnalyticsRouter.get('/analytics/overview', async (req, res) => {
  const workspaceId = req.user!.workspaceId;

  const totals = await query(
    `SELECT
       (SELECT count(*)::int FROM memberships WHERE workspace_id = $1 AND role = 'test_taker') AS takers,
       (SELECT count(*)::int FROM attempts a JOIN tests t ON t.id = a.test_id
         WHERE t.workspace_id = $1) AS attempts,
       (SELECT count(*)::int FROM tests WHERE workspace_id = $1 AND status = 'published') AS published_tests,
       (SELECT count(*)::int FROM attempts a JOIN tests t ON t.id = a.test_id
         WHERE t.workspace_id = $1 AND a.status = 'graded') AS graded,
       (SELECT count(*)::int FROM attempts a JOIN tests t ON t.id = a.test_id
         WHERE t.workspace_id = $1 AND a.status = 'graded'
           AND a.total_marks > 0 AND (a.total_score / a.total_marks) * 100 >= t.pass_mark_percent) AS passed`,
    [workspaceId]
  );
  const row = totals.rows[0];

  const averages = await query(
    `SELECT coalesce(avg(a.total_score / NULLIF(a.total_marks, 0)) * 100, 0) AS average_score
     FROM attempts a JOIN tests t ON t.id = a.test_id
     WHERE t.workspace_id = $1 AND a.status <> 'in_progress' AND a.total_marks > 0`,
    [workspaceId]
  );

  const daily = await query(
    `SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
       (SELECT count(*)::int FROM attempts a JOIN tests t ON t.id = a.test_id
        WHERE t.workspace_id = $1 AND a.started_at >= d.day AND a.started_at < d.day + interval '1 day') AS count
     FROM generate_series(current_date - interval '29 days', current_date, interval '1 day') AS d(day)
     ORDER BY d.day`,
    [workspaceId]
  );

  res.json({
    takers: row.takers,
    attempts: row.attempts,
    publishedTests: row.published_tests,
    averageScore: Math.round(Number(averages.rows[0].average_score) * 10) / 10,
    passRate: row.graded > 0 ? Math.round((row.passed / row.graded) * 1000) / 10 : 0,
    attemptsPerDay: daily.rows.map((item) => ({ day: item.day, count: item.count })),
  });
});

// one test with question stats
adminAnalyticsRouter.get('/tests/:testId/analytics', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const testResult = await query('SELECT id, title FROM tests WHERE id = $1 AND workspace_id = $2', [
    testId,
    req.user!.workspaceId,
  ]);
  if (!testResult.rows[0]) {
    throw new AppError(404, 'Test not found');
  }

  const attemptsResult = await query(
    'SELECT total_score, total_marks, status, started_at, submitted_at FROM attempts WHERE test_id = $1',
    [testId]
  );
  const attempts = attemptsResult.rows;
  const finished = attempts.filter((attempt) => attempt.status !== 'in_progress' && Number(attempt.total_marks) > 0);
  const percentages = finished
    .map((attempt) => percent(Number(attempt.total_score), Number(attempt.total_marks)))
    .sort((a, b) => a - b);

  const average =
    percentages.length > 0
      ? Math.round((percentages.reduce((sum, value) => sum + value, 0) / percentages.length) * 10) / 10
      : 0;
  const median =
    percentages.length === 0
      ? 0
      : percentages.length % 2 === 1
        ? percentages[Math.floor(percentages.length / 2)]
        : Math.round(((percentages[percentages.length / 2 - 1] + percentages[percentages.length / 2]) / 2) * 10) / 10;

  const testPassMark = (
    await query('SELECT pass_mark_percent FROM tests WHERE id = $1', [testId])
  ).rows[0].pass_mark_percent;
  const passed = finished.filter(
    (attempt) => percent(Number(attempt.total_score), Number(attempt.total_marks)) >= testPassMark
  ).length;

  const times = finished
    .filter((attempt) => attempt.submitted_at)
    .map(
      (attempt) =>
        (new Date(attempt.submitted_at).getTime() - new Date(attempt.started_at).getTime()) / 1000
    );
  const averageTimeSeconds =
    times.length > 0 ? Math.round(times.reduce((sum, value) => sum + value, 0) / times.length) : 0;

  const distribution = Array.from({ length: 10 }, (_, index) => ({
    band: index === 9 ? '90-100' : `${index * 10}-${index * 10 + 9}`,
    count: 0,
  }));
  for (const value of percentages) {
    distribution[Math.min(9, Math.floor(value / 10))].count += 1;
  }

  // question stats
  const questionsResult = await query(
    'SELECT id, question_text, type, marks, position FROM questions WHERE test_id = $1 ORDER BY position',
    [testId]
  );
  const answersResult = await query(
    `SELECT ans.question_id, ans.selected_option_ids, ans.text_answer, ans.awarded_marks
     FROM answers ans JOIN attempts a ON a.id = ans.attempt_id WHERE a.test_id = $1`,
    [testId]
  );
  const optionsResult = await query(
    `SELECT o.id, o.question_id, o.option_text FROM options o
     JOIN questions q ON q.id = o.question_id WHERE q.test_id = $1 ORDER BY o.position`,
    [testId]
  );

  const questions = questionsResult.rows
    .map((question) => {
      const answers = answersResult.rows.filter((answer) => answer.question_id === question.id);
      const answered = answers.filter(
        (answer) =>
          (answer.selected_option_ids?.length ?? 0) > 0 || Boolean(answer.text_answer?.trim())
      );
      const correct = answers.filter(
        (answer) => answer.awarded_marks !== null && Number(answer.awarded_marks) >= Number(question.marks)
      ).length;

      return {
        id: question.id,
        questionText: question.question_text,
        type: question.type,
        marks: Number(question.marks),
        answered: answered.length,
        correct,
        skipped: attempts.length - answered.length,
        percentCorrect: answered.length > 0 ? Math.round((correct / answered.length) * 1000) / 10 : 0,
        options: optionsResult.rows
          .filter((option) => option.question_id === question.id)
          .map((option) => ({
            id: option.id,
            text: option.option_text,
            picked: answers.filter((answer) =>
              (answer.selected_option_ids ?? []).includes(option.id)
            ).length,
          })),
      };
    })
    .sort((a, b) => a.percentCorrect - b.percentCorrect);

  res.json({
    test: { id: testResult.rows[0].id, title: testResult.rows[0].title, passMarkPercent: testPassMark },
    summary: {
      attemptCount: attempts.length,
      average,
      highest: percentages.length ? percentages[percentages.length - 1] : 0,
      lowest: percentages.length ? percentages[0] : 0,
      median,
      passRate: finished.length > 0 ? Math.round((passed / finished.length) * 1000) / 10 : 0,
      averageTimeSeconds,
      completionRate:
        attempts.length > 0 ? Math.round((finished.length / attempts.length) * 1000) / 10 : 0,
    },
    distribution,
    questions,
  });
});

// taker score history
takerAnalyticsRouter.get('/progress', async (req, res) => {
  const result = await query(
    `SELECT a.id, t.title, a.total_score, a.total_marks, a.status, a.started_at,
       CASE WHEN a.total_marks > 0 THEN round(a.total_score / a.total_marks * 100, 1) ELSE 0 END AS percentage
     FROM attempts a JOIN tests t ON t.id = a.test_id
     WHERE a.user_id = $1 AND a.status <> 'in_progress'
     ORDER BY a.started_at`,
    [req.user!.userId]
  );

  res.json(
    result.rows.map((row) => ({
      attemptId: row.id,
      testTitle: row.title,
      totalScore: Number(row.total_score),
      totalMarks: Number(row.total_marks),
      percentage: Number(row.percentage),
      status: row.status,
      startedAt: row.started_at,
    }))
  );
});
