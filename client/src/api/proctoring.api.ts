// proctoring api calls
import { api } from './client';
import type { ProctoringReview } from '../types';

export type ProctorEventType =
  | 'tab_switch'
  | 'fullscreen_exit'
  | 'copy_paste'
  | 'no_face'
  | 'multiple_faces'
  | 'camera_off';

export function recordProctorEvent(attemptId: string, type: ProctorEventType, details?: string) {
  return api<{ violationCount: number; maxViolations: number; autoSubmitted: boolean }>(
    `/taker/attempts/${attemptId}/proctor-event`,
    { method: 'POST', body: JSON.stringify({ type, details }) }
  );
}

export function saveSnapshot(
  attemptId: string,
  input: { publicId: string; format: string; flagged?: boolean; reason?: string }
) {
  return api<{ saved: boolean }>(`/taker/attempts/${attemptId}/snapshot`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function saveBaseline(attemptId: string, input: { publicId: string; format: string }) {
  return api<{ saved: boolean }>(`/taker/attempts/${attemptId}/baseline`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getProctoring(attemptId: string) {
  return api<ProctoringReview>(`/admin/attempts/${attemptId}/proctoring`);
}

export function setProctorStatus(attemptId: string, status: 'cleared' | 'flagged', note?: string) {
  return api<{ id: string; proctor_status: string; proctor_note: string | null }>(
    `/admin/attempts/${attemptId}/proctor-status`,
    { method: 'PUT', body: JSON.stringify({ status, note }) }
  );
}
