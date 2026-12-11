// question bank routes
import { Router } from 'express';
import { pool, query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import {
  bankQuestionSchema,
  checkQuestion,
  fromBankSchema,
  idSchema,
  validate,
} from '../utils/validators';

export const bankRouter = Router();

bankRouter.use(requireAuth, requireRole('owner', 'admin'));

type Row = Record<string, unknown>;

// maps a bank question
function toBankQuestion(row: Row, options: Row[]) {
  return {
    id: row.id,
    type: row.type,
    questionText: row.question_text,
    marks: Number(row.marks),
    subject: row.subject,
    tags: row.tags ?? [],
    imageUrl: row.image_url,
    acceptedAnswers: row.accepted_answers ?? [],
    modelAnswer: row.model_answer,
    explanation: row.explanation,
    createdAt: row.created_at,
    options: options.map((option) => ({
      id: option.id,
      optionText: option.option_text,
      isCorrect: option.is_correct,
      imageUrl: option.image_url,
      position: option.position,
    })),
  };
}

// loads one bank question with options
async function loadBankQuestion(questionId: string, workspaceId: string) {
  const result = await query('SELECT * FROM bank_questions WHERE id = $1 AND workspace_id = $2', [
    questionId,
    workspaceId,
  ]);
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, 'Question not found');
  }
  const options = await query(
    'SELECT * FROM bank_options WHERE bank_question_id = $1 ORDER BY position',
    [questionId]
  );
  return toBankQuestion(row, options.rows);
}

// list with search and filters
bankRouter.get('/bank/questions', async (req, res) => {
  const { search = '', subject = '', tag = '' } = req.query as Record<string, string>;
  const params: unknown[] = [req.user!.workspaceId];
  let sql = 'SELECT * FROM bank_questions WHERE workspace_id = $1';

  if (search) {
    params.push(`%${search}%`);
    sql += ` AND question_text ILIKE $${params.length}`;
  }
  if (subject) {
    params.push(subject);
    sql += ` AND subject = $${params.length}`;
  }
  if (tag) {
    params.push(tag);
    sql += ` AND $${params.length} = ANY(tags)`;
  }
  sql += ' ORDER BY created_at DESC';

  const result = await query(sql, params);
  const ids = result.rows.map((row) => row.id);
  const optionsResult =
    ids.length > 0
      ? await query(
          'SELECT * FROM bank_options WHERE bank_question_id = ANY($1::uuid[]) ORDER BY position',
          [ids]
        )
      : { rows: [] as Row[] };

  res.json(
    result.rows.map((row) =>
      toBankQuestion(
        row,
        optionsResult.rows.filter((option) => option.bank_question_id === row.id)
      )
    )
  );
});

// one bank question
bankRouter.get('/bank/questions/:questionId', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  res.json(await loadBankQuestion(questionId, req.user!.workspaceId));
});

