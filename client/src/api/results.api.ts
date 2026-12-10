// admin results api calls
import { api } from './client';
import type { GradingAttempt, TakerRow, TestAttemptsResponse } from '../types';

export function getTestAttempts(testId: string) {
  return api<TestAttemptsResponse>(`/admin/tests/${testId}/attempts`);
}

export function releaseResults(testId: string) {
  return api<{ id: string; results_released: boolean }>(
    `/admin/tests/${testId}/release-results`,
    { method: 'POST' }
  );
}

export function getAttemptForGrading(attemptId: string) {
  return api<GradingAttempt>(`/admin/attempts/${attemptId}`);
}

export function gradeAttempt(
  attemptId: string,
  grades: { questionId: string; awardedMarks: number; feedback?: string | null }[]
) {
  return api<{
    id: string;
    status: string;
    objectiveScore: number;
    theoryScore: number;
    totalScore: number;
    totalMarks: number;
    pendingTheory: number;
  }>(`/admin/attempts/${attemptId}/grade`, {
    method: 'PUT',
    body: JSON.stringify({ grades }),
  });
}

export function listTakers() {
  return api<TakerRow[]>('/admin/takers');
}
