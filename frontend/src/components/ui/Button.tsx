import React, { type ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'success' | 'warning';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'text-white border border-transparent shadow-card-lg bg-(image:--grad) hover:shadow-[0_6px_18px_rgba(43,127,184,.36)] hover:-translate-y-0.5',
  secondary:
    'bg-surface text-secondary border border-line-strong hover:bg-surface-2 hover:border-primary',
  danger:
    'bg-[rgba(224,69,94,.08)] text-danger border border-[rgba(224,69,94,.22)] hover:bg-[rgba(224,69,94,.16)]',
  success:
    'bg-[rgba(26,166,194,.08)] text-accent border border-[rgba(26,166,194,.24)] hover:bg-[rgba(26,166,194,.16)]',
  warning:
    'bg-[rgba(224,144,42,.08)] text-warning border border-[rgba(224,144,42,.24)] hover:bg-[rgba(224,144,42,.16)]',
};

const SIZES: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-[11.5px] rounded-lg',
  md: 'px-4 py-2 text-[13px] rounded-[10px]',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      className={[
        'inline-flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap select-none',
        'transition-all duration-150 ease-out',
        'disabled:opacity-45 disabled:cursor-not-allowed disabled:translate-y-0 disabled:shadow-none',
        VARIANTS[variant],
        SIZES[size],
        fullWidth ? 'w-full justify-center' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export default Button;
