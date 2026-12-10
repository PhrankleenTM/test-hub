// sends email through Resend
import { Resend } from 'resend';
import { config } from '../config';

const resend = config.resendApiKey ? new Resend(config.resendApiKey) : null;

// never throws into the request
export async function sendEmail(to: string, subject: string, html: string) {
  if (!resend) {
    console.log(`Email not sent (no RESEND_API_KEY): "${subject}" to ${to}`);
    return;
  }

  try {
    await resend.emails.send({ from: config.emailFrom, to, subject, html });
  } catch (error) {
    console.error('Email failed:', error);
  }
}
