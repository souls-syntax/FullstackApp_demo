import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { approveExam, rejectExam } from '../../../services/examService';
import type { Exam, ExamStatus } from '../../../types';

const STATUS_BADGE: Partial<Record<ExamStatus, React.ReactElement>> = {
  pending_approval: <Badge cls="b-yellow">⏳ Pending Approval</Badge>,
  active: <Badge cls="b-green"> Live</Badge>,
  rejected: <Badge cls="b-red">✕ Rejected</Badge>,
  closed: <Badge cls="b-purple">Closed</Badge>,
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value?: string | null) => {
  if (!value) return "--:--";
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const totalQuestions = (e: Exam) =>
  (e.mcqQ?.length || 0) +
  (e.codingP?.length || 0) +
  (e.sqlP?.length || 0) +
  (e.webP?.length || 0);

const totalMarks = (e: Exam) => {
  const sum = (list?: { marks?: number }[]) =>
    (list || []).reduce((t, q) => t + (q.marks || 0), 0);
  return (
    sum(e.mcqQ) +
    sum(e.codingP) +
    sum(e.sqlP) +
    sum(e.webP)
  );
};

export default function ExamApprovals() {
  const { state, dispatch } = useAuth();
  const { exams } = state;
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const pending = exams.filter(e => e.status === 'pending_approval');
  const others = exams.filter(e => e.status !== 'pending_approval');

  const replaceExam = (updated: Exam) => dispatch({ type: 'SET', payload: { exams: exams.map(e => e.id === updated.id ? updated : e) } });

  const approve = async (id: number) => {
    setBusyId(id);
    const res = await approveExam(id);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'Could not approve this exam.'); return; }
    replaceExam(res.exam);
  };
  const reject = async (id: number) => {
    if (!reason.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }
    setBusyId(id);
    const res = await rejectExam(id, reason.trim());
    setBusyId(null);
    if (!res.success) { alert(res.error || 'Could not reject this exam.'); return; }
    replaceExam(res.exam);
    setRejectingId(null); setReason('');
  };

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div>
            <div className="font-display text-[15px] font-bold text-secondary">Exam Approvals</div>
            <div className="text-[11.5px] text-muted mt-0.5">Students can only see &amp; attempt an exam once it's approved.</div>
          </div>
          <Badge cls="b-yellow">{pending.length} awaiting review</Badge>
        </div>

        {pending.length === 0 ? (
          <div className="text-center p-7.5 text-[13px] text-muted">No exams waiting for approval right now. 🎉</div>
        ) : pending.map(e => {
          const mcq = (e.mcqQ || []).length, coding = (e.codingP || []).length, sql = (e.sqlP || []).length, web = (e.webP || []).length;
          return (
            <div key={e.id} className="py-3.5 border-b border-line">
              <div className="flex items-start justify-between gap-3.5">
                <div className="flex-1">
                  <div className="font-bold text-sm text-foreground">{e.title}</div>
                  <div className="text-xs text-muted mt-0.75">
                    Created by: <strong>{e.createdBy || 'Faculty'}</strong> ·
                    <span className="text-muted"> Mode: </span><strong>{e.mode.toUpperCase()}</strong> ·
                    <span className="text-muted"> Duration: </span><strong>{e.duration} Minutes</strong><br />
                    <span className="text-muted"> Date: </span><strong>{formatDate(e.startTime || e.date)}</strong> ·
                    <span className="text-muted"> Window: </span><strong>{formatTime(e.startTime)} – {formatTime(e.endTime)}</strong>
                  </div>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {e.isFinalExam && <Badge cls="b-red">🏁 Final Exam</Badge>}
                    {e.webcamEnabled !== false && <Badge cls="b-green">📷 Webcam</Badge>}
                    <Badge cls='b-yellow'>Results: {e.showResult ? "Visible" : "Hidden"}</Badge>
                    {e.randomizeQ && <Badge cls="b-blue">🔀 Random Questions</Badge>}
                    {e.randomizeOpts && (<Badge cls="b-blue"> 🔀 Random Options</Badge>)}
                  </div>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {mcq > 0 && <Badge cls="b-blue">{mcq} MCQ</Badge>}
                    {coding > 0 && <Badge cls="b-green">{coding} Coding</Badge>}
                    {sql > 0 && <Badge cls="b-yellow">{sql} SQL</Badge>}
                    {web > 0 && <Badge cls="b-purple">{web} Web Dev</Badge>}
                    <Badge cls="b-green">Total Questions: {totalQuestions(e)}</Badge>
                    <Badge cls='b-blue'>Total Marks: {totalMarks(e)}</Badge>
                  </div>
                  {e.instructions && (
                    <div className="mt-2.25 text-xs text-muted bg-surface-2 rounded-lg px-2.5 py-2 border border-line">
                      <strong className="text-secondary">Instructions: </strong>{e.instructions}
                    </div>
                  )}
                  {/* Collapsible question preview */}
                  {(mcq > 0 || coding > 0 || sql > 0 || web > 0) && (
                    <div className="mt-2.5">
                      <button
                        className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed"
                        onClick={() => setExpandedId(expandedId === e.id ? null : e.id)}
                      >
                        {expandedId === e.id ? '▲ Hide Question Paper' : `👁 View Complete Question Paper (${totalQuestions(e)} Questions)`}
                      </button>
                      {expandedId === e.id && (
                        <div className="mt-2.5 max-h-96 overflow-y-auto border border-line rounded-lg p-2.5 bg-surface-2">
                          <div className="grid grid-cols-4 gap-2 mt-3 mb-2">
                            <div className="bg-surface-2 rounded-lg p-2 text-center border border-line">
                              <div className="font-bold text-primary">{mcq}</div>
                              <div className="text-[10px] text-muted">MCQ</div>
                            </div>
                            <div className="bg-surface-2 rounded-lg p-2 text-center border border-line">
                              <div className="font-bold text-accent">{coding}</div>
                              <div className="text-[10px] text-muted">Coding</div>
                            </div>
                            <div className="bg-surface-2 rounded-lg p-2 text-center border border-line">
                              <div className="font-bold text-warning">{sql}</div>
                              <div className="text-[10px] text-muted">SQL</div>
                            </div>
                            <div className="bg-surface-2 rounded-lg p-2 text-center border border-line">
                              <div className="font-bold text-secondary">{web}</div>
                              <div className="text-[10px] text-muted">Web</div>
                            </div>
                          </div>
                          {mcq > 0 && (
                            <div className="mb-2.5">
                              <div className="text-[11px] font-bold text-primary mb-1.5 uppercase tracking-wider">MCQ Questions ({mcq})</div>
                              {(e.mcqQ || []).map((q, i) => (
                                <div key={i} className="bg-(--s1) rounded-[7px] px-2.5 py-2 mb-1.5 border border-line text-xs">
                                  <div className="font-semibold mb-1 text-foreground">Q{i + 1}. {q.q}</div>
                                  <div className="flex gap-1.5 flex-wrap">
                                    {(q.opts || []).map((o, oi) => (
                                      <span key={oi} className={`px-2 py-0.5 rounded text-[11px] ${oi === q.ans ? 'bg-[rgba(16,217,160,0.15)] border border-[rgba(16,217,160,0.4)] text-accent' : 'bg-transparent border border-line text-muted'}`}>
                                        {String.fromCharCode(65 + oi)}. {o}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {coding > 0 && (
                            <div className="mb-2.5">
                              <div className="text-[11px] font-bold text-accent mb-1.5 uppercase tracking-wider">Coding  Questions ({coding})</div>
                              {(e.codingP || []).map((q, i) => (
                                <div key={i} className="bg-(--s1) rounded-[7px] px-2.5 py-2 mb-1.5 border border-line text-xs">
                                  <div className="font-semibold text-foreground">P{i + 1}. {q.title || 'Coding Problem'}</div>
                                  {/* Fixed: was reading a nonexistent `q.description` field (always undefined) —
                                      the real field is `desc`, so the actual problem statement never showed before. */}
                                  {q.desc && <div className="text-[11px] text-muted mt-0.75">{q.desc}</div>}
                                </div>
                              ))}
                            </div>
                          )}
                          {sql > 0 && (
                            <div className="mb-2.5">
                              <div className="text-[11px] font-bold text-warning mb-1.5 uppercase tracking-wider">SQL  Questions ({sql})</div>
                              {(e.sqlP || []).map((q, i) => (
                                <div key={i} className="bg-(--s1) rounded-[7px] px-2.5 py-2 mb-1.5 border border-line text-xs">
                                  <div className="font-semibold text-foreground">Q{i + 1}. {q.title || 'SQL Problem'}</div>
                                  {q.desc && <div className="text-[11px] text-muted mt-0.75">{q.desc}</div>}
                                </div>
                              ))}
                            </div>
                          )}
                          {web > 0 && (
                            <div>
                              <div className="text-[11px] font-bold text-secondary mb-1.5 uppercase tracking-wider">Web Dev Questions ({web})</div>
                              {(e.webP || []).map((q, i) => (
                                <div key={i} className="bg-(--s1) rounded-[7px] px-2.5 py-2 mb-1.5 border border-line text-xs">
                                  <div className="font-semibold text-foreground">P{i + 1}. {q.title || 'Web Dev Problem'}</div>
                                  {q.desc && <div className="text-[11px] text-muted mt-0.75">{q.desc}</div>}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === e.id} onClick={() => approve(e.id)}>{busyId === e.id ? '…' : '✓ Approve Exam'}</button>
                  <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === e.id} onClick={() => setRejectingId(e.id)}>✕ Reject Exam</button>
                </div>
              </div>
              {rejectingId === e.id && (
                <div className="mt-2.5 bg-surface-2 border border-line rounded-lg p-3">
                  <div className="mb-3.5">
                    <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">Reason for rejection (sent back to faculty)</label>
                    <textarea className="w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground font-sans text-[13px] outline-none transition-all duration-200 placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]" rows={2} value={reason} onChange={ev => setReason(ev.target.value)} placeholder="e.g. Please add more MCQ questions before resubmitting." />
                  </div>
                  <div className="flex gap-2">
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)] px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={busyId === e.id} onClick={() => reject(e.id)}>{busyId === e.id ? 'Rejecting…' : 'Confirm Reject'}</button>
                    <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" onClick={() => { setRejectingId(null); setReason(''); }}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
        <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">All Exams</div></div>
        {others.length === 0 ? (
          <div className="text-center p-6 text-[13px] text-muted">No other exams yet.</div>
        ) : (
          <div className="overflow-x-auto border border-line rounded-[10px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-2">
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Title</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Faculty</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Mode</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Status</th>
                  <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-muted tracking-[.5px] uppercase">Approval</th>
                </tr>
              </thead>
              <tbody>{others.map(e => (
                <tr key={e.id} className="hover:bg-[rgba(43,127,184,.03)]">
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground font-semibold">{e.title}</td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground text-xs">{e.createdBy || '—'}</td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground"><Badge cls="b-purple">{e.mode.toUpperCase()}</Badge></td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">{STATUS_BADGE[e.status] || <Badge cls="b-blue">{e.status}</Badge>}
                    {e.status === 'rejected' && e.rejectReason && <div className="text-[11px] text-danger mt-1">{e.rejectReason}</div>}
                  </td>
                  <td className="px-3.5 py-2.5 text-[13px] border-t border-line text-foreground">
                    {e.status === 'pending_approval' && <Badge cls="b-yellow">⏳ Pending</Badge>}
                    {e.status === 'rejected' && <Badge cls="b-red">✕ Rejected</Badge>}
                    {e.status === 'draft' && <Badge cls="b-blue">📝 Draft</Badge>}
                    {(e.status === "active" || e.status === "closed") && (
                      e.reviewedById === state.currentUser?.id
                        ? <Badge cls="b-green">✓ Approved</Badge>
                        : <Badge cls="b-purple">🟦 Self Approved</Badge>
                    )}
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
