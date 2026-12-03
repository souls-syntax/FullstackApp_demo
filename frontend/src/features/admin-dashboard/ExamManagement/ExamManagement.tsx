import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { checkAccess } from '../../../utils/helpers';
import { approveExam, closeExam, openExam, toggleExamResult, deleteExam } from '../../../services/examService';
import { fetchExamResults } from '../../../services/resultService';
import type { Exam, ExamResultSummary, ApiResult } from '../../../types';

type FilterId = 'all' | 'active' | 'pending_approval' | 'draft' | 'rejected' | 'closed';

export default function ExamManagement() {
  const { state, dispatch } = useAuth();
  const { exams } = state;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Fetches real per-exam results for submission counts and pass counts.
  const [resultsByExamId, setResultsByExamId] = useState<Record<number, ExamResultSummary[]>>({});

  useEffect(() => {
    let cancelled = false;
    if (exams.length === 0) { setResultsByExamId({}); return; }
    Promise.all(exams.map(e => fetchExamResults(e.id).then(rs => [e.id, rs] as const).catch(() => [e.id, [] as ExamResultSummary[]] as const)))
      .then(pairs => { if (!cancelled) setResultsByExamId(Object.fromEntries(pairs)); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exams.length]);

  const filtered = exams.filter(e => {
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase()) || (e.createdBy || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || e.status === filter;
    return matchSearch && matchFilter;
  });

  const counts = {
    all: exams.length,
    active: exams.filter(e => e.status === 'active').length,
    pending_approval: exams.filter(e => e.status === 'pending_approval').length,
    rejected: exams.filter(e => e.status === 'rejected').length,
    closed: exams.filter(e => e.status === 'closed').length,
  };

  const FILTERS: Array<{ id: FilterId; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'active', label: 'Active', count: counts.active },
    { id: 'pending_approval', label: 'Pending', count: counts.pending_approval },
    { id: 'draft', label: 'Draft', count: exams.filter(e => e.status === 'draft').length },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'closed', label: 'Closed', count: counts.closed },
  ];

  const runAction = async (id: number, fn: (id: number) => Promise<ApiResult<{ exam: Exam }>>) => {
    setBusyId(id);
    const res = await fn(id);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'That action failed.'); return; }
    dispatch({ type: 'SET', payload: { exams: exams.map(e => e.id === id ? res.exam : e) } });
  };

  const doDelete = async () => {
    if (deleteId === null) return;
    setBusyId(deleteId);
    const res = await deleteExam(deleteId);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'Could not delete exam.'); return; }
    dispatch({ type: 'SET', payload: { exams: exams.filter(e => e.id !== deleteId) } });
    setDeleteId(null);
  };

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-display text-[15px] font-bold text-secondary">Exam Management</div>
            <div className="text-[11.5px] text-muted mt-0.5">View, control, and oversee all exams across all faculty</div>
          </div>
          <div className="flex items-center gap-2 bg-surface-2 border border-line-strong rounded-[10px] px-3 py-2 min-w-50 transition-all focus-within:border-primary focus-within:bg-surface max-w-56">
            <i className="ti ti-search text-faint text-sm" aria-hidden="true" />
            <input className="bg-transparent border-none outline-none text-foreground text-[13px] flex-1 font-sans placeholder:text-faint" placeholder="Search exams or faculty…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1.25 bg-surface-2 p-1 rounded-[10px] w-fit mb-3.5">
          {FILTERS.map(f => (
            <button
              key={f.id}
              className={`px-3.25 py-1.75 border-none rounded-lg cursor-pointer font-sans text-[12px] font-semibold bg-transparent text-muted transition-all${filter === f.id ? ' bg-(image:--grad) text-white' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center p-7.5 text-[13px] text-muted">No exams match this filter.</div>
        ) : (
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Title</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Faculty</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Mode</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Duration</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Questions</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Submissions</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Result</th>
                  <th className="px-3.5 py-2.5 text-center text-[10px] font-bold text-muted tracking-[.5px] uppercase">Status</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(e => {
                  const a = checkAccess(e);
                  const closed = e.status === 'closed';
                  const totalQ = (e.mcqQ || []).length + (e.codingP || []).length + (e.sqlP || []).length + (e.webP || []).length;
                  const examResults = resultsByExamId[e.id] || [];
                  const submissions = examResults.length;
                  const rowBusy = busyId === e.id;
                  return (
                    <tr key={e.id} className="hover:bg-[rgba(43,127,184,.03)]">
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-semibold max-w-50">
                        {e.title}
                        {e.isFinalExam && <Badge cls="b-red" style={{ marginLeft: 6 }}>🏁 Final</Badge>}
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-xs text-muted">{e.createdBy || '—'}</td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><Badge cls="b-purple">{e.mode.toUpperCase()}</Badge></td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{e.duration}min</td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground text-xs">{totalQ} Questions</td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                        <span className="font-bold">{submissions}</span>
                        {submissions > 0 && (
                          <span className="text-[11px] text-muted ml-1">
                            ({examResults.filter(r => r.pass).length} pass)
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                        <Badge cls={e.showResult !== false ? 'b-green' : 'b-yellow'}>
                          {e.showResult !== false ? '👁 Visible' : '🔒 Hidden'}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground text-center">
                        {(e.status === "active" || e.status === "closed") ? (
                          e.reviewedById === e.createdById ? (
                            <Badge cls="b-purple">
                              🟦 Self Approved
                            </Badge>
                          ) : (
                            <Badge cls="b-green">
                              ✅ Approved
                            </Badge>
                          )
                        ) : (
                          "—"
                        )}
                        <br />
                        {e.status === 'pending_approval' && <Badge cls="b-yellow">⏳ Pending</Badge>}
                        {e.status === 'rejected' && <Badge cls="b-red">✕ Rejected</Badge>}
                        {e.status === 'draft' && <Badge cls="b-blue">✎ Draft</Badge>}
                        {e.status === 'active' && (a.ok ? <Badge cls="b-green">Live</Badge> : a.status === 'upcoming' ? <Badge cls="b-blue">Soon</Badge> : <Badge cls="b-yellow">Expired</Badge>)}
                        {closed && <Badge cls="b-red">Closed</Badge>}
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                        <div className="flex gap-1 flex-wrap">
                          {/* Approve pending exams from here too */}
                          {e.status === 'pending_approval' && (
                            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Approve" onClick={() => runAction(e.id, approveExam)}>✓</button>
                          )}
                          {/* Close / Reopen */}
                          {(e.status === 'active') && (
                            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Close exam" onClick={() => runAction(e.id, closeExam)}>⛔</button>
                          )}
                          {closed && (
                            <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Reopen exam" onClick={() => runAction(e.id, openExam)}>↺</button>
                          )}
                          {/* Toggle result visibility */}
                          <button
                            className={`inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed ${e.showResult !== false ? 'bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary' : 'text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5'}`}
                            disabled={rowBusy}
                            title={e.showResult !== false ? 'Hide results from students' : 'Release results to students'}
                            onClick={() => runAction(e.id, toggleExamResult)}
                          >
                            {e.showResult !== false ? '🔒 Hide' : '👁 Release'}
                          </button>
                          {/* Delete */}
                          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={rowBusy} title="Delete exam" onClick={() => setDeleteId(e.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteId && (
        <div className="fixed inset-0 bg-[rgba(22,58,94,.32)] backdrop-blur-[5px] z-500 flex items-center justify-center p-4.5">
          <div className="bg-surface border border-line-strong rounded-[18px] p-7 max-h-[88vh] overflow-y-auto shadow-card-xl w-90 text-center">
            <div className="text-[44px] mb-3">⚠️</div>
            <div className="font-display text-[17px] font-bold text-secondary mb-2">Delete this exam?</div>
            <div className="text-[13px] text-muted mb-5">
              This will permanently remove the exam and all student submissions. This cannot be undone.
            </div>
            <div className="flex gap-2 justify-center">
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === deleteId} onClick={doDelete}>{busyId === deleteId ? 'Deleting…' : 'Yes, Delete'}</button>
              <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary cursor-pointer px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => setDeleteId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
