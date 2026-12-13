// express app setup
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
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
import { proctoringRouter, adminProctoringRouter } from './routes/proctoring.routes';
import { adminAnalyticsRouter, takerAnalyticsRouter } from './routes/analytics.routes';
import { aiRouter } from './routes/ai.routes';
import { takerCertificatesRouter, publicCertificatesRouter } from './routes/certificates.routes';
import { billingRouter, adminPaymentsRouter } from './routes/billing.routes';
import { takerPaymentsRouter } from './routes/payments.routes';
import { paystackWebhook } from './routes/webhooks.routes';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

// Render and other hosts sit behind a proxy
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));

// the webhook needs the raw body for its signature
app.post('/api/webhooks/paystack', express.raw({ type: 'application/json' }), paystackWebhook);

app.use(express.json());
app.use(cookieParser());

// slows down password guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, try again in 15 minutes' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/admin/signup', authLimiter);
app.use('/api/auth/taker/signup', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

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
app.use('/api/taker', takerPaymentsRouter);
app.use('/api/taker', proctoringRouter);
app.use('/api/admin', adminProctoringRouter);
app.use('/api/admin', adminAnalyticsRouter);
app.use('/api/admin', aiRouter);
app.use('/api/taker', takerAnalyticsRouter);
app.use('/api/taker', takerCertificatesRouter);
app.use('/api/public', publicCertificatesRouter);
app.use('/api/billing', billingRouter);
app.use('/api/admin', adminPaymentsRouter);

// unknown api route
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use(errorHandler);
