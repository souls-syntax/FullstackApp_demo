/**
 * Not used anywhere in the app — grading is server-side (see GradingService.java).
 */
import { gradeFor } from './helpers';

interface GradableQuestion {
  id: number | string;
  marks: number;
  ans?: number;
}

export interface MCQGradeResult {
  correct: number; wrong: number; skipped: number;
  score: number; maxScore: number; pct: number; grade: string;
}

export const gradeMCQ = (questions: GradableQuestion[], answers: Record<string, number>): MCQGradeResult => {
  let correct = 0, wrong = 0, skipped = 0, score = 0, maxScore = 0;
  questions.forEach(q => {
    maxScore += q.marks;
    if (answers[q.id] === undefined) { skipped++; return; }
    if (answers[q.id] === q.ans) { correct++; score += q.marks; }
    else wrong++;
  });
  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return { correct, wrong, skipped, score, maxScore, pct, grade: gradeFor(pct) };
};

export interface CodingGradeResult {
  submitted: number; total: number; score: number; maxScore: number;
}

export const gradeCoding = (
  codeState: Record<string, { submitted?: boolean }>,
  problems: GradableQuestion[],
): CodingGradeResult => {
  const submitted = problems.filter(p => codeState[p.id]?.submitted).length;
  const total = problems.reduce((s, p) => s + p.marks, 0);
  const score = submitted * 8;
  return { submitted, total: problems.length, score, maxScore: total };
};

interface GradableExam {
  mcqQ?: GradableQuestion[];
  codingP?: GradableQuestion[];
  sqlP?: GradableQuestion[];
  webP?: GradableQuestion[];
}

export const gradeExam = (
  exam: GradableExam,
  mcqAnswers: Record<string, number>,
  codeState: Record<string, { submitted?: boolean }>,
  sqlSubmitted: Record<string, boolean>,
  webCode: Record<string, { submitted?: boolean }>,
) => {
  const mcq = gradeMCQ(exam.mcqQ || [], mcqAnswers);
  const code = gradeCoding(codeState, exam.codingP || []);
  const sqlScore = (exam.sqlP || []).filter(p => sqlSubmitted[p.id]).length * 9;
  const sqlMax = (exam.sqlP || []).reduce((s, p) => s + p.marks, 0);
  const webScore = (exam.webP || []).filter(p => webCode[p.id]?.submitted).length * 8;
  const webMax = (exam.webP || []).reduce((s, p) => s + p.marks, 0);
  const total = mcq.score + code.score + sqlScore + webScore;
  const maxTotal = mcq.maxScore + code.maxScore + sqlMax + webMax || 1;
  const pct = Math.round((total / maxTotal) * 100);
  return { mcq, code, sqlScore, sqlMax, webScore, webMax, total, maxTotal, pct, grade: gradeFor(pct), pass: pct >= 60 };
};
