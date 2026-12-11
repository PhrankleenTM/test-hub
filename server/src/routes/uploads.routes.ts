// signed cloudinary uploads
import { Router } from 'express';
import crypto from 'node:crypto';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { config } from '../config';

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth, requireRole('owner', 'admin', 'test_taker'));

// gives the browser a short lived signed upload
uploadsRouter.post('/sign', (req, res) => {
  if (!config.cloudinaryCloudName || !config.cloudinaryApiKey || !config.cloudinaryApiSecret) {
    throw new AppError(400, 'Image uploads are not configured');
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = `testhub/workspace-${req.user!.workspaceId}`;
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${config.cloudinaryApiSecret}`)
    .digest('hex');

  res.json({
    cloudName: config.cloudinaryCloudName,
    apiKey: config.cloudinaryApiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudinaryCloudName}/image/upload`,
  });
});
