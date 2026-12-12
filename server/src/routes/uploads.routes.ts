// signed cloudinary uploads
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { config } from '../config';
import { signParams } from '../services/cloudinary';

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth, requireRole('owner', 'admin', 'test_taker'));

// gives the browser a short lived signed upload
uploadsRouter.post('/sign', (req, res) => {
  if (!config.cloudinaryCloudName || !config.cloudinaryApiKey || !config.cloudinaryApiSecret) {
    throw new AppError(400, 'Image uploads are not configured');
  }

  const purpose = req.body?.purpose === 'snapshot' ? 'snapshot' : 'media';
  const timestamp = Math.round(Date.now() / 1000);
  const folder =
    purpose === 'snapshot'
      ? `testhub/workspace-${req.user!.workspaceId}/proctoring`
      : `testhub/workspace-${req.user!.workspaceId}`;

  const params: Record<string, string | number> = { folder, timestamp };
  // proctoring photos are authenticated, so they need a signed url to view
  if (purpose === 'snapshot') {
    params.type = 'authenticated';
  }

  res.json({
    cloudName: config.cloudinaryCloudName,
    apiKey: config.cloudinaryApiKey,
    timestamp,
    folder,
    type: purpose === 'snapshot' ? 'authenticated' : 'upload',
    signature: signParams(params),
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudinaryCloudName}/image/upload`,
  });
});
