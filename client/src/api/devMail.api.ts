// dev inbox api calls
import { api } from './client';

export type MailSummary = {
  id: string;
  recipient: string;
  subject: string;
  createdAt: string;
};

export type MailMessage = MailSummary & {
  html: string;
};

export function listMail() {
  return api<MailSummary[]>('/dev/mail');
}

export function getMail(mailId: string) {
  return api<MailMessage>(`/dev/mail/${mailId}`);
}
