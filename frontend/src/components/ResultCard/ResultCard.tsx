import React from 'react';
import { Badge } from '../Badge/Badge';

/**
 * Not currently used anywhere in the app. Typed against its own shape rather
 * than ExamResultSummary — the backend only returns an overall maxTotal, not
 * per-section maxes (see ResultPage for how that's computed instead).
 */
export interface ResultCardData {
  examTitle: string;
  date: string;
  time: string;
  mode: string;
  showResult?: boolean;
  pct: number;
  grade: string;
  pass: boolean;
  mcqScore?: number; mcqTotal?: number;
  codeScore?: number; codeTotal?: number;
  sqlScore?: number; sqlTotal?: number;
  webScore?: number; webTotal?: number;
}

export interface ResultCardProps {
  r: ResultCardData;
  onView?: (r: ResultCardData) => void;
}

export default function ResultCard({ r, onView }: ResultCardProps) {
  const hidden = r.showResult === false;
  const pctColor = r.pct >= 80 ? 'text-accent' : r.pct >= 60 ? 'text-primary' : 'text-danger';
  return (
    <div className="bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card">
      <div className="flex items-center justify-between mb-2.5">
        <div>
          <div className="font-display text-[15px] font-bold">{r.examTitle}</div>
          <div className="text-xs text-muted mt-0.75">📅 {r.date} · 🕐 {r.time} · {r.mode.toUpperCase()}</div>
        </div>
        {!hidden && (
          <div className="text-right flex items-center gap-2.5">
            <div>
              <div className={`font-display text-[22px] font-extrabold ${pctColor}`}>{r.pct}%</div>
              <div className="text-[10px] text-muted">Grade: <strong>{r.grade}</strong></div>
            </div>
            <Badge cls={r.pass ? 'b-green' : 'b-red'}>{r.pass ? 'PASS' : 'FAIL'}</Badge>
          </div>
        )}
      </div>
      {!hidden && (
        <div className="flex gap-1.5 flex-wrap mb-2.5">
          {!!r.mcqTotal && <Badge cls="b-blue">{r.mcqScore}/{r.mcqTotal} MCQ</Badge>}
          {!!r.codeTotal && <Badge cls="b-green">{r.codeScore}/{r.codeTotal} Coding</Badge>}
          {!!r.sqlTotal && <Badge cls="b-yellow">{r.sqlScore}/{r.sqlTotal} SQL</Badge>}
          {!!r.webTotal && <Badge cls="b-purple">{r.webScore}/{r.webTotal} Web Dev</Badge>}
        </div>
      )}
      {hidden
        ? <div className="text-xs text-muted bg-surface-2 rounded-[7px] px-3 py-2">🔒 Results not yet released by your instructor</div>
        : <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg" onClick={() => onView?.(r)}>📊 View Detailed Results →</button>}
    </div>
  );
}
