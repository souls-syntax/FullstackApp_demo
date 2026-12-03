import React, { type ReactNode, type HTMLAttributes } from 'react';
import type { Difficulty } from '../../types';

// Color-variant lookup, keyed by the same variant names every call site already passes
// (cls="b-blue" etc.) — kept stable so no call site needs to change.
const VARIANTS: Record<string, string> = {
  'b-blue': 'bg-[rgba(43,127,184,0.12)] text-primary',
  'b-green': 'bg-[rgba(26,166,194,0.13)] text-accent',
  'b-red': 'bg-[rgba(224,69,94,0.12)] text-danger',
  'b-yellow': 'bg-[rgba(224,144,42,0.14)] text-warning',
  'b-purple': 'bg-[rgba(22,58,94,0.1)] text-secondary',
};
const DIFF_VARIANTS: Record<Difficulty, string> = {
  Easy: VARIANTS['b-green'],
  Medium: VARIANTS['b-yellow'],
  Hard: VARIANTS['b-red'],
};
const BASE = 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold';

export const DiffBadge = ({ d }: { d: Difficulty }) => (
  <span className={`${BASE} ${DIFF_VARIANTS[d]}`}>{d}</span>
);

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  cls: string;
  children: ReactNode;
}

export const Badge = ({ cls, children, ...rest }: BadgeProps) => (
  <span className={`${BASE} ${VARIANTS[cls] || ''}`} {...rest}>{children}</span>
);
