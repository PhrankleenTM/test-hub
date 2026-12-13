// auth routes for global accounts and workspace membership
import { Router } from 'express';
import type { Response } from 'express';
import type { PoolClient } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { AppError } from '../middleware/errorHandler';
import {
  adminSignupSchema,
  changePasswordSchema,
  createWorkspaceSchema,
  loginSchema,
  switchWorkspaceSchema,
  takerSignupSchema,
  updateProfileSchema,
  validate,
} from '../utils/validators';
import { makeSlug } from '../utils/slug';
import { sendVerificationEmail } from './email-auth.routes';

export const authRouter = Router();

const COOKIE_NAME = 'token';
const COOKIE_MS = 7 * 24 * 60 * 60 * 1000;

type Row = Record<string, unknown>;

type WorkspaceInfo = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  welcomeMessage: string | null;
  contactEmail: string | null;
  plan: string | null;
};

type MembershipInfo = {
  workspace: WorkspaceInfo;
  role: string;
  candidateId: string | null;
};

// cookie settings for same-site or cross-site use
export function authCookieOptions(includeMaxAge = true) {
  const crossSite = !/^http:\/\/localhost(:\d+)?$/.test(config.clientUrl);
  return {
    httpOnly: true,
    sameSite: crossSite ? ('none' as const) : ('lax' as const),
    secure: crossSite || config.nodeEnv === 'production',
    ...(includeMaxAge ? { maxAge: COOKIE_MS } : {}),
  };
}

// sets the login cookie with the active workspace
export function setAuthCookie(
  res: Response,
  userId: string,
  workspaceId: string,
  role: string
) {
  const payload = { userId, workspaceId, role };
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });

  res.cookie(COOKIE_NAME, token, authCookieOptions());
}

// picks workspace fields
function toWorkspace(row: Row): WorkspaceInfo {
  return {
    id: row.id as string,
    name: row.name as string,
    slug: row.slug as string,
    logoUrl: (row.logo_url as string | null) ?? null,
    primaryColor: (row.primary_color as string | null) ?? null,
    welcomeMessage: (row.welcome_message as string | null) ?? null,
    contactEmail: (row.contact_email as string | null) ?? null,
    plan: (row.plan as string | null) ?? null,
  };
}

// loads every membership of an account
async function loadMemberships(userId: string): Promise<MembershipInfo[]> {
  const result = await query(
    `SELECT m.role, m.candidate_id, w.id, w.name, w.slug, w.logo_url, w.primary_color,
       w.welcome_message, w.contact_email, w.plan
     FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
     WHERE m.user_id = $1 ORDER BY m.created_at`,
    [userId]
  );

  return result.rows.map((row) => ({
    workspace: toWorkspace(row),
    role: row.role,
    candidateId: row.candidate_id,
  }));
}

