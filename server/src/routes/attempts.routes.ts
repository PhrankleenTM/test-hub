// taker routes for tests and attempts
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool, query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { markQuestion } from '../services/grading';
import { finishAttempt } from '../services/attemptService';
import { getWorkspacePlan } from '../services/planLimits';
import { addViolation } from '../services/proctoring';
import { isExpired, secondsLeft } from '../services/attemptTimer';
import {
  answerInputSchema,
  attemptEventSchema,
  idSchema,
  startAttemptSchema,
  validate,
} from '../utils/validators';

export const attemptsRouter = Router();

attemptsRouter.use(requireAuth, requireRole('test_taker'));

// slows down access code guessing
const startLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user!.userId,
  message: { error: 'Too many attempts, wait a few minutes' },
});

type Row = Record<string, unknown>;

// shuffles a copy of a list
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// blocks tests outside their availability window
function checkAvailability(test: Row) {
  const now = Date.now();
  if (test.available_from && now < new Date(test.available_from as string).getTime()) {
    throw new AppError(403, 'This test is not available yet');
  }
  if (test.available_until && now > new Date(test.available_until as string).getTime()) {
    throw new AppError(403, 'This test is no longer available');
  }
}

// finds one attempt that belongs to the user
async function findAttempt(attemptId: string, userId: string) {
  const result = await query(
    `SELECT a.*, t.title, t.shuffle_options, t.duration_minutes,
       t.proctoring_level, t.max_violations, t.snapshot_interval_seconds, t.block_paste
     FROM attempts a JOIN tests t ON t.id = a.test_id
     WHERE a.id = $1 AND a.user_id = $2`,
    [attemptId, userId]
  );
  if (!result.rows[0]) {
    throw new AppError(404, 'Attempt not found');
  }
  return result.rows[0];
}

// my tests in my workspace
attemptsRouter.get('/tests', async (req, res) => {
  const result = await query(
    `SELECT t.id, t.title, t.description, t.duration_minutes, t.max_attempts,
       t.available_from, t.available_until, t.status, t.price_kobo,
       (SELECT count(*) FROM questions q WHERE q.test_id = t.id) AS question_count,
       (SELECT coalesce(sum(q.marks), 0) FROM questions q WHERE q.test_id = t.id) AS total_marks,
       (SELECT count(*) FROM attempts a WHERE a.test_id = t.id AND a.user_id = $2) AS attempts_used,
       (SELECT count(*) FROM payments p WHERE p.user_id = $2 AND p.test_id = t.id
         AND p.kind = 'test_fee' AND p.status = 'success' AND p.attempts_used < t.max_attempts) AS paid_attempts,
       (SELECT a.status FROM attempts a WHERE a.test_id = t.id AND a.user_id = $2
          ORDER BY a.started_at DESC LIMIT 1) AS my_status,
       (SELECT a.id FROM attempts a WHERE a.test_id = t.id AND a.user_id = $2
          AND a.status = 'in_progress' ORDER BY a.started_at DESC LIMIT 1) AS in_progress_attempt_id
     FROM tests t
     WHERE t.workspace_id = $1
       AND (t.status = 'published' OR EXISTS (
         SELECT 1 FROM attempts a WHERE a.test_id = t.id AND a.user_id = $2 AND a.status = 'in_progress'
       ))
     ORDER BY t.created_at DESC`,
    [req.user!.workspaceId, req.user!.userId]
  );

  res.json(
    result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      durationMinutes: row.duration_minutes,
      maxAttempts: row.max_attempts,
      availableFrom: row.available_from,
      availableUntil: row.available_until,
      status: row.status,
      questionCount: Number(row.question_count),
      totalMarks: Number(row.total_marks),
      attemptsUsed: Number(row.attempts_used),
      priceKobo: Number(row.price_kobo),
      hasPaidAttempt: Number(row.paid_attempts) > 0,
      myStatus: row.my_status,
      inProgressAttemptId: row.in_progress_attempt_id,
    }))
  );
});

// test info for the instructions page
attemptsRouter.get('/tests/:testId', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const result = await query(
    `SELECT t.*,
       (SELECT count(*) FROM questions q WHERE q.test_id = t.id) AS question_count,
       (SELECT coalesce(sum(q.marks), 0) FROM questions q WHERE q.test_id = t.id) AS total_marks,
       (SELECT count(*) FROM attempts a WHERE a.test_id = t.id AND a.user_id = $3) AS attempts_used,
       (SELECT count(*) FROM payments p WHERE p.user_id = $3 AND p.test_id = t.id
         AND p.kind = 'test_fee' AND p.status = 'success' AND p.attempts_used < t.max_attempts) AS paid_attempts
     FROM tests t
     WHERE t.id = $1 AND t.workspace_id = $2 AND t.status = 'published'`,
    [testId, req.user!.workspaceId, req.user!.userId]
  );

  const test = result.rows[0];
  if (!test) {
    throw new AppError(404, 'Test not found');
  }

  res.json({
    id: test.id,
    title: test.title,
    description: test.description,
    instructions: test.instructions,
    durationMinutes: test.duration_minutes,
    passMarkPercent: test.pass_mark_percent,
    questionCount: Number(test.question_count),
    totalMarks: Number(test.total_marks),
    maxAttempts: test.max_attempts,
    attemptsUsed: Number(test.attempts_used),
    availableFrom: test.available_from,
    availableUntil: test.available_until,
    hasAccessCode: Boolean(test.access_code),
    priceKobo: Number(test.price_kobo),
    hasPaidAttempt: Number(test.paid_attempts) > 0,
    proctoringLevel: test.proctoring_level,
  });
});

