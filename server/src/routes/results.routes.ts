// result routes for takers and admins
import { Router } from 'express';
import { query } from '../db';
import { config } from '../config';
import { sendEmail } from '../services/email';
import { resultReleasedTemplate } from '../emails/resultReleased';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { gradeAttemptSchema, idSchema, validate } from '../utils/validators';
import { ensureCertificate } from '../services/certificates';

// ---------------------------------------------------------------------------
// Taker
// ---------------------------------------------------------------------------

export const resultsRouter = Router();

resultsRouter.use(requireAuth, requireRole('test_taker'));

// result summary and full review, only when allowed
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

  const summary = {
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
    certificateNumber: null as string | null,
    review: [] as unknown[],
  };

  const certificate = await ensureCertificate(attemptId);
  summary.certificateNumber = certificate?.certificate_number ?? null;

  // per question review only after full grading
  if (attempt.status !== 'graded') {
    return res.json(summary);
  }

  const questionIds = attempt.question_order as string[];
  const questionsResult = await query(
    `SELECT q.id, q.type, q.question_text, q.marks, q.explanation, q.image_url,
       ans.selected_option_ids, ans.text_answer, ans.awarded_marks, ans.grader_feedback
     FROM questions q
     LEFT JOIN answers ans ON ans.question_id = q.id AND ans.attempt_id = $1
     WHERE q.id = ANY($2::uuid[])`,
    [attemptId, questionIds]
  );
  const optionsResult = await query(
    'SELECT id, question_id, option_text, is_correct, image_url FROM options WHERE question_id = ANY($1::uuid[]) ORDER BY position',
    [questionIds]
  );

  const questionById = new Map(questionsResult.rows.map((question) => [question.id, question]));

  summary.review = questionIds
    .map((id) => questionById.get(id))
    .filter(Boolean)
    .map((question) => {
      const options = optionsResult.rows.filter((option) => option.question_id === question!.id);
      const selectedIds: string[] = question!.selected_option_ids ?? [];
      return {
        questionId: question!.id,
        type: question!.type,
        questionText: question!.question_text,
        marks: Number(question!.marks),
        myAnswer:
          question!.type === 'theory'
            ? question!.text_answer
            : options
                .filter((option) => selectedIds.includes(option.id))
                .map((option) => option.option_text),
        correctAnswer: options.filter((option) => option.is_correct).map((option) => option.option_text),
        explanation: question!.explanation,
        imageUrl: question!.image_url,
        awardedMarks: question!.awarded_marks === null ? null : Number(question!.awarded_marks),
        feedback: question!.grader_feedback,
      };
    });

  res.json(summary);
});

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export const adminResultsRouter = Router();

adminResultsRouter.use(requireAuth, requireRole('owner', 'admin'));

// finds a test in the admin's workspace
async function findTest(testId: string, workspaceId: string) {
  const result = await query('SELECT * FROM tests WHERE id = $1 AND workspace_id = $2', [
    testId,
    workspaceId,
  ]);
  if (!result.rows[0]) {
    throw new AppError(404, 'Test not found');
  }
  return result.rows[0];
}

// attempts for one test
adminResultsRouter.get('/tests/:testId/attempts', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const test = await findTest(testId, req.user!.workspaceId);

  const result = await query(
    `SELECT a.id, a.status, a.started_at, a.submitted_at, a.objective_score, a.theory_score,
       a.total_score, a.total_marks, a.tab_switch_count, a.proctor_status, a.violation_count,
       a.auto_submitted,
       u.full_name, u.email, m.candidate_id,
       (SELECT count(*) FROM answers ans JOIN questions q ON q.id = ans.question_id
         WHERE ans.attempt_id = a.id AND q.type = 'theory') AS theory_count,
       (SELECT count(*) FROM answers ans JOIN questions q ON q.id = ans.question_id
         WHERE ans.attempt_id = a.id AND q.type = 'theory' AND ans.awarded_marks IS NOT NULL) AS theory_graded
     FROM attempts a
     JOIN users u ON u.id = a.user_id
     LEFT JOIN memberships m ON m.user_id = u.id AND m.workspace_id = $2
     WHERE a.test_id = $1
     ORDER BY a.started_at DESC`,
    [testId, req.user!.workspaceId]
  );

  res.json({
    test: {
      id: test.id,
      title: test.title,
      status: test.status,
      resultsReleased: test.results_released,
      passMarkPercent: test.pass_mark_percent,
    },
    attempts: result.rows.map((row) => {
      const totalMarks = Number(row.total_marks);
      const totalScore = Number(row.total_score);
      const percentage = totalMarks > 0 ? Math.round((totalScore / totalMarks) * 10000) / 100 : 0;
      return {
        id: row.id,
        status: row.status,
        fullName: row.full_name,
        email: row.email,
        candidateId: row.candidate_id,
        objectiveScore: Number(row.objective_score),
        theoryScore: Number(row.theory_score),
        totalScore,
        totalMarks,
        percentage,
        passed: percentage >= test.pass_mark_percent,
        tabSwitchCount: row.tab_switch_count,
        proctorStatus: row.proctor_status,
        violationCount: row.violation_count,
        autoSubmitted: row.auto_submitted,
        startedAt: row.started_at,
        submittedAt: row.submitted_at,
        theoryCount: Number(row.theory_count),
        theoryGraded: Number(row.theory_graded),
      };
    }),
  });
});

