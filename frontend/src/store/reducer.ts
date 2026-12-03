import { gradeFor, scoreCalc } from '../utils/helpers';
import { MAX_TABS } from '../utils/antiCheat';
import type {
  User, Exam, Question, MCQQuestion, ExamMode, ExamStatus, FaceViolations, ExamResultSummary, ResultAnalysis, ExamFormState,
} from '../types';

// ── App state shape ─────────────────────────────────────────────────────────
// Some action types below (ADD_EXAM, SAVE_DRAFT, START_EXAM, SUBMIT_EXAM, ADD_USER,
// APPROVE_EXAM, TOGGLE_RESULT, etc.) are unused in the real app — real flows dispatch a
// plain SET with data already fetched from the backend. Kept for type completeness.

export interface CodeStateEntry {
  submitted?: boolean;
  [lang: string]: string | boolean | undefined;
}

export interface WebCodeEntry {
  submitted?: boolean;
  html?: string;
  css?: string;
  js?: string;
}

export interface SqlRunResultLocal {
  rows: Array<Record<string, unknown>>;
  error: string | null;
}

/** Legacy locally-computed result record shape (SUBMIT_EXAM, dead code — see note above). */
export interface LegacyExamRecord {
  id: number;
  examId: number;
  examTitle: string;
  mode: ExamMode;
  date: string;
  time: string;
  pct: number;
  pass: boolean;
  grade: string;
  userName: string;
  showResult: boolean;
  isFinalExam: boolean;
  timeUsed: number;
  certificateIssued: boolean;
  certId: string | null;
  certIssuedDate: string | null;
  submitReason: string | null;
  tabCount: number;
  faceViolations: FaceViolations;
  mcqAnswers: Record<string, number>;
  reviews: string[];
  [key: string]: unknown;
}

export interface AppState {
  screen: 'auth' | 'app' | 'exam';
  role: 'student' | 'faculty' | 'superadmin';
  userName: string;
  userEmail: string;
  currentUser: User | null;
  page: string;
  theme: 'light' | 'dark';

  allQ: Question[];
  exams: Exam[];
  searchQ: string;
  qTab: string;
  searchS: string;

  users: User[];
  addUserModal: string | null;
  deleteUserId: number | null;

  bulkUserRole: string | null;
  bulkUserResult: unknown;

  adminInfo: Partial<User> | null;
  adminPwOk: boolean;
  editAdmin: boolean;

  modal: string | null;
  deleteExamId: number | null;
  examForm: ExamFormState | null;
  bulkExamId: number | null;
  editExamId: number | null;
  rejectExamId: number | null;

  activeExam: Exam | null;
  examPhase: string;

  mcqAnswers: Record<string, number>;
  reviews: string[];
  mcqCur: number;

  codeState: Record<string, CodeStateEntry>;
  sqlAnswers: Record<string, string>;
  sqlSubmitted: Record<string, boolean>;
  sqlResults: Record<string, SqlRunResultLocal>;

  webCode: Record<string, WebCodeEntry>;
  webTab: string;
  cIdx: number; sIdx: number; wIdx: number;
  codeLang: string;
  codeTestResults: Record<string, string[]>;
  timeLeft: number;
  /** Seconds remaining at the moment the exam attempt started — used to compute
   * timeUsedSeconds at submission (elapsed = examStartRemaining - timeLeft). */
  examStartRemaining: number | null;
  tabCount: number;
  submitReason: string | null;
  faceViolations: FaceViolations;

  examHistory: ExamResultSummary[];
  /** Set right after a real submitExamAttempt() call resolves — the just-submitted result. */
  lastResult: ExamResultSummary | null;
  /** Real backend-computed analysis (GET /results/{id}/analysis), fetched right after submit. */
  lastAnalysis: ResultAnalysis | null;
  viewingResult: unknown;
  /** Set when navigating to "My Analysis" from the post-submit result screen, so that page
   * can auto-expand the just-submitted exam's row. */
  selectedResultId: number | null;

  adminViewExamId: number | null;
  adminViewStudentResult: number | null;

  fbRatings: Record<string, number>;
  fbChecks: Record<string, string[]>;
  fbComment: string;
  fbDone: boolean;

  certData: unknown;
  pendingStripMsg: string | null;

  [key: string]: unknown; // tolerate ad-hoc fields set via SET until every page is migrated
}

