import React, { useState, useEffect } from 'react';
import { Badge } from '../../../components/Badge/Badge';
import { fetchFacultyDraftExams, selfApproveExam, submitExamForApproval } from '../../../services/examService';
import type { Exam, ExamStatus } from '../../../types';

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

export default function FacultySelfApproval() {
  const [pending, setPending] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = () => {
    setLoading(true); setLoadErr('');
    fetchFacultyDraftExams()
      .then(list => setPending(list))
      .catch(err => setLoadErr(err.message || 'Could not load draft examinations.'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const selfApprove = async (id: number) => {
    setBusyId(id);
    const res = await selfApproveExam(id);
    setBusyId(null);
    if (!res.success) { alert(res.error || 'Could not approve this exam.'); return; }
    setPending(p => p.filter(e => e.id !== id));
    load();
  };

  const submitToHeadAdmin = async (id: number) => {
    setBusyId(id);
    const res = await submitExamForApproval(id);
    setBusyId(null);
    if (!res.success) {
      alert(res.error);
      return;
    }
    setPending(list => list.filter(x => x.id !== id));
    load();
  };

  return (
    <div>
      <div className="bg-surface border border-line rounded-2xl p-5 mb-3.5 shadow-card">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div>
            <div className="font-display text-[15px] font-bold text-secondary">📋 Faculty Approval Center</div>
            <div className="text-[11.5px] text-muted mt-0.5">Review your examination before making it available.</div>
            <div className="text-[11.5px] text-muted mt-0.5">
              • Internal exams can be Self Approved.
              <br />
              • Final examinations should be submitted to the Head Administrator.
            </div>
          </div>
          <Badge cls="b-blue">{pending.length} Draft Exams</Badge>
        </div>

        {loading ? (
          <div className="text-center px-5 py-8 text-[13px] text-muted">Loading…</div>
        ) : loadErr ? (
          <div className="text-center px-5 py-8 text-[13px] text-danger">⚠️ {loadErr}</div>
        ) : pending.length === 0 ? (
          <div className="text-center px-5 py-8 text-[13px] text-muted">
            <div className="text-4xl mb-2.5">🎉</div>
            No draft examinations are available for review.
          </div>
        ) : pending.map(e => {
          const mcq = (e.mcqQ || []).length, coding = (e.codingP || []).length;
          const sql = (e.sqlP || []).length, web = (e.webP || []).length;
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
                    {e.isFinalExam ? (<Badge cls="b-red"> 👑 Head Admin Approval Required</Badge>) : (<Badge cls="b-green"> ✓ Eligible for Self Approval </Badge>)}
                    {e.webcamEnabled !== false && <Badge cls="b-green">📷 Webcam</Badge>}
                    {e.randomizeQ && <Badge cls="b-blue">🔀 Random Questions</Badge>}
                    {e.randomizeOpts && (<Badge cls="b-blue"> 🔀 Random Options</Badge>)}
                    <Badge cls='b-yellow'> 👁 Results: {e.showResult ? "Visible" : "Hidden"}</Badge>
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
                        {expandedId === e.id ? '▲ Hide Preview' : `▼ Preview Questions (${mcq + coding + sql + web} total)`}
                      </button>
                      {expandedId === e.id && (
                        <div className="mt-2.5 max-h-96 overflow-y-auto border border-line rounded-lg p-2.5 bg-surface-2">
                          {mcq > 0 && (
                            <div className="mb-2.5">
                              <div className="text-[11px] font-bold text-primary mb-1.5 uppercase tracking-wider">MCQ Questions ({mcq})</div>
                              {(e.mcqQ || []).map((q, i) => (
                                <div key={i} className="bg-(--s1) rounded-[7px] px-2.5 py-2 mb-1.5 border border-line text-xs">
                                  <div className="font-semibold mb-1  text-foreground">Q{i + 1}. {q.q}</div>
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
                              <div className="text-[11px] font-bold text-accent mb-1.5 uppercase tracking-wider">Coding Questions ({coding})</div>
                              {(e.codingP || []).map((q, i) => (
                                <div key={i} className="bg-(--s1) rounded-[7px] px-2.5 py-2 mb-1.5 border border-line text-xs">
                                  <div className="font-semibold text-foreground">P{i + 1}. {q.title || 'Coding Problem'}</div>
                                  {/* Fixed: was reading a nonexistent `q.description` field (always undefined) — real field is `desc`. */}
                                  {q.desc && <div className="text-[11px] text-muted mt-0.75">{q.desc}</div>}
                                </div>
                              ))}
                            </div>
                          )}
                          {sql > 0 && (
                            <div className="mb-2.5">
                              <div className="text-[11px] font-bold text-warning mb-1.5 uppercase tracking-wider">SQL Questions ({sql})</div>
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
                              <div className="text-[11px] font-bold text-primary mb-1.5 uppercase tracking-wider">Web Dev Questions ({web})</div>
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
                <div className="flex flex-col gap-2 shrink-0">
                  {e.status === "rejected" && (
                    <div className="mt-2 rounded-lg border border-red-300 bg-red-50 p-3 text-red-700 text-xs">
                      <strong>❌ Rejected by Head Admin</strong>
                      {e.rejectReason && (
                        <>
                          <br />
                          <strong>⚠️ Reason:</strong> {e.rejectReason}
                        </>
                      )}
                    </div>
                  )}
                  {!e.isFinalExam && (
                    <button className="inline-flex items-center justify-center gap-1.5 bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)] px-3 py-1.5 rounded-lg text-[11.5px] font-semibold" disabled={busyId === e.id} onClick={() => selfApprove(e.id)}>{busyId === e.id ? "Approving..." : "✓ Self Approve"}</button>
                  )}
                  <button className="inline-flex items-center justify-center gap-1.5 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] px-3 py-1.5 rounded-lg text-[11.5px] font-semibold" disabled={busyId === e.id} onClick={() => submitToHeadAdmin(e.id)}>{busyId === e.id ? "Submitting..." : e.isFinalExam ? "📤 Submit to Head Admin" : "📤 Request Head Admin Review"}</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
