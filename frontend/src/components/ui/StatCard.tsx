import React, { type ReactNode } from 'react';

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  accent?: string;
  className?: string;
}

export function StatCard({ icon, label, value, accent = 'var(--ac)', className = '' }: StatCardProps) {
  return (
    <div
      className={`bg-surface border border-line rounded-2xl p-4.5 relative overflow-hidden shadow-card transition-all duration-200 hover:shadow-card-lg hover:-translate-y-0.5 ${className}`}
    >
      <span
        className="absolute top-0 left-0 right-0 h-0.75"
        style={{ background: accent }}
        aria-hidden="true"
      />
      <div
        className="w-9.5 h-9.5 rounded-[11px] flex items-center justify-center text-base mb-2.75"
        style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)`, color: accent }}
      >
        {icon}
      </div>
      <div className="font-display font-extrabold leading-none mb-0.75 text-secondary">
        {value}
      </div>
      <div className="text-[11px] text-muted">{label}</div>
    </div>
  );
}

export default StatCard;
