/**
 * Translates between the Spring Boot backend's descriptive DTO field names
 * (questionText, correctIndex, topic, difficulty...) and the compact shape
 * TestNexus's frontend has always used internally (q, ans, subj, diff...),
 * so existing pages/components don't need to change to consume real data.
 */
import type { QuestionDto, ExamDto, ResultDto, BackendQuestionType } from './dto';
import type {
  Question, MCQQuestion, CodingQuestion, SqlQuestion, WebDevQuestion,
  QuestionType, Difficulty, Exam, ExamStatus, ExamResultSummary, FaceViolations,
} from '../types';

const TYPE_TO_FRONTEND: Record<BackendQuestionType, QuestionType> = {
  MCQ: 'mcq', CODING: 'coding', SQL: 'sql', WEBDEV: 'webdev',
};
const STATUS_TO_FRONTEND: Record<string, ExamStatus> = {
  DRAFT: 'draft', PENDING_APPROVAL: 'pending_approval', APPROVED: 'active', PUBLISHED: 'active', LIVE: 'active',
  REJECTED: 'rejected', COMPLETED: 'closed', ARCHIVED: 'closed',
};
const STATUS_TO_BACKEND: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_TO_FRONTEND).map(([k, v]) => [v, k]),
);

export function mapQuestionFromBackend(dto: QuestionDto): Question {
  const base = {
    id: dto.id,
    type: TYPE_TO_FRONTEND[dto.type] || (dto.type?.toLowerCase() as QuestionType),
    subj: dto.topic,
    diff: dto.difficulty as Difficulty,
    marks: dto.marks,
  };
  switch (dto.type) {
    case 'MCQ':
      return { ...base, type: 'mcq', q: dto.questionText ?? '', opts: dto.options || [], ans: dto.correctIndex } as MCQQuestion;
    case 'CODING':
      return {
        ...base, type: 'coding', title: dto.title ?? '', desc: dto.problemStatement ?? '',
        tags: dto.tags || [], examples: dto.examples || [], constraints: dto.constraints || [],
        tests: dto.testCases || [], starterCode: dto.starterCode || null,
      } as CodingQuestion;
    case 'SQL':
      return {
        ...base, type: 'sql', title: dto.title ?? '', desc: dto.problemStatement ?? '',
        expectedOutput: dto.expectedOutput || [], schema: dto.schemaInfo || {}, seedDataSql: dto.seedDataSql || '',
      } as SqlQuestion;
    case 'WEBDEV':
      return {
        ...base, type: 'webdev', title: dto.title ?? '', desc: dto.problemStatement ?? '',
        starterHtml: dto.starterHtml || '', criteria: dto.criteria || [],
      } as WebDevQuestion;
    default:
      // Unknown/unhandled type from the backend — surface as an MCQ-shaped fallback rather
      // than throwing, since a rendering glitch is preferable to a hard crash here.
      return { ...base, type: 'mcq', q: '', opts: [] } as MCQQuestion;
  }
}

export function mapQuestionToBackend(q: Question): Record<string, unknown> {
  const backendType = (Object.keys(TYPE_TO_FRONTEND) as BackendQuestionType[])
    .find(k => TYPE_TO_FRONTEND[k] === q.type) || q.type?.toUpperCase();
  const base = { type: backendType, topic: q.subj, difficulty: q.diff, marks: q.marks };
  switch (q.type) {
    case 'mcq':
      return { ...base, questionText: q.q, options: q.opts, correctIndex: q.ans };
    case 'coding':
      return {
        ...base, title: q.title, problemStatement: q.desc,
        tags: q.tags, examples: q.examples, constraints: q.constraints, testCases: q.tests, starterCode: q.starterCode,
      };
    case 'sql':
      return { ...base, title: q.title, problemStatement: q.desc, expectedOutput: q.expectedOutput, schemaInfo: q.schema, seedDataSql: q.seedDataSql };
    case 'webdev':
      return { ...base, title: q.title, problemStatement: q.desc, starterHtml: q.starterHtml, criteria: q.criteria };
    default:
      return base;
  }
}

