// development mail inbox
import { Router } from 'express';
import { query } from '../db';
import { config } from '../config';
import { AppError } from '../middleware/errorHandler';

export const devMailRouter = Router();

// only available outside production
devMailRouter.use((_req, _res, next) => {
  if (config.nodeEnv === 'production') {
    return next(new AppError(404, 'Not found'));
  }
  next();
});

// recent emails
devMailRouter.get('/', async (_req, res) => {
  const result = await query(
    'SELECT id, recipient, subject, created_at FROM mail_messages ORDER BY created_at DESC LIMIT 20'
  );
  res.json(
    result.rows.map((row) => ({
      id: row.id,
      recipient: row.recipient,
      subject: row.subject,
      createdAt: row.created_at,
    }))
  );
});

// one email with its html
devMailRouter.get('/:mailId', async (req, res) => {
  const result = await query(
    'SELECT id, recipient, subject, html, created_at FROM mail_messages WHERE id = $1',
    [req.params.mailId]
  );
  if (!result.rows[0]) {
    throw new AppError(404, 'Mail not found');
  }
  res.json(result.rows[0]);
});