export const INIT_STATE: AppState = {
  screen: 'auth', role: 'student', userName: '', userEmail: '', currentUser: null, page: 'dashboard',
  theme: 'light',
  allQ: [], exams: [], searchQ: '', qTab: 'mcq', searchS: '',
  users: [], addUserModal: null, deleteUserId: null,
  bulkUserRole: null, bulkUserResult: null,
  adminInfo: null, adminPwOk: false, editAdmin: false,
  modal: null, deleteExamId: null, examForm: null, bulkExamId: null, editExamId: null,
  rejectExamId: null,
  activeExam: null, examPhase: 'instructions',
  mcqAnswers: {}, reviews: [], mcqCur: 0,
  codeState: {}, sqlAnswers: {}, sqlSubmitted: {}, sqlResults: {},
  webCode: {}, webTab: 'html', cIdx: 0, sIdx: 0, wIdx: 0, codeLang: 'python',
  codeTestResults: {}, timeLeft: 0, examStartRemaining: null, tabCount: 0, submitReason: null,
  faceViolations: { noFace: 0, multi: 0 },
  examHistory: [], lastResult: null, lastAnalysis: null, viewingResult: null, selectedResultId: null,
  adminViewExamId: null, adminViewStudentResult: null,
  fbRatings: {}, fbChecks: {}, fbComment: '', fbDone: false,
  certData: null, pendingStripMsg: null,
};

// ── Actions ──────────────────────────────────────────────────────────────────
// Covers every action type dispatched anywhere in the app, including unused ones.

