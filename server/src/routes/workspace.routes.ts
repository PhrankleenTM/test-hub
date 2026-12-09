// public workspace lookup
import { Router } from 'express';
import { query } from '../db';

export const workspaceRouter = Router();

workspaceRouter.get('/:slug', async (req, res) => {
  const result = await query('SELECT id, name, slug FROM workspaces WHERE slug = $1', [
    req.params.slug,
  ]);

  const workspace = result.rows[0];
  if (!workspace) {
    return res.status(404).json({ error: 'Workspace not found' });
  }

  res.json({ name: workspace.name, slug: workspace.slug });
});