export function mapExamFromBackend(dto: ExamDto): Exam {
  const start = dto.startTime && !isNaN(new Date(dto.startTime).getTime()) ? new Date(dto.startTime) : null;
  return {
    id: dto.id, title: dto.title, description: dto.description, mode: dto.mode as Exam['mode'], duration: dto.duration,
    date: start ? `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}` : "", startTime: dto.startTime || '', endTime: dto.endTime || '',
    status: STATUS_TO_FRONTEND[dto.status] || (dto.status?.toLowerCase() as ExamStatus),
    showResult: dto.showResult, showCertificate: dto.showCertificate, isFinalExam: dto.finalExam,
    randomizeQ: dto.randomizeQ, randomizeOpts: dto.randomizeOpts,
    webcamEnabled: dto.webcamEnabled, maxTabSwitches: dto.maxTabSwitches, lateJoinCapEnabled: dto.lateJoinCapEnabled,
    negativeMarking: dto.negativeMarking, negativeMarkPercent: dto.negativeMarkPercent, passingMarks: dto.passingMarks,
    scheduledAt: dto.scheduledAt, publishedAt: dto.publishedAt, completedAt: dto.completedAt, archivedAt: dto.archivedAt,
    cloneSourceExamId: dto.cloneSourceExamId,
    randomizeMcqCount: dto.randomizeMcqCount, randomizeCodingCount: dto.randomizeCodingCount,
    mcqQ: (dto.mcqQ || []).map(mapQuestionFromBackend) as MCQQuestion[],
    codingP: (dto.codingP || []).map(mapQuestionFromBackend) as CodingQuestion[],
    sqlP: (dto.sqlP || []).map(mapQuestionFromBackend) as SqlQuestion[],
    webP: (dto.webP || []).map(mapQuestionFromBackend) as WebDevQuestion[],
    totalStudents: dto.totalStudents, createdById: dto.createdById, createdBy: dto.createdByName,
    reviewedById: dto.reviewedById, reviewedBy: dto.reviewedByName, approvedAt: dto.approvedAt, submittedForApprovalAt: dto.submittedForApprovalAt, rejectReason: dto.rejectReason,
    allResults: [], // per-exam result rows are fetched separately (GET /api/results/exam/{id}) when a staff page opens them
  };
}

export function mapExamToBackend(exam: Partial<Exam>, options: { submitForApproval?: boolean } = {}): Record<string, unknown> {
  const { submitForApproval = false } = options;
  return {
    title: exam.title, description: exam.description || '', mode: exam.mode, duration: exam.duration,
    startTime: exam.startTime || null, endTime: exam.endTime || null,
    showResult: !!exam.showResult, showCertificate: !!exam.showCertificate, finalExam: !!exam.isFinalExam,
    randomizeQ: !!exam.randomizeQ, randomizeOpts: !!exam.randomizeOpts,
    webcamEnabled: exam.webcamEnabled !== false, maxTabSwitches: exam.maxTabSwitches ?? 5,
    lateJoinCapEnabled: exam.lateJoinCapEnabled !== false,
    negativeMarking: !!exam.negativeMarking, negativeMarkPercent: exam.negativeMarkPercent ?? 0, passingMarks: exam.passingMarks ?? 0,
    scheduledAt: exam.scheduledAt || null,
    mcqQuestionIds: (exam.mcqQ || []).map(q => q.id), codingQuestionIds: (exam.codingP || []).map(q => q.id),
    sqlQuestionIds: (exam.sqlP || []).map(q => q.id), webDevQuestionIds: (exam.webP || []).map(q => q.id),
    randomizeMcqCount: exam.randomizeMcqCount || 0, randomizeCodingCount: exam.randomizeCodingCount || 0,
    submitForApproval,
  };
}

/** Backend status enum value for reducer actions/comparisons that still use it directly. */
export const examStatusToBackend = (status: string): string => STATUS_TO_BACKEND[status] || status?.toUpperCase();

/**
 * Summary shape for `state.examHistory` list/card views. NOTE: the full
 * per-question breakdown (mcqQ/mcqAnswers with correct answers revealed) that
 * ExamAnalysis.jsx's 12-section page renders is intentionally NOT included
 * here — fetch it on demand via resultService.fetchResultAnalysis(id), which
 * hits GET /api/results/{id}/analysis (real, backend-computed; see that
 * endpoint's docs).
 */
export function mapResultFromBackend(dto: ResultDto): ExamResultSummary {
  const submitted = dto.submittedAt ? new Date(dto.submittedAt) : null;
  return {
    id: dto.id, examId: dto.examId, examTitle: dto.examTitle, mode: dto.mode as ExamResultSummary['mode'],
    date: submitted ? submitted.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '',
    time: submitted ? submitted.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
    mcqScore: dto.mcqScore, codeScore: dto.codingScore, sqlScore: dto.sqlScore, webScore: dto.webScore,
    total: dto.totalScore, maxTotal: dto.maxScore, pct: dto.percentage, grade: dto.grade as ExamResultSummary['grade'], pass: dto.passed,
    submitReason: dto.submitReason, tabCount: dto.tabSwitchCount,
    faceViolations: dto.faceViolations ? safeParse<FaceViolations>(dto.faceViolations, { noFace: 0, multi: 0 }) : { noFace: 0, multi: 0 },
    showResult: dto.showResult, isFinalExam: dto.finalExam, timeUsed: dto.timeUsedSeconds,
    certificateIssued: dto.certificateIssued, certId: dto.certId, certIssuedDate: dto.certIssuedDate,
    studentId: dto.studentId, studentName: dto.studentName,
    // The backend includes these on every response except GET /results/{id}/certificate
    // (includeSnapshot=true elsewhere) — parse them when present rather than assuming empty.
    mcqQ: [], codingP: [], sqlP: [], webP: [],
    mcqAnswers: dto.mcqAnswersSnapshot ? safeParse<Record<string, number>>(dto.mcqAnswersSnapshot, {}) : {},
    reviews: dto.reviewsSnapshot ? safeParse<string[]>(dto.reviewsSnapshot, []) : [],
    submittedAt: dto.submittedAt || undefined,
  };
}

function safeParse<T>(json: string, fallback: T): T {
  try { return JSON.parse(json) as T; } catch { return fallback; }
}
