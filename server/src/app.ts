// express app setup
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { query } from './db';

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
