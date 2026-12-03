import React, { type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, forwardRef } from 'react';

const baseField = [
  'w-full bg-surface-2 border border-line-strong rounded-[10px] px-3.5 py-2.5 text-foreground',
  'font-sans text-[13px] outline-none transition-all duration-200',
  'placeholder:text-faint focus:border-primary focus:bg-surface focus:ring-[3px] focus:ring-[rgba(43,127,184,.12)]',
].join(' ');

interface FieldWrapperProps {
  label?: string;
  children: React.ReactNode;
  className?: string;
}

export function Field({ label, children, className = '' }: FieldWrapperProps) {
  return (
    <div className={['mb-3.5', className].join(' ')}>
      {label && (
        <label className="block text-[11.5px] text-muted mb-1.5 font-semibold tracking-[.2px]">
          {label}
        </label>
      )}
      {children}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement>;
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', ...rest }, ref) => (
    <input ref={ref} {...rest} className={[baseField, className].join(' ')} />
  ),
);
Input.displayName = 'Input';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = '', children, ...rest }, ref) => (
    <select ref={ref} {...rest} className={[baseField, className].join(' ')}>
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', ...rest }, ref) => (
    <textarea
      ref={ref}
      {...rest}
      className={[baseField, 'resize-vertical min-h-18', className].join(' ')}
    />
  ),
);
Textarea.displayName = 'Textarea';

export default Input;
