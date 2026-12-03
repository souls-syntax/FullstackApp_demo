import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
// import StatCard from '../../../components/StatCard/StatCard';
import { Badge } from '../../../components/Badge/Badge';
import { fetchDashboardStats, fetchExamAnalyticsFull } from '../../../services/analyticsService';
import type { DashboardStats, FullExamAnalytics, Exam } from '../../../types';
import { Spinner, StatCard } from '@/components/ui';

interface ExamStat {
  exam: Exam;
  analytics: FullExamAnalytics;
}

/**
 * All numbers here are real, fetched from GET /analytics/dashboard and
 * GET /analytics/exam/{id} (once per exam — there's no single batched
 * "all exams" analytics endpoint, same trade-off as the Certificates page).
 *
 * The old client-only build's "Strengths & Weaknesses by Topic (All
 * Students)" and "Per-Student Strengths" sections are dropped rather than
 * faked: they'd need topic-wise correctness aggregated across every student's
 * every answer, which no backend endpoint computes today. Rebuilding that
 * would be a real, separate piece of work, not something to approximate here.
 */
export default function Analytics() {
  const { state } = useAuth();
  const { exams, allQ } = state;
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [examStats, setExamStats] = useState<ExamStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => {
    setLoading(true); setLoadErr('');
    Promise.all([
      fetchDashboardStats(),
      Promise.all(exams.map(e => fetchExamAnalyticsFull(e.id).then(a => ({ exam: e, analytics: a })))),
    ])
      .then(([dash, perExam]) => { setDashboard(dash); setExamStats(perExam.filter(x => x.analytics.totalSubmissions > 0)); })
      .catch(err => setLoadErr(err.message || 'Could not load analytics.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exams.length]);

  if (loading) return <div className="text-center p-10 text-[13px] text-muted">Loading analytics…</div>;
  if (loadErr) return <div className="text-center p-10 text-[13px] text-danger">⚠️ {loadErr}</div>;
  if (!dashboard) return null;

  // Merge real score histograms across every exam for an overall distribution.
  const mergedHistogram: Record<string, number> = {};
  examStats.forEach(({ analytics }) => {
    Object.entries(analytics.scoreHistogram || {}).forEach(([bucket, count]) => {
      mergedHistogram[bucket] = (mergedHistogram[bucket] || 0) + count;
    });
  });
  const scoreRanges = [
    { label: '90–100%', color: '#10d9a0', count: (mergedHistogram['90-100'] || 0) },
    { label: '75–89%', color: '#5b8df6', count: (mergedHistogram['70-80'] || 0) + (mergedHistogram['80-90'] || 0) },
    { label: '60–74%', color: '#f59e0b', count: (mergedHistogram['60-70'] || 0) },
    { label: 'Below 60%', color: '#f94560', count: ['0-10', '10-20', '20-30', '30-40', '40-50', '50-60'].reduce((s, k) => s + (mergedHistogram[k] || 0), 0) },
  ];
  const maxCount = Math.max(...scoreRanges.map(s => s.count), 1);
  const totalViolations = examStats.reduce((s, { analytics }) => s + (analytics.totalTabSwitchEvents || 0) + (analytics.totalFaceViolations || 0), 0);

  return (
    <div>
      <div className="grid gap-3.5 mb-5 grid-cols-4">
        <StatCard icon="📊" label="Total Submissions" value={loading ? <Spinner size={20} /> : dashboard.totalSubmissions} accent="var(--ac)" />
        <StatCard icon="✅" label="Pass Rate" value={loading ? <Spinner size={20} /> : dashboard.overallPassRate + '%'} accent="var(--ac3)" />
        <StatCard icon="👥" label="Total Students" value={dashboard.totalStudents} accent="var(--ac2)" />
        <StatCard icon="📋" label="Total Exams" value={dashboard.totalExams} accent="var(--warn)" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">📊 Score Distribution</div></div>
          {dashboard.totalSubmissions === 0
            ? <div className="text-center p-6 text-muted text-[13px]">No exam data yet. Results appear after students submit exams.</div>
            : scoreRanges.map(({ label, color, count }) => (
              <div key={label} className="mb-2.5">
                <div className="flex justify-between text-[12.5px] mb-1.25">
                  <span className='text-foreground'>{label}</span>
                  <span style={{ fontWeight: 700, color }}>{count} submission{count !== 1 ? 's' : ''}</span>
                </div>
                <div className="h-2 bg-surface-2 rounded-full overflow-hidden">
                  <div style={{ height: '100%', width: `${(count / maxCount) * 100}%`, background: color, borderRadius: 99, transition: 'width .5s' }} />
                </div>
              </div>
            ))}
        </div>

        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-line"><div className="font-display text-[15px] font-bold text-secondary">📋 Exam Performance</div></div>
          {examStats.length === 0
            ? <div className="text-center p-6 text-muted text-[13px]">No submissions yet.</div>
            : examStats.map(({ exam, analytics }) => (
              <div key={exam.id} className="py-2.5 border-b border-line">
                <div className="flex justify-between items-start mb-1">
                  <div className="font-semibold text-[13px] flex-1 mr-2.5 text-foreground">{exam.title}</div>
                  <div className="flex gap-1.25 shrink-0">
                    <Badge cls="b-blue">Avg: {analytics.averagePercentage}%</Badge>
                    <Badge cls="b-green">{analytics.passCount}/{analytics.totalSubmissions} pass</Badge>
                  </div>
                </div>
                <div className="text-[11px] text-muted">{exam.mode.toUpperCase()} · {analytics.totalSubmissions} submissions · {analytics.suspiciousSubmissions} with tab-switch activity</div>
                <div className="h-1 bg-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div style={{ height: '100%', width: `${analytics.averagePercentage}%`, background: analytics.averagePercentage >= 60 ? 'var(--ac3)' : 'var(--danger)', borderRadius: 99 }} />
                </div>
              </div>
            ))}
        </div>
      </div>

      {dashboard.recentSubmissions?.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">🕒 Recent Submissions</div></div>
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Student</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Exam</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Score</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Grade</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Result</th>
                  </tr>
                  </thead>
            <tbody>{dashboard.recentSubmissions.map(r => (
              <tr key={r.resultId} className="hover:bg-[rgba(43,127,184,.03)]">
                <td className="font-semibold px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{r.studentName}</td>
                <td className='px-3.5 py-2.5 text-[13px] border-t border-line text-foreground'>{r.examTitle}</td>
                <td className="font-bold text-accent px-3.5 py-2.5 text-[13px] border-t border-line">{r.percentage}%</td>
                <td className='px-3.5 py-2.5 text-[13px] border-t border-line text-foreground'><Badge cls="b-purple">{r.grade}</Badge></td>
                <td className='px-3.5 py-2.5 text-[13px] border-t border-line text-foreground'><Badge cls={r.passed ? 'b-green' : 'b-red'}>{r.passed ? 'Pass' : 'Fail'}</Badge></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}

      {totalViolations > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between pb-4 border-b border-line"><div className="font-display text-[15px] font-bold text-secondary">⚠️ Proctoring Activity (All Exams)</div></div>
          <div className="text-[12.5px] text-muted pt-4">
            {totalViolations} total tab-switch / face-violation event{totalViolations !== 1 ? 's' : ''} logged across {examStats.length} exam{examStats.length !== 1 ? 's' : ''} with submissions.
          </div>
        </div>
      )}

      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">📚 Question Bank Analytics</div></div>
        <div className="grid gap-3.5 mb-5 grid-cols-4">
          {([['mcq', '📝 MCQ', 'var(--ac)'], ['coding', '💻 Coding', 'var(--ac3)'], ['sql', '🗄 SQL', 'var(--warn)'], ['webdev', '🌐 Web Dev', 'var(--ac2)']] as const).map(([type, lbl, color]) => {
            const count = allQ.filter(q => q.type === type).length;
            const easy = allQ.filter(q => q.type === type && q.diff === 'Easy').length;
            const medium = allQ.filter(q => q.type === type && q.diff === 'Medium').length;
            const hard = allQ.filter(q => q.type === type && q.diff === 'Hard').length;
            return (
              <div key={type} className="relative overflow-hidden bg-surface border border-line rounded-2xl p-4.5 shadow-(--shadow-sm) transition-[box-shadow,transform] duration-200 hover:shadow-(--shadow) hover:-translate-y-0.5 after:content-[''] after:absolute after:top-0 after:left-0 after:right-0 after:h-0.75 after:bg-(--sc,var(--ac))" style={{ '--sc': color } as React.CSSProperties}>
                <div className="font-display text-[28px] font-extrabold leading-none mb-0.75" style={{ color }}>{count}</div>
                <div className="text-[11px] text-muted">{lbl}</div>
                {count > 0 && <div className="mt-2 text-[11px] text-muted">{easy} Easy · {medium} Medium · {hard} Hard</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
