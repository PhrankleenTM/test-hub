// bulk import routes
import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { pool, query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { importConfirmSchema, validate } from '../utils/validators';
import { parseImportRow, type ImportedQuestion } from '../services/importParser';

export const importRouter = Router();

importRouter.use(requireAuth, requireRole('owner', 'admin'));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

const HEADERS = [
  'type',
  'question',
  'marks',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'option_e',
  'correct',
  'accepted_answers',
  'explanation',
];

// lowercases the column names
function normaliseRow(row: Record<string, unknown>) {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[key.trim().toLowerCase()] = value;
  }
  return result;
}

// wraps multer so file errors are friendly
function uploadFile(req: Request, res: Response, next: NextFunction) {
  upload.single('file')(req, res, (error: unknown) => {
    if (!error) return next();
    const code = (error as { code?: string }).code;
    if (code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(400, 'The file is larger than 2 MB'));
    }
    next(new AppError(400, 'Could not read the uploaded file'));
  });
}

// inserts one imported question into a test
async function insertIntoTest(
  client: { query: (text: string, values: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> },
  testId: string,
  position: number,
  question: ImportedQuestion
) {
  const inserted = await client.query(
    `INSERT INTO questions (test_id, type, question_text, marks, position, explanation)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [testId, question.type, question.questionText, question.marks, position, question.explanation]
  );
  const questionId = inserted.rows[0].id as string;

  for (const [index, option] of question.options.entries()) {
    await client.query(
      `INSERT INTO options (question_id, option_text, is_correct, position) VALUES ($1,$2,$3,$4)`,
      [questionId, option.optionText, option.isCorrect, index + 1]
    );
  }
}

// inserts one imported question into the bank
async function insertIntoBank(
  client: { query: (text: string, values: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> },
  workspaceId: string,
  userId: string,
  question: ImportedQuestion
) {
  const inserted = await client.query(
    `INSERT INTO bank_questions (workspace_id, created_by, type, question_text, marks,
       accepted_answers, explanation)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [
      workspaceId,
      userId,
      question.type,
      question.questionText,
      question.marks,
      question.acceptedAnswers,
      question.explanation,
    ]
  );
  const bankId = inserted.rows[0].id as string;

  for (const [index, option] of question.options.entries()) {
    await client.query(
      `INSERT INTO bank_options (bank_question_id, option_text, is_correct, position)
       VALUES ($1,$2,$3,$4)`,
      [bankId, option.optionText, option.isCorrect, index + 1]
    );
  }
}

// download the template
importRouter.get('/import/template', (req, res) => {
  const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
  const example = {
    type: 'single_choice',
    question: 'What is 2 + 2?',
    marks: 1,
    option_a: '3',
    option_b: '4',
    option_c: '',
    option_d: '',
    option_e: '',
    correct: 'B',
    accepted_answers: '',
    explanation: 'Four is the sum.',
  };

  const sheet = XLSX.utils.json_to_sheet([example], { header: HEADERS });

  if (format === 'csv') {
    res.type('text/csv').send(XLSX.utils.sheet_to_csv(sheet));
    return;
  }

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Questions');
  const buffer = XLSX.write(book, { type: 'buffer', bookType: 'xlsx' });
  res
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .send(buffer);
});

// read a file and report errors, saving nothing
importRouter.post('/import/preview', uploadFile, (req, res) => {
  if (!req.file) {
    throw new AppError(400, 'Choose a CSV or XLSX file');
  }

  const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (rows.length === 0) {
    throw new AppError(400, 'The file has no rows');
  }
  if (rows.length > 500) {
    throw new AppError(400, 'A file can have at most 500 rows');
  }

  const parsed = rows.map((row, index) => parseImportRow(normaliseRow(row), index + 2));
  res.json({
    rows: parsed,
    total: parsed.length,
    validCount: parsed.filter((row) => row.question).length,
  });
});

// save valid rows into a test or the bank
importRouter.post('/import/confirm', async (req, res) => {
  const body = validate(importConfirmSchema, req.body);
  const parsed = body.rows.map((row, index) => parseImportRow(normaliseRow(row), index + 2));
  const validRows = parsed.filter((row) => row.question);

  if (validRows.length === 0) {
    throw new AppError(400, 'There are no valid rows to import');
  }

  if (body.target === 'test') {
    if (!body.testId) {
      throw new AppError(400, 'Choose a test');
    }
    const test = await query('SELECT id, status FROM tests WHERE id = $1 AND workspace_id = $2', [
      body.testId,
      req.user!.workspaceId,
    ]);
    if (!test.rows[0]) {
      throw new AppError(404, 'Test not found');
    }
    if (test.rows[0].status !== 'draft') {
      throw new AppError(403, 'Questions can only be imported into a draft test');
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (body.target === 'test') {
      const positionResult = await client.query(
        'SELECT COALESCE(MAX(position), 0) AS max_position FROM questions WHERE test_id = $1',
        [body.testId]
      );
      let position = Number(positionResult.rows[0].max_position);
      for (const row of validRows) {
        position += 1;
        await insertIntoTest(client, body.testId!, position, row.question!);
      }
    } else {
      for (const row of validRows) {
        await insertIntoBank(client, req.user!.workspaceId, req.user!.userId, row.question!);
      }
    }

    await client.query('COMMIT');
    res.json({ imported: validRows.length, skipped: parsed.length - validRows.length });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});
