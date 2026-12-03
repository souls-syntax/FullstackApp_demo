/**
 * Core domain types — the frontend's compact internal shape (q/ans/subj etc).
 * See services/mappers.ts for translation to/from the backend's DTO field names.
 * Raw backend DTO shapes live in ./dto.ts.
 */

export type Role = 'superadmin' | 'faculty' | 'student';

export type AccountStatus = 'ACTIVE' | 'INACTIVE';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  status: AccountStatus;
  mustChangePassword: boolean;
  canEditProfile: boolean;
  dept?: string;
  subject?: string;
  rollNo?: string;
  branch?: string;
  year?: string;
  roll?: string;
  institute?: string;
  phone?: string;
}

// ── Questions ────────────────────────────────────────────────────────────────

export type QuestionType = 'mcq' | 'coding' | 'sql' | 'webdev';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface QuestionBase {
  id: number;
  type: QuestionType;
  subj: string;
  diff: Difficulty;
  marks: number;
}

export interface MCQQuestion extends QuestionBase {
  type: 'mcq';
  q: string;
  opts: string[];
  /** Correct option index. Stripped/absent on every student-facing response before submission. */
  ans?: number;
}

export interface TestCase {
  inp: string;
  exp: string;
  hidden?: boolean;
}

export interface CodeExample {
  inp: string;
  out: string;
}

export interface CodingQuestion extends QuestionBase {
  type: 'coding';
  title: string;
  desc: string;
  tags: string[];
  examples: CodeExample[];
  constraints: string[];
  tests: TestCase[];
  starterCode?: Record<string, string> | null;
}

export interface SchemaColumn {
  col: string;
  type: string;
}

export interface SqlQuestion extends QuestionBase {
  type: 'sql';
  title: string;
  desc: string;
  /** Column metadata shown to students as a reference — not used for execution. */
  schema: Record<string, SchemaColumn[]>;
  /** Faculty-authored CREATE TABLE + INSERT statements that build the real H2 sandbox. */
  seedDataSql: string;
  /** The model query's correct result — an array of row objects. */
  expectedOutput: Array<Record<string, unknown>>;
}

export interface WebDevQuestion extends QuestionBase {
  type: 'webdev';
  title: string;
  desc: string;
  starterHtml: string;
  criteria: string[];
}

export type Question = MCQQuestion | CodingQuestion | SqlQuestion | WebDevQuestion;

// ── Exams ────────────────────────────────────────────────────────────────────

export type ExamMode = 'mcq' | 'coding' | 'sql' | 'webdev' | 'both' | 'all';
export type ExamStatus = 'draft' | 'pending_approval' | 'active' | 'rejected' | 'closed';

/** Draft shape held in AppState.examForm while creating/editing an exam in ExamConfig. */
export interface ExamFormState {
  title: string; mode: ExamMode; duration: number; date: string; startTime: string; endTime: string;
  instructions: string; showResult: boolean; isFinalExam: boolean; webcamEnabled: boolean; maxTabSwitches: number;
  randomizeQ: boolean; randomizeOpts: boolean;
  negativeMarking?: boolean; negativeMarkPercent?: number; passingMarks?: number;
  scheduledAt?: string;
  mcqIds: number[]; codingIds: number[]; sqlIds: number[]; webIds: number[];
}

export interface Exam {
  id: number;
  title: string;
  description?: string;
  mode: ExamMode;
  duration: number; // minutes
  date?: string;
  startTime?: string | null;
  endTime?: string | null;
  status: ExamStatus;
  showResult: boolean;
  showCertificate?: boolean;
  isFinalExam: boolean;
  webcamEnabled: boolean;
  maxTabSwitches: number;
  lateJoinCapEnabled?: boolean;
  randomizeQ: boolean;
  randomizeOpts: boolean;
  randomizeMcqCount?: number;
  randomizeCodingCount?: number;
  negativeMarking?: boolean;
  negativeMarkPercent?: number;
  passingMarks?: number;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  completedAt?: string | null;
  archivedAt?: string | null;
  cloneSourceExamId?: string | null;
  submittedForApprovalAt?: string | null,
  rejectReason?: string | null;
  /** Not a stored backend field — kept optional for ExamApprovals.jsx compatibility. */
  instructions?: string;
  mcqQ: MCQQuestion[];
  codingP: CodingQuestion[];
  sqlP: SqlQuestion[];
  webP: WebDevQuestion[];
  totalStudents?: number;
  createdById?: number;
  createdBy?: string;
  reviewedById?: number;
  reviewedBy?: string;
  approvedAt?: string;
  /** Per-exam results are fetched separately via GET /api/results/exam/{id}. */
  allResults: never[];
}

// ── Exam attempt / submission ───────────────────────────────────────────────

export interface FaceViolations {
  noFace: number;
  multi: number;
}

export interface CodeResultSummary {
  passed: number;
  total: number;
  lang: string;
  sourceCode: string;
  languageId: number;
}

export interface WebDevResult {
  html: string;
  css: string;
  js: string;
  submitted: boolean;
}

/** Payload sent to POST /exams/{id}/submit — see DOCUMENTATION.md §5. */
export interface SubmitPayload {
  mcqAnswers: Record<string, number>;
  codeResults: Record<string, CodeResultSummary>;
  /** Actual query text per SQL question — the server re-executes and grades this itself. */
  sqlQueries: Record<string, string>;
  webResults: Record<string, WebDevResult>;
  submitReason: 'manual' | 'time' | 'tabLimit';
  tabSwitchCount: number;
  faceViolations: FaceViolations;
  timeUsedSeconds: number;
  reviewedQuestionIds: string[];
  answerSnapshot: string;
}

