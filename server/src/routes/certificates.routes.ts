// certificate routes
import { Router } from 'express';
import { query } from '../db';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { AppError } from '../middleware/errorHandler';
import { idSchema, validate } from '../utils/validators';
import { buildCertificatePdf, ensureCertificate } from '../services/certificates';

export const takerCertificatesRouter = Router();
export const publicCertificatesRouter = Router();

takerCertificatesRouter.use(requireAuth, requireRole('test_taker'));

// downloads the pdf
takerCertificatesRouter.get('/attempts/:attemptId/certificate', async (req, res) => {
  const attemptId = validate(idSchema, req.params.attemptId);
  const attempt = (
    await query(
      `SELECT a.id, a.user_id, a.total_score, a.total_marks,
         t.title, t.certificate_title,
         w.name AS workspace_name, w.logo_url,
         u.full_name
       FROM attempts a
       JOIN tests t ON t.id = a.test_id
       JOIN workspaces w ON w.id = t.workspace_id
       JOIN users u ON u.id = a.user_id
       WHERE a.id = $1 AND a.user_id = $2`,
      [attemptId, req.user!.userId]
    )
  ).rows[0];
  if (!attempt) {
    throw new AppError(404, 'Attempt not found');
  }

  const certificate = await ensureCertificate(attemptId);
  if (!certificate) {
    throw new AppError(404, 'No certificate is available for this attempt');
  }

  const percentage =
    Number(attempt.total_marks) > 0
      ? (Number(attempt.total_score) / Number(attempt.total_marks)) * 100
      : 0;
  const pdf = await buildCertificatePdf({
    workspaceName: attempt.workspace_name,
    logoUrl: attempt.logo_url,
    takerName: attempt.full_name,
    testTitle: attempt.title,
    certificateTitle: attempt.certificate_title,
    percentage,
    issuedAt: new Date(certificate.issued_at),
    certificateNumber: certificate.certificate_number,
  });

  res.type('application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="certificate-${certificate.certificate_number}.pdf"`
  );
  res.send(Buffer.from(pdf));
});

// public verification, minimum data only
publicCertificatesRouter.get('/certificates/:number', async (req, res) => {
  const result = await query(
    `SELECT c.certificate_number, c.issued_at, u.full_name, t.title, t.pass_mark_percent,
       w.name AS workspace_name, a.total_score, a.total_marks
     FROM certificates c
     JOIN attempts a ON a.id = c.attempt_id
     JOIN users u ON u.id = a.user_id
     JOIN tests t ON t.id = a.test_id
     JOIN workspaces w ON w.id = t.workspace_id
     WHERE c.certificate_number = $1`,
    [req.params.number]
  );
  const row = result.rows[0];
  if (!row) {
    return res.status(404).json({ valid: false });
  }

  const percentage =
    Number(row.total_marks) > 0
      ? Math.round((Number(row.total_score) / Number(row.total_marks)) * 10000) / 100
      : 0;

  res.json({
    valid: true,
    name: row.full_name,
    testTitle: row.title,
    workspaceName: row.workspace_name,
    issuedAt: row.issued_at,
    passed: percentage >= row.pass_mark_percent,
    percentage,
  });
});
