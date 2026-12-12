// proctoring routes
import { Router } from 'express';
import { query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { addViolation } from '../services/proctoring';
import { signedDownloadUrl } from '../services/cloudinary';
import {
  baselineSchema,
  idSchema,
  proctorEventSchema,
  proctorStatusSchema,
  snapshotSchema,
  validate,
} from '../utils/validators';

export const proctoringRouter = Router();
export const adminProctoringRouter = Router();

proctoringRouter.use(requireAuth, requireRole('test_taker'));
adminProctoringRouter.use(requireAuth, requireRole('owner', 'admin'));

// finds an attempt that belongs to the taker
async function findMyAttempt(attemptId: string, userId: string) {
  const result = await query('SELECT * FROM attempts WHERE id = $1 AND user_id = $2', [
    attemptId,
    userId,
  ]);
  if (!result.rows[0]) {
    throw new AppError(404, 'Attempt not found');
  }
  return result.rows[0];
}

// turns "publicId|format" into a signed url
function viewUrl(stored: unknown): string | null {
  if (!stored) return null;
  const [publicId, format] = String(stored).split('|');
  if (!publicId || !format) return null;
  return signedDownloadUrl(publicId, format);
}

// records a violation
proctoringRouter.post('/attempts/:attemptId/proctor-event', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const body = validate(proctorEventSchema, req.body);
  const attempt = await findMyAttempt(attemptId, req.user!.userId);

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'This attempt is already submitted');
  }

  if (body.type === 'tab_switch') {
    await query('UPDATE attempts SET tab_switch_count = tab_switch_count + 1 WHERE id = $1', [
      attemptId,
    ]);
  }

  const result = await addViolation(attemptId, body.type, body.details);
  res.json(result ?? { violationCount: 0, maxViolations: 0, autoSubmitted: false });
});

// saves a proctoring snapshot reference
proctoringRouter.post('/attempts/:attemptId/snapshot', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const body = validate(snapshotSchema, req.body);
  const attempt = await findMyAttempt(attemptId, req.user!.userId);

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'This attempt is already submitted');
  }

  await query(
    `INSERT INTO proctor_snapshots (attempt_id, image_url, cloudinary_public_id, flagged, reason)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      attemptId,
      `${body.publicId}|${body.format}`,
      body.publicId,
      body.flagged,
      body.reason || null,
    ]
  );

  res.status(201).json({ saved: true });
});

// saves the baseline photo
proctoringRouter.post('/attempts/:attemptId/baseline', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const body = validate(baselineSchema, req.body);
  const attempt = await findMyAttempt(attemptId, req.user!.userId);

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'This attempt is already submitted');
  }

  await query('UPDATE attempts SET baseline_photo_url = $1 WHERE id = $2', [
    `${body.publicId}|${body.format}`,
    attemptId,
  ]);

  res.json({ saved: true });
});

// admin review of one attempt
adminProctoringRouter.get('/attempts/:attemptId/proctoring', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const attemptResult = await query(
    `SELECT a.id, a.baseline_photo_url, a.proctor_status, a.proctor_note, a.violation_count,
       a.auto_submitted, a.tab_switch_count, u.full_name, u.email, t.title
     FROM attempts a
     JOIN tests t ON t.id = a.test_id
     JOIN users u ON u.id = a.user_id
     WHERE a.id = $1 AND t.workspace_id = $2`,
    [attemptId, req.user!.workspaceId]
  );
  const attempt = attemptResult.rows[0];
  if (!attempt) {
    throw new AppError(404, 'Attempt not found');
  }

  const events = await query(
    'SELECT event_type, details, created_at FROM proctor_events WHERE attempt_id = $1 ORDER BY created_at',
    [attemptId]
  );
  const snapshots = await query(
    'SELECT id, image_url, flagged, reason, created_at FROM proctor_snapshots WHERE attempt_id = $1 ORDER BY created_at',
    [attemptId]
  );

  const counts: Record<string, number> = {};
  for (const event of events.rows) {
    counts[event.event_type] = (counts[event.event_type] ?? 0) + 1;
  }

  res.json({
    attempt: {
      id: attempt.id,
      fullName: attempt.full_name,
      email: attempt.email,
      testTitle: attempt.title,
      baselineUrl: viewUrl(attempt.baseline_photo_url),
      proctorStatus: attempt.proctor_status,
      proctorNote: attempt.proctor_note,
      violationCount: attempt.violation_count,
      autoSubmitted: attempt.auto_submitted,
      tabSwitchCount: attempt.tab_switch_count,
    },
    counts,
    events: events.rows.map((event) => ({
      type: event.event_type,
      details: event.details,
      createdAt: event.created_at,
    })),
    snapshots: snapshots.rows.map((snapshot) => ({
      id: snapshot.id,
      url: viewUrl(snapshot.image_url),
      flagged: snapshot.flagged,
      reason: snapshot.reason,
      createdAt: snapshot.created_at,
    })),
  });
});

// admin marks an attempt cleared or flagged
adminProctoringRouter.put('/attempts/:attemptId/proctor-status', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const body = validate(proctorStatusSchema, req.body);

  const result = await query(
    `UPDATE attempts a SET proctor_status = $1, proctor_note = $2
     FROM tests t
     WHERE a.test_id = t.id AND a.id = $3 AND t.workspace_id = $4
     RETURNING a.id, a.proctor_status, a.proctor_note`,
    [body.status, body.note || null, attemptId, req.user!.workspaceId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, 'Attempt not found');
  }

  res.json(result.rows[0]);
});
