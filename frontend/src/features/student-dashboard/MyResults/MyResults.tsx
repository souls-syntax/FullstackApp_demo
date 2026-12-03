import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { previewCertificateUrl, downloadCertificate } from '../../../services/certificateService';
import { fetchResultAnalysis } from '../../../services/resultService';
import { analyzeBySubject, getErrorMessage } from '../../../utils/helpers';
import type { ExamResultSummary, ResultAnalysis } from '../../../types';
import type { Action } from '../../../store/reducer';

const pctColor = (p: number) => p >= 80 ? 'var(--ac3)' : p >= 60 ? 'var(--ac)' : 'var(--danger)';

function ScoreBar({ label, correct, total, color }: { label: string; correct: number; total: number; color: string }) {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-0.75">
        <span className="text-muted">{label}</span>
        <span className="font-bold text-muted">{correct}/{total} <span className="text-foreground font-normal">({pct}%)</span></span>
      </div>
      <div className="bg-surface-2 rounded-full h-1.5 overflow-hidden">
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 99, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
}

/**
 * Real, backend-computed analysis (GET /results/{id}/analysis), fetched lazily
 * the first time a row is expanded.
 */
function ExamAnalysisPanel({ r, analysis, loading, loadErr, dispatch }: {
  r: ExamResultSummary; analysis: ResultAnalysis | null; loading: boolean; loadErr: string; dispatch: React.Dispatch<Action>;
}) {
  const hidden = r.showResult === false;

  if (hidden) {
    return (
      <div className="py-5 text-center text-muted text-[13px]">
        <div className="text-[30px] mb-2">🔒</div>
        Results not yet released by your instructor.
      </div>
    );
  }
  if (loading) return <div className="py-5 text-center text-muted text-[13px]">Loading analysis…</div>;
  if (loadErr) return <div className="py-5 text-center text-danger text-[13px]">⚠️ {loadErr}</div>;
  if (!analysis) return null;

  const mcqReview = analysis.questionReview.filter(q => q.options && q.options.length > 0);

  return (
    <div className="pt-3.5">
      {/* Score tiles — one overall + one per subject, from the real per-subject breakdown */}
      <div className="grid gap-2 mb-3.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(80px, 1fr))" }}>
        <div className="bg-surface-2 rounded-[10px] px-2 py-2.5 text-center border border-line">
          <div className="font-display text-[22px] font-extrabold" style={{ color: pctColor(r.pct) }}>{r.pct}%</div>
          <div className="text-[10px] text-muted">Overall</div>
        </div>
        {analysis.subjects.map(s => (
          <div key={s.subject} className="bg-surface-2 rounded-[10px] px-2 py-2.5 text-center border border-line">
            <div className="font-display text-[22px] font-extrabold text-primary">{s.correct}/{s.total}</div>
            <div className="text-[10px] text-muted">{s.subject}</div>
          </div>
        ))}
      </div>

      {/* Score bars, per subject */}
      {analysis.subjects.map(s => <ScoreBar key={s.subject} label={s.subject} correct={s.correct} total={s.total} color="var(--ac)" />)}

      {/* Warnings */}
      {r.submitReason === 'tabLimit' && (
        <div className="bg-[rgba(249,69,96,0.08)] border border-[rgba(249,69,96,0.2)] rounded-lg px-3 py-2 text-xs text-danger mb-2.5">
          ⚠️ Auto-submitted: tab switch limit ({r.tabCount} switches)
        </div>
      )}
      {r.submitReason === 'time' && (
        <div className="bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.2)] rounded-lg px-3 py-2 text-xs text-warning mb-2.5">
          ⏰ Auto-submitted: time ran out
        </div>
      )}

      {/* Certificate — final exams only */}
      {r.isFinalExam && r.pass && r.certificateIssued && (
        <div className="mb-3 flex gap-2 items-center bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.25)] rounded-lg px-3 py-2.5">
          <span className="text-[12.5px] text-foreground">🏆 Certificate issued{r.certId ? ` (${r.certId})` : ''}</span>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 ml-auto" onClick={async () => {
            try { window.open(await previewCertificateUrl(r.id), '_blank'); }
            catch (err) { alert(getErrorMessage(err, 'Could not load your certificate.')); }
          }}>📄 View</button>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary" onClick={() => downloadCertificate(r.id, r.studentName)}>⬇ Download</button>
        </div>
      )}
      {r.isFinalExam && r.pass && !r.certificateIssued && (
        <div className="bg-surface-2 border border-line rounded-lg px-3 py-2 mb-2.5 text-xs text-muted">
          🏆 You passed the Final Exam! Your certificate will appear here once the Head Admin issues it.
        </div>
      )}

      {/* MCQ Review — from the real per-question breakdown */}
      {mcqReview.length > 0 && (
        <div className="mt-1">
          <div className="text-[13px] font-bold mb-2.5 text-foreground">📝 MCQ Review</div>
          {mcqReview.map(q => {
            const pass = q.status === 'correct';
            return (
              <div key={q.questionId} className={`p-3 rounded-lg mb-2 border ${pass ? 'border-[rgba(16,217,160,0.2)] bg-[rgba(16,217,160,0.04)]' : 'border-[rgba(249,69,96,0.2)] bg-[rgba(249,69,96,0.04)]'}`}>
                <div className="flex items-start gap-2 mb-2">
                  <span className="text-[15px] shrink-0">{pass ? '✅' : q.status === 'skipped' ? '⬜' : '❌'}</span>
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold text-foreground">Q{q.index + 1}: {q.questionText}</div>
                    <div className="flex gap-1.25 mt-1"><Badge cls="b-blue">{q.marks}m</Badge></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {q.options.map((o, oi) => {
                    const isCorrect = oi === q.correctIndex, isYours = oi === q.selectedIndex, both = isCorrect && isYours;
                    return (
                      <div key={oi} className={`text-foreground rounded-[7px] px-2.5 py-1.75 text-xs flex items-center gap-1.5 border ${both ? 'bg-[rgba(16,217,160,0.12)] border-[rgba(16,217,160,0.3)]' : isCorrect ? 'bg-[rgba(16,217,160,0.08)] border-[rgba(16,217,160,0.25)]' : isYours ? 'bg-[rgba(249,69,96,0.08)] border-[rgba(249,69,96,0.25)]' : 'bg-surface-2 border-(--b2)'}`}>
                        <span className={`w-4.5 h-4.5 rounded flex items-center justify-center text-[9px] font-extrabold shrink-0 ${isCorrect ? 'bg-accent text-black' : isYours && !isCorrect ? 'bg-danger text-white' : 'bg-surface-3 text-white'}`}>{String.fromCharCode(65 + oi)}</span>
                        <span className="flex-1">{o}</span>
                        {both && <span className="text-[9px] text-accent font-bold">✓</span>}
                        {isCorrect && !isYours && <span className="text-[9px] text-accent font-bold">✓</span>}
                        {isYours && !isCorrect && <span className="text-[9px] text-danger font-bold">✗</span>}
                      </div>
                    );
                  })}
                </div>
                {q.status === 'skipped' && <div className="text-[11px] text-muted mt-1.5 italic">Not attempted</div>}
              </div>
            );
          })}
        </div>
      )}

      {/* Full analysis link */}
      <button
        className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-[11.5px] rounded-lg text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 mt-2.5 w-full"
        onClick={() => dispatch({ type: 'SET', payload: { page: 'examanalysis', viewingResult: null } })}
      >
        📊 Open Full Analysis →
      </button>
    </div>
  );
}

