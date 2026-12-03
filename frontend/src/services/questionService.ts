/**
 * Question Service — real backend calls for the question bank.
 */
import { apiGet, apiPost, apiPut, apiDelete } from './apiClient';
import { mapQuestionFromBackend, mapQuestionToBackend } from './mappers';
import type { QuestionDto } from './dto';
import type { ApiResult, Question, QuestionType } from '../types';
import { getErrorMessage } from '../utils/helpers';

export interface FetchQuestionsFilter {
  type?: QuestionType;
  topic?: string;
}

export const fetchQuestions = async (filter: FetchQuestionsFilter = {}): Promise<Question[]> => {
  const { type, topic } = filter;
  const params = new URLSearchParams();
  if (type) params.set('type', type.toUpperCase());
  if (topic) params.set('topic', topic);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return (await apiGet<QuestionDto[]>(`/questions${qs}`)).map(mapQuestionFromBackend);
};

export const fetchQuestionById = async (id: number): Promise<Question> =>
  mapQuestionFromBackend(await apiGet<QuestionDto>(`/questions/${id}`));

export const addQuestion = async (question: Partial<Question> & { type: QuestionType }): Promise<ApiResult<{ question: Question }>> => {
  try { return { success: true, question: mapQuestionFromBackend(await apiPost<QuestionDto>('/questions', mapQuestionToBackend(question as Question))) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const updateQuestion = async (question: Question): Promise<ApiResult<{ question: Question }>> => {
  try { return { success: true, question: mapQuestionFromBackend(await apiPut<QuestionDto>(`/questions/${question.id}`, mapQuestionToBackend(question))) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const deleteQuestion = async (id: number): Promise<ApiResult> => {
  try { await apiDelete(`/questions/${id}`); return { success: true }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};
