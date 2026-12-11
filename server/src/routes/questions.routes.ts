// admin question routes
import { Router } from 'express';
import { pool, query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import {
  checkQuestion,
  idSchema,
  moveQuestionSchema,
  questionInputSchema,
  validate,
} from '../utils/validators';

export const adminQuestionsRouter = Router();

adminQuestionsRouter.use(requireAuth, requireRole('owner', 'admin'));

type Row = Record<string, unknown>;

// picks question fields for json
function toQuestion(row: Row, options: Row[]) {
  return {
    id: row.id,
    testId: row.test_id,
    type: row.type,
    questionText: row.question_text,
    marks: Number(row.marks),
    position: row.position,
    modelAnswer: row.model_answer,
    explanation: row.explanation,
    imageUrl: row.image_url,
    acceptedAnswers: row.accepted_answers ?? [],
    options: options.map((option) => ({
      id: option.id,
      optionText: option.option_text,
      isCorrect: option.is_correct,
      imageUrl: option.image_url,
      position: option.position,
    })),
  };
}

// loads a test the admin owns
async function findTestForAdmin(testId: string, workspaceId: string) {
  const result = await query(
    'SELECT id, status FROM tests WHERE id = $1 AND workspace_id = $2',
    [testId, workspaceId]
  );
  if (!result.rows[0]) {
    throw new AppError(404, 'Test not found');
  }
  return result.rows[0];
}

// loads a question in a draft test the admin owns
async function findQuestionForAdmin(questionId: string, workspaceId: string) {
  const result = await query(
    `SELECT q.*, t.status AS test_status
     FROM questions q JOIN tests t ON t.id = q.test_id
     WHERE q.id = $1 AND t.workspace_id = $2`,
    [questionId, workspaceId]
  );

  const question = result.rows[0];
  if (!question) {
    throw new AppError(404, 'Question not found');
  }
  if (question.test_status !== 'draft') {
    throw new AppError(403, 'Questions can only change while the test is a draft');
  }
  return question;
}

// loads one question with options
async function loadQuestion(questionId: string) {
  const questionResult = await query('SELECT * FROM questions WHERE id = $1', [questionId]);
  const optionsResult = await query(
    'SELECT * FROM options WHERE question_id = $1 ORDER BY position',
    [questionId]
  );
  return toQuestion(questionResult.rows[0], optionsResult.rows);
}

// add a question to a draft test
adminQuestionsRouter.post('/tests/:testId/questions', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const body = validate(questionInputSchema, req.body);
  const test = await findTestForAdmin(testId, req.user!.workspaceId);

  if (test.status !== 'draft') {
    throw new AppError(403, 'Questions can only be added while the test is a draft');
  }

  checkQuestion(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const positionResult = await client.query(
      'SELECT COALESCE(MAX(position), 0) + 1 AS next_position FROM questions WHERE test_id = $1',
      [testId]
    );

    const questionResult = await client.query(
      `INSERT INTO questions (test_id, type, question_text, marks, position, model_answer, explanation, image_url, accepted_answers)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        testId,
        body.type,
        body.questionText,
        body.marks,
        positionResult.rows[0].next_position,
        body.modelAnswer || null,
        body.explanation || null,
        body.imageUrl || null,
        body.acceptedAnswers,
      ]
    );
    const question = questionResult.rows[0];

    const options: Row[] = [];
    for (const [index, option] of body.options.entries()) {
      const optionResult = await client.query(
        `INSERT INTO options (question_id, option_text, is_correct, position, image_url)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [question.id, option.optionText, option.isCorrect, index + 1, option.imageUrl || null]
      );
      options.push(optionResult.rows[0]);
    }

    await client.query('COMMIT');
    res.status(201).json(toQuestion(question, options));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// one question for the editor
adminQuestionsRouter.get('/questions/:questionId', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  await findQuestionForAdmin(questionId, req.user!.workspaceId);
  res.json(await loadQuestion(questionId));
});

// update a question and replace its options
adminQuestionsRouter.put('/questions/:questionId', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  const body = validate(questionInputSchema, req.body);
  await findQuestionForAdmin(questionId, req.user!.workspaceId);
  checkQuestion(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE questions SET type=$1, question_text=$2, marks=$3, model_answer=$4, explanation=$5,
         image_url=$6, accepted_answers=$7
       WHERE id=$8`,
      [
        body.type,
        body.questionText,
        body.marks,
        body.modelAnswer || null,
        body.explanation || null,
        body.imageUrl || null,
        body.acceptedAnswers,
        questionId,
      ]
    );

    await client.query('DELETE FROM options WHERE question_id = $1', [questionId]);

    for (const [index, option] of body.options.entries()) {
      await client.query(
        `INSERT INTO options (question_id, option_text, is_correct, position, image_url)
         VALUES ($1,$2,$3,$4,$5)`,
        [questionId, option.optionText, option.isCorrect, index + 1, option.imageUrl || null]
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  res.json(await loadQuestion(questionId));
});

// delete a question and close the position gap
adminQuestionsRouter.delete('/questions/:questionId', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  const question = await findQuestionForAdmin(questionId, req.user!.workspaceId);

  await query('DELETE FROM questions WHERE id = $1', [questionId]);
  await query('UPDATE questions SET position = position - 1 WHERE test_id = $1 AND position > $2', [
    question.test_id,
    question.position,
  ]);

  res.json({ deleted: true });
});

// move a question up or down
adminQuestionsRouter.post('/questions/:questionId/move', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  const { direction } = validate(moveQuestionSchema, req.body);
  const question = await findQuestionForAdmin(questionId, req.user!.workspaceId);

  const targetPosition = direction === 'up' ? question.position - 1 : question.position + 1;
  const neighbour = await query(
    'SELECT id FROM questions WHERE test_id = $1 AND position = $2',
    [question.test_id, targetPosition]
  );

  if (!neighbour.rows[0]) {
    return res.json({ moved: false });
  }

  await query('UPDATE questions SET position = $1 WHERE id = $2', [targetPosition, questionId]);
  await query('UPDATE questions SET position = $1 WHERE id = $2', [
    question.position,
    neighbour.rows[0].id,
  ]);

  res.json({ moved: true });
});
