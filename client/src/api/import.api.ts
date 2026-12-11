// bulk import api calls
import { API_URL, api, apiUpload } from './client';
import type { ImportPreview } from '../types';

// downloads the csv or xlsx template
export async function downloadTemplate(format: 'csv' | 'xlsx') {
  const response = await fetch(`${API_URL}/admin/import/template?format=${format}`, {
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Could not download the template');

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `questions-template.${format}`;
  link.click();
  URL.revokeObjectURL(url);
}

export function previewImport(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return apiUpload<ImportPreview>('/admin/import/preview', formData);
}

export function confirmImport(input: {
  target: 'test' | 'bank';
  testId?: string;
  rows: Record<string, unknown>[];
}) {
  return api<{ imported: number }>('/admin/import/confirm', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