function ExamResultRow({ r, idx, expandedIdx, setExpandedIdx, analysisById, setAnalysisById, dispatch }: {
  r: ExamResultSummary; idx: number; expandedIdx: number | null; setExpandedIdx: (i: number | null) => void;
  analysisById: Record<number, { data: ResultAnalysis | null; loading: boolean; error: string }>;
  setAnalysisById: React.Dispatch<React.SetStateAction<Record<number, { data: ResultAnalysis | null; loading: boolean; error: string }>>>;
  dispatch: React.Dispatch<Action>;
}) {
  const hidden = r.showResult === false;
  const isOpen = expandedIdx === idx;
  const entry = analysisById[r.id];

  const toggle = () => {
    const next = isOpen ? null : idx;
    setExpandedIdx(next);
    if (next !== null && !hidden && !entry) {
      setAnalysisById(m => ({ ...m, [r.id]: { data: null, loading: true, error: '' } }));
      fetchResultAnalysis(r.id)
        .then(data => setAnalysisById(m => ({ ...m, [r.id]: { data, loading: false, error: '' } })))
        .catch(err => setAnalysisById(m => ({ ...m, [r.id]: { data: null, loading: false, error: err.message || 'Could not load analysis.' } })));
    }
  };

  return (
    <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card overflow-hidden">
      <button
        onClick={toggle}
        className="w-full bg-transparent border-none cursor-pointer px-4 py-3.5 text-left flex items-center justify-between gap-3"
      >
        <div className="flex-1 min-w-0">
          <div className="font-display text-sm font-bold text-foreground whitespace-nowrap overflow-hidden text-ellipsis">{r.examTitle}</div>
          <div className="text-[11px] text-muted mt-0.75">📅 {r.date} · 🕐 {r.time} · {r.mode.toUpperCase()}</div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {!hidden ? (
            <div className="text-right">
              <div className="font-display text-xl font-extrabold" style={{ color: pctColor(r.pct) }}>{r.pct}%</div>
              <Badge cls={r.pass ? 'b-green' : 'b-red'}>{r.pass ? 'PASS' : 'FAIL'}</Badge>
            </div>
          ) : (
            <Badge cls="b-yellow">🔒 Pending</Badge>
          )}
          <span className={`text-base text-muted transition-transform duration-200 inline-block ${isOpen ? 'rotate-180' : 'rotate-0'}`}>▼</span>
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-line px-4 pb-4">
          <ExamAnalysisPanel r={r} analysis={entry?.data ?? null} loading={!!entry?.loading} loadErr={entry?.error || ''} dispatch={dispatch} />
        </div>
      )}
    </div>
  );
}

