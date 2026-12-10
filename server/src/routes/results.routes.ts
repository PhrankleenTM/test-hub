// taker result route
import { Router } from 'express';
import { query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { idSchema, validate } from '../utils/validators';

export const resultsRouter = Router();

resultsRouter.use(requireAuth, requireRole('test_taker'));

// result summary, only when allowed
resultsRouter.get('/attempts/:attemptId/result', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const result = await query(
    `SELECT a.*, t.title, t.show_result_immediately, t.results_released, t.pass_mark_percent
     FROM attempts a JOIN tests t ON t.id = a.test_id
     WHERE a.id = $1 AND a.user_id = $2`,
    [attemptId, req.user!.userId]
  );

  const attempt = result.rows[0];
  if (!attempt) {
    throw new AppError(404, 'Attempt not found');
  }
  if (attempt.status === 'in_progress') {
    throw new AppError(409, 'This attempt is not submitted yet');
  }

  const released = attempt.show_result_immediately || attempt.results_released;
  if (!released) {
    return res.json({ released: false, status: attempt.status, testTitle: attempt.title });
  }

  const totalMarks = Number(attempt.total_marks);
  const totalScore = Number(attempt.total_score);
  const percentage = totalMarks > 0 ? Math.round((totalScore / totalMarks) * 10000) / 100 : 0;

  res.json({
    released: true,
    status: attempt.status,
    testTitle: attempt.title,
    objectiveScore: Number(attempt.objective_score),
    theoryScore: Number(attempt.theory_score),
    totalScore,
    totalMarks,
    percentage,
    passed: percentage >= attempt.pass_mark_percent,
    passMarkPercent: attempt.pass_mark_percent,
    theoryPending: attempt.status === 'submitted',
  });
});
