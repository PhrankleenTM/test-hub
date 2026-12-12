// ai marking api
import { api } from './client';

export function suggestMarks(answerId: string) {
  return api<{ suggestedMarks: number; feedback: string }>(
    `/admin/answers/${answerId}/ai-suggest`,
    { method: 'POST' }
  );
}