// start or resume an attempt
attemptsRouter.post('/tests/:testId/start', startLimiter, async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const body = validate(startAttemptSchema, req.body ?? {});

  const me = await query('SELECT email_verified FROM users WHERE id = $1', [req.user!.userId]);
  if (!me.rows[0]?.email_verified) {
    throw new AppError(403, 'Verify your email before starting tests');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const testResult = await client.query(
      `SELECT * FROM tests WHERE id = $1 AND workspace_id = $2 AND status = 'published' FOR UPDATE`,
      [testId, req.user!.workspaceId]
    );
    const test = testResult.rows[0];
    if (!test) {
      throw new AppError(404, 'Test not found or not published');
    }
    checkAvailability(test);

    if (test.access_code && body.accessCode !== test.access_code) {
      throw new AppError(403, 'Wrong access code');
    }

    // resume an unfinished attempt
    const existing = await client.query(
      `SELECT id, expires_at FROM attempts
       WHERE test_id = $1 AND user_id = $2 AND status = 'in_progress'
       ORDER BY started_at DESC LIMIT 1`,
      [testId, req.user!.userId]
    );
    if (existing.rows[0]) {
      await client.query('COMMIT');
      return res.json({
        attemptId: existing.rows[0].id,
        resumed: true,
        secondsLeft: secondsLeft(existing.rows[0].expires_at),
      });
    }

    const used = await client.query(
      'SELECT count(*)::int AS count FROM attempts WHERE test_id = $1 AND user_id = $2',
      [testId, req.user!.userId]
    );
    if (used.rows[0].count >= test.max_attempts) {
      throw new AppError(409, `You have used all ${test.max_attempts} attempt(s) for this test`);
    }

    // monthly attempt limit from the plan
    const plan = await getWorkspacePlan(req.user!.workspaceId);
    if (plan.maxAttemptsPerMonth !== null) {
      const monthly = await client.query(
        `SELECT count(*)::int AS count FROM attempts a JOIN tests t ON t.id = a.test_id
         WHERE t.workspace_id = $1 AND a.started_at >= date_trunc('month', now())`,
        [req.user!.workspaceId]
      );
      if (monthly.rows[0].count >= plan.maxAttemptsPerMonth) {
        throw new AppError(
          402,
          `Your ${plan.name} plan allows ${plan.maxAttemptsPerMonth} attempts per month. Upgrade to continue.`
        );
      }
    }

    // paid tests need an unused purchase, unless payments are off
    let paymentId: string | null = null;
    if (config.paymentsEnabled && Number(test.price_kobo) > 0) {
      const paid = await client.query(
        `SELECT id FROM payments WHERE user_id = $1 AND test_id = $2 AND kind = 'test_fee'
           AND status = 'success' AND attempts_used < $3 ORDER BY paid_at LIMIT 1`,
        [req.user!.userId, testId, test.max_attempts]
      );
      if (!paid.rows[0]) {
        throw new AppError(402, 'Pay for this test before starting');
      }
      paymentId = paid.rows[0].id;
    }

    const questionsResult = await client.query(
      'SELECT id, marks FROM questions WHERE test_id = $1 ORDER BY position',
      [testId]
    );
    if (questionsResult.rows.length === 0) {
      throw new AppError(400, 'This test has no questions');
    }

    const orderedBase = test.shuffle_questions
      ? shuffle(questionsResult.rows)
      : questionsResult.rows;
    let ordered = orderedBase;

    // draw a random pool of questions
    if (test.random_question_count) {
      const count = Number(test.random_question_count);
      if (count > orderedBase.length) {
        throw new AppError(400, 'Not enough questions for the random pool');
      }
      ordered = shuffle(orderedBase).slice(0, count);
    }

    const questionOrder = ordered.map((question) => question.id);
    const totalMarks = ordered.reduce((sum, question) => sum + Number(question.marks), 0);

    const attemptResult = await client.query(
      `INSERT INTO attempts (test_id, user_id, expires_at, question_order, total_marks, payment_id)
       VALUES ($1, $2, now() + make_interval(mins => $3), $4::jsonb, $5, $6)
       RETURNING id, expires_at`,
      [
        testId,
        req.user!.userId,
        test.duration_minutes,
        JSON.stringify(questionOrder),
        totalMarks,
        paymentId,
      ]
    );

    if (paymentId) {
      await client.query('UPDATE payments SET attempts_used = attempts_used + 1 WHERE id = $1', [
        paymentId,
      ]);
    }

    await client.query('COMMIT');

    res.status(201).json({
      attemptId: attemptResult.rows[0].id,
      resumed: false,
      secondsLeft: secondsLeft(attemptResult.rows[0].expires_at),
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// load an attempt for the test screen
attemptsRouter.get('/attempts/:attemptId', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const attempt = await findAttempt(attemptId, req.user!.userId);

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'This attempt is already submitted');
  }

  if (isExpired(attempt.expires_at)) {
    await finishAttempt(attemptId);
    throw new AppError(409, 'Your time is up, your answers have been submitted');
  }

  const questionIds = attempt.question_order as string[];
  const questionsResult = await query('SELECT * FROM questions WHERE id = ANY($1::uuid[])', [
    questionIds,
  ]);

  const optionsResult = attempt.shuffle_options
    ? await query(
        `SELECT * FROM options WHERE question_id = ANY($1::uuid[])
         ORDER BY md5(id::text || $2::text)`,
        [questionIds, attemptId]
      )
    : await query(
        `SELECT * FROM options WHERE question_id = ANY($1::uuid[]) ORDER BY position`,
        [questionIds]
      );

  const answersResult = await query('SELECT * FROM answers WHERE attempt_id = $1', [attemptId]);
  const answers: Record<string, unknown> = {};
  for (const answer of answersResult.rows) {
    answers[answer.question_id] = {
      selectedOptionIds: answer.selected_option_ids,
      textAnswer: answer.text_answer,
    };
  }

  const questionById = new Map(questionsResult.rows.map((question) => [question.id, question]));
  const questions = questionIds
    .map((id) => questionById.get(id))
    .filter(Boolean)
    .map((question) => ({
      id: question!.id,
      type: question!.type,
      questionText: question!.question_text,
      marks: Number(question!.marks),
      position: question!.position,
      imageUrl: question!.image_url,
      options: optionsResult.rows
        .filter((option) => option.question_id === question!.id)
        .map((option) => ({
          id: option.id,
          optionText: option.option_text,
          imageUrl: option.image_url,
          position: option.position,
        })),
    }));

  res.json({
    attemptId,
    test: {
      id: attempt.test_id,
      title: attempt.title,
      durationMinutes: attempt.duration_minutes,
      proctoringLevel: attempt.proctoring_level,
      maxViolations: attempt.max_violations,
      snapshotIntervalSeconds: attempt.snapshot_interval_seconds,
      blockPaste: attempt.block_paste,
    },
    questions,
    answers,
    secondsLeft: secondsLeft(attempt.expires_at),
  });
});

// save one answer
attemptsRouter.put('/attempts/:attemptId/answers/:questionId', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const questionId = validate(idSchema, req.params.questionId);
  const body = validate(answerInputSchema, req.body);
  const attempt = await findAttempt(attemptId, req.user!.userId);

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'This attempt is already submitted');
  }

  // answers after the grace period are rejected
  if (isExpired(attempt.expires_at, 10)) {
    await finishAttempt(attemptId);
    throw new AppError(409, 'Your time is up, your answers have been submitted');
  }

  const questionResult = await query('SELECT id FROM questions WHERE id = $1 AND test_id = $2', [
    questionId,
    attempt.test_id,
  ]);
  if (!questionResult.rows[0] || !(attempt.question_order as string[]).includes(questionId)) {
    throw new AppError(404, 'Question not found in this attempt');
  }

  const selected = body.selectedOptionIds ?? [];
  if (selected.length > 0) {
    const validOptions = await query(
      'SELECT id FROM options WHERE question_id = $1 AND id = ANY($2::uuid[])',
      [questionId, selected]
    );
    if (validOptions.rows.length !== selected.length) {
      throw new AppError(400, 'Invalid option selected');
    }
  }

  await query(
    `INSERT INTO answers (attempt_id, question_id, selected_option_ids, text_answer, updated_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (attempt_id, question_id)
     DO UPDATE SET selected_option_ids = EXCLUDED.selected_option_ids,
       text_answer = EXCLUDED.text_answer, updated_at = now()`,
    [attemptId, questionId, selected, body.textAnswer ?? null]
  );

  res.json({ saved: true, secondsLeft: secondsLeft(attempt.expires_at) });
});

// final submit
attemptsRouter.post('/attempts/:attemptId/submit', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  await findAttempt(attemptId, req.user!.userId);

  const result = await finishAttempt(attemptId);
  res.json({ submitted: true, ...result });
});

// record a tab switch
attemptsRouter.post('/attempts/:attemptId/event', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  validate(attemptEventSchema, req.body);
  const attempt = await findAttempt(attemptId, req.user!.userId);

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'This attempt is already submitted');
  }

  const result = await query(
    `UPDATE attempts SET tab_switch_count = tab_switch_count + 1
     WHERE id = $1 RETURNING tab_switch_count`,
    [attemptId]
  );
  const violation = await addViolation(attemptId, 'tab_switch');

  res.json({
    tabSwitchCount: result.rows[0].tab_switch_count,
    violationCount: violation?.violationCount ?? 0,
    autoSubmitted: violation?.autoSubmitted ?? false,
  });
});

