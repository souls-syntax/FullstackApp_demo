import React, { type ReactNode } from 'react';

type Tone = 'blue' | 'green' | 'red' | 'yellow' | 'purple';

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

const TONES: Record<Tone, string> = {
  blue: 'bg-[rgba(43,127,184,.12)] text-primary',
  green: 'bg-[rgba(26,166,194,.13)] text-accent',
  red: 'bg-[rgba(224,69,94,.12)] text-danger',
  yellow: 'bg-[rgba(224,144,42,.14)] text-warning',
  purple: 'bg-[rgba(22,58,94,.1)] text-secondary',
};

export function Badge({ tone = 'blue', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold',
        TONES[tone],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}

export default Badge;
