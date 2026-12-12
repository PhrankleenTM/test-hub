// admin test routes
import { Router } from 'express';
import { query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { getWorkspacePlan } from '../services/planLimits';
import {
  idSchema,
  testCreateSchema,
  testUpdateSchema,
  validate,
} from '../utils/validators';

export const adminTestsRouter = Router();

adminTestsRouter.use(requireAuth, requireRole('owner', 'admin'));

type Row = Record<string, unknown>;

// picks test fields for json
function toTest(row: Row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    durationMinutes: row.duration_minutes,
    passMarkPercent: row.pass_mark_percent,
    maxAttempts: row.max_attempts,
    shuffleQuestions: row.shuffle_questions,
    shuffleOptions: row.shuffle_options,
    showResultImmediately: row.show_result_immediately,
    resultsReleased: row.results_released,
    availableFrom: row.available_from,
    availableUntil: row.available_until,
    status: row.status,
    randomQuestionCount: row.random_question_count,
    negativeMarkingEnabled: row.negative_marking_enabled,
    negativeMarkFraction: Number(row.negative_mark_fraction),
    partialCreditMultiple: row.partial_credit_multiple,
    accessCode: row.access_code,
    priceKobo: Number(row.price_kobo ?? 0),
    proctoringLevel: row.proctoring_level,
    maxViolations: row.max_violations,
    snapshotIntervalSeconds: row.snapshot_interval_seconds,
    blockPaste: row.block_paste,
    aiMarkingEnabled: row.ai_marking_enabled,
    issueCertificate: row.issue_certificate,
    certificateTitle: row.certificate_title,
    questionCount: row.question_count === undefined ? undefined : Number(row.question_count),
    attemptCount: row.attempt_count === undefined ? undefined : Number(row.attempt_count),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// finds one test in the workspace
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

// list tests with counts
adminTestsRouter.get('/', async (req, res) => {
  const result = await query(
    `SELECT t.*,
       (SELECT count(*) FROM questions q WHERE q.test_id = t.id) AS question_count,
       (SELECT count(*) FROM attempts a WHERE a.test_id = t.id) AS attempt_count
     FROM tests t
     WHERE t.workspace_id = $1
     ORDER BY t.created_at DESC`,
    [req.user!.workspaceId]
  );

  res.json(result.rows.map(toTest));
});

// create a draft test
adminTestsRouter.post('/', async (req, res) => {
  const body = validate(testCreateSchema, req.body);

  if (body.priceKobo > 0) {
    const plan = await getWorkspacePlan(req.user!.workspaceId);
    if (!plan.allowPaidTests) {
      throw new AppError(402, `Your ${plan.name} plan does not allow paid tests. Upgrade to charge for tests.`);
    }
  }

  const result = await query(
    `INSERT INTO tests (workspace_id, created_by, title, description, instructions,
       duration_minutes, pass_mark_percent, max_attempts, shuffle_questions, shuffle_options,
       show_result_immediately, available_from, available_until,
       random_question_count, negative_marking_enabled, negative_mark_fraction, partial_credit_multiple,
       access_code, price_kobo, proctoring_level, max_violations, snapshot_interval_seconds, block_paste,
       ai_marking_enabled, issue_certificate, certificate_title)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
     RETURNING *`,
    [
      req.user!.workspaceId,
      req.user!.userId,
      body.title,
      body.description || null,
      body.instructions || null,
      body.durationMinutes,
      body.passMarkPercent,
      body.maxAttempts,
      body.shuffleQuestions,
      body.shuffleOptions,
      body.showResultImmediately,
      body.availableFrom || null,
      body.availableUntil || null,
      body.randomQuestionCount ?? null,
      body.negativeMarkingEnabled,
      body.negativeMarkFraction,
      body.partialCreditMultiple,
      body.accessCode || null,
      body.priceKobo,
      body.proctoringLevel,
      body.maxViolations,
      body.snapshotIntervalSeconds,
      body.blockPaste,
      body.aiMarkingEnabled,
      body.issueCertificate,
      body.certificateTitle || null,
    ]
  );

  res.status(201).json(toTest(result.rows[0]));
});

// one test with questions and options
adminTestsRouter.get('/:testId', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const test = await findTest(testId, req.user!.workspaceId);

  const questionsResult = await query(
    'SELECT * FROM questions WHERE test_id = $1 ORDER BY position',
    [testId]
  );
  const optionsResult = await query(
    `SELECT o.* FROM options o JOIN questions q ON q.id = o.question_id
     WHERE q.test_id = $1 ORDER BY o.position`,
    [testId]
  );

  const questions = questionsResult.rows.map((question) => ({
    id: question.id,
    testId: question.test_id,
    type: question.type,
    questionText: question.question_text,
    marks: Number(question.marks),
    position: question.position,
    modelAnswer: question.model_answer,
    explanation: question.explanation,
    options: optionsResult.rows
      .filter((option) => option.question_id === question.id)
      .map((option) => ({
        id: option.id,
        optionText: option.option_text,
        isCorrect: option.is_correct,
        position: option.position,
      })),
  }));

  res.json({ ...toTest(test), questions });
});

// update test settings
adminTestsRouter.put('/:testId', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const body = validate(testUpdateSchema, req.body);
  const existing = await findTest(testId, req.user!.workspaceId);

  if (body.priceKobo !== undefined && body.priceKobo > 0) {
    const plan = await getWorkspacePlan(req.user!.workspaceId);
    if (!plan.allowPaidTests) {
      throw new AppError(402, `Your ${plan.name} plan does not allow paid tests. Upgrade to charge for tests.`);
    }
  }

  // questions and duration are locked after publishing
  if (existing.status !== 'draft') {
    const lockedFields = [
      'durationMinutes',
      'passMarkPercent',
      'maxAttempts',
      'shuffleQuestions',
      'shuffleOptions',
      'randomQuestionCount',
      'negativeMarkingEnabled',
      'negativeMarkFraction',
      'partialCreditMultiple',
      'proctoringLevel',
      'maxViolations',
      'snapshotIntervalSeconds',
      'blockPaste',
      'aiMarkingEnabled',
      'issueCertificate',
      'certificateTitle',
    ];
    const usedLockedField = lockedFields.find((field) => body[field as keyof typeof body] !== undefined);
    if (usedLockedField) {
      throw new AppError(403, 'Questions and duration are locked after publishing');
    }
  }

  const next = {
    title: body.title ?? existing.title,
    description: body.description !== undefined ? body.description : existing.description,
    instructions: body.instructions !== undefined ? body.instructions : existing.instructions,
    durationMinutes: body.durationMinutes ?? existing.duration_minutes,
    passMarkPercent: body.passMarkPercent ?? existing.pass_mark_percent,
    maxAttempts: body.maxAttempts ?? existing.max_attempts,
    shuffleQuestions: body.shuffleQuestions ?? existing.shuffle_questions,
    shuffleOptions: body.shuffleOptions ?? existing.shuffle_options,
    showResultImmediately: body.showResultImmediately ?? existing.show_result_immediately,
    randomQuestionCount:
      body.randomQuestionCount !== undefined
        ? body.randomQuestionCount
        : existing.random_question_count,
    negativeMarkingEnabled:
      body.negativeMarkingEnabled ?? existing.negative_marking_enabled,
    negativeMarkFraction:
      body.negativeMarkFraction ?? Number(existing.negative_mark_fraction),
    partialCreditMultiple: body.partialCreditMultiple ?? existing.partial_credit_multiple,
    proctoringLevel: body.proctoringLevel ?? existing.proctoring_level,
    maxViolations: body.maxViolations ?? existing.max_violations,
    snapshotIntervalSeconds: body.snapshotIntervalSeconds ?? existing.snapshot_interval_seconds,
    blockPaste: body.blockPaste ?? existing.block_paste,
    aiMarkingEnabled: body.aiMarkingEnabled ?? existing.ai_marking_enabled,
    issueCertificate: body.issueCertificate ?? existing.issue_certificate,
    certificateTitle:
      body.certificateTitle !== undefined ? body.certificateTitle : existing.certificate_title,
    accessCode: body.accessCode !== undefined ? body.accessCode : existing.access_code,
    priceKobo: body.priceKobo !== undefined ? body.priceKobo : Number(existing.price_kobo),
    availableFrom:
      body.availableFrom !== undefined ? body.availableFrom : existing.available_from,
    availableUntil:
      body.availableUntil !== undefined ? body.availableUntil : existing.available_until,
  };

  const result = await query(
    `UPDATE tests SET title=$1, description=$2, instructions=$3, duration_minutes=$4,
       pass_mark_percent=$5, max_attempts=$6, shuffle_questions=$7, shuffle_options=$8,
       show_result_immediately=$9, available_from=$10, available_until=$11,
       random_question_count=$12, negative_marking_enabled=$13, negative_mark_fraction=$14,
       partial_credit_multiple=$15, access_code=$16, price_kobo=$17,
       proctoring_level=$18, max_violations=$19, snapshot_interval_seconds=$20, block_paste=$21,
       ai_marking_enabled=$22, issue_certificate=$23, certificate_title=$24,
       updated_at=now()
     WHERE id=$25 AND workspace_id=$26
     RETURNING *`,
    [
      next.title,
      next.description,
      next.instructions,
      next.durationMinutes,
      next.passMarkPercent,
      next.maxAttempts,
      next.shuffleQuestions,
      next.shuffleOptions,
      next.showResultImmediately,
      next.availableFrom,
      next.availableUntil,
      next.randomQuestionCount,
      next.negativeMarkingEnabled,
      next.negativeMarkFraction,
      next.partialCreditMultiple,
      next.accessCode,
      next.priceKobo,
      next.proctoringLevel,
      next.maxViolations,
      next.snapshotIntervalSeconds,
      next.blockPaste,
      next.aiMarkingEnabled,
      next.issueCertificate,
      next.certificateTitle,
      testId,
      req.user!.workspaceId,
    ]
  );

  res.json(toTest(result.rows[0]));
});

