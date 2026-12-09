// admin question api calls
import { api } from './client';
import type { Question, QuestionInput } from '../types';

export function addQuestion(testId: string, input: QuestionInput) {
  return api<Question>(`/admin/tests/${testId}/questions`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getQuestion(questionId: string) {
  return api<Question>(`/admin/questions/${questionId}`);
}

export function updateQuestion(questionId: string, input: QuestionInput) {
  return api<Question>(`/admin/questions/${questionId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteQuestion(questionId: string) {
  return api<{ deleted: boolean }>(`/admin/questions/${questionId}`, { method: 'DELETE' });
}

export function moveQuestion(questionId: string, direction: 'up' | 'down') {
  return api<{ moved: boolean }>(`/admin/questions/${questionId}/move`, {
    method: 'POST',
    body: JSON.stringify({ direction }),
  });
}
