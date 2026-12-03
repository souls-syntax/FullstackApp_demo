import React from 'react';

export interface ScoreRingProps {
  pct: number;
  size?: number;
  stroke?: number;
}

export default function ScoreRing({ pct, size = 110, stroke = 9 }: ScoreRingProps) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const color = pct >= 80 ? '#10d9a0' : pct >= 60 ? '#5b8df6' : '#f94560';
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e2538" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${(pct / 100) * c} ${c}`} strokeLinecap="round"
          className="transition-[stroke-dasharray] duration-1000 ease-[ease]" />
      </svg>
      <div className="absolute text-center">
        <div className="font-display text-[22px] font-extrabold" style={{ color }}>{pct}%</div>
        <div className="text-[10px] text-muted">Score</div>
      </div>
    </div>
  );
}