// ── Results ──────────────────────────────────────────────────────────────────

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface ExamResultSummary {
  id: number;
  examId: number;
  examTitle: string;
  mode: ExamMode;
  date: string;
  time: string;
  mcqScore: number;
  codeScore: number;
  sqlScore: number;
  webScore: number;
  total: number;
  maxTotal: number;
  pct: number;
  grade: Grade;
  pass: boolean;
  submitReason: string;
  tabCount: number;
  faceViolations: FaceViolations;
  showResult: boolean;
  isFinalExam: boolean;
  timeUsed: number;
  certificateIssued: boolean;
  certId?: string | null;
  certIssuedDate?: string | null;
  studentId: number;
  studentName: string;
  submittedAt?: string | null;
  /** Only populated when the backend includes a snapshot (see mappers.ts). */
  mcqAnswers: Record<string, number>;
  reviews: string[];
  /** Full per-question breakdown comes from GET /results/{id}/analysis instead. */
  mcqQ: never[];
  codingP: never[];
  sqlP: never[];
  webP: never[];
}

export interface QuestionAnalytics {
  questionId: number;
  correct: number;
  wrong: number;
  skipped: number;
  percentage: number;
}

export interface ExamAnalytics {
  examId: number;
  examTitle?: string;
  totalSubmissions: number;
  passCount: number;
  failCount: number;
  averagePercentage: number;
  passRate: number;
  highestScore: number;
  lowestScore: number;
}

export interface RecentSubmission {
  resultId: number; studentName: string; examTitle: string;
  percentage: number; passed: boolean; grade: string;
}

export interface DashboardStats {
  totalExams: number; totalStudents: number; totalSubmissions: number;
  overallPassRate: number; recentSubmissions: RecentSubmission[];
}

export interface StudentResultRow {
  studentId: number; studentName: string; totalScore: number; maxScore: number;
  percentage: number; grade: string; passed: boolean; tabSwitches: number;
  submitReason: string; submittedAt: string;
}

/** The richer, per-exam analytics shape (analyticsService.fetchExamAnalyticsFull) —
 * distinct from the lighter ExamAnalytics above (resultService.fetchExamAnalytics). */
export interface FullExamAnalytics {
  examId: number; examTitle: string; totalSubmissions: number;
  passCount: number; failCount: number; passRate: number;
  averagePercentage: number; highestScore: number; lowestScore: number;
  gradeDistribution: Record<string, number>;
  scoreHistogram: Record<string, number>;
  averageTabSwitches: number; suspiciousSubmissions: number;
  totalTabSwitchEvents: number; totalFaceViolations: number;
  studentResults: StudentResultRow[];
  questionAnalytics: QuestionAnalytics[];
}

// ── Full "My Analysis" breakdown (GET /results/{id}/analysis) ──────────────
// Mirrors the backend's ResultAnalysisDto.Response.

export interface ResultAnalysisSummary {
  examTitle: string; mode: string; submittedAt: string;
  totalQuestions: number; maxMarks: number; passMarks: number;
  submitReason: string; isFinalExam: boolean; passed: boolean;
}

export interface ResultAnalysisOverall {
  correct: number; wrong: number; skipped: number;
  accuracyPct: number; timeUsedSeconds: number;
  grade: string; percentage: number;
  rank?: number; totalStudents?: number; percentile?: number;
  branchRank?: number; branchTotal?: number;
}

export interface SubjectBreakdown {
  subject: string; total: number; correct: number; wrong: number; skipped: number;
  accuracyPct: number; marks: number; totalMarks: number; estimatedTimeSeconds: number;
}

export interface DifficultyBreakdown {
  difficulty: string; total: number; correct: number; wrong: number; skipped: number; accuracyPct: number;
}

export interface QuestionTime {
  questionId: number; index: number; seconds: number; status: 'correct' | 'wrong' | 'skipped';
}

export interface TimeManagement {
  allowedSeconds: number; usedSeconds: number; savedSeconds: number; avgPerQuestionSeconds: number;
  perQuestion: QuestionTime[];
}

export interface Insights {
  strengths: string[]; weaknesses: string[]; timeInsights: string[]; recommendations: string[];
}

export interface Comparison {
  you: number; classAverage?: number; topPerformer?: number; vsClassAverage?: number; vsTopPerformer?: number;
}

export interface QuestionReview {
  questionId: number; index: number; questionText: string;
  options: string[]; correctIndex?: number; selectedIndex?: number;
  status: 'correct' | 'wrong' | 'skipped';
  subject: string; difficulty: string; marks: number;
  timeSeconds?: number;
}

export interface ExamStatistics {
  appeared: number; passedCount: number; failedCount: number; passRate: number;
  classAveragePct: number; highestPct: number; lowestPct: number;
}

export interface ResultAnalysis {
  summary: ResultAnalysisSummary;
  overall: ResultAnalysisOverall;
  subjects: SubjectBreakdown[];
  difficulty: DifficultyBreakdown[];
  time: TimeManagement;
  insights: Insights;
  comparison: Comparison;
  questionReview: QuestionReview[];
  examStatistics: ExamStatistics;
}

// ── Generic API result shape ────────────────────────────────────────────────

/** Every service function that can fail returns this shape rather than throwing. */
// eslint-disable-next-line @typescript-eslint/ban-types
export type ApiResult<T extends object = {}> =
  | ({ success: true } & T)
  | { success: false; error: string };