// add to the bank
bankRouter.post('/bank/questions', async (req, res) => {
  const body = validate(bankQuestionSchema, req.body);
  checkQuestion(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const questionResult = await client.query(
      `INSERT INTO bank_questions (workspace_id, created_by, type, question_text, marks, subject, tags,
         image_url, accepted_answers, model_answer, explanation)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [
        req.user!.workspaceId,
        req.user!.userId,
        body.type,
        body.questionText,
        body.marks,
        body.subject || null,
        body.tags,
        body.imageUrl || null,
        body.acceptedAnswers,
        body.modelAnswer || null,
        body.explanation || null,
      ]
    );
    const questionId = questionResult.rows[0].id;

    for (const [index, option] of body.options.entries()) {
      await client.query(
        `INSERT INTO bank_options (bank_question_id, option_text, is_correct, image_url, position)
         VALUES ($1,$2,$3,$4,$5)`,
        [questionId, option.optionText, option.isCorrect, option.imageUrl || null, index + 1]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(await loadBankQuestion(questionId, req.user!.workspaceId));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// edit a bank question
bankRouter.put('/bank/questions/:questionId', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  const body = validate(bankQuestionSchema, req.body);
  await loadBankQuestion(questionId, req.user!.workspaceId);
  checkQuestion(body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE bank_questions SET type=$1, question_text=$2, marks=$3, subject=$4, tags=$5,
         image_url=$6, accepted_answers=$7, model_answer=$8, explanation=$9
       WHERE id=$10 AND workspace_id=$11`,
      [
        body.type,
        body.questionText,
        body.marks,
        body.subject || null,
        body.tags,
        body.imageUrl || null,
        body.acceptedAnswers,
        body.modelAnswer || null,
        body.explanation || null,
        questionId,
        req.user!.workspaceId,
      ]
    );
    await client.query('DELETE FROM bank_options WHERE bank_question_id = $1', [questionId]);
    for (const [index, option] of body.options.entries()) {
      await client.query(
        `INSERT INTO bank_options (bank_question_id, option_text, is_correct, image_url, position)
         VALUES ($1,$2,$3,$4,$5)`,
        [questionId, option.optionText, option.isCorrect, option.imageUrl || null, index + 1]
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  res.json(await loadBankQuestion(questionId, req.user!.workspaceId));
});

// remove from the bank
bankRouter.delete('/bank/questions/:questionId', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  const result = await query('DELETE FROM bank_questions WHERE id = $1 AND workspace_id = $2', [
    questionId,
    req.user!.workspaceId,
  ]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'Question not found');
  }
  res.json({ deleted: true });
});

// copy bank questions into a draft test
bankRouter.post('/tests/:testId/questions/from-bank', async (req, res) => {
  const testId = validate(idSchema, req.params.testId);
  const { questionIds } = validate(fromBankSchema, req.body);

  const testResult = await query('SELECT id, status FROM tests WHERE id = $1 AND workspace_id = $2', [
    testId,
    req.user!.workspaceId,
  ]);
  const test = testResult.rows[0];
  if (!test) {
    throw new AppError(404, 'Test not found');
  }
  if (test.status !== 'draft') {
    throw new AppError(403, 'Questions can only be added while the test is a draft');
  }

  const bankResult = await query(
    'SELECT * FROM bank_questions WHERE id = ANY($1::uuid[]) AND workspace_id = $2',
    [questionIds, req.user!.workspaceId]
  );
  if (bankResult.rows.length !== questionIds.length) {
    throw new AppError(404, 'Some bank questions were not found');
  }
  const bankOptions = await query(
    'SELECT * FROM bank_options WHERE bank_question_id = ANY($1::uuid[]) ORDER BY position',
    [questionIds]
  );

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const positionResult = await client.query(
      'SELECT COALESCE(MAX(position), 0) AS max_position FROM questions WHERE test_id = $1',
      [testId]
    );
    let position = Number(positionResult.rows[0].max_position);

    for (const questionId of questionIds) {
      const bank = bankResult.rows.find((row) => row.id === questionId);
      if (!bank) continue;
      position += 1;

      const inserted = await client.query(
        `INSERT INTO questions (test_id, type, question_text, marks, position, model_answer,
           explanation, image_url, accepted_answers)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          testId,
          bank.type,
          bank.question_text,
          bank.marks,
          position,
          bank.model_answer,
          bank.explanation,
          bank.image_url,
          bank.accepted_answers,
        ]
      );

      const options = bankOptions.rows.filter((option) => option.bank_question_id === questionId);
      for (const option of options) {
        await client.query(
          `INSERT INTO options (question_id, option_text, is_correct, position, image_url)
           VALUES ($1,$2,$3,$4,$5)`,
          [inserted.rows[0].id, option.option_text, option.is_correct, option.position, option.image_url]
        );
      }
    }

    await client.query('COMMIT');
    res.json({ added: questionIds.length });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// copy a test question into the bank
bankRouter.post('/questions/:questionId/save-to-bank', async (req, res) => {
  const questionId = validate(idSchema, req.params.questionId);
  const questionResult = await query(
    `SELECT q.* FROM questions q JOIN tests t ON t.id = q.test_id
     WHERE q.id = $1 AND t.workspace_id = $2`,
    [questionId, req.user!.workspaceId]
  );
  const question = questionResult.rows[0];
  if (!question) {
    throw new AppError(404, 'Question not found');
  }
  const options = await query('SELECT * FROM options WHERE question_id = $1 ORDER BY position', [
    questionId,
  ]);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO bank_questions (workspace_id, created_by, type, question_text, marks,
         image_url, accepted_answers, model_answer, explanation)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [
        req.user!.workspaceId,
        req.user!.userId,
        question.type,
        question.question_text,
        question.marks,
        question.image_url,
        question.accepted_answers,
        question.model_answer,
        question.explanation,
      ]
    );
    const bankId = inserted.rows[0].id;

    for (const option of options.rows) {
      await client.query(
        `INSERT INTO bank_options (bank_question_id, option_text, is_correct, image_url, position)
         VALUES ($1,$2,$3,$4,$5)`,
        [bankId, option.option_text, option.is_correct, option.image_url, option.position]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(await loadBankQuestion(bankId, req.user!.workspaceId));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});
