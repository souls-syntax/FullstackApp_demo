import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { fetchExamResults } from '../../../services/resultService';

/**
 * Faculty's read-only view of registered students.
 */
export default function StudentList() {
  const { state, dispatch } = useAuth();
  const { searchS, users, exams } = state;
  const students = users.filter(u => u.role === 'student');
  const filtered = students.filter(s =>
    s.name.toLowerCase().includes((searchS || '').toLowerCase()) ||
    (s.roll || '').toLowerCase().includes((searchS || '').toLowerCase()) ||
    s.email.toLowerCase().includes((searchS || '').toLowerCase()),
  );

  // Fetches real results per exam and aggregates average score by studentId.
  const [avgByStudentId, setAvgByStudentId] = useState<Record<number, number>>({});

  useEffect(() => {
    let cancelled = false;
    if (exams.length === 0) { setAvgByStudentId({}); return; }
    Promise.all(exams.map(e => fetchExamResults(e.id)))
      .then(lists => {
        if (cancelled) return;
        const byStudent: Record<number, number[]> = {};
        lists.flat().forEach(r => {
          if (!byStudent[r.studentId]) byStudent[r.studentId] = [];
          byStudent[r.studentId].push(r.pct);
        });
        const avgs: Record<number, number> = {};
        Object.entries(byStudent).forEach(([id, pcts]) => {
          avgs[Number(id)] = Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length);
        });
        setAvgByStudentId(avgs);
      })
      .catch(() => { if (!cancelled) setAvgByStudentId({}); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exams.length]);

  return (
    <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
      <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">Registered Students</div>
        <div className="flex items-center gap-2 bg-surface-2 border border-line-strong rounded-[10px] px-3 py-2 min-w-50 transition-all focus-within:border-primary focus-within:bg-surface"><i className="ti ti-search text-faint text-sm" aria-hidden="true" /><input className="bg-transparent border-none outline-none text-foreground text-[13px] flex-1 font-sans placeholder:text-faint" placeholder="Search…" value={searchS || ''} onChange={e => dispatch({ type: 'SET', payload: { searchS: e.target.value } })} /></div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center p-7.5 text-[13px] text-muted">
          {students.length === 0 ? 'No students registered yet — the Head Admin registers students.' : 'No students match your search.'}
        </div>
      ) : (
        <div className="overflow-x-auto border border-line rounded-[10px]"><table className="w-full border-collapse"><thead><tr className="bg-surface-2"><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Name</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Email</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Roll</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Branch</th><th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Avg Score</th></tr></thead>
          <tbody>{filtered.map(s => {
            const avg = avgByStudentId[s.id];
            return (
              <tr key={s.id} className="hover:bg-[rgba(43,127,184,.03)]">
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-semibold">{s.name}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-mono text-xs">{s.email}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-mono text-xs">{s.roll || '—'}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{s.branch ? <Badge cls="b-purple">{s.branch}</Badge> : '—'}</td>
                <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{avg !== undefined ? <span className={`font-bold ${avg >= 80 ? 'text-accent' : avg >= 60 ? 'text-warning' : 'text-danger'}`}>{avg}%</span> : <span className="text-muted">No attempts yet</span>}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}
    </div>
  );
}
