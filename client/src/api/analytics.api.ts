// analytics api calls
import { api } from './client';
import type { AnalyticsOverview, ProgressItem, TestAnalytics } from '../types';

export function getOverview() {
  return api<AnalyticsOverview>('/admin/analytics/overview');
}

export function getTestAnalytics(testId: string) {
  return api<TestAnalytics>(`/admin/tests/${testId}/analytics`);
}

export function getProgress() {
  return api<ProgressItem[]>('/taker/progress');
}
