// taker test and attempt api calls
import { api } from './client';
import type {
  AttemptData,
  AttemptResult,
  SavedAnswer,
  StartAttemptResponse,
  TakerTest,
  TakerTestInfo,
} from '../types';

export function listTakerTests() {
  return api<TakerTest[]>('/taker/tests');
}

export function getTakerTest(testId: string) {
  return api<TakerTestInfo>(`/taker/tests/${testId}`);
}

export function startAttempt(testId: string, accessCode?: string) {
  return api<StartAttemptResponse>(`/taker/tests/${testId}/start`, {
    method: 'POST',
    body: JSON.stringify({ accessCode: accessCode || undefined }),
  });
}

export function getAttempt(attemptId: string) {
  return api<AttemptData>(`/taker/attempts/${attemptId}`);
}

export function saveAnswer(
  attemptId: string,
  questionId: string,
  input: Partial<SavedAnswer>
) {
  return api<{ saved: boolean; secondsLeft: number }>(
    `/taker/attempts/${attemptId}/answers/${questionId}`,
    { method: 'PUT', body: JSON.stringify(input) }
  );
}

export function submitAttempt(attemptId: string) {
  return api<{ submitted: boolean; status: string }>(`/taker/attempts/${attemptId}/submit`, {
    method: 'POST',
  });
}

export function recordEvent(attemptId: string) {
  return api<{ tabSwitchCount: number; violationCount: number; autoSubmitted: boolean }>(
    `/taker/attempts/${attemptId}/event`,
    { method: 'POST', body: JSON.stringify({ type: 'tab_switch' }) }
  );
}

export function getResult(attemptId: string) {
  return api<AttemptResult>(`/taker/attempts/${attemptId}/result`);
}
