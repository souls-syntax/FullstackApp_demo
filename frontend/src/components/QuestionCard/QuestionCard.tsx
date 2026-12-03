import React from 'react';
import { DiffBadge, Badge } from '../Badge/Badge';
import type { MCQQuestion } from '../../types';

export interface QuestionCardProps {
  q: MCQQuestion;
  index: number;
  total: number;
  selectedAnswer?: number;
  isReviewed?: boolean;
  onAnswer: (qid: number, idx: number) => void;
  onPrev?: () => void;
  onNext?: () => void;
  onToggleReview: (qid: number) => void;
}

export default function QuestionCard({ q, index, total, selectedAnswer, isReviewed, onAnswer, onPrev, onNext, onToggleReview }: QuestionCardProps) {
  return (
    <div className="flex-1 p-5.5 overflow-y-auto">
      <div className="h-[5px] bg-surface-3 rounded-full mb-4 overflow-hidden max-w-190 mx-auto mb-3.5">
        <div className="h-full rounded-full bg-(image:--grad-teal) transition-[width] duration-300" style={{ width: `${(index / total) * 100}%` }} />
      </div>
      <div className="bg-surface border border-line rounded-2xl p-6 max-w-190 mx-auto shadow-card">
        <div className="flex items-center gap-2 mb-[10px]">
          <span className="text-[11px] text-muted font-semibold uppercase tracking-[0.8px]">Q {index + 1}/{total}</span>
          {isReviewed && <Badge cls="b-yellow">🚩 Marked</Badge>}
          <span className="ml-auto flex gap-1.5"><DiffBadge d={q.diff} /><Badge cls="b-blue">{q.marks}m</Badge></span>
        </div>
        <div className="font-display text-[17px] font-bold leading-[1.55] mb-5.5 text-secondary">{q.q}</div>
        <div>
          {q.opts.map((o, i) => (
            <div key={i} className={`flex items-center gap-3 p-3 px-3.75 bg-surface-2 border-[1.5px] border-line-strong rounded-[11px] cursor-pointer transition-all mb-2.5 hover:border-primary hover:bg-surface${selectedAnswer === i ? ' border-primary bg-[rgba(43,127,184,.08)]' : ''}`} onClick={() => onAnswer(q.id, i)}>
              <div className={`w-6.5 h-6.5 rounded-[7px] bg-surface-3 flex items-center justify-center text-[11px] font-extrabold shrink-0 font-display text-muted${selectedAnswer === i ? ' bg-primary text-white' : ''}`}>{String.fromCharCode(65 + i)}</div>
              <span>{o}</span>
              {selectedAnswer === i && <i className="ti ti-check ml-auto text-primary" aria-hidden="true" />}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between mt-4 pt-[13px] border-t border-line">
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={index === 0} onClick={onPrev}>← Prev</button>
          <div className={`flex items-center gap-1.25 px-3.25 py-1.75 bg-[rgba(224,144,42,.08)] border border-[rgba(224,144,42,.24)] rounded-[10px] text-[12px] text-warning font-semibold cursor-pointer transition-all${isReviewed ? ' bg-[rgba(224,144,42,.18)]' : ''}`} onClick={() => onToggleReview(q.id)}>
            <i className="ti ti-flag text-[13px]" aria-hidden="true" /> {isReviewed ? 'Marked for Review' : 'Mark for Review'}
          </div>
          <button className="inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none transition-all duration-150 text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5 px-3 py-1.5 text-[11.5px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed" disabled={index === total - 1} onClick={onNext}>Next →</button>
        </div>
      </div>
    </div>
  );
}