// delete a draft test with no attempts
adminTestsRouter.delete('/:testId', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const test = await findTest(testId, req.user!.workspaceId);

  if (test.status !== 'draft') {
    throw new AppError(409, 'Only draft tests can be deleted. Close the test instead.');
  }

  const attempts = await query('SELECT 1 FROM attempts WHERE test_id = $1 LIMIT 1', [testId]);
  if ((attempts.rowCount ?? 0) > 0) {
    throw new AppError(409, 'This test has attempts and cannot be deleted');
  }

  await query('DELETE FROM tests WHERE id = $1 AND workspace_id = $2', [
    testId,
    req.user!.workspaceId,
  ]);

  res.json({ deleted: true });
});

// publish after checking questions
adminTestsRouter.post('/:testId/publish', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const test = await findTest(testId, req.user!.workspaceId);

  const me = await query('SELECT email_verified FROM users WHERE id = $1', [req.user!.userId]);
  if (!me.rows[0]?.email_verified) {
    throw new AppError(403, 'Verify your email before publishing tests');
  }

  if (test.status === 'closed') {
    throw new AppError(409, 'This test is closed');
  }

  const questionsResult = await query(
    `SELECT q.id, q.type, q.position, q.accepted_answers,
       (SELECT count(*) FROM options o WHERE o.question_id = q.id) AS option_count,
       (SELECT count(*) FROM options o WHERE o.question_id = q.id AND o.is_correct) AS correct_count
     FROM questions q WHERE q.test_id = $1 ORDER BY q.position`,
    [testId]
  );

  if (questionsResult.rows.length === 0) {
    throw new AppError(400, 'Add at least 1 question before publishing');
  }

  if (test.random_question_count && test.random_question_count > questionsResult.rows.length) {
    throw new AppError(
      400,
      `The random pool asks for ${test.random_question_count} questions but only ${questionsResult.rows.length} exist`
    );
  }

  const plan = await getWorkspacePlan(req.user!.workspaceId);
  if (plan.maxPublishedTests !== null) {
    const published = await query(
      `SELECT count(*)::int AS count FROM tests
       WHERE workspace_id = $1 AND status = 'published' AND id <> $2`,
      [req.user!.workspaceId, testId]
    );
    if (published.rows[0].count >= plan.maxPublishedTests) {
      throw new AppError(
        402,
        `Your ${plan.name} plan allows ${plan.maxPublishedTests} published tests. Upgrade to publish more.`
      );
    }
  }
  if (Number(test.price_kobo) > 0 && !plan.allowPaidTests) {
    throw new AppError(402, `Your ${plan.name} plan does not allow paid tests. Upgrade to charge for tests.`);
  }
  if (test.proctoring_level === 'full' && !plan.allowFullProctoring) {
    throw new AppError(402, `Your ${plan.name} plan does not allow full proctoring. Upgrade to use the camera.`);
  }
  if (test.ai_marking_enabled && !plan.allowAiMarking) {
    throw new AppError(402, `Your ${plan.name} plan does not allow AI marking. Upgrade to use it.`);
  }
  if (test.issue_certificate && !plan.allowCertificates) {
    throw new AppError(402, `Your ${plan.name} plan does not allow certificates. Upgrade to use them.`);
  }

  for (const question of questionsResult.rows) {
    const optionCount = Number(question.option_count);
    const correctCount = Number(question.correct_count);

    if (question.type === 'theory') {
      continue;
    }
    if (question.type === 'short_answer') {
      if (!question.accepted_answers || question.accepted_answers.length === 0) {
        throw new AppError(400, `Question ${question.position} needs an accepted answer`);
      }
      continue;
    }
    if (optionCount < 2) {
      throw new AppError(400, `Question ${question.position} needs at least 2 options`);
    }
    if (question.type === 'multiple_choice' && correctCount < 1) {
      throw new AppError(400, `Question ${question.position} needs a correct option`);
    }
    if (question.type !== 'multiple_choice' && correctCount !== 1) {
      throw new AppError(400, `Question ${question.position} needs exactly 1 correct option`);
    }
  }

  const result = await query(
    `UPDATE tests SET status = 'published', updated_at = now()
     WHERE id = $1 AND workspace_id = $2 RETURNING *`,
    [testId, req.user!.workspaceId]
  );

  res.json(toTest(result.rows[0]));
});

// close a published test
adminTestsRouter.post('/:testId/close', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const test = await findTest(testId, req.user!.workspaceId);

  if (test.status !== 'published') {
    throw new AppError(409, 'Only a published test can be closed');
  }

  const result = await query(
    `UPDATE tests SET status = 'closed', updated_at = now()
     WHERE id = $1 AND workspace_id = $2 RETURNING *`,
    [testId, req.user!.workspaceId]
  );

  res.json(toTest(result.rows[0]));
});
