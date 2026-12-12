// express app setup
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { query } from './db';
import { authRouter } from './routes/auth.routes';
import { emailAuthRouter } from './routes/email-auth.routes';
import { workspaceRouter } from './routes/workspace.routes';
import { adminWorkspaceRouter } from './routes/workspace.routes';
import { teamRouter, inviteRouter } from './routes/team.routes';
import { adminTestsRouter } from './routes/tests.routes';
import { adminQuestionsRouter } from './routes/questions.routes';
import { attemptsRouter } from './routes/attempts.routes';
import { adminResultsRouter, resultsRouter } from './routes/results.routes';
import { bankRouter } from './routes/bank.routes';
import { importRouter } from './routes/import.routes';
import { uploadsRouter } from './routes/uploads.routes';
import { devMailRouter } from './routes/dev-mail.routes';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// checks server and database
app.get('/api/health', async (_req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/auth', emailAuthRouter);
app.use('/api/auth', inviteRouter);
app.use('/api/workspaces', workspaceRouter);
app.use('/api/admin/workspace', adminWorkspaceRouter);
app.use('/api/admin/team', teamRouter);
app.use('/api/admin/tests', adminTestsRouter);
app.use('/api/admin', adminQuestionsRouter);
app.use('/api/admin', adminResultsRouter);
app.use('/api/admin', bankRouter);
app.use('/api/admin', importRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/dev/mail', devMailRouter);
app.use('/api/taker', attemptsRouter);
app.use('/api/taker', resultsRouter);

// unknown api route
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use(errorHandler);
