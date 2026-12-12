// certificates api calls
import { API_URL, api } from './client';
import type { CertificateCheck } from '../types';

export function verifyCertificate(number: string) {
  return api<CertificateCheck>(`/public/certificates/${encodeURIComponent(number)}`);
}

// downloads the pdf with the login cookie
export async function downloadCertificate(attemptId: string) {
  const response = await fetch(`${API_URL}/taker/attempts/${attemptId}/certificate`, {
    credentials: 'include',
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Could not download the certificate');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'certificate.pdf';
  link.click();
  URL.revokeObjectURL(url);
}
