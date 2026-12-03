/**
 * SQL Service — query execution via the backend's SqlSandboxService (H2 in-memory,
 * per-request).
 */
import { apiPost } from './apiClient';

export interface SqlRunResult {
  rows: Array<Record<string, unknown>>;
  error: string;
}

export const runSqlQuery = async (questionId: number, query: string): Promise<SqlRunResult> =>
  apiPost<SqlRunResult>('/sql/run', { questionId, query });
