/**
 * Raw backend DTO shapes — the descriptive field names the Spring Boot API actually sends
 * (questionText, correctIndex, topic, difficulty...), before services/mappers.ts translates
 * them into this app's compact internal shape (see ../types/index.ts).
 */

export type BackendQuestionType = 'MCQ' | 'CODING' | 'SQL' | 'WEBDEV';
export type BackendExamStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'LIVE' | 'COMPLETED' | 'ARCHIVED';

/** One wide shape covering all four question types — the backend nulls out whichever fields don't apply. */
export interface QuestionDto {
  id: number;
  type: BackendQuestionType;
  topic: string;
  difficulty: string;
  marks: number;
  // MCQ
  questionText?: string;
  options?: string[];
  correctIndex?: number;
  // Coding / SQL / WebDev shared
  title?: string;
  problemStatement?: string;
  // Coding
  tags?: string[];
  examples?: Array<{ inp: string; out: string }>;
  constraints?: string[];
  testCases?: Array<{ inp: string; exp: string; hidden?: boolean }>;
  starterCode?: Record<string, string> | null;
  // SQL
  expectedOutput?: Array<Record<string, unknown>>;
  schemaInfo?: Record<string, Array<{ col: string; type: string }>>;
  seedDataSql?: string;
  // WebDev
  starterHtml?: string;
  criteria?: string[];
}

export interface ExamDto {
  id: number;
  title: string;
  description?: string;
  mode: string;
  duration: number;
  startTime?: string | null;
  endTime?: string | null;
  status: BackendExamStatus;
  showResult: boolean;
  showCertificate?: boolean;
  finalExam: boolean;
  randomizeQ: boolean;
  randomizeOpts: boolean;
  webcamEnabled: boolean;
  maxTabSwitches: number;
  lateJoinCapEnabled?: boolean;
  negativeMarking?: boolean;
  negativeMarkPercent?: number;
  passingMarks?: number;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  completedAt?: string | null;
  archivedAt?: string | null;
  cloneSourceExamId?: string | null;
  randomizeMcqCount?: number;
  randomizeCodingCount?: number;
  mcqQ?: QuestionDto[];
  codingP?: QuestionDto[];
  sqlP?: QuestionDto[];
  webP?: QuestionDto[];
  totalStudents?: number;
  createdById?: number;
  createdByName?: string;
  reviewedById?: number;
  reviewedByName?: string;
  approvedAt?: string;
  rejectReason?: string | null;
  submittedForApprovalAt?: string | null;
}

export interface ResultDto {
  id: number;
  examId: number;
  examTitle: string;
  mode: string;
  submittedAt?: string | null;
  mcqScore: number;
  codingScore: number;
  sqlScore: number;
  webScore: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  grade: string;
  passed: boolean;
  submitReason: string;
  tabSwitchCount: number;
  faceViolations?: string | null; // JSON-encoded { noFace, multi }
  showResult: boolean;
  finalExam: boolean;
  timeUsedSeconds: number;
  certificateIssued: boolean;
  certId?: string | null;
  certIssuedDate?: string | null;
  studentId: number;
  studentName: string;
  mcqAnswersSnapshot?: string | null; // JSON-encoded { [questionId]: selectedIndex }
  reviewsSnapshot?: string | null;    // JSON-encoded string[]
}