export type Action =
  | { type: 'SET'; payload: Partial<AppState> }
  | { type: 'LOGIN'; name: string; email?: string; role: AppState['role']; user?: User }
  | { type: 'LOGOUT' }
  | { type: 'GOTO_PAGE'; page: string }
  | { type: 'ADD_Q'; q: Question }
  | { type: 'EDIT_Q'; q: Question }
  | { type: 'DEL_Q'; id: number | string }
  | { type: 'ADD_EXAM'; exam: Exam }
  | { type: 'SAVE_DRAFT'; exam: Exam }
  | { type: 'UPDATE_EXAM'; exam: Exam }
  | { type: 'SUBMIT_FOR_APPROVAL'; id: number }
  | { type: 'BULK_ADD_MCQ'; examId: number; questions: MCQQuestion[] }
  | { type: 'DEL_EXAM'; id: number }
  | { type: 'CLOSE_EXAM'; id: number }
  | { type: 'OPEN_EXAM'; id: number }
  | { type: 'START_EXAM'; exam: Exam }
  | { type: 'ANSWER_MCQ'; qid: string | number; idx: number }
  | { type: 'TOGGLE_REVIEW'; id: string }
  | { type: 'SUBMIT_EXAM'; reason: string }
  | { type: 'TAB_SWITCH' }
  | { type: 'CLEAR_STRIP' }
  | { type: 'FACE_VIOLATION'; kind: keyof FaceViolations }
  | { type: 'SET_CODE'; probId: string | number; lang: string; val: string }
  | { type: 'SUBMIT_CODE'; probId: string | number }
  | { type: 'SET_SQL'; probId: string | number; val: string }
  | { type: 'SUBMIT_SQL'; probId: string | number }
  | { type: 'SET_SQL_RESULT'; probId: string | number; result: SqlRunResultLocal }
  | { type: 'SET_WEB_CODE'; probId: string | number; tab: 'html' | 'css' | 'js'; val: string }
  | { type: 'SUBMIT_WEB'; probId: string | number }
  | { type: 'SET_TEST_RESULTS'; probId: string | number; results: string[] }
  | { type: 'TOGGLE_FB_CHECK'; key: string; opt: string }
  | { type: 'TOGGLE_EXAM_Q'; field: 'mcqIds' | 'codingIds' | 'sqlIds' | 'webIds'; id: number }
  | { type: 'ADD_USER'; user: User }
  | { type: 'BULK_ADD_USERS'; users: User[] }
  | { type: 'DELETE_USER'; id: number }
  | { type: 'SET_EDIT_PERMISSION'; role: User['role']; ids?: number[] | null; canEdit: boolean }
  | { type: 'UPDATE_USER'; id: number; updates: Partial<User> }
  | { type: 'APPROVE_EXAM'; id: number; reviewedBy?: string }
  | { type: 'REJECT_EXAM'; id: number; reason?: string; reviewedBy?: string }
  | { type: 'ISSUE_CERTIFICATE'; examId: number; resultIndex: number; certId: string }
  | { type: 'TOGGLE_RESULT'; id: number };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET': return { ...state, ...action.payload };
    case 'LOGIN': return {
      ...state, screen: 'app', userName: action.name, userEmail: action.email || '', role: action.role, page: 'dashboard',
      currentUser: action.user || null,
      adminInfo: action.user || { name: action.name, email: action.email || 'admin@testnexus.com', phone: '+91 9876500000', institute: 'TestNexus Institute' } as Partial<User>,
    };
    case 'LOGOUT': {
      try { localStorage.removeItem('testnexus_codeState'); localStorage.removeItem('testnexus_webCode'); } catch { /* ignore */ }
      return { ...INIT_STATE, allQ: state.allQ, exams: state.exams, users: state.users, theme: state.theme };
    }
    case 'GOTO_PAGE': return { ...state, page: action.page, adminViewExamId: null, adminViewStudentResult: null, viewingResult: null };
    case 'ADD_Q': return { ...state, allQ: [...state.allQ, action.q], modal: null };
    case 'EDIT_Q': return { ...state, allQ: state.allQ.map(q => String(q.id) === String(action.q.id) ? action.q : q), modal: null };
    case 'DEL_Q': return { ...state, allQ: state.allQ.filter(q => String(q.id) !== String(action.id)) };
    case 'ADD_EXAM': return { ...state, exams: [...state.exams, action.exam], modal: null, examForm: null };
    case 'SAVE_DRAFT': return { ...state, exams: [...state.exams, { ...action.exam, status: 'draft' as ExamStatus }], modal: null, examForm: null };
    case 'UPDATE_EXAM': return { ...state, exams: state.exams.map(e => e.id === action.exam.id ? { ...action.exam } : e), modal: null, editExamId: null };
    case 'SUBMIT_FOR_APPROVAL': return { ...state, exams: state.exams.map(e => e.id === action.id ? { ...e, status: 'pending_approval' as ExamStatus } : e) };
    case 'BULK_ADD_MCQ': {
      const qs = action.questions || [];
      if (!qs.length) return state;
      return {
        ...state,
        allQ: [...state.allQ, ...qs],
        exams: state.exams.map(ex =>
          ex.id === action.examId ? { ...ex, mcqQ: [...(ex.mcqQ || []), ...qs] } : ex,
        ),
      };
    }
    case 'DEL_EXAM': return { ...state, exams: state.exams.filter(e => e.id !== action.id), deleteExamId: null };
    case 'CLOSE_EXAM': return { ...state, exams: state.exams.map(e => e.id === action.id ? { ...e, status: 'closed' as ExamStatus } : e) };
    case 'OPEN_EXAM': return { ...state, exams: state.exams.map(e => e.id === action.id ? { ...e, status: 'active' as ExamStatus } : e) };
    case 'START_EXAM': {
      let restoredCodeState: Record<string, CodeStateEntry> = {};
      let restoredWebCode: Record<string, WebCodeEntry> = {};
      try { restoredCodeState = JSON.parse(localStorage.getItem('testnexus_codeState') || '{}'); } catch { /* ignore */ }
      try { restoredWebCode = JSON.parse(localStorage.getItem('testnexus_webCode') || '{}'); } catch { /* ignore */ }
      const exam = action.exam;
      return {
        ...state, screen: 'exam', activeExam: exam, examPhase: 'instructions',
        mcqAnswers: {}, reviews: [], mcqCur: 0, codeState: restoredCodeState, sqlAnswers: {},
        sqlSubmitted: {}, sqlResults: {}, webCode: restoredWebCode, webTab: 'html',
        cIdx: 0, sIdx: 0, wIdx: 0, codeLang: 'python', codeTestResults: {},
        timeLeft: (exam.duration || 75) * 60, examStartRemaining: (exam.duration || 75) * 60, tabCount: 0, submitReason: null,
        faceViolations: { noFace: 0, multi: 0 }, certData: null, fbDone: false,
        fbRatings: {}, fbChecks: {}, fbComment: '', pendingStripMsg: null,
      };
    }
    case 'ANSWER_MCQ': return { ...state, mcqAnswers: { ...state.mcqAnswers, [action.qid]: action.idx } };
    case 'TOGGLE_REVIEW': {
      const r = state.reviews;
      return { ...state, reviews: r.includes(action.id) ? r.filter(x => x !== action.id) : [...r, action.id] };
    }
    case 'SUBMIT_EXAM': {
      const e = state.activeExam;
      if (!e) return state;
      const sc = scoreCalc(e, state.mcqAnswers, state.codeState, state.sqlSubmitted, state.webCode);
      const record: LegacyExamRecord = {
        id: Date.now(), examId: e.id, examTitle: e.title, mode: e.mode,
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        ...sc, pass: sc.pct >= 60, grade: gradeFor(sc.pct),
        mcqAnswers: { ...state.mcqAnswers }, reviews: [...state.reviews],
        mcqQ: [...(e.mcqQ || [])], codingP: [...(e.codingP || [])],
        sqlP: [...(e.sqlP || [])], webP: [...(e.webP || [])],
        codeState: JSON.parse(JSON.stringify(state.codeState)),
        sqlSubmitted: { ...state.sqlSubmitted }, webCode: JSON.parse(JSON.stringify(state.webCode)),
        submitReason: action.reason, tabCount: state.tabCount,
        faceViolations: { ...state.faceViolations },
        showResult: e.showResult, isFinalExam: !!e.isFinalExam, userName: state.userName,
        timeUsed: (e.duration || 75) * 60 - state.timeLeft,
        certificateIssued: false, certId: null, certIssuedDate: null,
      };
      try { localStorage.removeItem('testnexus_codeState'); localStorage.removeItem('testnexus_webCode'); } catch { /* ignore */ }
      const updatedExams = state.exams.map(ex =>
        ex.id === e.id ? { ...ex, allResults: [...(ex.allResults || []), record] } as unknown as Exam : ex,
      );
      return { ...state, examPhase: 'result', submitReason: action.reason, examHistory: [record as unknown as ExamResultSummary, ...state.examHistory], exams: updatedExams };
    }
    case 'TAB_SWITCH': {
      const next = state.tabCount + 1;
      return { ...state, tabCount: next, pendingStripMsg: next < MAX_TABS ? `⚠️ Tab switch #${next}! ${MAX_TABS - next} warning(s) left.` : null };
    }
    case 'CLEAR_STRIP': return { ...state, pendingStripMsg: null };
    case 'FACE_VIOLATION': {
      const fv = { ...state.faceViolations, [action.kind]: state.faceViolations[action.kind] + 1 };
      return { ...state, faceViolations: fv };
    }
    case 'SET_CODE': {
      const cs = state.codeState[action.probId] || {};
      const newCodeState = { ...state.codeState, [action.probId]: { ...cs, [action.lang]: action.val } };
      try { localStorage.setItem('testnexus_codeState', JSON.stringify(newCodeState)); } catch { /* ignore */ }
      return { ...state, codeState: newCodeState };
    }
    case 'SUBMIT_CODE': {
      const cs = state.codeState[action.probId] || {};
      const newCodeState = { ...state.codeState, [action.probId]: { ...cs, submitted: true, lang: state.codeLang } };
      try { localStorage.setItem('testnexus_codeState', JSON.stringify(newCodeState)); } catch { /* ignore */ }
      return { ...state, codeState: newCodeState };
    }
    case 'SET_SQL': return { ...state, sqlAnswers: { ...state.sqlAnswers, [action.probId]: action.val } };
    case 'SUBMIT_SQL': return { ...state, sqlSubmitted: { ...state.sqlSubmitted, [action.probId]: true } };
    case 'SET_SQL_RESULT': return { ...state, sqlResults: { ...state.sqlResults, [action.probId]: action.result } };
    case 'SET_WEB_CODE': {
      const wc = state.webCode[action.probId] || {};
      const newWebCode = { ...state.webCode, [action.probId]: { ...wc, [action.tab]: action.val } };
      try { localStorage.setItem('testnexus_webCode', JSON.stringify(newWebCode)); } catch { /* ignore */ }
      return { ...state, webCode: newWebCode };
    }
    case 'SUBMIT_WEB': {
      const wc = state.webCode[action.probId] || {};
      const newWebCode = { ...state.webCode, [action.probId]: { ...wc, submitted: true } };
      try { localStorage.setItem('testnexus_webCode', JSON.stringify(newWebCode)); } catch { /* ignore */ }
      return { ...state, webCode: newWebCode };
    }
    case 'SET_TEST_RESULTS': return { ...state, codeTestResults: { ...state.codeTestResults, [action.probId]: action.results } };
    case 'TOGGLE_FB_CHECK': {
      const cur = state.fbChecks[action.key] || [];
      return { ...state, fbChecks: { ...state.fbChecks, [action.key]: cur.includes(action.opt) ? cur.filter(x => x !== action.opt) : [...cur, action.opt] } };
    }
    case 'TOGGLE_EXAM_Q': {
      if (!state.examForm) return state;
      const arr = state.examForm[action.field];
      return { ...state, examForm: { ...state.examForm, [action.field]: arr.includes(action.id) ? arr.filter(x => x !== action.id) : [...arr, action.id] } };
    }
    case 'ADD_USER': return { ...state, users: [...state.users, action.user], addUserModal: null };
    case 'BULK_ADD_USERS': return { ...state, users: [...state.users, ...(action.users || [])], bulkUserResult: null, bulkUserRole: null };
    case 'DELETE_USER': return { ...state, users: state.users.filter(u => u.id !== action.id), deleteUserId: null };
    case 'SET_EDIT_PERMISSION': {
      // action.role / action.ids: apply to a specific set of ids, or every user with this role if ids is omitted.
      const idSet = action.ids ? new Set(action.ids) : null;
      return {
        ...state,
        users: state.users.map(u =>
          u.role === action.role && (!idSet || idSet.has(u.id)) ? { ...u, canEditProfile: !!action.canEdit } : u,
        ),
        currentUser: state.currentUser && state.currentUser.role === action.role && (!idSet || idSet.has(state.currentUser.id))
          ? { ...state.currentUser, canEditProfile: !!action.canEdit }
          : state.currentUser,
      };
    }
    case 'UPDATE_USER': return {
      ...state,
      users: state.users.map(u => u.id === action.id ? { ...u, ...action.updates } : u),
      currentUser: state.currentUser && state.currentUser.id === action.id ? { ...state.currentUser, ...action.updates } : state.currentUser,
    };
    case 'APPROVE_EXAM': return { ...state, exams: state.exams.map(e => e.id === action.id ? { ...e, status: 'active' as ExamStatus, approvedAt: new Date().toISOString(), rejectReason: null, reviewedBy: action.reviewedBy || e.reviewedBy } : e) };
    case 'REJECT_EXAM': return { ...state, exams: state.exams.map(e => e.id === action.id ? { ...e, status: 'rejected' as ExamStatus, rejectReason: action.reason || 'Not approved', reviewedBy: action.reviewedBy || e.reviewedBy } : e), rejectExamId: null };
    case 'ISSUE_CERTIFICATE': {
      const updatedExams = state.exams.map(e => {
        if (e.id !== action.examId) return e;
        const allResults = (e.allResults as unknown as LegacyExamRecord[] || []).map((r, i) =>
          i === action.resultIndex ? { ...r, certificateIssued: true, certId: action.certId, certIssuedDate: new Date().toISOString() } : r,
        );
        return { ...e, allResults } as unknown as Exam;
      });
      const targetExam = state.exams.find(e => e.id === action.examId);
      const targetResult = (targetExam?.allResults as unknown as LegacyExamRecord[] | undefined)?.[action.resultIndex];
      const updatedHistory = targetResult
        ? state.examHistory.map(h =>
            h.examId === action.examId && h.studentName === targetResult.userName
              ? { ...h, certificateIssued: true, certId: action.certId, certIssuedDate: new Date().toISOString() }
              : h,
          )
        : state.examHistory;
      return { ...state, exams: updatedExams, examHistory: updatedHistory };
    }
    case 'TOGGLE_RESULT': {
      const updatedExams = state.exams.map(e =>
        e.id === action.id ? { ...e, showResult: !e.showResult } : e,
      );
      const updatedHistory = state.examHistory.map(h =>
        h.examId === action.id ? { ...h, showResult: !h.showResult } : h,
      );
      return { ...state, exams: updatedExams, examHistory: updatedHistory };
    }
    default: return state;
  }
}
