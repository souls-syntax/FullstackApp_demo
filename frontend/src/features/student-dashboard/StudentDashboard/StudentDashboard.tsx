import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { checkAccess } from '../../../utils/helpers';
import { Badge } from '../../../components/Badge/Badge';
import { StatCard } from '@/components/ui';

export default function StudentDashboard() {
  const { state, dispatch } = useAuth();
  const { exams, examHistory, userName, currentUser } = state;
  const liveExams = exams.filter(e => e.status === 'active');
  const visibleHistory = examHistory.filter(r => r.showResult !== false);
  const avgScore = visibleHistory.length > 0 ? Math.round(visibleHistory.reduce((s, r) => s + r.pct, 0) / visibleHistory.length) : null;

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-6 flex items-center gap-4.5 mb-3.5 relative overflow-hidden shadow-card">
        <div className="w-13.5 h-13.5 rounded-full bg-(image:--grad) flex items-center justify-center text-xl font-extrabold text-white font-display shrink-0">{(userName || 'S')[0]}</div>
        <div className="flex-1">
          <div className="font-display text-lg font-extrabold text-foreground">Welcome, {(userName || '').split(' ')[0]}! 👋</div>
          <div className="text-[13px] text-muted mt-1">{currentUser?.roll || '—'} · {currentUser?.branch || '—'}</div>
          <div className="flex gap-1.75 mt-2"><Badge cls="b-blue">Active</Badge></div>
        </div>
      </div>
      <div className="grid gap-3.5 mb-5 grid-cols-3">
        {([['📝', 'Exams Taken', examHistory.length, 'var(--ac)'], ['⭐', 'Avg Score', avgScore !== null ? avgScore + '%' : '—', 'var(--ac2)'], ['🏅', 'Rank', '#12', 'var(--ac3)']] as const).map(([i, l, v, c]) => (
          <StatCard key={l} icon={i} label={l} value={v} accent={c} />
        ))}
      </div>
      {examHistory.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card mt-3.5">
          <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">📊 Recent Results</div><button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={() => dispatch({ type: 'GOTO_PAGE', page: 'myresults' })}>View All</button></div>
          {examHistory.slice(0, 2).map((r, i) => {
            const hidden = r.showResult === false;
            const scoreColor = hidden ? 'text-muted' : r.pass ? 'text-accent' : 'text-danger';
            return (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-line">
                <div className={`font-display w-12 h-12 rounded-lg bg-surface-2 border border-line flex items-center justify-center font-extrabold shrink-0 ${hidden ? 'text-base' : 'text-[13px]'} ${scoreColor}`}>
                  {hidden ? '🔒' : `${r.pct}%`}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-[13px] text-foreground">{r.examTitle}</div>
                  <div className="text-[11px] text-muted">{r.date}{!hidden && ` · Grade ${r.grade}`}</div>
                </div>
                {hidden
                  ? <Badge cls="b-yellow">🔒 Hidden</Badge>
                  : <Badge cls={r.pass ? 'b-green' : 'b-red'}>{r.pass ? 'PASS' : 'FAIL'}</Badge>}
              </div>
            );
          })}
        </div>
      )}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card mt-3.5">
        <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">📅 Available Exams</div><button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5" onClick={() => dispatch({ type: 'GOTO_PAGE', page: 'exam' })}>View All</button></div>
        {liveExams.length === 0 && <div className="text-[13px] text-muted">No exams scheduled yet.</div>}
        {liveExams.slice(0, 3).map(e => {
          const a = checkAccess(e);
          return (
            <div key={e.id} className="flex items-center gap-2.75 py-2 border-b border-line">
              <div className={`w-0.75 rounded self-stretch shrink-0 ${a.ok ? 'bg-accent' : 'bg-primary'}`} />
              <div className="flex-1"><div className="font-semibold text-[13px] text-foreground">{e.title}</div><div className="text-[11px] text-muted">{e.date || 'Open'} · {e.duration}min · {e.mode.toUpperCase()}</div></div>
              <Badge cls={a.ok ? 'b-green' : a.status === 'upcoming' ? 'b-blue' : 'b-red'}>{a.ok ? 'Open' : a.status === 'upcoming' ? 'Soon' : 'Closed'}</Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}
