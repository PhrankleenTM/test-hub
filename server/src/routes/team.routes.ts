// team members, invitations and accepting an invite
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool, query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { acceptInviteSchema, idSchema, inviteSchema, validate } from '../utils/validators';
import { createToken, hashToken } from '../utils/tokens';
import { sendEmail } from '../services/email';
import { invitationTemplate } from '../emails/invitation';
import { setAuthCookie } from './auth.routes';

export const teamRouter = Router();
export const inviteRouter = Router();

teamRouter.use(requireAuth, requireRole('owner', 'admin'));

// list members and pending invitations
teamRouter.get('/', async (req, res) => {
  const members = await query(
    `SELECT id, full_name, email, role, created_at FROM users
     WHERE workspace_id = $1 AND role IN ('owner', 'admin') ORDER BY created_at`,
    [req.user!.workspaceId]
  );
  const invitations = await query(
    `SELECT id, email, expires_at, created_at FROM invitations
     WHERE workspace_id = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
     ORDER BY created_at DESC`,
    [req.user!.workspaceId]
  );

  res.json({
    members: members.rows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      joinedAt: row.created_at,
    })),
    invitations: invitations.rows.map((row) => ({
      id: row.id,
      email: row.email,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    })),
  });
});

// owner invites an admin
teamRouter.post('/invite', requireRole('owner'), async (req, res) => {
  const body = validate(inviteSchema, req.body);
  const email = body.email.toLowerCase();
  const workspaceId = req.user!.workspaceId;

  const existing = await query('SELECT 1 FROM users WHERE workspace_id = $1 AND email = $2', [
    workspaceId,
    email,
  ]);
  if (existing.rows[0]) {
    throw new AppError(409, 'This person is already in your workspace');
  }

  const pending = await query(
    `SELECT 1 FROM invitations
     WHERE workspace_id = $1 AND email = $2 AND accepted_at IS NULL AND revoked_at IS NULL
       AND expires_at > now()`,
    [workspaceId, email]
  );
  if (pending.rows[0]) {
    throw new AppError(409, 'An invitation is already pending for this email');
  }

  const token = createToken();
  const result = await query(
    `INSERT INTO invitations (workspace_id, email, token_hash, invited_by, expires_at)
     VALUES ($1, $2, $3, $4, now() + interval '7 days')
     RETURNING id, email, expires_at, created_at`,
    [workspaceId, email, hashToken(token), req.user!.userId]
  );

  const inviter = await query('SELECT full_name FROM users WHERE id = $1', [req.user!.userId]);
  const workspace = await query('SELECT name FROM workspaces WHERE id = $1', [workspaceId]);
  const emailContent = invitationTemplate(
    workspace.rows[0].name,
    inviter.rows[0].full_name,
    `${config.appUrl}/accept-invite/${token}`
  );
  await sendEmail(email, emailContent.subject, emailContent.html);

  res.status(201).json({
    id: result.rows[0].id,
    email: result.rows[0].email,
    expiresAt: result.rows[0].expires_at,
    createdAt: result.rows[0].created_at,
  });
});

// owner revokes an invitation
teamRouter.delete('/invitations/:invitationId', requireRole('owner'), async (req, res) => {
  const invitationId = validate(idSchema, req.params.invitationId);
  const result = await query(
    `UPDATE invitations SET revoked_at = now()
     WHERE id = $1 AND workspace_id = $2 AND accepted_at IS NULL RETURNING id`,
    [invitationId, req.user!.workspaceId]
  );
  if (!result.rows[0]) {
    throw new AppError(404, 'Invitation not found');
  }
  res.json({ revoked: true });
});

// owner removes an invited admin
teamRouter.delete('/members/:userId', requireRole('owner'), async (req, res) => {
  const targetId = validate(idSchema, req.params.userId);
  const workspaceId = req.user!.workspaceId;

  const targetResult = await query('SELECT id, role FROM users WHERE id = $1 AND workspace_id = $2', [
    targetId,
    workspaceId,
  ]);
  const target = targetResult.rows[0];
  if (!target) {
    throw new AppError(404, 'Member not found');
  }
  if (target.role !== 'admin') {
    throw new AppError(400, 'You can only remove invited admins');
  }

  const ownerResult = await query(
    `SELECT id FROM users WHERE workspace_id = $1 AND role = 'owner' LIMIT 1`,
    [workspaceId]
  );
  const ownerId = ownerResult.rows[0]?.id;
  if (!ownerId) {
    throw new AppError(400, 'Workspace owner not found');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // move anything the admin created to the owner first
    await client.query('UPDATE tests SET created_by = $1 WHERE created_by = $2', [ownerId, targetId]);
    await client.query('UPDATE answers SET graded_by = $1 WHERE graded_by = $2', [ownerId, targetId]);
    await client.query('UPDATE payments SET user_id = $1 WHERE user_id = $2', [ownerId, targetId]);
    await client.query('UPDATE invitations SET invited_by = $1 WHERE invited_by = $2', [ownerId, targetId]);
    await client.query('DELETE FROM users WHERE id = $1', [targetId]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  res.json({ removed: true });
});

// accepts an invitation and logs in
inviteRouter.post('/accept-invite', async (req, res) => {
  const body = validate(acceptInviteSchema, req.body);

  const invitationResult = await query(
    `SELECT * FROM invitations
     WHERE token_hash = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
     LIMIT 1`,
    [hashToken(body.token)]
  );
  const invitation = invitationResult.rows[0];
  if (!invitation) {
    throw new AppError(400, 'This invitation is invalid or has expired');
  }

  const existing = await query(
    'SELECT * FROM users WHERE workspace_id = $1 AND email = $2',
    [invitation.workspace_id, invitation.email]
  );

  let user;
  if (existing.rows[0]) {
    // already has an account here: log in and promote takers
    const passwordOk = await bcrypt.compare(body.password, existing.rows[0].password_hash);
    if (!passwordOk) {
      throw new AppError(401, 'Wrong password for the existing account');
    }
    const updated = await query(
      `UPDATE users SET role = CASE WHEN role = 'test_taker' THEN 'admin' ELSE role END
       WHERE id = $1
       RETURNING id, full_name, email, role, candidate_id, workspace_id, email_verified`,
      [existing.rows[0].id]
    );
    user = updated.rows[0];
  } else {
    const passwordHash = await bcrypt.hash(body.password, 10);
    const inserted = await query(
      `INSERT INTO users (workspace_id, role, full_name, email, password_hash)
       VALUES ($1, 'admin', $2, $3, $4)
       RETURNING id, full_name, email, role, candidate_id, workspace_id, email_verified`,
      [invitation.workspace_id, body.fullName, invitation.email, passwordHash]
    );
    user = inserted.rows[0];
  }

  await query('UPDATE invitations SET accepted_at = now() WHERE id = $1', [invitation.id]);

  const workspaceResult = await query(
    `SELECT id, name, slug, logo_url, primary_color, welcome_message, contact_email
     FROM workspaces WHERE id = $1`,
    [invitation.workspace_id]
  );
  const workspace = workspaceResult.rows[0];

  setAuthCookie(res, {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    candidateId: user.candidate_id,
    workspaceId: user.workspace_id,
    emailVerified: user.email_verified,
  });

  res.json({
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      candidateId: user.candidate_id,
      workspaceId: user.workspace_id,
      emailVerified: user.email_verified,
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      logoUrl: workspace.logo_url,
      primaryColor: workspace.primary_color,
      welcomeMessage: workspace.welcome_message,
      contactEmail: workspace.contact_email,
    },
  });
});
