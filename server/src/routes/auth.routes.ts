// auth routes
import { Router } from 'express';
import type { Response } from 'express';
import type { PoolClient } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { AppError } from '../middleware/errorHandler';
import { adminSignupSchema, loginSchema, takerSignupSchema, validate } from '../utils/validators';
import { makeSlug } from '../utils/slug';
import { sendVerificationEmail } from './email-auth.routes';

export const authRouter = Router();

const COOKIE_NAME = 'token';
const COOKIE_MS = 7 * 24 * 60 * 60 * 1000;

type SafeUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  candidateId: string | null;
  workspaceId: string;
  emailVerified: boolean;
};

type WorkspaceInfo = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  welcomeMessage: string | null;
  contactEmail: string | null;
};

// sets the login cookie
export function setAuthCookie(res: Response, user: SafeUser) {
  const payload = { userId: user.id, workspaceId: user.workspaceId, role: user.role };
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: COOKIE_MS,
  });
}

// picks safe user fields
function toSafeUser(row: Record<string, unknown>): SafeUser {
  return {
    id: row.id as string,
    fullName: row.full_name as string,
    email: row.email as string,
    role: row.role as string,
    candidateId: (row.candidate_id as string | null) ?? null,
    workspaceId: row.workspace_id as string,
    emailVerified: Boolean(row.email_verified),
  };
}

// picks workspace fields
function toWorkspace(row: Record<string, unknown>): WorkspaceInfo {
  return {
    id: row.id as string,
    name: row.name as string,
    slug: row.slug as string,
    logoUrl: (row.logo_url as string | null) ?? null,
    primaryColor: (row.primary_color as string | null) ?? null,
    welcomeMessage: (row.welcome_message as string | null) ?? null,
    contactEmail: (row.contact_email as string | null) ?? null,
  };
}

// finds a workspace by slug
async function findWorkspaceBySlug(slug: string) {
  const result = await query('SELECT id, name, slug FROM workspaces WHERE slug = $1', [slug]);
  return result.rows[0] || null;
}

// makes a slug that is not taken yet
async function makeUniqueSlug(db: PoolClient, name: string): Promise<string> {
  const base = makeSlug(name);
  let slug = base;
  let number = 2;

  while (true) {
    const found = await db.query('SELECT 1 FROM workspaces WHERE slug = $1', [slug]);
    if (found.rowCount === 0) {
      return slug;
    }
    slug = `${base}-${number}`;
    number += 1;
  }
}

