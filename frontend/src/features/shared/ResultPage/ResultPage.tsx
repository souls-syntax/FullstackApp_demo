import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { checkAccess } from '../../../utils/helpers';
import { DiffBadge, Badge } from '../../../components/Badge/Badge';
import { fetchExamResults, fetchResultAnalysis } from '../../../services/resultService';
import { fetchExamAnalyticsFull } from '../../../services/analyticsService';
import type { Exam, User, ExamResultSummary, ResultAnalysis, FullExamAnalytics } from '../../../types';
import type { Action } from '../../../store/reducer';
import { StatCard } from '@/components/ui';

type Dispatch = React.Dispatch<Action>;

/**
 * Faculty/Head Admin exam results dashboard. Fetches real per-exam results via
 * GET /api/results/exam/{id} and computes stats/pass-rate/student lookup from that.
 */
export default function ResultPage() {
  const { state, dispatch } = useAuth();
  const { exams, adminViewExamId, adminViewStudentResult, users } = state;
  const [resultsByExam, setResultsByExam] = useState<Record<number, ExamResultSummary[] | null>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const visibleExams = exams.filter(
    e => e.status === "active" || e.status === "closed"
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setLoadError('');
    Promise.all(visibleExams.map(e => fetchExamResults(e.id).then(rs => [e.id, rs] as const).catch(() => [e.id, null] as const)))
      .then(pairs => {
        if (cancelled) return;
        setResultsByExam(Object.fromEntries(pairs));
        if (pairs.some(([, rs]) => rs === null)) setLoadError('Some exams\u2019 results could not be loaded — showing what did load.');
        setLoading(false);
      });
    return () => { cancelled = true; };
    // Re-fetch when the exam list changes (created/deleted).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exams]);

  if (adminViewExamId !== null) {
    const exam = visibleExams.find(e => e.id === adminViewExamId);
    const results = resultsByExam[adminViewExamId] || [];
    if (exam) {
      if (adminViewStudentResult !== null) {
        const r = results[adminViewStudentResult];
        if (r) return <AdminStudentAnswerSheet exam={exam} r={r} dispatch={dispatch} />;
      }
      return <AdminExamDetail exam={exam} results={results} users={users} dispatch={dispatch} />;
    }
  }

  const visibleExamIds = new Set(
    visibleExams.map(e => e.id)
  );

  const allResults = Object.entries(resultsByExam).filter(([id]) => visibleExamIds.has(Number(id))).flatMap(([, results]) => results ?? []);
  const totalSubmissions = allResults.length;
  const passRate = totalSubmissions > 0 ? Math.round((allResults.filter(r => r.pass).length / totalSubmissions) * 100) : null;
  const avgScore = totalSubmissions > 0 ? Math.round(allResults.reduce((s, r) => s + r.pct, 0) / totalSubmissions) : null;

  return (
    <div>
      <div className="grid gap-3.5 mb-5 grid-cols-3">
        {([
          ['✅', 'Pass Rate', passRate !== null ? `${passRate}%` : '—', 'var(--ac3)'],
          ['📊', 'Avg Score', avgScore !== null ? `${avgScore}%` : '—', 'var(--ac)'],
          ['💻', 'Submissions', totalSubmissions, 'var(--ac2)'],
        ] as const).map(([i, l, v, c]) => (
          <StatCard key={l} icon={i} label={l} value={v} accent={c} />
        ))}
      </div>
      {loadError && <div className="text-[12.5px] text-danger mb-3.5">⚠️ {loadError}</div>}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between pb-4 border-b border-line"><div className="font-display text-[15px] font-bold text-secondary">📋 Exam-wise Results</div></div>
        {loading && <div className="text-center p-6 text-[13px] text-muted">Loading results…</div>}
        {!loading && visibleExams.length === 0 && <div className="text-center p-6 text-[13px] text-muted">No approved exams yet.</div>}
        {!loading && visibleExams.map(e => {
          const results = resultsByExam[e.id] || [];
          const passed = results.filter(r => r.pass).length;
          const avg = results.length > 0 ? Math.round(results.reduce((s, r) => s + r.pct, 0) / results.length) : null;
          const a = checkAccess(e);
          return (
            <div key={e.id} className="py-3.5 border-b border-line flex items-center gap-3.5">
              <div className="flex-1">
                <div className="font-semibold text-sm mb-0.75 text-foreground">{e.title}</div>
                <div className="text-xs text-muted">{e.mode.toUpperCase()} · {e.duration}min · {e.date || '—'}</div>
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  <Badge cls={e.status === 'closed' ? 'b-red' : a.ok ? 'b-green' : 'b-blue'}>{e.status === 'closed' ? 'Closed' : a.ok ? 'Live' : 'Upcoming'}</Badge>
                  <Badge cls="b-blue">{results.length} submissions</Badge>
                  {results.length > 0 && <Badge cls="b-green">{passed}/{results.length} passed</Badge>}
                  {avg !== null && <Badge cls="b-purple">Avg: {avg}%</Badge>}
                </div>
              </div>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={() => dispatch({ type: 'SET', payload: { adminViewExamId: e.id } })}>📊 View Results →</button>
            </div>
          );
        })}
      </div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">Registered Students — Latest Performance</div><button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary">⬇ Export</button></div>
        {loading ? (
          <div className="text-center p-6 text-[13px] text-muted">Loading results…</div>
        ) : (() => {
          const hasAttemptableExam = visibleExams.length > 0;
          const students = users.filter(u => u.role === 'student');
          if (students.length === 0) return <div className="text-center p-6 text-[13px] text-muted">No students registered yet.</div>;
          return (
            <div className="overflow-x-auto border border-line rounded-[10px]">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-surface-2">
                    <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Student</th>
                    <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Email</th>
                    <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Latest Exam</th>
                    <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Latest Score</th>
                    <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Certificate</th>
                    <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => {
                    // Matched by studentId, sorted by result id descending (most recent first).
                    const mine = allResults
                      .filter(r => r.studentId === s.id)
                      .sort(
                        (a, b) =>
                          (b.submittedAt ? new Date(b.submittedAt).getTime() : 0) -
                          (a.submittedAt ? new Date(a.submittedAt).getTime() : 0)
                      );
                    const latest = mine[0];
                    const hasCertificate = mine.some(r => r.certificateIssued);
                    return (
                      <tr key={s.id} className="hover:bg-[rgba(43,127,184,.03)]">
                        <td className="font-semibold px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{s.name}</td>
                        <td className="font-mono text-xs px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{s.email}</td>
                        <td className="font-semibold px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                          {latest ? (<><div className="font-medium">{latest.examTitle}</div><div className="text-xs text-muted">{latest.date}</div></>) : (<span className="text-xs text-muted">—</span>)}
                        </td>
                        <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{!hasAttemptableExam ? (<span className="text-xs text-muted">—</span>) : latest ? (<span className={`font-bold ${latest.pct >= 80 ? 'text-accent' : latest.pct >= 60 ? 'text-warning' : 'text-danger'}`} > {latest.pct}%</span>) : (<Badge cls="b-red">Not Attempted</Badge>)}</td>
                        <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{!hasAttemptableExam ? (<span className="text-xs text-muted">—</span>) : hasCertificate ? (<Badge cls="b-yellow">🏆 Issued</Badge>) : (<span className="text-xs text-muted">—</span>)}</td>
                        <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{!hasAttemptableExam ? (<span className="text-xs text-muted">—</span>) : latest ? (<Badge cls={latest.pass ? 'b-green' : 'b-red'}>{latest.pass ? 'PASS' : 'FAIL'}</Badge>) : (<Badge cls="b-red">Not Attempted</Badge>)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

function AdminExamDetail({ exam, results, users, dispatch }: { exam: Exam; results: ExamResultSummary[]; users: User[]; dispatch: Dispatch }) {
  const allStudents = (users || []).filter(u => u.role === 'student');
  const mcqQ = exam.mcqQ || [], codingP = exam.codingP || [], sqlP = exam.sqlP || [], webP = exam.webP || [];
  const attemptedIds = results.map(r => r.studentId);
  const canHaveAttempts = exam.status === "active" || exam.status === "closed";
  const notAttempted = canHaveAttempts ? allStudents.filter(s => !attemptedIds.includes(s.id)) : [];
  const passed = results.filter(r => r.pass).length;
  const avg = results.length > 0 ? Math.round(results.reduce((s, r) => s + r.pct, 0) / results.length) : 0;
  const [analytics, setAnalytics] = useState<FullExamAnalytics | null>(null);

  useEffect(() => {
    fetchExamAnalyticsFull(exam.id)
      .then(setAnalytics)
      .catch(console.error);
  }, [exam.id]);

  // Per-section max marks, computed from this exam's own question lists.
  const sumMarks = (qs: Array<{ marks?: number }>) => qs.reduce((s, q) => s + (q.marks || 1), 0);
  const mcqMax = sumMarks(mcqQ), codeMax = sumMarks(codingP), sqlMax = sumMarks(sqlP), webMax = sumMarks(webP);

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between gap-2.5 flex-wrap">
        <div className='flex items-center gap-2.5 flex-wrap'>
          <div className="font-display text-[15px] font-bold text-foreground">{exam.title}</div>
          <Badge cls={exam.status === 'closed' ? 'b-red' : 'b-green'}>{exam.status === 'closed' ? 'Closed' : 'Active'}</Badge>
        </div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={() => dispatch({ type: 'SET', payload: { adminViewExamId: null } })}>← Back</button>
      </div>
      <div className="grid gap-3.5 grid-cols-4 mb-3.5">
        {([['👥', 'Attempted', results.length, 'var(--ac)'], ['✅', 'Passed', passed, 'var(--ac3)'], ['📊', 'Avg Score', avg + '%', 'var(--ac2)'], ['❌', 'Not Attempted', notAttempted.length, 'var(--danger)']] as const).map(([i, l, v, c]) => (
          <StatCard key={l} icon={i} label={l} value={v} accent={c} />
        ))}
      </div>
      {results.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card"><div className="text-center p-7.5 text-muted text-[13px]">No students have completed this exam yet.</div></div>
      ) : (
        <div className="bg-surface border border-line rounded-2xl p-5 shadow-card mb-3.5">
          <div className="flex items-center justify-between mb-4"><div><div className="font-display text-[15px] font-bold text-secondary">Student Submissions</div><div className="text-[11.5px] text-muted mt-0.5">{results.length} total · {passed} passed</div></div><button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary">⬇ Export</button></div>
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Student</th>
                  <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Date</th>
                  {mcqQ.length > 0 && <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">MCQ</th>}
                  {codingP.length > 0 && <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Coding</th>}
                  {sqlP.length > 0 && <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">SQL</th>}
                  {webP.length > 0 && <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Web</th>}
                  <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Total</th>
                  <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Grade</th>
                  <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Flags</th>
                  <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Review</th>
                </tr>
              </thead>
              <tbody>{results.map((r, i) => (
                <tr key={r.id ?? i} className="hover:bg-[rgba(43,127,184,.03)]">
                  <td className="font-semibold px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{r.studentName || 'Student'}</td>
                  <td className="text-xs text-muted px-3.5 py-2.5 text-center text-[13px] border-t border-line">{r.date} {r.time}</td>
                  {mcqQ.length > 0 && <td className="font-bold px-3.5 py-2.5 text-center text-[13px] border-t border-line text-foreground">{r.mcqScore}/{mcqMax}</td>}
                  {codingP.length > 0 && <td className="font-bold px-3.5 py-2.5 text-center text-[13px] border-t border-line text-foreground">{r.codeScore}/{codeMax}</td>}
                  {sqlP.length > 0 && <td className="font-bold px-3.5 py-2.5 text-center text-[13px] border-t border-line text-foreground">{r.sqlScore}/{sqlMax}</td>}
                  {webP.length > 0 && <td className="font-bold px-3.5 py-2.5 text-center text-[13px] border-t border-line text-foreground">{r.webScore}/{webMax}</td>}
                  <td className='text-center'><span className={`font-display font-extrabold text-sm ${r.pct >= 80 ? 'text-accent' : r.pct >= 60 ? 'text-warning' : 'text-danger'}`}>{r.pct}%</span></td>
                  <td className='text-center'><Badge cls={r.pass ? 'b-green' : 'b-red'}>{r.grade}</Badge></td>
                  <td className="text-[11px] px-3.5 py-2.5 border-t border-line text-foreground text-center">
                    {r.submitReason === 'tabLimit' && <span className="text-danger">⚠️Tab </span>}
                    {r.tabCount > 0 && <span className="text-warning">🔀{r.tabCount} </span>}
                    {!r.submitReason && !r.tabCount && <span className="text-accent">Clean</span>}
                  </td>
                  <td className='text-center'>
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={() => dispatch({ type: 'SET', payload: { adminViewStudentResult: i } })}>👁 Review</button></td>
                </tr>
              ))}</tbody>
            </table></div>
        </div>
      )}
      {notAttempted.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div><div className="font-display text-[15px] font-bold text-secondary">❌ Not Attempted</div><div className="text-[11.5px] text-muted mt-0.5">{notAttempted.length} registered student{notAttempted.length !== 1 ? 's' : ''} did not attempt this exam</div></div>
            <Badge cls="b-red">{notAttempted.length}</Badge>
          </div>
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Student</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Email</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Status</th>
                </tr>
              </thead>
              <tbody>{notAttempted.map(s => (
                <tr key={s.id} className='hover:bg-[rgba(43,127,184,.03)]'>
                  <td className="font-semibold px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{s.name}</td>
                  <td className="text-xs text-muted font-mono px-3.5 py-2.5 text-[13px] border-t border-line">{s.email}</td>
                  <td><Badge cls="b-red">Not Attempted</Badge></td>
                </tr>
              ))}</tbody>
            </table></div>
        </div>
      )}
      {mcqQ.length > 0 && results.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="font-display text-[15px] font-bold text-secondary mb-3.5">📊 Question-wise Analysis</div>
          {mcqQ.map((q, qi) => {
            const total = results.length;
            const qa = analytics?.questionAnalytics?.find(
              x => x.questionId === q.id
            );
            const correct = qa?.correct ?? 0;
            const wrong = qa?.wrong ?? 0;
            const skipped = qa?.skipped ?? 0;
            const attempted = correct + wrong;
            const accuracy = qa?.percentage ?? 0;
            return (
              <div key={q.id} className="py-2.75 border-b border-line">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="text-[13px] font-semibold flex-1 mr-3.5 text-foreground">Q{qi + 1}: {q.q}</div>
                  <div className="flex gap-1.5 shrink-0"><DiffBadge d={q.diff} /><Badge cls={accuracy >= 60 ? 'b-green' : 'b-red'}>{correct}/{total} ({accuracy}%)</Badge></div>
                </div>
                <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                  <div style={{ height: '100%', width: `${accuracy}%`, background: accuracy >= 60 ? 'var(--ac3)' : 'var(--danger)', borderRadius: 99, transition: 'width .4s' }} />
                </div>
                <div className="text-[11px] text-accent mt-1">✓ Correct: {q.opts[q.ans ?? -1]}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AdminStudentAnswerSheet({ exam, r, dispatch }: { exam: Exam; r: ExamResultSummary; dispatch: Dispatch; }) {
  const [analysis, setAnalysis] = useState<ResultAnalysis | null>(null);

  useEffect(() => {
    fetchResultAnalysis(r.id).then(setAnalysis);
  }, [r.id]);

  if (!analysis) {
    return (
      <div className="p-8 text-center">
        Loading...
      </div>
    );
  }
  const mcqQ = analysis.questionReview;

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between gap-2.5 flex-wrap">
        <div className='flex items-center gap-2.5 flex-wrap'>
          <div className="font-display text-[15px] font-bold text-foreground">{r.studentName || 'Student'} — Answer Sheet</div>
          <Badge cls={r.pass ? 'b-green' : 'b-red'}>{r.pct}% · Grade {r.grade}</Badge>
        </div>
        <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={() => dispatch({ type: 'SET', payload: { adminViewStudentResult: null } })}>← Back to Exam Results</button>
      </div>
      <div className="mb-3.5 flex items-center gap-2.5 flex-wrap">
      </div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex gap-4.5 flex-wrap justify-between">
          {([['Exam', exam.title], ['Date', `${r.date} ${r.time}`], ['Tab Switches', r.tabCount], ['Submission', r.submitReason === 'manual' ? 'Manual' : r.submitReason === 'tabLimit' ? '⚠️ Tab Limit' : r.submitReason === 'time' ? '⏰ Time Up' : 'Manual']] as Array<[string, string | number]>).map(([k, v]) => (
            <div key={k}><div className="text-xs text-muted">{k}</div><div className="font-semibold mt-0.5 text-foreground">{String(v)}</div></div>
          ))}
        </div>
      </div>
      {mcqQ.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="font-display text-sm font-bold text-foreground mb-3.5">📝 MCQ Answer Review ({mcqQ.filter(q => q.status === "correct").length}/{mcqQ.length} correct)</div>
          {mcqQ.map((q, i) => {
            const ua = q.selectedIndex === null ? undefined : q.selectedIndex;
            const pass = q.status === "correct";
            return (
              <div key={q.questionId} className={`p-3.25 rounded-lg mb-2.5 border ${ua === undefined ? 'border-(--b2) bg-surface-2' : pass ? 'border-[rgba(16,217,160,0.2)] bg-[rgba(16,217,160,0.04)]' : 'border-[rgba(249,69,96,0.2)] bg-[rgba(249,69,96,0.04)]'}`}>
                <div className="flex items-start gap-2 mb-2.25">
                  <span className="text-[15px] shrink-0">{ua === undefined ? '⬜' : pass ? '✅' : '❌'}</span>
                  <div className="flex-1">
                    <div className="text-[13.5px] font-semibold text-foreground">Q{i + 1}: {q.questionText}</div>
                    <div className="flex gap-1.25 mt-1"><DiffBadge d={q.difficulty as "Easy" | "Medium" | "Hard"} /><Badge cls="b-blue">{q.marks}m</Badge></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.75">
                  {q.options.map((o, oi) => {
                    const isCorrect = oi === q.correctIndex;
                    const isYours = oi === ua;
                    return (
                      <div key={oi} className={`rounded-[7px] px-2.5 py-2 text-[12.5px] flex items-center gap-1.5 border-[1.5px] ${isCorrect && isYours ? 'bg-[rgba(16,217,160,0.12)] border-[rgba(16,217,160,0.4)]' : isCorrect ? 'bg-[rgba(16,217,160,0.07)] border-[rgba(16,217,160,0.3)]' : isYours ? 'bg-[rgba(249,69,96,0.08)] border-[rgba(249,69,96,0.3)]' : 'bg-surface-2 border-(--b2)'}`}>
                        <span className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-extrabold shrink-0 ${isCorrect ? 'bg-accent text-black' : isYours && !isCorrect ? 'bg-danger text-white' : 'bg-gray-500 text-white'}`}>{String.fromCharCode(65 + oi)}</span>
                        <span className="flex-1 text-foreground">{o}</span>
                        {isCorrect && isYours && <span className="text-[10px] text-accent font-bold">✓ Correct</span>}
                        {isCorrect && !isYours && <span className="text-[10px] text-accent font-bold">✓ Answer</span>}
                        {isYours && !isCorrect && <span className="text-[10px] text-danger font-bold">✗ Yours</span>}
                      </div>
                    );
                  })}
                </div>
                {ua === undefined && <div className="text-xs text-muted mt-2 italic">Not attempted</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
