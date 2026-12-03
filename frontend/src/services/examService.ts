/**
 * Exam Service — real backend calls for reading (and, incrementally, writing)
 * exam data. Question/Exam shapes are translated to/from the frontend's
 * compact format via ./mappers so existing pages don't need to change.
 */
import { apiGet, apiPost, apiPut, apiPatch, apiDelete } from './apiClient';
import { mapExamFromBackend, mapExamToBackend, mapQuestionFromBackend, mapResultFromBackend } from './mappers';
import type { ExamDto, QuestionDto, ResultDto } from './dto';
import type { ApiResult, Exam, Question, ExamResultSummary, SubmitPayload } from '../types';
import { getErrorMessage } from '../utils/helpers';

/** Role-aware: staff get their own (or, for Head Admin, all) exams in every status; students get active ones. */
export const fetchExams = async (): Promise<Exam[]> => (await apiGet<ExamDto[]>('/exams')).map(mapExamFromBackend);

export const fetchExamById = async (id: number): Promise<Exam> => mapExamFromBackend(await apiGet<ExamDto>(`/exams/${id}`));

export const fetchFacultyDraftExams = async (): Promise<Exam[]> =>
  (await apiGet<ExamDto[]>('/exams/drafts')).map(mapExamFromBackend);

export const fetchPendingApproval = async (): Promise<Exam[]> =>
  (await apiGet<ExamDto[]>('/exams/pending-approval')).map(mapExamFromBackend);

export const fetchAllQuestions = async (): Promise<Question[]> =>
  (await apiGet<QuestionDto[]>('/questions')).map(mapQuestionFromBackend);

interface ExamWriteOptions {
  submitForApproval?: boolean;
}

export const createExam = async (examData: Partial<Exam>, options: ExamWriteOptions = {}): Promise<ApiResult<{ exam: Exam }>> => {
  try {
    const dto = await apiPost<ExamDto>('/exams/create', mapExamToBackend(examData, options));
    return { success: true, exam: mapExamFromBackend(dto) };
  } catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const updateExam = async (id: number, examData: Partial<Exam>, options: ExamWriteOptions = {}): Promise<ApiResult<{ exam: Exam }>> => {
  try {
    const dto = await apiPut<ExamDto>(`/exams/${id}`, mapExamToBackend(examData, options));
    return { success: true, exam: mapExamFromBackend(dto) };
  } catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const selfApproveExam = async (id: number): Promise<ApiResult<{ exam: Exam }>> => {
  try {
    return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/self-approve`)), };
  } catch (err) { return { success: false, error: getErrorMessage(err), }; }
};

export const submitExamForApproval = async (id: number): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/submit-for-approval`)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const approveExam = async (id: number): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/approve`)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const rejectExam = async (id: number, reason: string): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/reject`, { reason })) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const openExam = async (id: number): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/open`)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const closeExam = async (id: number): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/close`)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

export const deleteExam = async (id: number): Promise<ApiResult> => {
  try { await apiDelete(`/exams/${id}/delete`); return { success: true }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

/** Flips result visibility — works regardless of exam status (draft through closed). */
export const toggleExamResult = async (id: number): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPatch<ExamDto>(`/exams/${id}/toggle-result`)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

/** Attaches already-created question IDs to an exam's MCQ list (bulk-upload flow). */
export const appendMcqQuestions = async (examId: number, questionIds: number[]): Promise<ApiResult<{ exam: Exam }>> => {
  try { return { success: true, exam: mapExamFromBackend(await apiPost<ExamDto>(`/exams/${examId}/mcq-questions`, questionIds)) }; }
  catch (err) { return { success: false, error: getErrorMessage(err) }; }
};

interface StartAttemptResponse {
  exam: ExamDto;
  remainingSeconds: number;
  lateJoin: boolean;
}

export interface StartAttemptResult {
  exam: Exam;
  remainingSeconds: number;
  lateJoin: boolean;
}

/** Registers the server-authoritative timer (late-join capped) and returns the student's randomized question view. */
export const startExamAttempt = async (id: number): Promise<StartAttemptResult> => {
  const res = await apiPost<StartAttemptResponse>(`/exams/${id}/start`);
  return { exam: mapExamFromBackend(res.exam), remainingSeconds: res.remainingSeconds, lateJoin: res.lateJoin };
};

/**
 * Real grading happens here server-side. `payload` maps directly to the
 * backend's ExamDto.SubmitRequest — see ../types SubmitPayload and
 * DOCUMENTATION.md §5 for the exact shape.
 */
export const submitExamAttempt = async (id: number, payload: SubmitPayload): Promise<ExamResultSummary> =>
  mapResultFromBackend(await apiPost<ResultDto>(`/exams/${id}/submit`, payload));
