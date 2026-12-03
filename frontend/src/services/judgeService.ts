/**
 * Judge Service — code execution via the backend's Judge0 Community Edition integration.
 * The backend proxies requests to https://ce.judge0.com.
 */
import { apiPost } from './apiClient';

/** Maps this app's short language ids to Judge0's language_id values. */
export const LANGUAGE_IDS: Record<string, number> = { python: 71, javascript: 63, java: 62, cpp: 54 };

export interface JudgeTestResult {
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  error: string | null;
  statusId: number;
  hidden: boolean;
}

export interface JudgeRunResult {
  passed: number;
  total: number;
  results: JudgeTestResult[];
  error: string | null;
}

export const runCode = async (questionId: number, sourceCode: string, lang: string): Promise<JudgeRunResult> => {
  const languageId = LANGUAGE_IDS[lang] || LANGUAGE_IDS.python;
  return apiPost<JudgeRunResult>('/judge/run', { questionId, sourceCode, languageId });
};
