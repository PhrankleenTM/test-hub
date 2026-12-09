// admin test api calls
import { api } from './client';
import type { Test, TestDetail, TestInput } from '../types';

export function listTests() {
  return api<Test[]>('/admin/tests');
}

export function createTest(input: TestInput) {
  return api<Test>('/admin/tests', { method: 'POST', body: JSON.stringify(input) });
}

export function getTest(testId: string) {
  return api<TestDetail>(`/admin/tests/${testId}`);
}

export function updateTest(testId: string, input: Partial<TestInput>) {
  return api<Test>(`/admin/tests/${testId}`, { method: 'PUT', body: JSON.stringify(input) });
}

export function deleteTest(testId: string) {
  return api<{ deleted: boolean }>(`/admin/tests/${testId}`, { method: 'DELETE' });
}

export function publishTest(testId: string) {
  return api<Test>(`/admin/tests/${testId}/publish`, { method: 'POST' });
}

export function closeTest(testId: string) {
  return api<Test>(`/admin/tests/${testId}/close`, { method: 'POST' });
}