// releases results to takers
adminResultsRouter.post('/tests/:testId/release-results', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  await findTest(testId, req.user!.workspaceId);

  const result = await query(
    'UPDATE tests SET results_released = true, updated_at = now() WHERE id = $1 AND workspace_id = $2 RETURNING id, results_released',
    [testId, req.user!.workspaceId]
  );

  // create any certificates that now qualify
  const graded = await query("SELECT id FROM attempts WHERE test_id = $1 AND status = 'graded'", [
    testId,
  ]);
  for (const row of graded.rows) {
    await ensureCertificate(row.id);
  }

  // tell takers their result is ready
  const takers = await query(
    `SELECT DISTINCT ON (u.id) a.id AS attempt_id, u.full_name, u.email, t.title
     FROM attempts a
     JOIN users u ON u.id = a.user_id
     JOIN tests t ON t.id = a.test_id
     WHERE a.test_id = $1 AND a.status IN ('submitted', 'graded')
     ORDER BY u.id, a.submitted_at DESC NULLS LAST`,
    [testId]
  );
  for (const taker of takers.rows) {
    const email = resultReleasedTemplate(
      taker.full_name,
      taker.title,
      `${config.appUrl}/taker/attempts/${taker.attempt_id}/result`
    );
    sendEmail(taker.email, email.subject, email.html).catch((error) =>
      console.error('Result email failed:', error)
    );
  }

  res.json(result.rows[0]);
});

// one attempt with every question for grading
adminResultsRouter.get('/attempts/:attemptId', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const result = await query(
    `SELECT a.*, u.full_name, u.email, m.candidate_id, t.title, t.pass_mark_percent
     FROM attempts a
     JOIN users u ON u.id = a.user_id
     JOIN tests t ON t.id = a.test_id
     LEFT JOIN memberships m ON m.user_id = u.id AND m.workspace_id = t.workspace_id
     WHERE a.id = $1 AND t.workspace_id = $2`,
    [attemptId, req.user!.workspaceId]
  );

  const attempt = result.rows[0];
  if (!attempt) {
    throw new AppError(404, 'Attempt not found');
  }

  const questionIds = attempt.question_order as string[];
  const questionsResult = await query(
    `SELECT q.id, q.type, q.question_text, q.marks, q.model_answer, q.explanation, q.image_url,
       ans.id AS answer_id, ans.selected_option_ids, ans.text_answer, ans.awarded_marks, ans.grader_feedback
     FROM questions q
     LEFT JOIN answers ans ON ans.question_id = q.id AND ans.attempt_id = $1
     WHERE q.id = ANY($2::uuid[])`,
    [attemptId, questionIds]
  );
  const optionsResult = await query(
    'SELECT id, question_id, option_text, is_correct, image_url, position FROM options WHERE question_id = ANY($1::uuid[]) ORDER BY position',
    [questionIds]
  );

  const questionById = new Map(questionsResult.rows.map((question) => [question.id, question]));

  const questions = questionIds
    .map((id) => questionById.get(id))
    .filter(Boolean)
    .map((question) => ({
      id: question!.id,
      answerId: question!.answer_id,
      type: question!.type,
      questionText: question!.question_text,
      marks: Number(question!.marks),
      modelAnswer: question!.model_answer,
      explanation: question!.explanation,
      imageUrl: question!.image_url,
      selectedOptionIds: question!.selected_option_ids ?? [],
      textAnswer: question!.text_answer,
      awardedMarks: question!.awarded_marks === null ? null : Number(question!.awarded_marks),
      feedback: question!.grader_feedback,
      options: optionsResult.rows
        .filter((option) => option.question_id === question!.id)
        .map((option) => ({
          id: option.id,
          optionText: option.option_text,
          isCorrect: option.is_correct,
          imageUrl: option.image_url,
          position: option.position,
        })),
    }));

  res.json({
    attempt: {
      id: attempt.id,
      testId: attempt.test_id,
      status: attempt.status,
      fullName: attempt.full_name,
      email: attempt.email,
      candidateId: attempt.candidate_id,
      testTitle: attempt.title,
      passMarkPercent: attempt.pass_mark_percent,
      objectiveScore: Number(attempt.objective_score),
      theoryScore: Number(attempt.theory_score),
      totalScore: Number(attempt.total_score),
      totalMarks: Number(attempt.total_marks),
      tabSwitchCount: attempt.tab_switch_count,
      startedAt: attempt.started_at,
      submittedAt: attempt.submitted_at,
    },
    questions,
  });
});

