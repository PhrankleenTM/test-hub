// certificate creation and pdf
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import { query } from '../db';
import { config } from '../config';

// makes the number from the attempt id
export function makeCertificateNumber(attemptId: string) {
  const year = new Date().getFullYear();
  const code = attemptId.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `TH-${year}-${code}`;
}

// creates a certificate when the attempt qualifies
export async function ensureCertificate(attemptId: string) {
  const result = await query(
    `SELECT a.status, a.total_score, a.total_marks,
       t.issue_certificate, t.pass_mark_percent, t.show_result_immediately, t.results_released
     FROM attempts a JOIN tests t ON t.id = a.test_id WHERE a.id = $1`,
    [attemptId]
  );
  const attempt = result.rows[0];
  if (!attempt || !attempt.issue_certificate || attempt.status !== 'graded') {
    return null;
  }
  if (!attempt.show_result_immediately && !attempt.results_released) {
    return null;
  }

  const percentage =
    Number(attempt.total_marks) > 0
      ? (Number(attempt.total_score) / Number(attempt.total_marks)) * 100
      : 0;
  if (percentage < attempt.pass_mark_percent) {
    return null;
  }

  await query(
    `INSERT INTO certificates (attempt_id, certificate_number) VALUES ($1, $2)
     ON CONFLICT (attempt_id) DO NOTHING`,
    [attemptId, makeCertificateNumber(attemptId)]
  );

  const saved = await query('SELECT * FROM certificates WHERE attempt_id = $1', [attemptId]);
  return saved.rows[0] ?? null;
}

type PdfInput = {
  workspaceName: string;
  logoUrl: string | null;
  takerName: string;
  testTitle: string;
  certificateTitle: string | null;
  percentage: number;
  issuedAt: Date;
  certificateNumber: string;
};

// draws one centered line
function centered(
  page: PDFPage,
  text: string,
  y: number,
  size: number,
  font: PDFFont,
  color: RGB
) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: (page.getWidth() - width) / 2, y, size, font, color });
}

// builds the certificate pdf
export async function buildCertificatePdf(input: PdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const { width, height } = page.getSize();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const blue = rgb(0.11, 0.31, 0.85);
  const dark = rgb(0.1, 0.13, 0.2);
  const grey = rgb(0.45, 0.5, 0.6);

  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: blue,
    borderWidth: 3,
  });
  page.drawRectangle({
    x: 36,
    y: 36,
    width: width - 72,
    height: height - 72,
    borderColor: rgb(0.85, 0.9, 0.98),
    borderWidth: 1,
  });

  // logo is optional
  if (input.logoUrl) {
    try {
      const response = await fetch(input.logoUrl);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const image = input.logoUrl.toLowerCase().endsWith('.png')
        ? await pdf.embedPng(bytes)
        : await pdf.embedJpg(bytes);
      const size = 54;
      page.drawImage(image, { x: (width - size) / 2, y: height - 128, width: size, height: size });
    } catch {
      // skip the logo
    }
  }

  centered(page, input.workspaceName.toUpperCase(), height - 150, 12, bold, blue);
  centered(page, 'Certificate of Completion', height - 195, 34, bold, dark);
  centered(page, 'This certificate is presented to', height - 245, 13, regular, grey);
  centered(page, input.takerName, height - 292, 28, bold, dark);
  centered(page, 'for successfully completing', height - 330, 13, regular, grey);
  centered(page, input.certificateTitle || input.testTitle, height - 362, 18, bold, blue);
  centered(page, `with a score of ${input.percentage.toFixed(1)}%`, height - 392, 13, regular, grey);

  page.drawText(`Issued: ${input.issuedAt.toDateString()}`, {
    x: 70,
    y: 105,
    size: 10,
    font: regular,
    color: grey,
  });
  page.drawText(`Certificate: ${input.certificateNumber}`, {
    x: 70,
    y: 88,
    size: 10,
    font: regular,
    color: grey,
  });

  const verify = `Verify at ${config.clientUrl}/verify/${input.certificateNumber}`;
  const verifyWidth = regular.widthOfTextAtSize(verify, 9);
  page.drawText(verify, { x: width - 70 - verifyWidth, y: 88, size: 9, font: regular, color: grey });

  return pdf.save();
}