// builds the session sent to the client
function buildSession(userRow: Row, memberships: MembershipInfo[], active?: MembershipInfo) {
  return {
    user: {
      id: userRow.id,
      fullName: userRow.full_name,
      email: userRow.email,
      emailVerified: Boolean(userRow.email_verified),
      avatarUrl: userRow.avatar_url ?? null,
      role: active?.role ?? null,
      workspaceId: active?.workspace.id ?? null,
      candidateId: active?.candidateId ?? null,
    },
    memberships,
    workspace: active?.workspace ?? null,
    paymentsEnabled: config.paymentsEnabled,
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

// creates a workspace, an owner membership and a free subscription
async function createWorkspaceForOwner(client: PoolClient, name: string, ownerId: string) {
  const slug = await makeUniqueSlug(client, name);
  const workspaceResult = await client.query(
    `INSERT INTO workspaces (name, slug) VALUES ($1, $2)
     RETURNING id, name, slug, plan, logo_url, primary_color, welcome_message, contact_email`,
    [name, slug]
  );
  const workspace = workspaceResult.rows[0];

  await client.query(
    `INSERT INTO memberships (user_id, workspace_id, role) VALUES ($1, $2, 'owner')`,
    [ownerId, workspace.id]
  );
  await client.query(
    `INSERT INTO subscriptions (workspace_id, plan_code, billing_period, status, current_period_start, current_period_end)
     VALUES ($1, 'free', 'monthly', 'active', now(), now() + interval '30 days')`,
    [workspace.id]
  );

  return workspace;
}

// admin signup: account, workspace and owner together
authRouter.post('/admin/signup', async (req, res) => {
  const body = validate(adminSignupSchema, req.body);
  const email = body.email.toLowerCase();

  const existing = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (existing.rows[0]) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, email, email_verified, avatar_url`,
      [body.fullName, email, passwordHash]
    );
    const userRow = userResult.rows[0];
    const workspaceRow = await createWorkspaceForOwner(client, body.workspaceName, userRow.id);

    await client.query('COMMIT');
    setAuthCookie(res, userRow.id, workspaceRow.id, 'owner');
    sendVerificationEmail({ id: userRow.id, full_name: body.fullName, email }).catch((error) =>
      console.error('Verification email failed:', error)
    );

    const memberships = await loadMemberships(userRow.id);
    res.status(201).json(
      buildSession(
        userRow,
        memberships,
        memberships.find((membership) => membership.workspace.id === workspaceRow.id)
      )
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// taker signup or join under one workspace
authRouter.post('/taker/signup', async (req, res) => {
  const body = validate(takerSignupSchema, req.body);
  const email = body.email.toLowerCase();
  const workspace = await findWorkspaceBySlug(body.workspaceSlug);

  if (!workspace) {
    throw new AppError(404, 'Workspace not found');
  }

  let userRow = (await query('SELECT * FROM users WHERE email = $1', [email])).rows[0];
  let createdAccount = false;

  if (userRow) {
    // existing account: log in and join
    const passwordOk = await bcrypt.compare(body.password, userRow.password_hash);
    if (!passwordOk) {
      throw new AppError(401, 'Wrong email or password');
    }
  } else {
    const passwordHash = await bcrypt.hash(body.password, 10);
    userRow = (
      await query(
        `INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING *`,
        [body.fullName, email, passwordHash]
      )
    ).rows[0];
    createdAccount = true;
  }

  let membership = (
    await query('SELECT * FROM memberships WHERE user_id = $1 AND workspace_id = $2', [
      userRow.id,
      workspace.id,
    ])
  ).rows[0];

  if (!membership) {
    membership = (
      await query(
        `INSERT INTO memberships (user_id, workspace_id, role, candidate_id)
         VALUES ($1, $2, 'test_taker', $3) RETURNING *`,
        [userRow.id, workspace.id, body.candidateId || null]
      )
    ).rows[0];
  }

  setAuthCookie(res, userRow.id, workspace.id, membership.role);

  if (createdAccount) {
    sendVerificationEmail({ id: userRow.id, full_name: userRow.full_name, email }).catch((error) =>
      console.error('Verification email failed:', error)
    );
  }

  const memberships = await loadMemberships(userRow.id);
  res.status(201).json(
    buildSession(
      userRow,
      memberships,
      memberships.find((item) => item.workspace.id === workspace.id)
    )
  );
});

// global login, optional workspace
authRouter.post('/login', async (req, res) => {
  const body = validate(loginSchema, req.body);
  const userRow = (
    await query('SELECT * FROM users WHERE email = $1', [body.email.toLowerCase()])
  ).rows[0];

  if (!userRow) {
    throw new AppError(401, 'Wrong email or password');
  }

  const passwordOk = await bcrypt.compare(body.password, userRow.password_hash);
  if (!passwordOk) {
    throw new AppError(401, 'Wrong email or password');
  }

  const memberships = await loadMemberships(userRow.id);
  let active: MembershipInfo | undefined = memberships[0];

  if (body.workspaceSlug) {
    active = memberships.find((membership) => membership.workspace.slug === body.workspaceSlug);
    if (!active) {
      throw new AppError(403, 'You are not a member of this workspace');
    }
  }

  setAuthCookie(res, userRow.id, active?.workspace.id ?? '', active?.role ?? '');
  res.json(buildSession(userRow, memberships, active));
});

// clears the login cookie
authRouter.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, authCookieOptions(false));
  res.json({ ok: true });
});

// returns the account, its memberships and the active workspace
authRouter.get('/me', requireAuth, async (req, res) => {
  const userRow = (await query('SELECT * FROM users WHERE id = $1', [req.user!.userId])).rows[0];
  if (!userRow) {
    throw new AppError(401, 'You are not logged in');
  }

  const memberships = await loadMemberships(userRow.id);
  const active = memberships.find(
    (membership) => membership.workspace.id === req.user!.workspaceId
  );

  res.json(buildSession(userRow, memberships, active));
});

// changes the active workspace
authRouter.post('/switch-workspace', requireAuth, async (req, res) => {
  const body = validate(switchWorkspaceSchema, req.body);
  const membership = (
    await query(
      `SELECT m.role, w.id, w.name, w.slug, w.logo_url, w.primary_color, w.welcome_message,
         w.contact_email, w.plan
       FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
       WHERE m.user_id = $1 AND m.workspace_id = $2`,
      [req.user!.userId, body.workspaceId]
    )
  ).rows[0];

  if (!membership) {
    throw new AppError(403, 'You are not a member of this workspace');
  }

  setAuthCookie(res, req.user!.userId, membership.id, membership.role);
  res.json({ workspace: toWorkspace(membership), role: membership.role });
});

// creates a new workspace for the account
authRouter.post('/workspace', requireAuth, async (req, res) => {
  const body = validate(createWorkspaceSchema, req.body);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const workspaceRow = await createWorkspaceForOwner(client, body.name, req.user!.userId);
    await client.query('COMMIT');

    setAuthCookie(res, req.user!.userId, workspaceRow.id, 'owner');

    const userRow = (await query('SELECT * FROM users WHERE id = $1', [req.user!.userId])).rows[0];
    const memberships = await loadMemberships(userRow.id);
    res.status(201).json(
      buildSession(
        userRow,
        memberships,
        memberships.find((membership) => membership.workspace.id === workspaceRow.id)
      )
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

// recent attempts across all workspaces
authRouter.get('/activity', requireAuth, async (req, res) => {
  const result = await query(
    `SELECT a.id, a.status, a.total_score, a.total_marks, a.started_at, a.submitted_at,
       t.id AS test_id, t.title, w.id AS workspace_id, w.name AS workspace_name
     FROM attempts a
     JOIN tests t ON t.id = a.test_id
     JOIN workspaces w ON w.id = t.workspace_id
     WHERE a.user_id = $1
     ORDER BY a.started_at DESC LIMIT 8`,
    [req.user!.userId]
  );

  res.json(
    result.rows.map((row) => ({
      attemptId: row.id,
      status: row.status,
      totalScore: Number(row.total_score),
      totalMarks: Number(row.total_marks),
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      testId: row.test_id,
      testTitle: row.title,
      workspaceId: row.workspace_id,
      workspaceName: row.workspace_name,
    }))
  );
});

// updates the account name and photo
authRouter.put('/profile', requireAuth, async (req, res) => {
  const body = validate(updateProfileSchema, req.body);
  const current = (await query('SELECT full_name, avatar_url FROM users WHERE id = $1', [
    req.user!.userId,
  ])).rows[0];
  if (!current) {
    throw new AppError(401, 'You are not logged in');
  }

  const result = await query(
    `UPDATE users SET full_name = $1, avatar_url = $2 WHERE id = $3
     RETURNING id, full_name, email, email_verified, avatar_url`,
    [
      body.fullName ?? current.full_name,
      body.avatarUrl !== undefined ? body.avatarUrl : current.avatar_url,
      req.user!.userId,
    ]
  );

  const row = result.rows[0];
  res.json({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    emailVerified: row.email_verified,
    avatarUrl: row.avatar_url,
  });
});

// changes the password and re-issues the cookie
authRouter.put('/password', requireAuth, async (req, res) => {
  const body = validate(changePasswordSchema, req.body);
  const userRow = (await query('SELECT password_hash FROM users WHERE id = $1', [
    req.user!.userId,
  ])).rows[0];
  if (!userRow) {
    throw new AppError(401, 'You are not logged in');
  }

  const passwordOk = await bcrypt.compare(body.currentPassword, userRow.password_hash);
  if (!passwordOk) {
    throw new AppError(401, 'Your current password is wrong');
  }

  const passwordHash = await bcrypt.hash(body.newPassword, 10);
  await query('UPDATE users SET password_hash = $1, password_changed_at = now() WHERE id = $2', [
    passwordHash,
    req.user!.userId,
  ]);

  // keep this session logged in
  setAuthCookie(res, req.user!.userId, req.user!.workspaceId, req.user!.role);
  res.json({ changed: true });
});
