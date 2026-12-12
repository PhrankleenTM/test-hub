// our own mail provider: local inbox plus optional SMTP
import { query } from '../db';
import { config } from '../config';
import { sendSmtpMail } from './smtp';

// saves every email, then tries SMTP
export async function sendEmail(to: string, subject: string, html: string) {
  await query('INSERT INTO mail_messages (recipient, subject, html) VALUES ($1, $2, $3)', [
    to,
    subject,
    html,
  ]);

  if (!config.smtpHost) {
    console.log(`Mail saved to the dev inbox: "${subject}" for ${to}`);
    return;
  }

  try {
    await sendSmtpMail({
      host: config.smtpHost,
      port: config.smtpPort,
      user: config.smtpUser,
      pass: config.smtpPass,
      from: config.emailFrom,
      to,
      subject,
      html,
    });
    console.log(`Mail sent to ${to}`);
  } catch (error) {
    console.error('SMTP failed, the mail is still in the dev inbox:', error);
  }
}
