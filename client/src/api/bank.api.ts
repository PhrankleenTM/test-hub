// question bank api calls
import { api } from './client';
import type { BankQuestion, QuestionInput } from '../types';

export type BankInput = QuestionInput & {
  subject?: string | null;
  tags: string[];
};

export type BankFilters = {
  search?: string;
  subject?: string;
  tag?: string;
};

export function listBankQuestions(filters: BankFilters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.subject) params.set('subject', filters.subject);
  if (filters.tag) params.set('tag', filters.tag);
  const qs = params.toString();
  return api<BankQuestion[]>(`/admin/bank/questions${qs ? `?${qs}` : ''}`);
}

export function getBankQuestion(questionId: string) {
  return api<BankQuestion>(`/admin/bank/questions/${questionId}`);
}

export function createBankQuestion(input: BankInput) {
  return api<BankQuestion>('/admin/bank/questions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateBankQuestion(questionId: string, input: BankInput) {
  return api<BankQuestion>(`/admin/bank/questions/${questionId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteBankQuestion(questionId: string) {
  return api<{ deleted: boolean }>(`/admin/bank/questions/${questionId}`, { method: 'DELETE' });
}

export function addFromBank(testId: string, questionIds: string[]) {
  return api<{ added: number }>(`/admin/tests/${testId}/questions/from-bank`, {
    method: 'POST',
    body: JSON.stringify({ questionIds }),
  });
}

export function saveToBank(questionId: string) {
  return api<BankQuestion>(`/admin/questions/${questionId}/save-to-bank`, { method: 'POST' });
}
