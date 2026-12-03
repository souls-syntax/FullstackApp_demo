/**
 * Result Service — real backend calls for exam results.
 *
 * fetchMyResults()/fetchExamResults() return the lightweight summary shape
 * (see mappers.mapResultFromBackend) used for lists/cards/certificates.
 * fetchResultAnalysis() returns the FULL real 12-section breakdown (correct
 * answers included) for a single result — call this on demand when a
 * detail/analysis page opens, not eagerly for every history row.
 */
import { apiGet } from './apiClient';
import { mapResultFromBackend } from './mappers';
import type { ResultDto } from './dto';
import type { ExamResultSummary, ResultAnalysis, ExamAnalytics } from '../types';

export const fetchMyResults = async (): Promise<ExamResultSummary[]> =>
  (await apiGet<ResultDto[]>('/results/my')).map(mapResultFromBackend);

export const fetchExamResults = async (examId: number): Promise<ExamResultSummary[]> =>
  (await apiGet<ResultDto[]>(`/results/exam/${examId}`)).map(mapResultFromBackend);

export const fetchResultById = async (resultId: number): Promise<ExamResultSummary> =>
  mapResultFromBackend(await apiGet<ResultDto>(`/results/${resultId}`));

/** Real backend-computed 12-section analysis — see ResultAnalysisDto on the backend. */
export const fetchResultAnalysis = async (resultId: number): Promise<ResultAnalysis> =>
  apiGet<ResultAnalysis>(`/results/${resultId}/analysis`);

export const fetchExamAnalytics = async (examId: number): Promise<ExamAnalytics> =>
  apiGet<ExamAnalytics>(`/results/analytics/${examId}`);
