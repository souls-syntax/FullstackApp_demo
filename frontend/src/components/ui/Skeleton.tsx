import React from 'react';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={['animate-pulse rounded-md bg-surface-3', className].join(' ')} />
  );
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-2 border-line border-t-primary"
      style={{ width: size, height: size }}
      aria-label="Loading"
    />
  );
}

export default Skeleton;
