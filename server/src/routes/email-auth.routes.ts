// email verification and password reset
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { AppError } from '../middleware/errorHandler';
import { sendEmail } from '../services/email';
import { createCode, createToken, hashToken } from '../utils/tokens';
import { verifyEmailTemplate } from '../emails/verifyEmail';
import { resetPasswordTemplate } from '../emails/resetPassword';
import { welcomeTemplate } from '../emails/welcome';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  validate,
  verifyEmailSchema,
} from '../utils/validators';

export const emailAuthRouter = Router();

// creates and sends a verification code and link
export async function sendVerificationEmail(user: {
  id: string;
  full_name: string;
  email: string;
}) {
  const token = createToken();
  const code = createCode();

  await query(
    `INSERT INTO email_tokens (user_id, purpose, token_hash, code_hash, expires_at)
     VALUES ($1, 'verify_email', $2, $3, now() + interval '30 minutes')`,
    [user.id, hashToken(token), hashToken(code)]
  );

  const link = `${config.appUrl}/verify-email?token=${token}&code=${code}`;
  const email = verifyEmailTemplate(user.full_name, code, link);
  await sendEmail(user.email, email.subject, email.html);
}

// verifies by link token or 6 digit code
emailAuthRouter.post('/verify-email', requireAuth, async (req, res) => {
  const body = validate(verifyEmailSchema, req.body);
  const userId = req.user!.userId;

  const already = await query('SELECT email_verified FROM users WHERE id = $1', [userId]);
  if (already.rows[0]?.email_verified) {
    return res.json({ verified: true });
  }

  const column = body.token ? 'token_hash' : 'code_hash';
  const value = hashToken(body.token || body.code || '');

  const tokenResult = await query(
    `SELECT id FROM email_tokens
     WHERE user_id = $1 AND purpose = 'verify_email' AND ${column} = $2
       AND used_at IS NULL AND expires_at > now()
     ORDER BY created_at DESC LIMIT 1`,
    [userId, value]
  );

  if (!tokenResult.rows[0]) {
    throw new AppError(400, 'This verification link is invalid or has expired');
  }

  await query('UPDATE users SET email_verified = true WHERE id = $1', [userId]);
  await query('UPDATE email_tokens SET used_at = now() WHERE id = $1', [tokenResult.rows[0].id]);

  // welcome once the email is confirmed
  const user = await query('SELECT full_name, email FROM users WHERE id = $1', [userId]);
  if (user.rows[0]) {
    const welcome = welcomeTemplate(user.rows[0].full_name, `${config.appUrl}/account`);
    sendEmail(user.rows[0].email, welcome.subject, welcome.html).catch((error) =>
      console.error('Welcome email failed:', error)
    );
  }

  res.json({ verified: true });
});

// sends another verification email, 60 second cooldown
emailAuthRouter.post('/resend-verification', requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const userResult = await query(
    'SELECT id, full_name, email, email_verified FROM users WHERE id = $1',
    [userId]
  );
  const user = userResult.rows[0];
  if (!user) {
    throw new AppError(401, 'You are not logged in');
  }
  if (user.email_verified) {
    throw new AppError(400, 'Your email is already verified');
  }

  const recent = await query(
    `SELECT 1 FROM email_tokens
     WHERE user_id = $1 AND purpose = 'verify_email' AND created_at > now() - interval '60 seconds'
     LIMIT 1`,
    [userId]
  );
  if (recent.rows[0]) {
    throw new AppError(429, 'Please wait 60 seconds before asking for another email');
  }

  await sendVerificationEmail(user);
  res.json({ sent: true });
});

// always replies with the same message
emailAuthRouter.post('/forgot-password', async (req, res) => {
  const body = validate(forgotPasswordSchema, req.body);
  const message = { message: 'If that email exists, we sent a link' };

  const result = body.workspaceSlug
    ? await query(
        `SELECT u.id, u.full_name, u.email FROM users u
         JOIN memberships m ON m.user_id = u.id
         JOIN workspaces w ON w.id = m.workspace_id
         WHERE u.email = $1 AND w.slug = $2 LIMIT 1`,
        [body.email.toLowerCase(), body.workspaceSlug]
      )
    : await query('SELECT id, full_name, email FROM users WHERE email = $1 LIMIT 1', [
        body.email.toLowerCase(),
      ]);

  const user = result.rows[0];
  if (!user) {
    return res.json(message);
  }

  const token = createToken();
  await query(
    `INSERT INTO email_tokens (user_id, purpose, token_hash, expires_at)
     VALUES ($1, 'reset_password', $2, now() + interval '30 minutes')`,
    [user.id, hashToken(token)]
  );

  const link = `${config.appUrl}/reset-password/${token}`;
  const email = resetPasswordTemplate(user.full_name, link);
  await sendEmail(user.email, email.subject, email.html);

  res.json(message);
});

// sets a new password, ends old sessions
emailAuthRouter.post('/reset-password', async (req, res) => {
  const body = validate(resetPasswordSchema, req.body);

  const tokenResult = await query(
    `SELECT id, user_id FROM email_tokens
     WHERE purpose = 'reset_password' AND token_hash = $1
       AND used_at IS NULL AND expires_at > now() LIMIT 1`,
    [hashToken(body.token)]
  );
  const token = tokenResult.rows[0];
  if (!token) {
    throw new AppError(400, 'This reset link is invalid or has expired');
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  await query('UPDATE users SET password_hash = $1, password_changed_at = now() WHERE id = $2', [
    passwordHash,
    token.user_id,
  ]);
  await query('UPDATE email_tokens SET used_at = now() WHERE id = $1', [token.id]);

  res.json({ reset: true });
});
