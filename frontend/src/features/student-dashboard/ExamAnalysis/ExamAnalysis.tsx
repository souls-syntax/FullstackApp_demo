import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Badge } from '../../../components/Badge/Badge';
import { fetchResultAnalysis } from '../../../services/resultService';
import type { ExamResultSummary, ResultAnalysis } from '../../../types';

const fmtTime = (s: number) => { if (!s && s !== 0) return '0s'; const m = Math.floor(s / 60); return m ? `${m}m ${s % 60}s` : `${s}s`; };
const pctColor = (p: number) => p >= 80 ? '#10d9a0' : p >= 60 ? '#5b8df6' : p >= 40 ? '#f59e0b' : '#f94560';
const gradeColor = (g: string) => ({ 'A+': '#10d9a0', A: '#10d9a0', B: '#5b8df6', C: '#f59e0b', F: '#f94560' } as Record<string, string>)[g] || '#888';

function Ring({ pct, size = 130, stroke = 13, color = '#5b8df6' }: { pct: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2, circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(pct, 100) / 100);
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--s2)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        className="transition-[stroke-dashoffset] duration-[0.9s] ease-in-out" />
    </svg>
  );
}

interface BarProps { pct: number; color?: string; label?: string; value?: React.ReactNode; total?: React.ReactNode; h?: number }
function Bar({ pct, color = '#5b8df6', label, value, total, h = 8 }: BarProps) {
  return (
    <div className="mb-2.25">
      {(label || value !== undefined) && (
        <div className="flex justify-between text-xs mb-1">
          <span className="text-muted">{label}</span>
          <span className="font-semibold">
            {value}{total !== undefined ? <span className="text-muted font-normal">/{total}</span> : ''}
          </span>
        </div>
      )}
      <div style={{ background: 'var(--s2)', borderRadius: h, overflow: 'hidden', height: h }}>
        <div style={{ width: `${Math.min(Math.max(pct, 0), 100)}%`, height: '100%', background: color, borderRadius: h, transition: 'width 0.9s ease' }} />
      </div>
    </div>
  );
}

function Tile({ icon, label, value, sub, color = 'var(--ac)' }: { icon: string; label: string; value: React.ReactNode; sub?: React.ReactNode; color?: string }) {
  return (
    <div className="bg-surface-2 border border-line rounded-xl px-3.5 py-3.25 text-center">
      <div className="text-[22px] mb-0.75">{icon}</div>
      <div style={{ fontFamily: 'Plus Jakarta Sans,sans-serif', fontSize: 20, fontWeight: 800, color }}>{value}</div>
      <div className="text-[11px] text-muted mt-0.5">{label}</div>
      {sub && <div className="text-[10px] text-muted mt-0.5">{sub}</div>}
    </div>
  );
}

function SH({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-3.25">
      <div className="font-display text-[15px] font-extrabold">{title}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </div>
  );
}

/**
 * Full analysis body for one exam — data is fetched from GET /results/{id}/analysis
 * (see backend ResultAnalysisService). Per-question time bars only render if this
 * attempt reported per-question timing.
 */