// saves theory marks and recomputes totals
adminResultsRouter.put('/attempts/:attemptId/grade', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const body = validate(gradeAttemptSchema, req.body);

  const attemptResult = await query(
    `SELECT a.*, t.workspace_id FROM attempts a JOIN tests t ON t.id = a.test_id WHERE a.id = $1`,
    [attemptId]
  );
  const attempt = attemptResult.rows[0];
  if (!attempt || attempt.workspace_id !== req.user!.workspaceId) {
    throw new AppError(404, 'Attempt not found');
  }
  if (attempt.status === 'in_progress') {
    throw new AppError(409, 'This attempt has not been submitted yet');
  }

  for (const grade of body.grades) {
    const question = await query(
      `SELECT id, marks FROM questions WHERE id = $1 AND test_id = $2 AND type = 'theory'`,
      [grade.questionId, attempt.test_id]
    );
    if (!question.rows[0]) {
      throw new AppError(400, 'Only theory questions of this test can be graded');
    }
    if (grade.awardedMarks > Number(question.rows[0].marks)) {
      throw new AppError(400, 'Marks cannot exceed the question marks');
    }

    await query(
      `INSERT INTO answers (attempt_id, question_id, awarded_marks, grader_feedback, graded_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (attempt_id, question_id)
       DO UPDATE SET awarded_marks = EXCLUDED.awarded_marks,
         grader_feedback = EXCLUDED.grader_feedback, graded_by = EXCLUDED.graded_by, updated_at = now()`,
      [attemptId, grade.questionId, grade.awardedMarks, grade.feedback || null, req.user!.userId]
    );
  }

  const theorySum = await query(
    `SELECT coalesce(sum(ans.awarded_marks), 0) AS score
     FROM answers ans JOIN questions q ON q.id = ans.question_id
     WHERE ans.attempt_id = $1 AND q.type = 'theory'`,
    [attemptId]
  );
  const pending = await query(
    `SELECT count(*)::int AS count FROM questions q
     WHERE q.test_id = $1 AND q.type = 'theory'
       AND NOT EXISTS (
         SELECT 1 FROM answers ans
         WHERE ans.attempt_id = $2 AND ans.question_id = q.id AND ans.awarded_marks IS NOT NULL
       )`,
    [attempt.test_id, attemptId]
  );

  const theoryScore = Number(theorySum.rows[0].score);
  const status = pending.rows[0].count === 0 ? 'graded' : 'submitted';
  const updated = await query(
    `UPDATE attempts SET theory_score = $1, total_score = objective_score + $1, status = $2
     WHERE id = $3 RETURNING id, status, objective_score, theory_score, total_score, total_marks`,
    [theoryScore, status, attemptId]
  );

  res.json({
    id: updated.rows[0].id,
    status: updated.rows[0].status,
    objectiveScore: Number(updated.rows[0].objective_score),
    theoryScore: Number(updated.rows[0].theory_score),
    totalScore: Number(updated.rows[0].total_score),
    totalMarks: Number(updated.rows[0].total_marks),
    pendingTheory: pending.rows[0].count,
  });

  await ensureCertificate(attemptId);
});

// all takers in the workspace
adminResultsRouter.get('/takers', async (req, res) => {
  const result = await query(
    `SELECT u.id, u.full_name, u.email, m.candidate_id, m.created_at,
       (SELECT count(*) FROM attempts a
         WHERE a.user_id = u.id AND a.test_id IN (SELECT id FROM tests WHERE workspace_id = $1)) AS attempt_count
     FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.workspace_id = $1 AND m.role = 'test_taker'
     ORDER BY m.created_at DESC`,
    [req.user!.workspaceId]
  );

  res.json(
    result.rows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      candidateId: row.candidate_id,
      joinedAt: row.created_at,
      attemptCount: Number(row.attempt_count),
    }))
  );
});