// admin signup: workspace and owner together
authRouter.post('/admin/signup', async (req, res) => {
  const body = validate(adminSignupSchema, req.body);
  const email = body.email.toLowerCase();
  const passwordHash = await bcrypt.hash(body.password, 10);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query(
      "SELECT 1 FROM users WHERE email = $1 AND role IN ('owner', 'admin') LIMIT 1",
      [email]
    );
    if ((existing.rowCount ?? 0) > 0) {
      throw new AppError(409, 'An account with this email already exists');
    }

    const slug = await makeUniqueSlug(client, body.workspaceName);
    const workspaceResult = await client.query(
      'INSERT INTO workspaces (name, slug) VALUES ($1, $2) RETURNING id, name, slug',
      [body.workspaceName, slug]
    );
    const workspace = workspaceResult.rows[0];

    const userResult = await client.query(
      `INSERT INTO users (workspace_id, role, full_name, email, password_hash)
       VALUES ($1, 'owner', $2, $3, $4)
       RETURNING id, full_name, email, role, candidate_id, workspace_id`,
      [workspace.id, body.fullName, email, passwordHash]
    );
    const user = toSafeUser(userResult.rows[0]);

    // every workspace starts on the free plan
    await client.query(
      `INSERT INTO subscriptions (workspace_id, plan_code, billing_period, status, current_period_start, current_period_end)
       VALUES ($1, 'free', 'monthly', 'active', now(), now() + interval '30 days')`,
      [workspace.id]
    );

    await client.query('COMMIT');
    setAuthCookie(res, user);
    sendVerificationEmail({ id: user.id, full_name: body.fullName, email }).catch((error) =>
      console.error('Verification email failed:', error)
    );
    res.status(201).json({ user, workspace: toWorkspace(workspace) });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// taker signup under one workspace
authRouter.post('/taker/signup', async (req, res) => {
  const body = validate(takerSignupSchema, req.body);
  const email = body.email.toLowerCase();
  const workspace = await findWorkspaceBySlug(body.workspaceSlug);

  if (!workspace) {
    throw new AppError(404, 'Workspace not found');
  }

  const existing = await query('SELECT 1 FROM users WHERE workspace_id = $1 AND email = $2', [
    workspace.id,
    email,
  ]);
  if ((existing.rowCount ?? 0) > 0) {
    throw new AppError(409, 'An account with this email already exists in this workspace');
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const result = await query(
    `INSERT INTO users (workspace_id, role, full_name, email, password_hash, candidate_id)
     VALUES ($1, 'test_taker', $2, $3, $4, $5)
     RETURNING id, full_name, email, role, candidate_id, workspace_id`,
    [workspace.id, body.fullName, email, passwordHash, body.candidateId || null]
  );

  const user = toSafeUser(result.rows[0]);
  setAuthCookie(res, user);
  sendVerificationEmail({ id: user.id, full_name: body.fullName, email }).catch((error) =>
    console.error('Verification email failed:', error)
  );
  res.status(201).json({ user, workspace: toWorkspace(workspace) });
});

// login for admins and takers
authRouter.post('/login', async (req, res) => {
  const body = validate(loginSchema, req.body);
  const email = body.email.toLowerCase();
  let result;

  if (body.workspaceSlug) {
    result = await query(
      `SELECT u.*, w.name AS workspace_name, w.slug AS workspace_slug,
         w.logo_url, w.primary_color, w.welcome_message, w.contact_email
       FROM users u JOIN workspaces w ON w.id = u.workspace_id
       WHERE u.email = $1 AND w.slug = $2`,
      [email, body.workspaceSlug]
    );
  } else {
    result = await query(
      `SELECT u.*, w.name AS workspace_name, w.slug AS workspace_slug,
         w.logo_url, w.primary_color, w.welcome_message, w.contact_email
       FROM users u JOIN workspaces w ON w.id = u.workspace_id
       WHERE u.email = $1 AND u.role IN ('owner', 'admin')`,
      [email]
    );
  }

  const userRow = result.rows[0];
  if (!userRow) {
    throw new AppError(401, 'Wrong email or password');
  }

  const passwordOk = await bcrypt.compare(body.password, userRow.password_hash);
  if (!passwordOk) {
    throw new AppError(401, 'Wrong email or password');
  }

  const user = toSafeUser(userRow);
  setAuthCookie(res, user);
  res.json({
    user,
    workspace: {
      id: userRow.workspace_id,
      name: userRow.workspace_name,
      slug: userRow.workspace_slug,
      logoUrl: userRow.logo_url,
      primaryColor: userRow.primary_color,
      welcomeMessage: userRow.welcome_message,
      contactEmail: userRow.contact_email,
    },
  });
});

// clears the login cookie
authRouter.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

// returns the logged in user
authRouter.get('/me', requireAuth, async (req, res) => {
  const result = await query(
    `SELECT u.id, u.full_name, u.email, u.role, u.candidate_id, u.workspace_id, u.email_verified,
            w.name AS workspace_name, w.slug AS workspace_slug, w.logo_url, w.primary_color,
            w.welcome_message, w.contact_email
     FROM users u JOIN workspaces w ON w.id = u.workspace_id
     WHERE u.id = $1`,
    [req.user!.userId]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(401, 'You are not logged in');
  }

  res.json({
    user: toSafeUser(row),
    workspace: {
      id: row.workspace_id,
      name: row.workspace_name,
      slug: row.workspace_slug,
      logoUrl: row.logo_url,
      primaryColor: row.primary_color,
      welcomeMessage: row.welcome_message,
      contactEmail: row.contact_email,
    },
  });
});