function ExamAnalysisBody({ resultSummary, analysis }: { resultSummary: ExamResultSummary; analysis: ResultAnalysis }) {
  const [subjTab, setSubjTab] = useState(0);
  const [qFilter, setQFilter] = useState({ subj: 'all', diff: 'all', status: 'all' });

  const { summary, overall, subjects, difficulty, time, insights, comparison, questionReview, examStatistics } = analysis;
  const motive = overall.percentage >= 90 ? '🌟 Outstanding — top tier performance!' : overall.percentage >= 75 ? '🎯 Great job! Keep pushing for excellence.' : overall.percentage >= 60 ? '✅ Passed! Focus on improving weak areas.' : "💪 Don't give up — review and try again.";

  const filteredQ = questionReview.filter(q => {
    return (qFilter.subj === 'all' || q.subject === qFilter.subj)
      && (qFilter.diff === 'all' || (q.difficulty || '').toLowerCase() === qFilter.diff)
      && (qFilter.status === 'all' || q.status === qFilter.status);
  });
  const uniqueSubjects = [...new Set(questionReview.map(q => q.subject).filter(Boolean))];

  return (
    <div className="flex flex-col gap-3.5 pt-3.5">

      {/* ── 1. Exam Summary ─────────────────────────────── */}
      <div className="bg-surface-2 rounded-xl px-4 py-3.5 border border-line">
        <div className="flex flex-wrap justify-between items-start gap-3">
          <div>
            <div className="text-xs text-muted leading-[1.8]">
              📅 {resultSummary.date} at {resultSummary.time} &nbsp;·&nbsp; ⏱ Time Used: <strong>{fmtTime(overall.timeUsedSeconds)}</strong> &nbsp;·&nbsp; Mode: <strong>{summary.mode.toUpperCase()}</strong> &nbsp;·&nbsp; Total Questions: <strong>{summary.totalQuestions}</strong>
            </div>
            <div className="flex gap-1.5 mt-2 flex-wrap">
              <Badge cls="b-purple">Max: {summary.maxMarks} marks</Badge>
              <Badge cls="b-blue">Pass: {summary.passMarks} marks</Badge>
              {summary.submitReason === 'time' && <Badge cls="b-red">⏰ Auto-submitted (time)</Badge>}
              {summary.submitReason === 'tabLimit' && <Badge cls="b-red">⚠️ Tab violation</Badge>}
              {summary.isFinalExam && <Badge cls="b-red">🏁 Final Exam</Badge>}
            </div>
          </div>
          <Badge cls={summary.passed ? 'b-green' : 'b-red'} className="text-[15px] px-4 py-1.75 text-foreground">
            {summary.passed ? '✅ PASSED' : '❌ FAILED'}
          </Badge>
        </div>
      </div>

      {/* ── 2. Overall Performance ──────────────────────── */}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
        <SH title="🏆 Overall Performance" />
        <div className="flex gap-5 flex-wrap items-center">
          <div className="relative shrink-0">
            <Ring pct={overall.percentage} color={pctColor(overall.percentage)} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[26px] font-black" style={{ color: pctColor(overall.percentage) }}>{overall.percentage}%</span>
              <span className="text-[10px] text-muted">Score</span>
            </div>
          </div>
          <div className="flex-1 grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(105px,1fr))" }}>
            <Tile icon="🎓" label="Grade" value={overall.grade} color={gradeColor(overall.grade)} />
            <Tile icon="🏅" label="Rank" value={`#${overall.rank}`} sub={`of ${overall.totalStudents}`} color="var(--ac2)" />
            <Tile icon="📈" label="Percentile" value={`${overall.percentile}th`} color="var(--ac)" />
            <Tile icon="🎯" label="MCQ Accuracy" value={`${overall.accuracyPct}%`} color="var(--ac3)" />
            <Tile icon="✅" label="Correct" value={overall.correct} color="#10d9a0" />
            <Tile icon="❌" label="Wrong" value={overall.wrong} color="#f94560" />
            <Tile icon="⏭" label="Skipped" value={overall.skipped} color="#f59e0b" />
            <Tile icon="⏱" label="Time Used" value={fmtTime(overall.timeUsedSeconds)} color="var(--ac2)" />
          </div>
        </div>
        <div style={{ marginTop: 11, background: 'var(--s2)', borderRadius: 9, padding: '9px 13px', fontSize: 13, fontStyle: 'italic', color: 'var(--tx2)', borderLeft: `3px solid ${pctColor(overall.percentage)}` }}>
          {motive}
        </div>
      </div>

      {/* ── 3. Subject-wise ─────────────────────────────── */}
      {subjects.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
          <SH title="📚 Subject-wise MCQ Analysis" />
          <div className="flex gap-1.75 flex-wrap mb-3.25">
            {subjects.map((s, i) => (
              <button key={s.subject} className={`px-3.25 py-1.75 border-none rounded-lg cursor-pointer font-sans text-[12px] font-semibold bg-transparent text-muted transition-all${subjTab === i ? ' bg-(image:--grad) text-white' : ''}`} onClick={() => setSubjTab(i)}>{s.subject}</button>
            ))}
          </div>
          {subjects[subjTab] && (() => {
            const s = subjects[subjTab];
            return (
              <>
                <div className="grid gap-2 mb-3.25" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(100px,1fr))" }}>
                  <Tile icon="📊" label="Marks" value={`${s.marks}/${s.totalMarks}`} color="var(--ac)" />
                  <Tile icon="✅" label="Correct" value={s.correct} color="#10d9a0" />
                  <Tile icon="❌" label="Wrong" value={s.wrong} color="#f94560" />
                  <Tile icon="⏭" label="Skipped" value={s.skipped} color="#f59e0b" />
                  <Tile icon="🎯" label="Accuracy" value={`${s.accuracyPct}%`} color="var(--ac3)" />
                  <Tile icon="⏱" label="Time (est.)" value={fmtTime(s.estimatedTimeSeconds)} color="var(--ac2)" />
                </div>
                <Bar pct={s.accuracyPct} color={pctColor(s.accuracyPct)} label="Accuracy" value={`${s.accuracyPct}%`} h={10} />
                <Bar pct={s.total > 0 ? (s.correct / s.total) * 100 : 0} color="#10d9a0" label="Correct" value={s.correct} total={s.total} />
                <Bar pct={s.total > 0 ? (s.wrong / s.total) * 100 : 0} color="#f94560" label="Wrong" value={s.wrong} total={s.total} />
                <Bar pct={s.total > 0 ? (s.skipped / s.total) * 100 : 0} color="#f59e0b" label="Skipped" value={s.skipped} total={s.total} />
                <div className="text-[10.5px] text-muted mt-1.5">* Time is an estimate — split proportionally from your total time used, since per-subject timing isn't separately tracked.</div>
              </>
            );
          })()}
        </div>
      )}

      {/* ── 4. Difficulty ───────────────────────────────── */}
      {difficulty.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
          <SH title="⚡ Difficulty Analysis" />
          <div className="flex flex-col gap-2.5">
            {difficulty.map(d => {
              const dc = d.difficulty === 'Easy' ? '#10d9a0' : d.difficulty === 'Medium' ? '#5b8df6' : '#f59e0b';
              const icon = d.difficulty === 'Easy' ? '🟢' : d.difficulty === 'Medium' ? '🔵' : '🟡';
              return (
                <div key={d.difficulty} className="bg-surface-2 rounded-[10px] px-3.25 py-2.75 border border-line">
                  <div className="flex justify-between items-center mb-1.75">
                    <div className="flex items-center gap-1.75">
                      <span>{icon}</span>
                      <span className="font-semibold text-[13px]">{d.difficulty}</span>
                      <span className="text-[11px] text-muted">{d.total} questions</span>
                    </div>
                    <span style={{ color: dc }} className="font-bold">{d.accuracyPct}%</span>
                  </div>
                  <Bar pct={d.accuracyPct} color={dc} h={8} />
                  <div className="flex gap-3 text-xs mt-1">
                    <span className="text-[#10d9a0]">✅ {d.correct} correct</span>
                    <span className="text-[#f94560]">❌ {d.wrong} wrong</span>
                    <span style={{ color: '#f59e0b' }}>⏭ {d.skipped} skipped</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 5. Time Management ──────────────────────────── */}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
        <SH title="⏱ Time Management" />
        <div className="grid gap-2.25 mb-3.5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))" }}>
          <Tile icon="⏰" label="Allowed" value={fmtTime(time.allowedSeconds)} color="var(--ac)" />
          <Tile icon="✅" label="Used" value={fmtTime(time.usedSeconds)} color="var(--ac3)" />
          <Tile icon="💨" label="Saved" value={fmtTime(time.savedSeconds)} color="var(--ac2)" />
          {/* <Tile icon="📐" label="Avg/Question" value={fmtTime(time.avgPerQuestionSeconds)} color="var(--warn)" /> */}
        </div>
        {time.perQuestion.length > 0 ? (
          <>
            <div className="text-xs text-muted mb-1.75">Time per question (bars coloured by result)</div>
            <div className="flex items-end gap-0.75 h-16 overflow-x-auto pb-1">
              {time.perQuestion.map(q => {
                const maxT = Math.max(...time.perQuestion.map(t => t.seconds), 1);
                const h = Math.max(4, Math.round((q.seconds / maxT) * 55));
                const col = q.status === 'correct' ? '#10d9a0' : q.status === 'wrong' ? '#f94560' : '#f59e0b';
                return (
                  <div key={q.questionId} title={`Q${q.index}: ${q.seconds}s (${q.status})`}
                    className="w-2.75 shrink-0" style={{ height: h, background: col, borderRadius: '2px 2px 0 0' }} />
                );
              })}
            </div>
            <div className="text-[10px] text-muted mt-1.25 flex gap-3">
              <span><span className="text-[#10d9a0]">■</span> Correct</span>
              <span><span className="text-[#f94560]">■</span> Wrong</span>
              <span><span style={{ color: '#f59e0b' }}>■</span> Skipped</span>
            </div>
          </>
        ) : (
          <div className="text-xs text-muted italic">Per-question timing wasn't recorded for this attempt.</div>
        )}
      </div>

      {/* ── 6. Accuracy Pie ─────────────────────────────── */}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
        <SH title="🎯 Accuracy Analysis" />
        <div className="flex gap-5 flex-wrap items-center">
          <div className="shrink-0">
            {(() => {
              const slices = [
                { v: overall.correct, color: '#10d9a0' },
                { v: overall.wrong, color: '#f94560' },
                { v: overall.skipped, color: '#f59e0b' },
              ];
              const total = slices.reduce((s, x) => s + x.v, 0) || 1;
              const circ = 2 * Math.PI * 44;
              let cum = 0;
              return (
                <svg width={110} height={110} viewBox="0 0 110 110">
                  {slices.map((sl, i) => {
                    const dash = circ * (sl.v / total);
                    const el = (
                      <circle key={i} cx="55" cy="55" r="44" fill="none" stroke={sl.color} strokeWidth="16"
                        strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={-(cum - circ / 4)}
                        className="-rotate-90 origin-[55px_55px]" />
                    );
                    cum += dash;
                    return el;
                  })}
                  <circle cx="55" cy="55" r="30" fill="var(--bg)" />
                  <text x="55" y="59" textAnchor="middle" className="text-[13px] font-bold fill-tx">
                    {overall.accuracyPct}%
                  </text>
                </svg>
              );
            })()}
          </div>
          <div className="flex-1">
            {([
              { label: 'Correct', value: overall.correct, color: '#10d9a0' },
              { label: 'Wrong', value: overall.wrong, color: '#f94560' },
              { label: 'Skipped', value: overall.skipped, color: '#f59e0b' },
            ]).map(row => (
              <div key={row.label} className="flex items-center gap-2.25 mb-2.25">
                <div className="w-2.75 h-2.75 rounded-full shrink-0" style={{ background: row.color }} />
                <span className="flex-1 text-[13px]">{row.label}</span>
                <span className="font-bold">{row.value}</span>
              </div>
            ))}
            <div className="border-t border-line pt-2 mt-1 flex justify-between text-[13px]">
              <span>Net Score</span>
              <span className="font-extrabold" style={{ color: pctColor(overall.percentage) }}>{summary.maxMarks > 0 ? Math.round(overall.percentage / 100 * summary.maxMarks) : 0}/{summary.maxMarks} marks</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 7. Insights ─────────────────────────────────── */}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
        <SH title="💡 Performance Insights" sub="Based on your real responses" />
        <div className="grid gap-2.75" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>
          {([
            { icon: '💪', title: 'Strengths', color: '#10d9a0', bg: 'rgba(16,217,160,.07)', border: 'rgba(16,217,160,.25)', items: insights.strengths },
            { icon: '🔧', title: 'Weaknesses', color: '#f94560', bg: 'rgba(249,69,96,.07)', border: 'rgba(249,69,96,.25)', items: insights.weaknesses },
            { icon: '⚡', title: 'Time Insights', color: '#f59e0b', bg: 'rgba(245,158,11,.07)', border: 'rgba(245,158,11,.25)', items: insights.timeInsights },
            { icon: '📌', title: 'Recommendations', color: '#5b8df6', bg: 'rgba(91,141,246,.07)', border: 'rgba(91,141,246,.25)', items: insights.recommendations },
          ]).map(c => (
            <div key={c.title} style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: '13px 15px' }}>
              <div className="font-bold text-[13px] mb-2.25" style={{ color: c.color }}>{c.icon} {c.title}</div>
              {(!c.items || c.items.length === 0)
                ? <div className="text-xs text-muted">Nothing to flag here.</div>
                : c.items.map((item, i) => (
                  <div key={i} style={{ fontSize: 12, color: 'var(--tx2)', marginBottom: 5, paddingLeft: 9, borderLeft: `2px solid ${c.color}`, lineHeight: 1.5 }}>{item}</div>
                ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── 8. Comparison ───────────────────────────────── */}
      {comparison.classAverage != null && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
          <SH title="📊 Performance Comparison" sub="Your score vs class average vs top performer, across everyone who attempted this exam" />
          <div className="flex flex-col gap-2 mb-3.5">
            {([
              { label: '🙋 You', value: comparison.you, color: '#5b8df6' },
              { label: '🏫 Class Average', value: comparison.classAverage as number, color: '#f59e0b' },
              { label: '🏆 Top Performer', value: comparison.topPerformer as number, color: '#10d9a0' },
            ]).map(row => <Bar key={row.label} pct={row.value} color={row.color} label={row.label} value={`${row.value}%`} h={12} />)}
          </div>
          <div className="grid grid-cols-2 gap-2.25 text-center text-xs">
            {([
              { label: 'vs Class Avg', diff: comparison.vsClassAverage ?? 0 },
              { label: 'vs Top', diff: comparison.vsTopPerformer ?? 0 },
            ]).map(c => (
              <div key={c.label} className="bg-surface-2 rounded-[10px] px-3 py-2.5">
                <div className="font-display text-[17px] font-extrabold" style={{ color: c.diff >= 0 ? '#10d9a0' : '#f94560' }}>
                  {c.diff >= 0 ? `+${c.diff}%` : `${c.diff}%`}
                </div>
                <div className="text-muted mt-0.5">{c.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 9. Ranking ───────────────────────────────────── */}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
        <SH title="🏅 Ranking" />
        <div className="grid gap-2.25 mb-3.5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))" }}>
          <Tile icon="🌍" label="Overall Rank" value={`#${overall.rank}`} sub={`of ${overall.totalStudents}`} color="var(--ac)" />
          {overall.branchRank != null && <Tile icon="🏢" label="Branch Rank" value={`#${overall.branchRank}`} sub={`of ${overall.branchTotal}`} color="var(--ac2)" />}
          <Tile icon="📈" label="Percentile" value={`${overall.percentile}th`} color="var(--warn)" />
        </div>
        <Bar pct={overall.percentile ?? 0} color="var(--ac)" label="Your Percentile" value={`${overall.percentile}th`} h={12} />
      </div>

      {/* ── 10. Question Review ──────────────────────────── */}
      {questionReview.length > 0 && (
        <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
          <SH title="📝 Question Review" sub="Your answer vs the correct answer for every question" />
          <div className="flex gap-2 flex-wrap mb-3.25">
            <select className="px-2.5 py-1.25 rounded-[7px] border border-line bg-surface-2 text-foreground text-xs"
              value={qFilter.subj} onChange={e => setQFilter(f => ({ ...f, subj: e.target.value }))}>
              <option value="all">All Subjects</option>
              {uniqueSubjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="px-2.5 py-1.25 rounded-[7px] border border-line bg-surface-2 text-foreground text-xs"
              value={qFilter.diff} onChange={e => setQFilter(f => ({ ...f, diff: e.target.value }))}>
              <option value="all">All Difficulty</option>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <select className="px-2.5 py-1.25 rounded-[7px] border border-line bg-surface-2 text-foreground text-xs"
              value={qFilter.status} onChange={e => setQFilter(f => ({ ...f, status: e.target.value }))}>
              <option value="all">All Status</option>
              <option value="correct">Correct</option><option value="wrong">Wrong</option><option value="skipped">Skipped</option>
            </select>
            <span className="text-xs text-muted self-center">{filteredQ.length} questions</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {filteredQ.map(q => {
              const isCorrect = q.status === 'correct', isSkipped = q.status === 'skipped';
              const stColor = isCorrect ? '#10d9a0' : isSkipped ? '#f59e0b' : '#f94560';
              const stLabel = isCorrect ? '✅ Correct' : isSkipped ? '⏭ Skipped' : '❌ Wrong';
              return (
                <div key={q.questionId} style={{ background: 'var(--s2)', border: `1px solid ${stColor}33`, borderLeft: `3px solid ${stColor}`, borderRadius: 10, padding: '12px 14px' }}>
                  <div className="flex justify-between items-start gap-2.5 mb-2">
                    <div className="flex-1">
                      <div className="flex gap-1.5 flex-wrap mb-1.25">
                        <Badge cls="b-blue">Q{q.index}</Badge>
                        {q.subject && <Badge cls="b-purple">{q.subject}</Badge>}
                        {q.difficulty && <Badge cls="b-yellow">{q.difficulty}</Badge>}
                        {q.timeSeconds != null && <span className="text-[11px] text-muted self-center">⏱ {q.timeSeconds}s</span>}
                      </div>
                      <div className="text-[13px] font-semibold leading-[1.6]">{q.questionText}</div>
                    </div>
                    <Badge cls={isCorrect ? 'b-green' : isSkipped ? 'b-yellow' : 'b-red'}>{stLabel}</Badge>
                  </div>
                  <div className="flex flex-col gap-1.25">
                    {(q.options || []).map((opt, oi) => {
                      const isCA = oi === q.correctIndex;
                      const isUA = oi === q.selectedIndex;
                      const bg = isCA ? 'rgba(16,217,160,.1)' : (isUA && !isCorrect) ? 'rgba(249,69,96,.1)' : 'transparent';
                      const border = isCA ? 'rgba(16,217,160,.5)' : (isUA && !isCorrect) ? 'rgba(249,69,96,.5)' : 'var(--b)';
                      const color = isCA ? '#10d9a0' : (isUA && !isCorrect) ? '#f94560' : 'var(--tx2)';
                      return (
                        <div key={oi} style={{ fontSize: 12, padding: '5px 10px', borderRadius: 7, background: bg, border: `1px solid ${border}`, color }}>
                          <strong>{String.fromCharCode(65 + oi)}.</strong> {opt}
                          {isCA && ' ✓ Correct'}
                          {isUA && !isCorrect && ' ✗ Your answer'}
                          {isUA && isCorrect && ' ✓ Your answer'}
                        </div>
                      );
                    })}
                    {isSkipped && <div className="text-xs text-muted italic">Not answered.</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 11. Exam Statistics ──────────────────────────── */}
      <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card text-foreground">
        <SH title="📋 Exam Statistics" sub="Real statistics across everyone who attempted this exam" />
        <div className="grid gap-2.25" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))" }}>
          <Tile icon="🏆" label="Highest Score" value={`${examStatistics.highestPct}%`} color="#10d9a0" />
          <Tile icon="📊" label="Class Average" value={`${examStatistics.classAveragePct}%`} color="var(--ac)" />
          <Tile icon="📉" label="Lowest Score" value={`${examStatistics.lowestPct}%`} color="#f94560" />
          <Tile icon="✅" label="Pass Rate" value={`${examStatistics.passRate}%`} color="var(--ac3)" />
          <Tile icon="👥" label="Appeared" value={examStatistics.appeared} color="var(--ac2)" />
          <Tile icon="✔" label="Passed" value={examStatistics.passedCount} color="#10d9a0" />
          <Tile icon="✖" label="Failed" value={examStatistics.failedCount} color="#f94560" />
        </div>
      </div>

    </div>
  );
}

function ExamAccordionRow({ result, isOpen, onToggle }: { result: ExamResultSummary; isOpen: boolean; onToggle: () => void }) {
  const pc = pctColor(result.pct);
  const [analysis, setAnalysis] = useState<ResultAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || analysis || loading) return;
    setLoading(true); setError('');
    fetchResultAnalysis(result.id)
      .then(setAnalysis)
      .catch(err => setError(err.message || 'Could not load the detailed analysis for this exam.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <div className="border border-line rounded-2xl overflow-hidden mb-2.5 bg-(--s1)">
      <button
        onClick={onToggle}
        className="w-full border-none cursor-pointer px-4.5 py-3.5 text-left flex items-center justify-between gap-3 transition-[background] duration-150"
        style={{ background: isOpen ? 'var(--s2)' : 'none' }}
      >
        <div className="flex-1 min-w-0">
          <div className="font-display text-sm font-bold text-foreground whitespace-nowrap overflow-hidden text-ellipsis">
            {result.examTitle}
          </div>
          <div className="text-[11px] text-muted mt-0.75">
            📅 {result.date} · 🕐 {result.time} · {result.mode.toUpperCase()}
          </div>
          <div className="flex gap-1.25 flex-wrap mt-1.5">
            <Badge cls="b-blue">Total: {result.total}/{result.maxTotal}</Badge>
            {result.isFinalExam && <Badge cls="b-red">🏁 Final</Badge>}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-right">
            <div style={{ fontFamily: 'Plus Jakarta Sans,sans-serif', fontSize: 22, fontWeight: 800, color: pc, lineHeight: 1 }}>{result.pct}%</div>
            <div className="mt-1">
              <Badge cls={result.pass ? 'b-green' : 'b-red'}>{result.pass ? 'PASS' : 'FAIL'} · {result.grade}</Badge>
            </div>
          </div>
          <span className={`text-base text-muted transition-transform duration-[0.25s] inline-block ${isOpen ? 'rotate-180' : 'rotate-0'}`}>▼</span>
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-line px-4.5 pb-4.5">
          {loading && <div className="text-center p-7.5 text-[13px] text-muted">Loading detailed analysis…</div>}
          {error && <div className="text-center p-7.5 text-[13px] text-danger">⚠️ {error}</div>}
          {analysis && <ExamAnalysisBody resultSummary={result} analysis={analysis} />}
        </div>
      )}
    </div>
  );
}

export default function ExamAnalysis() {
  const { state } = useAuth();
  const { examHistory, selectedResultId } = state;
  const [expandedId, setExpandedId] = useState<number | null>((selectedResultId as number | undefined) || null);
  const [search, setSearch] = useState('');

  const visible = examHistory.filter(r => r.showResult !== false);

  if (visible.length === 0) {
    return (
      <div className="text-center px-5 py-15 text-muted">
      <div className="text-[44px] mb-3">📊</div>
      <div className="font-display text-[17px] text-foreground mb-1.5">No Analysis Available</div>
      <div className="text-[13px]">Complete an exam to see your detailed performance breakdown here.</div>
    </div>
    );
  }

  const filtered = visible.filter(r =>
    !search || r.examTitle?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div>
          <div className="font-display text-base font-extrabold text-foreground">📊 My Analysis</div>
          <div className="text-xs text-muted mt-0.5">{visible.length} exam{visible.length !== 1 ? 's' : ''} · Click any exam to expand its full analysis</div>
        </div>
        <input
          type="text"
          placeholder="Search exams…"
          value={search}
          onChange={e => { setSearch(e.target.value); setExpandedId(null); }}
          className="px-3.25 py-1.75 rounded-[9px] border border-line bg-surface-2 text-foreground text-xs outline-none w-48 shrink-0"
        />
      </div>

      {filtered.length === 0 && (
        <div className="text-center p-7.5 text-[13px] text-muted">
          No exams match "<strong>{search}</strong>"
        </div>
      )}

      {filtered.map(r => (
        <ExamAccordionRow
          key={r.id}
          result={r}
          isOpen={expandedId === r.id}
          onToggle={() => setExpandedId(expandedId === r.id ? null : r.id)}
        />
      ))}
    </div>
  );
}
