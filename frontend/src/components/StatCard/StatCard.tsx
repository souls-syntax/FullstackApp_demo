import React, { type ReactNode, type CSSProperties } from 'react';

export interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  color: string;
}

export default function StatCard({ icon, label, value, color }: StatCardProps) {
  return (
    <div
      className="relative overflow-hidden bg-surface border border-line rounded-2xl p-[18px] shadow-[var(--shadow-sm)] transition-[box-shadow,transform] duration-200 hover:shadow-[var(--shadow)] hover:-translate-y-0.5 after:content-[''] after:absolute after:top-0 after:left-0 after:right-0 after:h-[3px] after:bg-[var(--sc,var(--ac))]"
      style={{ '--sc': color } as CSSProperties}
    >
      <div className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center text-base mb-[11px]" style={{ background: `${color}22` }}>{icon}</div>
      <div className="font-display text-[25px] font-extrabold leading-none mb-[3px]" style={{ color }}>{value}</div>
      <div className="text-[11px] text-muted">{label}</div>
    </div>
  );
}