export default function MyResults() {
  const { state, dispatch } = useAuth();
  const { examHistory } = state;
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [analysisById, setAnalysisById] = useState<Record<number, { data: ResultAnalysis | null; loading: boolean; error: string }>>({});

  if (!examHistory.length) return (
    <div className="text-center px-5 py-15 text-muted">
      <div className="text-[44px] mb-3">📋</div>
      <div className="font-display text-[17px] text-foreground mb-1.5">No Results Yet</div>
      <div className="text-[13px]">Complete an exam to see your results here.</div>
    </div>
  );

  const subjectBreakdown = analyzeBySubject(examHistory);

  const filtered = examHistory
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => !search || r.examTitle?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      {subjectBreakdown.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
          <div className="flex items-center justify-between mb-4"><div className="font-display text-[15px] font-bold text-secondary">📊 Your Strengths &amp; Areas to Improve</div></div>
          {subjectBreakdown.map(s => (
            <div key={s.subj} className="mb-2.5">
              <div className="flex justify-between text-[12.5px] mb-1.25">
                <span>{s.subj} {s.level === 'strong' && '💪'}{s.level === 'weak' && '⚠️'}</span>
                <span className={`font-bold ${s.level === 'strong' ? 'text-accent' : s.level === 'weak' ? 'text-danger' : 'text-warning'}`}>{s.correct}/{s.total} ({s.pct}%)</span>
              </div>
              <div className="h-1.75 bg-surface-2 rounded-full overflow-hidden">
                <div style={{ height: '100%', width: `${s.pct}%`, background: s.level === 'strong' ? 'var(--ac3)' : s.level === 'weak' ? 'var(--danger)' : 'var(--warn)', borderRadius: 99 }} />
              </div>
            </div>
          ))}
          <div className="text-[11.5px] text-muted mt-1.5">
            💪 Strong (75%+) · ⚠️ Needs work (below 50%) — based on your MCQ performance across all attempted exams.
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-3 gap-2.5">
        <div className="font-display text-[15px] font-bold text-foreground">My Exam History</div>
        <input
          type="text"
          placeholder="Search exams…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-line bg-surface-2 text-foreground text-xs outline-none w-45"
        />
      </div>

      {filtered.length === 0 && (
        <div className="text-center p-7.5 text-[13px] text-muted">No exams match "{search}"</div>
      )}

      {filtered.map(({ r, i }) => (
        <ExamResultRow
          key={r.id || i}
          r={r}
          idx={i}
          expandedIdx={expandedIdx}
          setExpandedIdx={setExpandedIdx}
          analysisById={analysisById}
          setAnalysisById={setAnalysisById}
          dispatch={dispatch}
        />
      ))}
    </div>
  );
}
