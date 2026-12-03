/**
 * Analytics Service — real backend calls for the faculty/Head Admin analytics
 * dashboard (distinct from resultService.fetchResultAnalysis, which is the
 * real per-student 12-section breakdown).
 */
import { apiGet } from './apiClient';
import type { DashboardStats, FullExamAnalytics } from '../types';

export const fetchDashboardStats = async (): Promise<DashboardStats> => apiGet<DashboardStats>('/analytics/dashboard');

/** Richer than resultService.fetchExamAnalytics — includes grade distribution,
 *  score histogram, tab-switch/face-violation totals, and per-student rows. */
export const fetchExamAnalyticsFull = async (examId: number): Promise<FullExamAnalytics> =>
  apiGet<FullExamAnalytics>(`/analytics/exam/${examId}`);
