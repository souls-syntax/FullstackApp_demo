import React from 'react';
import { fmtTime } from '../../utils/helpers';

export default function ExamTimer({ timeLeft }: { timeLeft: number }) {
  const warn = timeLeft < 300;
  return (
    <div className="flex items-center gap-1.5 bg-surface-2 border border-line rounded-lg px-3 py-1.25">
      <i className="ti ti-clock text-[13px]" aria-hidden="true" />
      <span className={`font-display font-extrabold text-[15px] tracking-[1px] ${warn ? 'text-danger' : 'text-foreground'}`}>
        {fmtTime(timeLeft)}
      </span>
    </div>
  );
}
