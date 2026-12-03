import type { MCQQuestion } from '../types';

export const fmtTime = (s: number): string =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const byType = <T extends { type: string }>(allQ: T[], t: string): T[] => allQ.filter(q => q.type === t);

export interface AccessCheck {
  ok: boolean;
  status: 'open' | 'upcoming' | 'closed';
  msg: string;
}

export const checkAccess = (e: { startTime?: string | Date | null; endTime?: string | Date | null }): AccessCheck => {
  if (!e.startTime || !e.endTime)
    return { ok: true, status: 'open', msg: 'No restriction' };

  const now = new Date();
  const start = e.startTime instanceof Date ? e.startTime : new Date(e.startTime);
  const end = e.endTime instanceof Date ? e.endTime : new Date(e.endTime);

  if (now < start)
    return {
      ok: false,
      status: 'upcoming',
      msg: `Opens at ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    };

  if (now > end)
    return {
      ok: false,
      status: 'closed',
      msg: `Closed at ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    };

  return {
    ok: true,
    status: 'open',
    msg: `Open until ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  };
}

export const gradeFor = (pct: number): string =>
  pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : 'F';

/**
 * Default password every newly-registered user (faculty/student) gets at
 * creation time, before they change it from the Profile / Change Password page.
 */
export const DEFAULT_PASSWORD = 'TestNexus@123';

/** Generates a short unique certificate id like TN-2026-K3J9F-A1F9. */
export const genCertId = (): string => {
  const y = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TN-${y}-${Date.now().toString(36).toUpperCase().slice(-5)}-${rand}`;
};

export interface SubjectBreakdownEntry {
  subj: string;
  correct: number;
  total: number;
  pct: number;
  level: 'strong' | 'moderate' | 'weak';
}

interface SubjectAnalysisRecord {
  mcqQ?: MCQQuestion[];
  mcqAnswers?: Record<string, number>;
}

/**
 * Analyse a set of completed exam attempts (records with mcqQ + mcqAnswers)
 * and bucket performance by subject/topic so a student, faculty or admin can
 * see which areas are strong vs. which need work.
 *
 * NOTE: on real (backend-fetched) exam history, `mcqQ` is always an empty
 * array — the per-question breakdown for a result only comes from
 * GET /results/{id}/analysis (see resultService.fetchResultAnalysis), not the
 * summary list this function was originally written against. Kept as-is
 * (behavior preserved) during this TypeScript migration; worth revisiting.
 */
export const analyzeBySubject = (records: SubjectAnalysisRecord[] = []): SubjectBreakdownEntry[] => {
  const bySubj: Record<string, { subj: string; correct: number; total: number }> = {};
  records.forEach(r => {
    const mcqQ = r.mcqQ || [];
    const answers = r.mcqAnswers || {};
    mcqQ.forEach(q => {
      const subj = q.subj || 'General';
      if (!bySubj[subj]) bySubj[subj] = { subj, correct: 0, total: 0 };
      bySubj[subj].total += 1;
      if (answers[q.id] === q.ans) bySubj[subj].correct += 1;
    });
  });
  return Object.values(bySubj)
    .map(s => {
      const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      const level: SubjectBreakdownEntry['level'] = pct >= 75 ? 'strong' : pct >= 50 ? 'moderate' : 'weak';
      return { ...s, pct, level };
    })
    .sort((a, b) => a.pct - b.pct);
};

interface ScoreCalcExam {
  mcqQ?: Array<{ id: number | string; marks: number; ans?: number }>;
  codingP?: Array<{ id: number | string; marks: number }>;
  sqlP?: Array<{ id: number | string; marks: number }>;
  webP?: Array<{ id: number | string; marks: number }>;
}

export interface ScoreCalcResult {
  mcqScore: number; mcqTotal: number;
  codeScore: number; codeTotal: number;
  sqlScore: number; sqlTotal: number;
  webScore: number; webTotal: number;
  total: number; grand: number; pct: number; grade: string;
}

export const scoreCalc = (
  exam: ScoreCalcExam,
  answers: Record<string, number>,
  codeState: Record<string, { submitted?: boolean }>,
  sqlSubmitted: Record<string, boolean>,
  webCode: Record<string, { submitted?: boolean }>,
): ScoreCalcResult => {
  const mcqQ = exam.mcqQ || [], codingP = exam.codingP || [],
    sqlP = exam.sqlP || [], webP = exam.webP || [];
  const mcqScore = mcqQ.reduce((s, q) => answers[q.id] === q.ans ? s + q.marks : s, 0);
  const mcqTotal = mcqQ.reduce((s, q) => s + q.marks, 0);
  const codeScore = codingP.filter(p => codeState[p.id]?.submitted).length * 8;
  const codeTotal = codingP.reduce((s, p) => s + p.marks, 0) || 0;
  const sqlScore = sqlP.filter(p => sqlSubmitted[p.id]).length * 9;
  const sqlTotal = sqlP.reduce((s, p) => s + p.marks, 0) || 0;
  const webScore = webP.filter(p => webCode[p.id]?.submitted).length * 8;
  const webTotal = webP.reduce((s, p) => s + p.marks, 0) || 0;
  const total = mcqScore + codeScore + sqlScore + webScore;
  const grand = (mcqTotal + codeTotal + sqlTotal + webTotal) || 1;
  const pct = Math.round((total / grand) * 100);
  return { mcqScore, mcqTotal, codeScore, codeTotal, sqlScore, sqlTotal, webScore, webTotal, total, grand, pct, grade: gradeFor(pct) };
};

/**
 * Safely extracts a human-readable message from a caught value. `catch (err)` types `err` as
 * `unknown`, and something thrown isn't guaranteed to be an `Error` instance (a string, a plain
 * object, etc. are all valid throw targets) — this checks rather than blindly asserting.
 */
export const getErrorMessage = (err: unknown, fallback = 'Something went wrong. Please try again.'): string => {
  if (err && typeof err === 'object') {
    if ('response' in err && err.response && typeof err.response === 'object') {
      const response = err.response as { data?: { error?: string; message?: string; }; };
      if (response.data?.error) { return response.data.error; }
      if (response.data?.message) { return response.data.message; }
    }
    if ('message' in err && typeof (err as { message?: unknown }).message === 'string') {
      return (err as { message: string }).message;
    }
  }
  if (typeof err === 'string') { return err; }
  return fallback;
};
