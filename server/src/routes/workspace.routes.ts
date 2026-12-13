// public workspace lookup and owner branding
import { Router } from 'express';
import { pool, query } from '../db';
import { config } from '../config';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { brandingSchema, validate } from '../utils/validators';

export const workspaceRouter = Router();
export const adminWorkspaceRouter = Router();

// public workspace info and branding
workspaceRouter.get('/:slug', async (req, res) => {
  const result = await query(
    `SELECT name, slug, logo_url, primary_color, welcome_message, contact_email
     FROM workspaces WHERE slug = $1`,
    [req.params.slug]
  );

  const workspace = result.rows[0];
  if (!workspace) {
    return res.status(404).json({ error: 'Workspace not found' });
  }

  res.json({
    name: workspace.name,
    slug: workspace.slug,
    logoUrl: workspace.logo_url,
    primaryColor: workspace.primary_color,
    welcomeMessage: workspace.welcome_message,
    contactEmail: workspace.contact_email,
  });
});

adminWorkspaceRouter.use(requireAuth, requireRole('owner'));

// owner updates the look of the workspace
adminWorkspaceRouter.put('/branding', async (req, res) => {
  const body = validate(brandingSchema, req.body);
  const workspaceId = req.user!.workspaceId;

  const existing = await query(
    'SELECT logo_url, primary_color, welcome_message, contact_email FROM workspaces WHERE id = $1',
    [workspaceId]
  );
  const current = existing.rows[0];
  if (!current) {
    throw new AppError(404, 'Workspace not found');
  }

  const result = await query(
    `UPDATE workspaces SET logo_url=$1, primary_color=$2, welcome_message=$3, contact_email=$4
     WHERE id=$5
     RETURNING name, slug, logo_url, primary_color, welcome_message, contact_email`,
    [
      body.logoUrl !== undefined ? body.logoUrl : current.logo_url,
      body.primaryColor ?? current.primary_color,
      body.welcomeMessage !== undefined ? body.welcomeMessage : current.welcome_message,
      body.contactEmail !== undefined ? body.contactEmail : current.contact_email,
      workspaceId,
    ]
  );

  const row = result.rows[0];
  res.json({
    name: row.name,
    slug: row.slug,
    logoUrl: row.logo_url,
    primaryColor: row.primary_color,
    welcomeMessage: row.welcome_message,
    contactEmail: row.contact_email,
  });
});

// owner deletes the workspace and all its data
adminWorkspaceRouter.delete('/', async (req, res) => {
  const workspaceId = req.user!.workspaceId;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE answers SET graded_by = NULL
       WHERE attempt_id IN (
         SELECT a.id FROM attempts a JOIN tests t ON t.id = a.test_id WHERE t.workspace_id = $1
       )`,
      [workspaceId]
    );
    await client.query('DELETE FROM tests WHERE workspace_id = $1', [workspaceId]);
    await client.query('DELETE FROM bank_questions WHERE workspace_id = $1', [workspaceId]);
    await client.query('DELETE FROM payments WHERE workspace_id = $1', [workspaceId]);
    await client.query('DELETE FROM invitations WHERE workspace_id = $1', [workspaceId]);
    await client.query('DELETE FROM subscriptions WHERE workspace_id = $1', [workspaceId]);
    await client.query('DELETE FROM memberships WHERE workspace_id = $1', [workspaceId]);
    await client.query('DELETE FROM workspaces WHERE id = $1', [workspaceId]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  res.clearCookie('token', {
    httpOnly: true,
    sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
    secure: config.nodeEnv === 'production',
  });
  res.json({ deleted: true });
});
