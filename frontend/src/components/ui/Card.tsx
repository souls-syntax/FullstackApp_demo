import React, { type ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={[
        'bg-surface border border-line rounded-2xl p-5 mb-4 shadow-card',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}

interface CardHeadProps {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function CardHead({ title, subtitle, action, className = '' }: CardHeadProps) {
  return (
    <div className={['flex items-center justify-between mb-4', className].join(' ')}>
      <div>
        <div className="font-display text-[15px] font-bold text-secondary">{title}</div>
        {subtitle && <div className="text-[11.5px] text-muted mt-0.5">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export default Card;
