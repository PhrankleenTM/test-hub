// signed upload api
import { api } from './client';

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  uploadUrl: string;
};

export function getUploadSignature() {
  return api<UploadSignature>('/uploads/sign', { method: 'POST' });
}
