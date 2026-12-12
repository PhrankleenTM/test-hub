// signed upload api
import { api } from './client';

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  type: string;
  signature: string;
  uploadUrl: string;
};

export function getUploadSignature(purpose: 'media' | 'snapshot' = 'media') {
  return api<UploadSignature>('/uploads/sign', {
    method: 'POST',
    body: JSON.stringify({ purpose }),
  });
}
